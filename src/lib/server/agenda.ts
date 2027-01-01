// Agenda de citas de tatuaje (#262-#264, D-102): la dueña abre espacios y la gente los pide desde la tienda.
// Una cita pedida queda 'solicitada' y aparta el espacio HORAS_PARA_PAGAR horas; la dueña la pasa a 'reservada'
// cuando ve el SINPE con la referencia. Sin confirmar se 'descarta' sola: no hace falta un trabajo de fondo,
// se descarta al leer (cada lista y cada pedido llaman a descartarVencidas primero). better-sqlite3 es síncrono
// y hay un solo proceso: entre leer si un espacio está libre y apartarlo no se mete otro pedido.
import { randomInt, randomUUID } from 'node:crypto';
import { and, asc, desc, eq, gt, inArray, like, lt, or, sql } from 'drizzle-orm';
import { ahoraCR, diaValido, digitosDe, HORAS_PARA_PAGAR, hora } from '../agenda.ts';
import { normal } from '../producto.ts';
import { leerColones } from '../ventas.ts';
import { hasta } from '../tienda.ts';
import type { Db } from './db/conexion.ts';
import { cita, espacio, type EstadoCita } from './db/schema.ts';
import { normalizarWhatsapp } from './ajustes.ts';

export const ADELANTO_MAX = 1_000_000;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const ACTIVAS: EstadoCita[] = ['solicitada', 'reservada'];

/** Fecha UTC como la guarda SQLite ("2027-01-04 20:05:00"). */
const utc = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
/** Cita activa para la persona: solicitada, o reservada que todavía no termina. */
const activaDesde = (ahora: Date) =>
	or(
		eq(cita.estado, 'solicitada'),
		and(eq(cita.estado, 'reservada'), sql`${cita.dia} || ' ' || ${cita.fin} > ${ahoraCR(ahora)}`)
	);

/** Descarta las solicitadas que pasaron HORAS_PARA_PAGAR sin confirmar; su espacio queda libre. */
export function descartarVencidas(db: Db, ahora = new Date()) {
	const limite = utc(new Date(ahora.getTime() - HORAS_PARA_PAGAR * 3600_000));
	db.update(cita)
		.set({ estado: 'descartada', cerrada: utc(ahora) })
		.where(and(eq(cita.estado, 'solicitada'), lt(cita.creada, limite)))
		.run();
}

// ---------- Espacios ----------

export type ValoresEspacio = { dia: string; inicio: string; fin: string; adelanto: string };
export type ErroresEspacio = Partial<Record<keyof ValoresEspacio, string>>;

export const leerEspacio = (fd: FormData): ValoresEspacio => ({
	dia: String(fd.get('dia') ?? '').trim(),
	inicio: String(fd.get('inicio') ?? '').trim(),
	fin: String(fd.get('fin') ?? '').trim(),
	adelanto: String(fd.get('adelanto') ?? '').trim()
});

/** Abre un espacio. No puede ser en el pasado ni chocar con otro espacio del mismo día. */
export function abrirEspacio(db: Db, v: ValoresEspacio, ahora = new Date()) {
	const e: ErroresEspacio = {};
	const dia = diaValido(v.dia);
	if (!dia) e.dia = 'Elija el día';
	if (!HORA.test(v.inicio)) e.inicio = 'Escriba la hora de inicio';
	if (!HORA.test(v.fin)) e.fin = 'Escriba la hora en que termina';
	else if (!e.inicio && v.fin <= v.inicio) e.fin = 'Tiene que terminar después de empezar';
	const adelanto = leerColones(v.adelanto);
	if (adelanto === null || adelanto > ADELANTO_MAX)
		e.adelanto = 'Escriba el adelanto en colones, por ejemplo 20000 (o 0 si no cobra)';
	if (dia && !e.inicio && `${dia} ${v.inicio}` <= ahoraCR(ahora))
		e.dia = 'Ese día y hora ya pasaron';
	if (dia && !e.inicio && !e.fin) {
		const choca = db
			.select()
			.from(espacio)
			.where(and(eq(espacio.dia, dia), lt(espacio.inicio, v.fin), gt(espacio.fin, v.inicio)))
			.get();
		if (choca) e.inicio = `Choca con el espacio de ${hora(choca.inicio)} a ${hora(choca.fin)}`;
	}
	if (Object.keys(e).length) return { errores: e };
	return {
		espacio: db
			.insert(espacio)
			.values({ dia: dia!, inicio: v.inicio, fin: v.fin, adelanto: adelanto! })
			.returning()
			.get()
	};
}

/** Cierra (borra) un espacio sin cita activa; las citas viejas quedan con sus datos copiados. */
export function cerrarEspacio(db: Db, id: number, ahora = new Date()) {
	descartarVencidas(db, ahora);
	const activa = db
		.select({ referencia: cita.referencia })
		.from(cita)
		.where(and(eq(cita.espacioId, id), inArray(cita.estado, ACTIVAS)))
		.get();
	if (activa) return { error: `Tiene la cita C-${activa.referencia}: cancélela primero` };
	const borrado = db.delete(espacio).where(eq(espacio.id, id)).returning().get();
	return borrado ? { ok: true as const } : { error: 'Ese espacio ya no existe' };
}

/** El último adelanto usado, para no escribirlo cada vez. */
export const ultimoAdelanto = (db: Db) =>
	db.select({ a: espacio.adelanto }).from(espacio).orderBy(desc(espacio.id)).get()?.a ?? null;

/** Espacios futuros sin cita activa, en orden. Los que pide la tienda. */
export function espaciosLibres(db: Db, ahora = new Date()) {
	descartarVencidas(db, ahora);
	const [hoy, ya] = ahoraCR(ahora).split(' ');
	return db
		.select()
		.from(espacio)
		.where(
			and(
				or(gt(espacio.dia, hoy), and(eq(espacio.dia, hoy), gt(espacio.inicio, ya))),
				sql`NOT EXISTS (SELECT 1 FROM cita WHERE cita.espacio_id = ${espacio.id}
					AND cita.estado IN ('solicitada', 'reservada'))`
			)
		)
		.orderBy(asc(espacio.dia), asc(espacio.inicio))
		.all();
}

/** Los espacios de un mes con su cita activa o hecha, si tiene (para el calendario del panel). */
export function espaciosDelMes(db: Db, mes: string, ahora = new Date()) {
	descartarVencidas(db, ahora);
	return db
		.select({
			id: espacio.id,
			dia: espacio.dia,
			inicio: espacio.inicio,
			fin: espacio.fin,
			adelanto: espacio.adelanto,
			citaId: cita.id,
			estado: cita.estado,
			referencia: cita.referencia,
			nombre: cita.nombre
		})
		.from(espacio)
		.leftJoin(
			cita,
			and(eq(cita.espacioId, espacio.id), inArray(cita.estado, [...ACTIVAS, 'hecha']))
		)
		.where(like(espacio.dia, `${mes}-%`))
		.orderBy(asc(espacio.dia), asc(espacio.inicio))
		.all();
}

// ---------- Citas ----------

export type ValoresCita = {
	espacio: string;
	nombre: string;
	whatsapp: string;
	idea: string;
	pedido: string;
};
export type ErroresCita = Partial<Record<Exclude<keyof ValoresCita, 'pedido'>, string>>;

export const leerCita = (fd: FormData): ValoresCita => ({
	espacio: String(fd.get('espacio') ?? ''),
	nombre: String(fd.get('nombre') ?? '').trim(),
	whatsapp: String(fd.get('whatsapp') ?? '').trim(),
	idea: String(fd.get('idea') ?? '').trim(),
	pedido: String(fd.get('pedido') ?? '')
});

/** La clave de un formulario de pedir cita nuevo (D-104). */
export const nuevoPedido = () => randomUUID();
const PEDIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const yaPedida = (db: Db, pedido: string | null) =>
	pedido ? db.select().from(cita).where(eq(cita.pedido, pedido)).get() : undefined;
/** El mismo formulario otra vez: la misma cita, solo si sigue activa y es del espacio que se eligió. */
const repetir = (c: typeof cita.$inferSelect, v: ValoresCita) =>
	ACTIVAS.includes(c.estado) && String(c.espacioId) === v.espacio
		? { cita: c }
		: {
				errores: {
					espacio: 'Este formulario ya se usó: elija de nuevo el día y la hora'
				} as ErroresCita
			};

/** Una referencia corta que no se haya usado: 4 cifras, y 5 si ya casi no quedan de 4. */
function nuevaReferencia(db: Db) {
	for (let i = 0; ; i++) {
		const ref = String(i < 40 ? randomInt(1000, 10_000) : randomInt(10_000, 100_000));
		if (!db.select({ id: cita.id }).from(cita).where(eq(cita.referencia, ref)).get()) return ref;
	}
}

/**
 * Pide un espacio libre desde la tienda. Una persona tiene a lo sumo una cita activa a la vez (solicitada, o
 * reservada que aún no termina): así nadie aparta toda la agenda. Se reconoce por su WhatsApp y por `previa`,
 * la clave (`pedido`) que su teléfono guardó al pedir la última vez (aunque escriba otro número). No es la
 * referencia: esa tiene 4 cifras y se adivina.
 * Idempotente: el mismo `pedido` (la clave del formulario) devuelve la cita que ya creó. Si dos personas piden
 * el mismo espacio a la vez, el índice único `cita_espacio_activa` deja entrar a una sola.
 */
export function pedirCita(db: Db, v: ValoresCita, ahora = new Date(), previa?: string) {
	descartarVencidas(db, ahora);
	const pedido = PEDIDO.test(v.pedido) ? v.pedido : null;
	const repetido = yaPedida(db, pedido);
	if (repetido) return repetir(repetido, v);
	const e: ErroresCita = {};
	const id = Number(v.espacio);
	if (!Number.isInteger(id) || id <= 0) e.espacio = 'Elija un día y una hora';
	if (!v.nombre) e.nombre = 'Escriba su nombre';
	else if (v.nombre.length > 60) e.nombre = 'Es muy largo (máximo 60 letras)';
	const whatsapp = normalizarWhatsapp(v.whatsapp);
	if (!whatsapp) e.whatsapp = 'Escriba su número de WhatsApp, por ejemplo 8888 7777';
	if (v.idea.length > 500) e.idea = 'Es muy largo (máximo 500 letras)';
	if (Object.keys(e).length) return { errores: e };

	const libre = espaciosLibres(db, ahora).find((s) => s.id === id);
	if (!libre)
		return { errores: { espacio: 'Ese espacio ya no está libre: elija otro' } as ErroresCita };
	const llave = previa && PEDIDO.test(previa) ? previa : null;
	const activas = db
		.select({
			referencia: cita.referencia,
			whatsapp: cita.whatsapp,
			estado: cita.estado,
			pedido: cita.pedido
		})
		.from(cita)
		.where(
			and(
				or(eq(cita.whatsapp, whatsapp!), llave ? eq(cita.pedido, llave) : undefined),
				activaDesde(ahora)
			)
		)
		.all();
	// La referencia y el estado solo se dicen al teléfono que la pidió: con el número de otra persona no se
	// averigua si tiene cita (RC-06)
	const suya = (c: { pedido: string | null }) => !!llave && c.pedido === llave;
	const otra = activas.find(suya) ?? activas[0];
	if (otra) {
		const ref = `C-${otra.referencia}`;
		const falta =
			otra.estado === 'solicitada'
				? 'falta confirmar el pago'
				: 'para otra más, escríbale al estudio por WhatsApp';
		const errores: ErroresCita = !suya(otra)
			? {
					whatsapp:
						'Ese número ya tiene una cita pendiente o reservada. Si es suyo, escríbale al estudio por WhatsApp'
				}
			: otra.whatsapp === whatsapp
				? {
						whatsapp: `Ya ${otra.estado === 'solicitada' ? 'pidió' : 'tiene'} la cita ${ref}: ${falta}`
					}
				: { espacio: `Desde este teléfono ya se pidió la cita ${ref}: ${falta}` };
		return { errores };
	}
	const valores = {
		referencia: nuevaReferencia(db),
		espacioId: libre.id,
		dia: libre.dia,
		inicio: libre.inicio,
		fin: libre.fin,
		adelanto: libre.adelanto,
		nombre: v.nombre,
		whatsapp: whatsapp!,
		idea: v.idea || null,
		estado: 'solicitada' as const,
		creada: utc(ahora),
		// Sin clave válida (un formulario armado a mano) se le da una: es la que guarda la cookie del teléfono
		pedido: pedido ?? randomUUID()
	};
	try {
		return { cita: db.insert(cita).values(valores).returning().get() };
	} catch (err) {
		// Otro pedido entró entre la revisión y aquí (p. ej. otro proceso durante un despliegue)
		const msg = String(err);
		if (msg.includes('cita.pedido')) return repetir(yaPedida(db, pedido)!, v);
		if (msg.includes('cita.espacio_id'))
			return { errores: { espacio: 'Ese espacio ya no está libre: elija otro' } as ErroresCita };
		throw err;
	}
}

/**
 * La cita activa que pidió este teléfono: su cookie guarda la clave al azar del pedido, no la referencia (que
 * se adivina). Al volver a la página se le muestra otra vez.
 */
export function citaDeEsteTelefono(db: Db, llave: string | undefined, ahora = new Date()) {
	if (!llave || !PEDIDO.test(llave)) return null;
	descartarVencidas(db, ahora);
	return (
		db
			.select()
			.from(cita)
			.where(and(eq(cita.pedido, llave), activaDesde(ahora)))
			.get() ?? null
	);
}

export function leerCitaPorId(db: Db, id: number, ahora = new Date()) {
	descartarVencidas(db, ahora);
	return db.select().from(cita).where(eq(cita.id, id)).get() ?? null;
}

/**
 * La dueña vio el pago: la cita queda reservada. También revive una descartada (pagó tarde) si su espacio
 * sigue abierto y libre, su hora no pasó y la persona no tiene otra cita activa (RC-06).
 */
export function confirmarCita(db: Db, id: number, ahora = new Date()) {
	const c = leerCitaPorId(db, id, ahora);
	if (!c) return { error: 'Esa cita no existe' };
	if (c.estado === 'reservada') return { ok: true as const };
	if (c.estado === 'cancelada') return { error: 'La cita está cancelada' };
	if (c.estado === 'descartada') {
		if (!c.espacioId) return { error: 'El espacio de esta cita ya se cerró' };
		const ocupado = db
			.select({ referencia: cita.referencia })
			.from(cita)
			.where(and(eq(cita.espacioId, c.espacioId), inArray(cita.estado, ACTIVAS)))
			.get();
		if (ocupado) return { error: `El espacio ya es de la cita C-${ocupado.referencia}` };
		if (`${c.dia} ${c.inicio}` <= ahoraCR(ahora)) return { error: 'La hora de esta cita ya pasó' };
		const otra = db
			.select({ referencia: cita.referencia })
			.from(cita)
			.where(and(eq(cita.whatsapp, c.whatsapp), inArray(cita.estado, ACTIVAS)))
			.get();
		if (otra) return { error: `Esta persona ya tiene la cita C-${otra.referencia}` };
	}
	db.update(cita)
		.set({ estado: 'reservada', confirmada: utc(ahora), cerrada: null })
		.where(eq(cita.id, id))
		.run();
	return { ok: true as const };
}

/**
 * Deshace "Confirmar pago" (se tocó por error): la reservada vuelve a solicitada con su plazo de siempre. Si
 * las 3 horas desde que se pidió ya pasaron, queda descartada, como si nunca se hubiera confirmado (y se puede
 * confirmar de todos modos si pagó).
 */
export function deshacerConfirmacion(db: Db, id: number, ahora = new Date()) {
	const c = leerCitaPorId(db, id, ahora);
	if (!c) return { error: 'Esa cita no existe' };
	if (c.estado !== 'reservada')
		return { error: 'Solo se deshace la confirmación de una reservada' };
	db.update(cita).set({ estado: 'solicitada', confirmada: null }).where(eq(cita.id, id)).run();
	descartarVencidas(db, ahora);
	return { ok: true as const };
}

/** Cancela una cita solicitada o reservada; su espacio queda libre para otra persona. */
export function cancelarCita(db: Db, id: number, ahora = new Date()) {
	const c = leerCitaPorId(db, id, ahora);
	if (!c) return { error: 'Esa cita no existe' };
	if (!ACTIVAS.includes(c.estado)) return { error: 'La cita ya no está activa' };
	db.update(cita)
		.set({ estado: 'cancelada', cerrada: utc(ahora) })
		.where(eq(cita.id, id))
		.run();
	return { ok: true as const };
}

/**
 * Pasa una cita activa a otro espacio libre (la persona cambió de día). Conserva el adelanto y el estado: una
 * reservada sigue reservada y una solicitada sigue con su plazo para pagar.
 */
export function moverCita(db: Db, id: number, espacioId: number, ahora = new Date()) {
	const c = leerCitaPorId(db, id, ahora);
	if (!c) return { error: 'Esa cita no existe' };
	if (!ACTIVAS.includes(c.estado))
		return { error: 'Solo se mueve una cita solicitada o reservada' };
	const libre = espaciosLibres(db, ahora).find((s) => s.id === espacioId);
	if (!libre) return { error: 'Elija un espacio libre' };
	try {
		db.update(cita)
			.set({ espacioId: libre.id, dia: libre.dia, inicio: libre.inicio, fin: libre.fin })
			.where(eq(cita.id, id))
			.run();
	} catch (err) {
		if (String(err).includes('cita.espacio_id')) return { error: 'Ese espacio ya no está libre' };
		throw err;
	}
	return { ok: true as const };
}

/**
 * La sesión ya pasó: la cita reservada queda hecha, con lo que se cobró en total (adelanto incluido). En una
 * hecha, corrige lo cobrado.
 */
export function marcarHecha(db: Db, id: number, cobrado: number | null, ahora = new Date()) {
	const c = leerCitaPorId(db, id, ahora);
	if (!c) return { error: 'Esa cita no existe' };
	if (c.estado !== 'reservada' && c.estado !== 'hecha')
		return { error: 'Solo se marca hecha una cita reservada' };
	if (`${c.dia} ${c.inicio}` > ahoraCR(ahora)) return { error: 'La cita todavía no empieza' };
	if (cobrado === null)
		return { errorCobrado: 'Escriba cuánto cobró en total, por ejemplo 60000 (o 0)' };
	db.update(cita)
		.set({ estado: 'hecha', cobrado, cerrada: c.cerrada ?? utc(ahora) })
		.where(eq(cita.id, id))
		.run();
	return { ok: true as const };
}

/** Las citas hechas de un mes ("2027-01") y lo cobrado en ellas. */
export function cobradoDelMes(db: Db, mes: string) {
	return db
		.select({
			citas: sql<number>`count(*)`,
			cobrado: sql<number>`coalesce(sum(${cita.cobrado}), 0)`
		})
		.from(cita)
		.where(and(eq(cita.estado, 'hecha'), like(cita.dia, `${mes}-%`)))
		.get()!;
}

/** Las que esperan el pago, la más vieja (la que vence antes) primero. */
export function porConfirmar(db: Db, ahora = new Date()) {
	descartarVencidas(db, ahora);
	return db
		.select()
		.from(cita)
		.where(eq(cita.estado, 'solicitada'))
		.orderBy(asc(cita.creada))
		.all();
}

/** Reservadas cuya sesión ya terminó y falta marcar como hechas (con lo cobrado), la más vieja primero. */
export function porMarcar(db: Db, ahora = new Date()) {
	return db
		.select()
		.from(cita)
		.where(
			and(eq(cita.estado, 'reservada'), sql`${cita.dia} || ' ' || ${cita.fin} <= ${ahoraCR(ahora)}`)
		)
		.orderBy(asc(cita.dia), asc(cita.inicio))
		.all();
}

/**
 * Todas las citas, de a 24 (?ver=N): primero las que vienen y después las pasadas. `q` busca por referencia
 * ("C-4827", "4827"), nombre (sin fijarse en tildes) o WhatsApp; `estado` filtra.
 */
export function buscarCitas(
	db: Db,
	filtro: { q?: string; estado?: EstadoCita | null; ver?: number },
	ahora = new Date()
) {
	descartarVencidas(db, ahora);
	const hoy = ahoraCR(ahora).slice(0, 10);
	const q = filtro.q?.trim() ?? '';
	const digitos = digitosDe(q);
	const donde = and(
		filtro.estado ? eq(cita.estado, filtro.estado) : undefined,
		q
			? or(
					digitos.length >= 4 ? eq(cita.referencia, digitos) : undefined,
					sql`normal(${cita.nombre}) LIKE ${`%${normal(q)}%`}`,
					digitos.length >= 4 ? like(cita.whatsapp, `%${digitos}%`) : undefined
				)
			: undefined
	);
	const total = db
		.select({ n: sql<number>`count(*)` })
		.from(cita)
		.where(donde)
		.get()!.n;
	const citas = db
		.select()
		.from(cita)
		.where(donde)
		// Primero las que vienen, de la más cercana; después las pasadas, de la más reciente
		.orderBy(
			sql`${cita.dia} < ${hoy}`,
			sql`CASE WHEN ${cita.dia} >= ${hoy} THEN ${cita.dia} || ${cita.inicio} END`,
			desc(cita.dia),
			desc(cita.inicio),
			desc(cita.id)
		)
		.limit(hasta(filtro.ver, total))
		.all();
	return { citas, total };
}

// ---------- Freno para la tienda ----------

const intentos = new Map<string, number[]>();
const VENTANA = 10 * 60_000;
export const INTENTOS_MAX = 10;

const recientes = (ip: string, ahora: number) =>
	(intentos.get(ip) ?? []).filter((t) => ahora - t < VENTANA);

/**
 * Si esta IP ya pidió INTENTOS_MAX citas en 10 minutos (freno contra robots). Solo cuentan las citas creadas
 * (`anotarPedido`): los errores de tecleo no, porque muchas personas comparten la IP de su compañía de celular.
 */
export const demasiadosPedidos = (ip: string, ahora = Date.now()) =>
	recientes(ip, ahora).length >= INTENTOS_MAX;

export function anotarPedido(ip: string, ahora = Date.now()) {
	// shortcut: vive en la memoria del proceso y se borra entera si crece; basta para un solo servidor
	if (intentos.size > 5000) intentos.clear();
	intentos.set(ip, [...recientes(ip, ahora), ahora]);
}
