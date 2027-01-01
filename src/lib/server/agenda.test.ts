import { describe, expect, it } from 'vitest';
import {
	abrirEspacio,
	buscarCitas,
	cancelarCita,
	cerrarEspacio,
	cobradoDelMes,
	marcarHecha,
	porMarcar,
	moverCita,
	confirmarCita,
	deshacerConfirmacion,
	anotarPedido,
	demasiadosPedidos,
	INTENTOS_MAX,
	espaciosDelMes,
	espaciosLibres,
	citaDeEsteTelefono,
	leerCitaPorId,
	nuevoPedido,
	pedirCita,
	porConfirmar,
	ultimoAdelanto
} from './agenda';
import { abrir } from './db/conexion';

// Lunes 4 de enero de 2027, 9:00 a. m. en Costa Rica (UTC-6)
const AHORA = new Date('2027-01-04T15:00:00Z');
const mas = (horas: number) => new Date(AHORA.getTime() + horas * 3600_000);
const espacio = (dia = '2027-01-05', inicio = '14:00', fin = '16:00', adelanto = '20000') => ({
	dia,
	inicio,
	fin,
	adelanto
});
const persona = (id: number, whatsapp = '8888 7777') => ({
	espacio: String(id),
	nombre: 'Ana',
	whatsapp,
	idea: 'Una rosa en el brazo',
	pedido: ''
});
function conEspacio() {
	const db = abrir(':memory:');
	const r = abrirEspacio(db, espacio(), AHORA);
	if (!('espacio' in r) || !r.espacio) throw new Error('no abrió');
	return { db, id: r.espacio.id };
}
function pedida() {
	const { db, id } = conEspacio();
	const r = pedirCita(db, persona(id), AHORA);
	if (!('cita' in r) || !r.cita) throw new Error('no pidió');
	return { db, id, cita: r.cita };
}

describe('espacios', () => {
	it('abre uno con el adelanto que ella pone y lo recuerda para el siguiente', () => {
		const db = abrir(':memory:');
		expect(ultimoAdelanto(db)).toBeNull();
		abrirEspacio(db, espacio('2027-01-05', '09:00', '11:00', '₡15.000'), AHORA);
		expect(ultimoAdelanto(db)).toBe(15000);
		expect(espaciosLibres(db, AHORA)).toHaveLength(1);
	});

	it('rechaza horas al revés, el pasado, montos raros y los que chocan', () => {
		const db = abrir(':memory:');
		expect(abrirEspacio(db, espacio('2027-01-05', '16:00', '14:00'), AHORA)).toEqual({
			errores: { fin: 'Tiene que terminar después de empezar' }
		});
		expect(abrirEspacio(db, espacio('2027-01-04', '08:00', '10:00'), AHORA)).toEqual({
			errores: { dia: 'Ese día y hora ya pasaron' }
		});
		expect(abrirEspacio(db, espacio('2027-02-31'), AHORA)).toEqual({
			errores: { dia: 'Elija el día' }
		});
		expect(
			abrirEspacio(db, espacio(undefined, undefined, undefined, 'mucho'), AHORA)
		).toHaveProperty('errores.adelanto');
		abrirEspacio(db, espacio(), AHORA);
		expect(abrirEspacio(db, espacio('2027-01-05', '15:00', '17:00'), AHORA)).toEqual({
			errores: { inicio: 'Choca con el espacio de 2:00 p. m. a 4:00 p. m.' }
		});
		// Pegado al otro sí se puede
		expect(abrirEspacio(db, espacio('2027-01-05', '16:00', '18:00'), AHORA)).toHaveProperty(
			'espacio'
		);
	});

	it('el calendario del mes trae cada espacio con su cita activa', () => {
		const { db, id, cita } = pedida();
		abrirEspacio(db, espacio('2027-01-20', '10:00', '12:00'), AHORA);
		const mes = espaciosDelMes(db, '2027-01', AHORA);
		expect(mes.map((e) => [e.id === id, e.estado, e.referencia])).toEqual([
			[true, 'solicitada', cita.referencia],
			[false, null, null]
		]);
		expect(espaciosDelMes(db, '2027-02', AHORA)).toEqual([]);
	});

	it('no se cierra con una cita activa; sí después de cancelarla, y la cita guarda día y hora', () => {
		const { db, id, cita } = pedida();
		expect(cerrarEspacio(db, id, AHORA)).toEqual({
			error: `Tiene la cita C-${cita.referencia}: cancélela primero`
		});
		cancelarCita(db, cita.id, AHORA);
		expect(cerrarEspacio(db, id, AHORA)).toEqual({ ok: true });
		expect(leerCitaPorId(db, cita.id, AHORA)).toMatchObject({
			espacioId: null,
			dia: '2027-01-05',
			inicio: '14:00',
			estado: 'cancelada'
		});
	});
});

describe('pedir una cita', () => {
	it('queda solicitada con una referencia corta y aparta el espacio', () => {
		const { db, cita } = pedida();
		expect(cita).toMatchObject({
			estado: 'solicitada',
			whatsapp: '50688887777',
			adelanto: 20000,
			dia: '2027-01-05'
		});
		expect(cita.referencia).toMatch(/^\d{4}$/);
		expect(espaciosLibres(db, AHORA)).toEqual([]);
		expect(porConfirmar(db, AHORA).map((c) => c.id)).toEqual([cita.id]);
	});

	it('valida los datos y no deja pedir un espacio ocupado ni dos a la vez', () => {
		const { db, id } = pedida();
		expect(
			pedirCita(db, { espacio: 'x', nombre: '', whatsapp: '12', idea: '', pedido: '' }, AHORA)
		).toEqual({
			errores: {
				espacio: 'Elija un día y una hora',
				nombre: 'Escriba su nombre',
				whatsapp: 'Escriba su número de WhatsApp, por ejemplo 8888 7777'
			}
		});
		expect(pedirCita(db, persona(id, '7777 6666'), AHORA)).toEqual({
			errores: { espacio: 'Ese espacio ya no está libre: elija otro' }
		});
		const otro = abrirEspacio(db, espacio('2027-01-06'), AHORA);
		if (!('espacio' in otro) || !otro.espacio) throw new Error('no abrió');
		expect(pedirCita(db, persona(otro.espacio.id), AHORA)).toHaveProperty('errores.whatsapp');
		expect(pedirCita(db, persona(otro.espacio.id, '7777 6666'), AHORA)).toHaveProperty('cita');
	});

	it('una reservada que aún no pasó también cuenta; la referencia solo se le dice al teléfono que la pidió', () => {
		const { db, cita } = pedida();
		const otro = abrirEspacio(db, espacio('2027-01-08'), AHORA);
		if (!('espacio' in otro) || !otro.espacio) throw new Error('no abrió');
		const ref = cita.referencia;
		// La cookie del teléfono guarda la clave del pedido, no la referencia
		const llave = cita.pedido!;
		// Con el número de otra persona no se averigua su cita
		const ajeno = {
			errores: {
				whatsapp:
					'Ese número ya tiene una cita pendiente o reservada. Si es suyo, escríbale al estudio por WhatsApp'
			}
		};
		expect(pedirCita(db, persona(otro.espacio.id), AHORA)).toEqual(ajeno);
		expect(pedirCita(db, persona(otro.espacio.id), AHORA, llave)).toEqual({
			errores: { whatsapp: `Ya pidió la cita C-${ref}: falta confirmar el pago` }
		});
		expect(pedirCita(db, persona(otro.espacio.id, '7777 6666'), AHORA, llave)).toEqual({
			errores: {
				espacio: `Desde este teléfono ya se pidió la cita C-${ref}: falta confirmar el pago`
			}
		});
		confirmarCita(db, cita.id, AHORA);
		const otraVez = 'para otra más, escríbale al estudio por WhatsApp';
		expect(pedirCita(db, persona(otro.espacio.id), AHORA)).toEqual(ajeno);
		expect(pedirCita(db, persona(otro.espacio.id), AHORA, llave)).toEqual({
			errores: { whatsapp: `Ya tiene la cita C-${ref}: ${otraVez}` }
		});
		expect(pedirCita(db, persona(otro.espacio.id, '7777 6666'), AHORA, llave)).toEqual({
			errores: { espacio: `Desde este teléfono ya se pidió la cita C-${ref}: ${otraVez}` }
		});
		expect(citaDeEsteTelefono(db, llave, AHORA)?.id).toBe(cita.id);
		// Adivinar la referencia (4 cifras) no muestra la cita de nadie
		expect(citaDeEsteTelefono(db, ref, AHORA)).toBeNull();
		expect(citaDeEsteTelefono(db, nuevoPedido(), AHORA)).toBeNull();
		expect(pedirCita(db, persona(otro.espacio.id, '7777 6666'), AHORA, ref)).toHaveProperty('cita');
		// Pasado el día de la cita (miércoles 6), ya puede pedir otra y su teléfono no la ve como activa
		expect(citaDeEsteTelefono(db, llave, mas(48))).toBeNull();
		expect(pedirCita(db, persona(otro.espacio.id), mas(48), llave)).toHaveProperty('cita');
	});

	it('el mismo pedido dos veces es la misma cita (doble toque o reenviar al recargar)', () => {
		const { db, id } = conEspacio();
		const pedido = nuevoPedido();
		const primera = pedirCita(db, { ...persona(id), pedido }, AHORA, undefined);
		const otraVez = pedirCita(db, { ...persona(id), pedido }, AHORA, undefined);
		expect(otraVez).toEqual(primera);
		expect(buscarCitas(db, {}, AHORA).total).toBe(1);
		// Una clave que no tiene forma de clave no cuenta
		expect(pedirCita(db, { ...persona(id), pedido: 'x' }, AHORA)).toHaveProperty('errores.espacio');
	});

	it('un formulario viejo no muestra una cita que ya no está activa ni la de otro espacio', () => {
		const { db, id } = conEspacio();
		const otro = abrirEspacio(db, espacio('2027-01-08'), AHORA);
		if (!('espacio' in otro) || !otro.espacio) throw new Error('no abrió');
		const pedido = nuevoPedido();
		const r = pedirCita(db, { ...persona(id), pedido }, AHORA);
		if (!('cita' in r) || !r.cita) throw new Error('no pidió');
		const usado = {
			errores: { espacio: 'Este formulario ya se usó: elija de nuevo el día y la hora' }
		};
		// Atrás en el navegador y otro espacio con el mismo formulario
		expect(pedirCita(db, { ...persona(otro.espacio.id, '7777 6666'), pedido }, AHORA)).toEqual(
			usado
		);
		// Recargar la página de éxito cuando la cita ya se descartó
		expect(pedirCita(db, { ...persona(id), pedido }, mas(4))).toEqual(usado);
	});

	it('si dos personas piden el mismo espacio a la vez, entra una sola', () => {
		const { db, id } = conEspacio();
		// La otra persona entra justo entre la revisión y el guardado
		db.$client
			.exec(`CREATE TEMP TRIGGER a_la_vez BEFORE INSERT ON cita WHEN NEW.nombre = 'Beto' BEGIN
			INSERT INTO cita (referencia, espacio_id, dia, inicio, fin, adelanto, nombre, whatsapp, estado)
			VALUES ('1111', NEW.espacio_id, NEW.dia, NEW.inicio, NEW.fin, NEW.adelanto, 'Ana', '50688887777', 'solicitada');
		END`);
		expect(pedirCita(db, { ...persona(id, '7777 6666'), nombre: 'Beto' }, AHORA)).toEqual({
			errores: { espacio: 'Ese espacio ya no está libre: elija otro' }
		});
		// Beto no quedó guardado (lo que metió el disparador de prueba se deshace con su mismo INSERT)
		expect(buscarCitas(db, {}, AHORA).total).toBe(0);
	});

	it('un espacio que ya empezó no se ofrece', () => {
		const { db } = conEspacio();
		// Martes 5, 2:30 p. m.
		expect(espaciosLibres(db, new Date('2027-01-05T20:30:00Z'))).toEqual([]);
	});
});

describe('confirmar, descartar y cancelar', () => {
	it('sin confirmar en 3 horas se descarta sola y el espacio vuelve a estar libre', () => {
		const { db, cita } = pedida();
		expect(espaciosLibres(db, mas(2.9))).toEqual([]);
		expect(espaciosLibres(db, mas(3.1))).toHaveLength(1);
		expect(leerCitaPorId(db, cita.id, mas(3.1))?.estado).toBe('descartada');
		expect(porConfirmar(db, mas(3.1))).toEqual([]);
	});

	it('confirmar la deja reservada y ya no se descarta', () => {
		const { db, cita } = pedida();
		expect(confirmarCita(db, cita.id, mas(1))).toEqual({ ok: true });
		expect(leerCitaPorId(db, cita.id, mas(10))?.estado).toBe('reservada');
		expect(espaciosLibres(db, mas(10))).toEqual([]);
	});

	it('no se revive una descartada si su hora pasó o la persona ya tiene otra cita', () => {
		const { db, cita } = pedida();
		const otro = abrirEspacio(db, espacio('2027-01-08'), AHORA);
		if (!('espacio' in otro) || !otro.espacio) throw new Error('no abrió');
		const nueva = pedirCita(db, persona(otro.espacio.id), mas(4));
		if (!('cita' in nueva) || !nueva.cita) throw new Error('no pidió');
		expect(confirmarCita(db, cita.id, mas(4))).toEqual({
			error: `Esta persona ya tiene la cita C-${nueva.cita.referencia}`
		});
		cancelarCita(db, nueva.cita.id, mas(4));
		// Martes 5, 2:30 p. m.: la cita de las 2:00 ya empezó
		expect(confirmarCita(db, cita.id, new Date('2027-01-05T20:30:00Z'))).toEqual({
			error: 'La hora de esta cita ya pasó'
		});
	});

	it('una descartada se revive si pagó tarde y el espacio sigue libre; si no, no', () => {
		const { db, cita } = pedida();
		expect(confirmarCita(db, cita.id, mas(4))).toEqual({ ok: true });
		expect(leerCitaPorId(db, cita.id, mas(4))?.estado).toBe('reservada');

		const otra = pedida();
		const tarde = mas(4);
		const nueva = pedirCita(otra.db, persona(otra.id, '7777 6666'), tarde);
		expect(nueva).toHaveProperty('cita');
		const ref = 'cita' in nueva && nueva.cita ? nueva.cita.referencia : '';
		expect(confirmarCita(otra.db, otra.cita.id, tarde)).toEqual({
			error: `El espacio ya es de la cita C-${ref}`
		});
	});

	it('cancelar libera el espacio; una cancelada no se confirma', () => {
		const { db, cita } = pedida();
		confirmarCita(db, cita.id, AHORA);
		expect(cancelarCita(db, cita.id, AHORA)).toEqual({ ok: true });
		expect(espaciosLibres(db, AHORA)).toHaveLength(1);
		expect(cancelarCita(db, cita.id, AHORA)).toEqual({ error: 'La cita ya no está activa' });
		expect(confirmarCita(db, cita.id, AHORA)).toEqual({ error: 'La cita está cancelada' });
		expect(confirmarCita(db, 999, AHORA)).toEqual({ error: 'Esa cita no existe' });
	});
});

describe('deshacer la confirmación (D-107)', () => {
	it('la reservada vuelve a solicitada; si ya pasaron las 3 horas, queda descartada', () => {
		const { db, cita } = pedida();
		expect(deshacerConfirmacion(db, cita.id, mas(1))).toEqual({
			error: 'Solo se deshace la confirmación de una reservada'
		});
		confirmarCita(db, cita.id, mas(1));
		expect(deshacerConfirmacion(db, cita.id, mas(1))).toEqual({ ok: true });
		expect(leerCitaPorId(db, cita.id, mas(1))).toMatchObject({
			estado: 'solicitada',
			confirmada: null
		});
		confirmarCita(db, cita.id, mas(1));
		deshacerConfirmacion(db, cita.id, mas(4));
		expect(leerCitaPorId(db, cita.id, mas(4))?.estado).toBe('descartada');
	});
});

describe('mover y marcar hecha (D-107)', () => {
	it('mueve una cita activa a otro espacio libre; el de antes queda libre y el adelanto no cambia', () => {
		const { db, id, cita } = pedida();
		const otro = abrirEspacio(db, espacio('2027-01-08', '10:00', '12:00', '50000'), AHORA);
		if (!('espacio' in otro) || !otro.espacio) throw new Error('no abrió');
		expect(moverCita(db, cita.id, id, AHORA)).toEqual({ error: 'Elija un espacio libre' });
		expect(moverCita(db, cita.id, otro.espacio.id, AHORA)).toEqual({ ok: true });
		const movida = leerCitaPorId(db, cita.id, AHORA)!;
		expect(movida).toMatchObject({
			espacioId: otro.espacio.id,
			dia: '2027-01-08',
			inicio: '10:00',
			fin: '12:00',
			adelanto: 20000,
			estado: 'solicitada'
		});
		expect(espaciosLibres(db, AHORA).map((s) => s.id)).toEqual([id]);
		cancelarCita(db, cita.id, AHORA);
		expect(moverCita(db, cita.id, id, AHORA)).toEqual({
			error: 'Solo se mueve una cita solicitada o reservada'
		});
	});

	it('se marca hecha una reservada cuando empezó, con lo cobrado; el mes suma lo cobrado', () => {
		const { db, cita } = pedida();
		// Todavía no está reservada
		expect(marcarHecha(db, cita.id, 60000, mas(1))).toEqual({
			error: 'Solo se marca hecha una cita reservada'
		});
		confirmarCita(db, cita.id, mas(1));
		// La cita es el martes 5 a las 2:00 p. m. (20:00 UTC)
		expect(marcarHecha(db, cita.id, 60000, mas(1))).toEqual({
			error: 'La cita todavía no empieza'
		});
		const despues = new Date('2027-01-05T22:00:00Z');
		expect(marcarHecha(db, cita.id, null, despues)).toHaveProperty('errorCobrado');
		expect(marcarHecha(db, cita.id, 60000, despues)).toEqual({ ok: true });
		expect(leerCitaPorId(db, cita.id, despues)).toMatchObject({ estado: 'hecha', cobrado: 60000 });
		// Se corrige lo cobrado
		expect(marcarHecha(db, cita.id, 65000, despues)).toEqual({ ok: true });
		expect(cobradoDelMes(db, '2027-01')).toEqual({ citas: 1, cobrado: 65000 });
		expect(cobradoDelMes(db, '2027-02')).toEqual({ citas: 0, cobrado: 0 });
		// El calendario la sigue mostrando en su espacio, y ya no cuenta como activa para la persona
		expect(espaciosDelMes(db, '2027-01', despues)[0]).toMatchObject({ estado: 'hecha' });
		expect(citaDeEsteTelefono(db, cita.pedido!, despues)).toBeNull();
	});

	it('terminada la sesión, la reservada pasa a "por marcar" y la persona ya puede pedir otra ese mismo día', () => {
		const { db, cita } = pedida();
		confirmarCita(db, cita.id, mas(1));
		// La sesión es el martes 5 de 2:00 a 4:00 p. m. (20:00 a 22:00 UTC)
		const durante = new Date('2027-01-05T21:00:00Z');
		expect(porMarcar(db, durante)).toEqual([]);
		expect(citaDeEsteTelefono(db, cita.pedido!, durante)?.id).toBe(cita.id);
		const alTerminar = new Date('2027-01-05T22:30:00Z');
		expect(porMarcar(db, alTerminar).map((c) => c.id)).toEqual([cita.id]);
		expect(citaDeEsteTelefono(db, cita.pedido!, alTerminar)).toBeNull();
		marcarHecha(db, cita.id, 60000, alTerminar);
		expect(porMarcar(db, alTerminar)).toEqual([]);
	});
});

describe('buscar citas', () => {
	it('por referencia con o sin C-, por nombre o por WhatsApp, y por estado', () => {
		const { db, cita } = pedida();
		for (const q of [`C-${cita.referencia}`, cita.referencia, 'ana', '8888 7777'])
			expect(
				buscarCitas(db, { q }, AHORA).citas.map((c) => c.id),
				q
			).toEqual([cita.id]);
		expect(buscarCitas(db, { q: 'Beto' }, AHORA)).toEqual({ citas: [], total: 0 });
		expect(buscarCitas(db, { estado: 'reservada' }, AHORA).total).toBe(0);
		expect(buscarCitas(db, { estado: 'solicitada' }, AHORA).total).toBe(1);
	});

	it('el nombre sin fijarse en tildes, y primero las que vienen (la más cercana), después las pasadas', () => {
		const db = abrir(':memory:');
		const cita = (referencia: string, dia: string, nombre: string) =>
			db.$client
				.prepare(
					`INSERT INTO cita (referencia, dia, inicio, fin, adelanto, nombre, whatsapp, estado)
					VALUES (?, ?, '10:00', '11:00', 0, ?, '50688887777', 'cancelada')`
				)
				.run(referencia, dia, nombre);
		cita('1001', '2027-01-02', 'Sofía');
		cita('1002', '2027-01-20', 'Ana');
		cita('1003', '2027-01-06', 'Ana');
		cita('1004', '2026-12-20', 'Ana');
		expect(buscarCitas(db, { q: 'sofia' }, AHORA).total).toBe(1);
		expect(buscarCitas(db, { q: 'SOFÍA' }, AHORA).total).toBe(1);
		// Hoy es lunes 4 de enero
		expect(buscarCitas(db, {}, AHORA).citas.map((c) => c.referencia)).toEqual([
			'1003',
			'1002',
			'1001',
			'1004'
		]);
	});
});

describe('freno de pedidos', () => {
	it('deja INTENTOS_MAX por IP cada 10 minutos', () => {
		const t = 1_000_000;
		// Preguntar no cuenta (los errores de tecleo no frenan a nadie); solo las citas creadas
		expect(demasiadosPedidos('1.1.1.1', t)).toBe(false);
		for (let i = 0; i < INTENTOS_MAX; i++) {
			expect(demasiadosPedidos('1.1.1.1', t)).toBe(false);
			anotarPedido('1.1.1.1', t);
		}
		expect(demasiadosPedidos('1.1.1.1', t)).toBe(true);
		expect(demasiadosPedidos('2.2.2.2', t)).toBe(false);
		expect(demasiadosPedidos('1.1.1.1', t + 10 * 60_000 + 1)).toBe(false);
	});
});
