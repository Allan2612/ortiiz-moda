import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { producto, tipoPrenda } from './db/schema';
import { agregarTipo, borrarTipo, listarTipos, nombreCorto, renombrarTipos } from './tipos';

const formulario = (campos: Record<string, string>) => {
	const fd = new FormData();
	for (const [k, v] of Object.entries(campos)) fd.append(k, v);
	return fd;
};

function conTipos() {
	const db = abrir(':memory:');
	db.insert(tipoPrenda)
		.values([
			{ letra: 'V', nombre: 'Vestido' },
			{ letra: 'F', nombre: 'Falda' }
		])
		.run();
	db.insert(producto)
		.values({ numero: 130, lado: 'mujer', tipo: 'V', nombre: 'Vestido café' })
		.run();
	return db;
}

describe('tipos de prenda (RA-12)', () => {
	it('lista por letra con cuántas prendas usan cada uno', () => {
		expect(listarTipos(conTipos())).toEqual([
			{ letra: 'F', nombre: 'Falda', prendas: 0 },
			{ letra: 'V', nombre: 'Vestido', prendas: 1 }
		]);
	});

	it('agrega con una letra libre; la pasa a mayúscula y rechaza usadas, dobles, Ñ y sin nombre', () => {
		const db = conTipos();
		expect(agregarTipo(db, formulario({ letra: ' g ', nombre: ' Gorra ' }))).toEqual({
			ok: true,
			letra: 'G'
		});
		expect(listarTipos(db).map((t) => `${t.letra}:${t.nombre}`)).toContain('G:Gorra');

		const error = (letra: string, nombre = 'Algo') =>
			agregarTipo(db, formulario({ letra, nombre })).errores;
		expect(error('v')?.letra).toBe('La V ya está en uso.');
		for (const mala of ['', 'AB', 'Ñ', 'É', '1']) expect(error(mala)?.letra).toBeTruthy();
		expect(error('K', '  ')?.nombre).toBe('Escriba el nombre.');
		expect(error('K', 'x'.repeat(41))?.nombre).toBeTruthy();
		expect(listarTipos(db)).toHaveLength(3);
	});

	it('renombra todos juntos; si un nombre no sirve, no cambia ninguno', () => {
		const db = conTipos();
		const malo = renombrarTipos(db, formulario({ 'nombre-F': 'Falda / enagua', 'nombre-V': '' }));
		expect(malo.errores).toEqual({ V: 'Escriba el nombre.' });
		expect(listarTipos(db)[0].nombre).toBe('Falda');

		expect(
			renombrarTipos(db, formulario({ 'nombre-F': ' Falda / enagua ', 'nombre-V': 'Vestido' }))
		).toEqual({ ok: true });
		expect(listarTipos(db)[0].nombre).toBe('Falda / enagua');
	});

	it('no borra una letra en uso; una libre sí', () => {
		const db = conTipos();
		expect(borrarTipo(db, 'V').error).toBe('La V la usa 1 prenda: no se puede borrar.');
		expect(borrarTipo(db, 'F')).toEqual({ ok: true, nombre: 'Falda' });
		expect(borrarTipo(db, 'F').error).toBe('Ese tipo ya no existe.');
		expect(listarTipos(db).map((t) => t.letra)).toEqual(['V']);
	});
});

describe('nombre corto de la cuadrícula', () => {
	it.each([
		['Abrigo / suéter', 'Abrigo'],
		['Blusa / top / body', 'Blusa'],
		['Conjunto (juego)', 'Conjunto'],
		['Baño y playa', 'Baño y playa'],
		['Vestido', 'Vestido'],
		['Pantalón de mezclilla con bolsas grandes', 'Pantalón de mezclilla con bolsas grandes']
	])('%s → %s', (nombre, corto) => {
		expect(nombreCorto(nombre)).toBe(corto);
	});
});
