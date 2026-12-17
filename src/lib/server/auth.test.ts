import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import {
	cambiarContrasena,
	contrasenaInicial,
	DURACION_SESION,
	entrar,
	esperaPorIntentos,
	hashContrasena,
	salir,
	sesionValida,
	VENTANA_INTENTOS,
	verificarContrasena
} from './auth';
import { abrir } from './db/conexion';
import { ajuste, sesion } from './db/schema';

const T = 1_800_000_000; // un momento fijo para que las pruebas no dependan del reloj

function conClave(clave = 'clave-de-prueba') {
	const db = abrir(':memory:');
	contrasenaInicial(db, clave);
	return db;
}

describe('contraseña', () => {
	it('verifica la correcta y rechaza otras', () => {
		const h = hashContrasena('secreto largo');
		expect(h.startsWith('scrypt$16384$')).toBe(true);
		expect(verificarContrasena('secreto largo', h)).toBe(true);
		expect(verificarContrasena('secreto largO', h)).toBe(false);
		expect(verificarContrasena('', h)).toBe(false);
		expect(verificarContrasena('secreto largo', 'basura')).toBe(false);
	});

	it('el mismo texto da hashes distintos (sal aleatoria)', () => {
		expect(hashContrasena('a')).not.toBe(hashContrasena('a'));
	});

	it('ADMIN_PASSWORD solo se usa si no hay contraseña guardada', () => {
		const db = abrir(':memory:');
		expect(contrasenaInicial(db, undefined)).toBe(false);
		expect(contrasenaInicial(db, 'primera')).toBe(true);
		expect(contrasenaInicial(db, 'otra')).toBe(false);
		const { valor } = db.select().from(ajuste).where(eq(ajuste.clave, 'admin_hash')).get()!;
		expect(verificarContrasena('primera', valor)).toBe(true);
		expect(valor).not.toContain('primera');
	});
});

describe('sesión', () => {
	it('entrar abre una sesión de 30 días guardada como hash', () => {
		const db = conClave();
		const r = entrar(db, 'clave-de-prueba', '1.1.1.1', T);
		if (!r.ok) throw new Error('no entró');
		expect(sesionValida(db, r.token, T + 1)).toBe(true);
		expect(sesionValida(db, r.token, T + DURACION_SESION - 1)).toBe(true);
		expect(sesionValida(db, r.token, T + DURACION_SESION)).toBe(false);
		const [guardada] = db.select().from(sesion).all();
		expect(guardada.id).not.toBe(r.token);
	});

	it('rechaza tokens inventados o vacíos', () => {
		const db = conClave();
		expect(sesionValida(db, undefined, T)).toBe(false);
		expect(sesionValida(db, '', T)).toBe(false);
		expect(sesionValida(db, 'inventado', T)).toBe(false);
	});

	it('salir cierra esa sesión', () => {
		const db = conClave();
		const r = entrar(db, 'clave-de-prueba', '1.1.1.1', T);
		if (!r.ok) throw new Error('no entró');
		salir(db, r.token);
		expect(sesionValida(db, r.token, T + 1)).toBe(false);
	});

	it('sin contraseña configurada no deja entrar', () => {
		const db = abrir(':memory:');
		expect(entrar(db, 'lo-que-sea', '1.1.1.1', T)).toEqual({
			ok: false,
			motivo: 'sin-contrasena'
		});
	});
});

describe('límite de intentos', () => {
	it('bloquea la IP después de 5 fallos durante 15 minutos', () => {
		const db = conClave();
		// Cada fallo dice cuántos quedan: 4, 3, 2, 1, 0
		for (let i = 0; i < 5; i++) {
			expect(entrar(db, 'mal', '2.2.2.2', T + i)).toEqual({
				ok: false,
				motivo: 'incorrecta',
				quedan: 4 - i
			});
		}
		// Ni la contraseña correcta entra mientras está bloqueada
		expect(entrar(db, 'clave-de-prueba', '2.2.2.2', T + 10)).toEqual({
			ok: false,
			motivo: 'bloqueado',
			espera: VENTANA_INTENTOS - 10
		});
		// Otra IP no está afectada
		expect(entrar(db, 'clave-de-prueba', '3.3.3.3', T + 10).ok).toBe(true);
		// Pasados 15 minutos desde el primer fallo, puede intentar de nuevo
		expect(esperaPorIntentos(db, '2.2.2.2', T + VENTANA_INTENTOS)).toBe(0);
		expect(entrar(db, 'clave-de-prueba', '2.2.2.2', T + VENTANA_INTENTOS).ok).toBe(true);
	});

	it('entrar bien borra los fallos de esa IP', () => {
		const db = conClave();
		for (let i = 0; i < 4; i++) entrar(db, 'mal', '4.4.4.4', T);
		// Un acierto no dice cuántos quedan
		expect(entrar(db, 'clave-de-prueba', '4.4.4.4', T)).not.toHaveProperty('quedan');
		// Los fallos de antes del acierto ya no cuentan
		expect(entrar(db, 'mal', '4.4.4.4', T + 1)).toMatchObject({ quedan: 4 });
		for (let i = 0; i < 3; i++) entrar(db, 'mal', '4.4.4.4', T + 1);
		expect(esperaPorIntentos(db, '4.4.4.4', T + 1)).toBe(0);
	});

	it('los fallos al cambiar la contraseña se descuentan de los que quedan', () => {
		const db = conClave();
		const mala = { actual: 'mala', nueva: 'otra-clave-larga', repetir: 'otra-clave-larga' };
		cambiarContrasena(db, mala, 't', '5.5.5.5', T);
		expect(entrar(db, 'mal', '5.5.5.5', T)).toMatchObject({ quedan: 3 });
	});
});

describe('cambiar contraseña', () => {
	const d = (actual: string, nueva = 'otra-clave-larga', repetir = nueva) => ({
		actual,
		nueva,
		repetir
	});

	it('pide la actual, cambia la contraseña y cierra las otras sesiones', () => {
		const db = conClave();
		const a = entrar(db, 'clave-de-prueba', '1.1.1.1', T);
		const b = entrar(db, 'clave-de-prueba', '2.2.2.2', T);
		if (!a.ok || !b.ok) throw new Error('no entró');
		const r = cambiarContrasena(db, d('clave-de-prueba'), a.token, '1.1.1.1', T);
		expect(r).toEqual({ ok: true, cerradas: 1 });
		expect(sesionValida(db, a.token, T)).toBe(true);
		expect(sesionValida(db, b.token, T)).toBe(false);
		expect(entrar(db, 'clave-de-prueba', '3.3.3.3', T).ok).toBe(false);
		expect(entrar(db, 'otra-clave-larga', '3.3.3.3', T).ok).toBe(true);
	});

	it('valida la nueva antes de mirar la actual, y la actual mala cuenta como intento', () => {
		const db = conClave();
		expect(cambiarContrasena(db, d('x', 'corta'), 't', 'ip', T).errores?.nueva).toBeTruthy();
		expect(
			cambiarContrasena(db, d('x', 'otra-clave-larga', 'distinta'), 't', 'ip', T).errores?.repetir
		).toBeTruthy();
		expect(esperaPorIntentos(db, 'ip', T)).toBe(0);
		for (let i = 0; i < 5; i++) {
			expect(cambiarContrasena(db, d('mala'), 't', 'ip', T).errores?.actual).toBeTruthy();
		}
		const r = cambiarContrasena(db, d('clave-de-prueba'), 't', 'ip', T);
		expect(r.ok).toBe(false);
		expect(r.bloqueado).toBeGreaterThan(0);
	});
});
