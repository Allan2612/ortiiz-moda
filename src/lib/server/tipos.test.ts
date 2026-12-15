import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { producto } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import { borrarTipo, crearTipo, listarTipos, nombreCorto, renombrarTipo } from './tipos';

const semilla: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));

function base() {
	const db = abrir(':memory:');
	sembrar(db, semilla);
	return db;
}

const nombreDe = (db: ReturnType<typeof base>, letra: string) =>
	listarTipos(db).find((t) => t.letra === letra)?.nombre;

describe('lista', () => {
	it('trae los 12 tipos por letra, con cuántas prendas los usan', () => {
		const tipos = listarTipos(base());
		expect(tipos.map((t) => t.letra).join('')).toBe('ABCEFJPRSTVX');
		expect(tipos.find((t) => t.letra === 'V')).toEqual({
			letra: 'V',
			nombre: 'Vestido',
			prendas: 26
		});
	});
});

describe('crear', () => {
	it('guarda la letra en mayúscula y el nombre sin espacios de más', () => {
		const db = base();
		expect(crearTipo(db, ' k ', '  Kimono ')).toEqual({ letra: 'K' });
		expect(listarTipos(db).find((t) => t.letra === 'K')).toEqual({
			letra: 'K',
			nombre: 'Kimono',
			prendas: 0
		});
	});

	it('acepta M y H: la letra del lado va antes, no se confunden', () => {
		expect(crearTipo(base(), 'm', 'Medias').errores).toBeUndefined();
	});

	it.each([
		['v', 'ya es "Vestido"'],
		['ñ', 'sin tildes ni Ñ'],
		['é', 'sin tildes ni Ñ'],
		['KL', 'una sola letra'],
		['', 'una sola letra'],
		['3', 'una sola letra']
	])('rechaza la letra "%s"', (letra, mensaje) => {
		const db = base();
		const r = crearTipo(db, letra, 'Kimono');
		expect(r.errores?.letra).toContain(mensaje);
		expect(listarTipos(db)).toHaveLength(12);
	});

	it.each([
		['   ', 'Escriba el nombre'],
		['x'.repeat(31), 'máximo 30'],
		['VESTIDO', 'el tipo V'],
		['falda', 'el tipo F'],
		['pantalon / jogger', 'el tipo P'] // sin tilde también es el mismo
	])('rechaza el nombre "%s"', (nombre, mensaje) => {
		const db = base();
		expect(crearTipo(db, 'K', nombre).errores?.nombre).toContain(mensaje);
		expect(listarTipos(db)).toHaveLength(12);
	});

	it('acepta un nombre de 30 letras', () => {
		expect(crearTipo(base(), 'K', 'x'.repeat(30)).errores).toBeUndefined();
	});
});

describe('renombrar', () => {
	it('cambia solo el nombre; las prendas siguen con su letra', () => {
		const db = base();
		expect(renombrarTipo(db, 'R', ' Playa ')).toBeNull();
		expect(nombreDe(db, 'R')).toBe('Playa');
		expect(listarTipos(db).find((t) => t.letra === 'R')?.prendas).toBe(8);
	});

	it('puede quedar igual o cambiar mayúsculas sin chocar consigo mismo', () => {
		const db = base();
		expect(renombrarTipo(db, 'F', 'FALDA')).toBeNull();
		expect(nombreDe(db, 'F')).toBe('FALDA');
	});

	it('no repite el nombre de otro tipo ni queda vacío', () => {
		const db = base();
		expect(renombrarTipo(db, 'F', 'Vestido')?.nombre).toContain('el tipo V');
		expect(renombrarTipo(db, 'F', ' ')?.nombre).toContain('Escriba');
		expect(nombreDe(db, 'F')).toBe('Falda');
	});

	it('avisa si el tipo ya no existe', () => {
		expect(renombrarTipo(base(), 'K', 'Kimono')?.general).toBe('Ese tipo ya no existe');
	});
});

describe('borrar', () => {
	it('borra uno que ninguna prenda usa', () => {
		const db = base();
		crearTipo(db, 'K', 'Kimono');
		expect(borrarTipo(db, 'K')).toBeNull();
		expect(nombreDe(db, 'K')).toBeUndefined();
	});

	it('no borra uno en uso y dice cuántas lo usan, ocultas incluidas', () => {
		const db = base();
		crearTipo(db, 'K', 'Kimono');
		db.insert(producto)
			.values({ numero: 900, lado: 'mujer', tipo: 'K', nombre: 'Kimono oculto', visible: false })
			.run();
		expect(borrarTipo(db, 'K')).toBe('No se puede borrar: lo usa 1 prenda, contando las ocultas');
		expect(borrarTipo(db, 'V')).toContain('lo usan 26 prendas');
		expect(nombreDe(db, 'K')).toBe('Kimono');
		expect(nombreDe(db, 'V')).toBe('Vestido');
	});

	it('avisa si ya no existe', () => {
		expect(borrarTipo(base(), 'K')).toBe('Ese tipo ya no existe');
	});
});

describe('nombre corto de la cuadrícula', () => {
	it.each([
		['Abrigo / suéter', 'Abrigo'],
		['Blusa / top / body', 'Blusa'],
		['Conjunto (juego)', 'Conjunto'],
		['Baño y playa', 'Baño y playa'],
		['Vestido', 'Vestido']
	])('%s → %s', (nombre, corto) => {
		expect(nombreCorto(nombre)).toBe(corto);
	});
});
