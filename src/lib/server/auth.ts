// Entrada al panel (RA-01, RA-02): contraseña con scrypt, sesiones de 30 días y límite de intentos.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { and, eq, gt, lte, ne, or } from 'drizzle-orm';
import type { Db } from './db/conexion.ts';
import { ajuste, intentoLogin, sesion } from './db/schema.ts';

export const DURACION_SESION = 30 * 24 * 60 * 60; // segundos
export const MAX_INTENTOS = 5;
export const VENTANA_INTENTOS = 15 * 60; // segundos

const ahoraS = () => Math.floor(Date.now() / 1000);
const N = 16384;

/** "scrypt$N$sal$hash", en base64url. */
export function hashContrasena(contrasena: string): string {
	const sal = randomBytes(16);
	const hash = scryptSync(contrasena, sal, 64, { N });
	return ['scrypt', N, sal.toString('base64url'), hash.toString('base64url')].join('$');
}

export function verificarContrasena(contrasena: string, guardado: string): boolean {
	const [algo, n, sal, hash] = guardado.split('$');
	if (algo !== 'scrypt' || !sal || !hash) return false;
	const esperado = Buffer.from(hash, 'base64url');
	const calculado = scryptSync(contrasena, Buffer.from(sal, 'base64url'), esperado.length, {
		N: Number(n)
	});
	return timingSafeEqual(calculado, esperado);
}

/** Si todavía no hay contraseña guardada, usa la de ADMIN_PASSWORD (solo la primera vez). */
export function contrasenaInicial(db: Db, inicial: string | undefined): boolean {
	const hay = db.select().from(ajuste).where(eq(ajuste.clave, 'admin_hash')).get();
	if (hay || !inicial) return false;
	db.insert(ajuste)
		.values({ clave: 'admin_hash', valor: hashContrasena(inicial) })
		.run();
	return true;
}

/** Los fallos de esa IP dentro de la ventana, del más viejo al más nuevo. */
const fallosRecientes = (db: Db, ip: string, ahora: number) =>
	db
		.select({ momento: intentoLogin.momento })
		.from(intentoLogin)
		.where(and(eq(intentoLogin.ip, ip), gt(intentoLogin.momento, ahora - VENTANA_INTENTOS)))
		.orderBy(intentoLogin.momento)
		.all();

/** Segundos que faltan para poder intentar de nuevo desde esa IP; 0 si puede intentar. */
export function esperaPorIntentos(db: Db, ip: string, ahora = ahoraS()): number {
	const fallos = fallosRecientes(db, ip, ahora);
	if (fallos.length < MAX_INTENTOS) return 0;
	// Se libera cuando el más viejo de los últimos 5 sale de la ventana
	return fallos[fallos.length - MAX_INTENTOS].momento + VENTANA_INTENTOS - ahora;
}

export type ResultadoEntrada =
	| { ok: true; token: string }
	| { ok: false; motivo: 'bloqueado'; espera: number }
	| { ok: false; motivo: 'incorrecta'; quedan: number }
	| { ok: false; motivo: 'sin-contrasena' };

/** Revisa el límite y la contraseña, y abre la sesión. Devuelve el token para la cookie. */
export function entrar(db: Db, contrasena: string, ip: string, ahora = ahoraS()): ResultadoEntrada {
	const espera = esperaPorIntentos(db, ip, ahora);
	if (espera > 0) return { ok: false, motivo: 'bloqueado', espera };

	const guardado = db.select().from(ajuste).where(eq(ajuste.clave, 'admin_hash')).get();
	if (!guardado) return { ok: false, motivo: 'sin-contrasena' };

	if (!verificarContrasena(contrasena, guardado.valor)) {
		db.insert(intentoLogin).values({ ip, momento: ahora }).run();
		// Con la misma cuenta que el bloqueo: al llegar a 0, el próximo intento ya espera
		const quedan = MAX_INTENTOS - fallosRecientes(db, ip, ahora).length;
		return { ok: false, motivo: 'incorrecta', quedan: Math.max(quedan, 0) };
	}

	// Limpia los fallos de esta IP, los vencidos de todas y las sesiones vencidas
	db.delete(intentoLogin)
		.where(or(eq(intentoLogin.ip, ip), lte(intentoLogin.momento, ahora - VENTANA_INTENTOS)))
		.run();
	db.delete(sesion).where(lte(sesion.expira, ahora)).run();

	const token = randomBytes(32).toString('base64url');
	db.insert(sesion)
		.values({ id: hashToken(token), expira: ahora + DURACION_SESION })
		.run();
	return { ok: true, token };
}

/** ¿El token de la cookie es una sesión vigente? */
export function sesionValida(db: Db, token: string | undefined, ahora = ahoraS()): boolean {
	if (!token) return false;
	const s = db
		.select()
		.from(sesion)
		.where(and(eq(sesion.id, hashToken(token)), gt(sesion.expira, ahora)))
		.get();
	return !!s;
}

export function salir(db: Db, token: string | undefined) {
	if (token)
		db.delete(sesion)
			.where(eq(sesion.id, hashToken(token)))
			.run();
}

export const CONTRASENA_MIN = 10;

export type ErroresContrasena = Partial<Record<'actual' | 'nueva' | 'repetir', string>>;
export type ResultadoCambio =
	| { ok: true; cerradas: number; bloqueado?: undefined; errores?: undefined }
	| { ok: false; bloqueado: number; errores?: undefined }
	| { ok: false; errores: ErroresContrasena; bloqueado?: undefined };

/**
 * Cambia la contraseña (RA-09): pide la actual y cierra todas las demás sesiones, por si alguien
 * más tenía una abierta. Un error en la actual cuenta como intento fallido, igual que en la entrada.
 */
export function cambiarContrasena(
	db: Db,
	d: { actual: string; nueva: string; repetir: string },
	token: string | undefined,
	ip: string,
	ahora = ahoraS()
): ResultadoCambio {
	const espera = esperaPorIntentos(db, ip, ahora);
	if (espera > 0) return { ok: false, bloqueado: espera };
	const errores: ErroresContrasena = {};
	if (!d.actual) errores.actual = 'Escriba la contraseña actual';
	if (d.nueva.length < CONTRASENA_MIN) errores.nueva = `Al menos ${CONTRASENA_MIN} caracteres`;
	else if (d.nueva.length > 200) errores.nueva = 'Máximo 200 caracteres';
	else if (d.nueva !== d.repetir) errores.repetir = 'No coincide con la nueva';
	if (Object.keys(errores).length) return { ok: false, errores };

	const guardado = db.select().from(ajuste).where(eq(ajuste.clave, 'admin_hash')).get();
	if (!guardado || !verificarContrasena(d.actual, guardado.valor)) {
		db.insert(intentoLogin).values({ ip, momento: ahora }).run();
		return { ok: false, errores: { actual: 'La contraseña actual no es correcta' } };
	}
	const actualId = token ? hashToken(token) : '';
	const cerradas = db.transaction((tx) => {
		tx.update(ajuste)
			.set({ valor: hashContrasena(d.nueva) })
			.where(eq(ajuste.clave, 'admin_hash'))
			.run();
		return tx.delete(sesion).where(ne(sesion.id, actualId)).run().changes;
	});
	return { ok: true, cerradas };
}

// En la base solo queda el hash: quien lea la base no puede usar las sesiones
function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}
