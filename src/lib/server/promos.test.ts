import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { valoresNuevos, type ValoresPromo } from '../promos';
import { abrir } from './db/conexion';
import { catalogo, producto, promo, promoObjetivo } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import {
	cambiarActiva,
	guardarPromo,
	leerPromos,
	listarPromos,
	prendasParaPromo,
	promosVigentes,
	valoresDeFormulario,
	valoresDePromo
} from './promos';

const semilla: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));

function base() {
	const db = abrir(':memory:');
	sembrar(db, semilla);
	return db;
}

const v = (c: Partial<ValoresPromo> = {}): ValoresPromo => ({
	...valoresNuevos(),
	nombre: 'Promo',
	alcance: 'todo',
	...c
});
const idDe = (r: ReturnType<typeof guardarPromo>) => {
	expect(r.errores).toBeUndefined();
	return r.id!;
};
const prendaPorNumero = (db: ReturnType<typeof base>, numero: number) =>
	db.select().from(producto).where(eq(producto.numero, numero)).get()!;
const catalogoPorNombre = (db: ReturnType<typeof base>, nombre: string) =>
	db.select().from(catalogo).where(eq(catalogo.nombre, nombre)).get()!;

describe('guardar y leer', () => {
	it('cada tipo guarda solo sus números y vuelve igual al editar', () => {
		const db = base();
		const casos: Partial<ValoresPromo>[] = [
			{ tipo: 'rebaja', rebajaPrecio: '4.000' },
			{ tipo: 'rebaja', rebajaPorcentaje: '20' },
			{ tipo: 'nxm', nxmLleva: '2', nxmPaga: '1' },
			{ tipo: 'combo', comboLleva: '2', comboPrecio: '11.000' },
			{ tipo: 'regalo', regaloCantidad: '4', regaloTexto: 'un tatuaje' }
		];
		for (const c of casos) {
			const id = idDe(guardarPromo(db, v(c), null));
			expect(valoresDePromo(db, id)).toEqual(v(c));
		}
		const leidas = leerPromos(db).reverse();
		expect(
			leidas.map(({ tipo, precio, porcentaje, cantidad, paga, regalo }) => [
				tipo,
				precio,
				porcentaje,
				cantidad,
				paga,
				regalo
			])
		).toEqual([
			['rebaja', 4000, null, null, null, null],
			['rebaja', null, 20, null, null, null],
			['nxm', null, null, 2, 1, null],
			['combo', 11000, null, 2, null, null],
			['regalo', null, null, 4, null, 'un tatuaje']
		]);
		expect(leidas.every((p) => p.activa)).toBe(true);
	});

	it('guarda las prendas o los catálogos del alcance elegido; leer da los números de prenda', () => {
		const db = base();
		const p1 = prendaPorNumero(db, 1);
		const p2 = prendaPorNumero(db, 2);
		const otono = catalogoPorNombre(db, 'Otoño / Invierno');

		const id = idDe(
			guardarPromo(
				db,
				// Trae catálogos de antes, pero el alcance es prendas: solo se guardan las prendas
				v({ alcance: 'prendas', prendas: [p1.id, p2.id], catalogos: [otono.id] }),
				null
			)
		);
		expect(leerPromos(db)[0]).toMatchObject({ id, prendas: [1, 2], catalogos: [] });

		idDe(guardarPromo(db, v({ alcance: 'catalogos', catalogos: [otono.id] }), id));
		expect(leerPromos(db)[0]).toMatchObject({ id, prendas: [], catalogos: [otono.id] });

		idDe(guardarPromo(db, v({ alcance: 'todo', catalogos: [otono.id] }), id));
		expect(db.select().from(promoObjetivo).all()).toEqual([]);
	});

	it('al editar no cambia si está activa', () => {
		const db = base();
		const id = idDe(guardarPromo(db, v(), null));
		cambiarActiva(db, id, false);
		idDe(guardarPromo(db, v({ nombre: 'Otro nombre' }), id));
		expect(leerPromos(db)[0]).toMatchObject({ nombre: 'Otro nombre', activa: false });
	});

	it('una promo que no existe no se edita', () => {
		const db = base();
		expect(guardarPromo(db, v(), 99).errores).toEqual({ general: 'Esta promo ya no existe' });
		expect(valoresDePromo(db, 99)).toBeNull();
		expect(cambiarActiva(db, 99, false)).toBe(false);
	});

	it('si las prendas elegidas ya no existen, avisa y no guarda', () => {
		const db = base();
		expect(guardarPromo(db, v({ alcance: 'prendas', prendas: [99999] }), null).errores).toEqual({
			prendas: 'Ya no existen: recargue la página y elija otra vez'
		});
		expect(db.select().from(promo).all()).toEqual([]);
	});

	it('borrar una prenda limpia sus objetivos; la promo queda', () => {
		const db = base();
		const p1 = prendaPorNumero(db, 1);
		const p2 = prendaPorNumero(db, 2);
		idDe(guardarPromo(db, v({ alcance: 'prendas', prendas: [p1.id, p2.id] }), null));
		db.delete(producto).where(eq(producto.id, p1.id)).run();
		expect(db.select().from(promoObjetivo).all()).toHaveLength(1);
		expect(leerPromos(db)[0].prendas).toEqual([2]);
	});
});

it('el formulario: tipo y alcance válidos, ids sin repetir', () => {
	const fd = new FormData();
	for (const [k, x] of [
		['nombre', ' 3×2 en blusas '],
		['tipo', 'nxm'],
		['alcance', 'prendas'],
		['prenda', '5'],
		['prenda', '5'],
		['prenda', 'x'],
		['nxmLleva', '3'],
		['nxmPaga', '2']
	])
		fd.append(k, x);
	expect(valoresDeFormulario(fd)).toMatchObject({
		nombre: '3×2 en blusas',
		tipo: 'nxm',
		alcance: 'prendas',
		prendas: [5],
		catalogos: []
	});
	fd.set('tipo', 'otro');
	fd.set('alcance', 'otro');
	expect(valoresDeFormulario(fd)).toMatchObject({ tipo: 'rebaja', alcance: 'todo' });
});

describe('lista (A14)', () => {
	const hoy = '2026-12-15';

	it('separa activas, programadas y apagadas o terminadas según el día', () => {
		const db = base();
		const otono = catalogoPorNombre(db, 'Otoño / Invierno');
		const crear = (c: Partial<ValoresPromo>) => idDe(guardarPromo(db, v(c), null));

		const blusas = crear({
			nombre: '3×2 en blusas',
			alcance: 'catalogos',
			catalogos: [otono.id],
			hasta: '2026-12-31'
		});
		const navidad = crear({
			nombre: 'Rebaja de Navidad',
			tipo: 'rebaja',
			rebajaPorcentaje: '20',
			desde: '2026-12-20',
			hasta: '2026-12-26'
		});
		const enero = crear({ nombre: 'Enero', desde: '2027-01-02' });
		const pronto = crear({ nombre: 'Pronto', desde: '2026-12-16' });
		const vencida = crear({
			nombre: 'Gala',
			tipo: 'rebaja',
			rebajaPrecio: '4000',
			alcance: 'prendas',
			prendas: [prendaPorNumero(db, 21).id],
			hasta: '2026-11-30'
		});
		const apagada = crear({ nombre: 'Apagada', desde: '2026-12-20' });
		cambiarActiva(db, apagada, false);
		const tatuaje = crear({
			nombre: 'Tatuaje de regalo',
			tipo: 'regalo',
			regaloCantidad: '4',
			regaloTexto: 'un tatuaje'
		});

		const l = listarPromos(db, hoy);
		const ids = (fs: { id: number }[]) => fs.map((f) => f.id);
		expect(ids(l.activas)).toEqual([tatuaje, blusas]);
		expect(ids(l.programadas)).toEqual([pronto, navidad, enero]);
		expect(ids(l.terminadas)).toEqual([apagada, vencida]);

		const por = Object.fromEntries(
			[...l.activas, ...l.programadas, ...l.terminadas].map((f) => [f.id, f])
		);
		expect(por[blusas]).toMatchObject({
			etiqueta: '3×2',
			detalle: 'Lleva 3, paga 2 · Otoño / Invierno · hasta 31 dic'
		});
		expect(por[navidad]).toMatchObject({
			etiqueta: '−20 %',
			detalle: 'Rebaja 20 % · Toda la tienda · del 20 dic al 26 dic'
		});
		expect(por[enero].detalle).toBe('Lleva 3, paga 2 · Toda la tienda · desde el 2 ene');
		expect(por[vencida]).toMatchObject({
			etiqueta: '₡4.000',
			detalle: 'Rebaja a ₡4.000 · MV-021 · terminó el 30 nov'
		});
		expect(por[apagada].activa).toBe(false);
		expect(por[tatuaje]).toMatchObject({
			etiqueta: 'Regalo',
			detalle: 'Con 4 prendas, un tatuaje · Toda la tienda · solo aviso'
		});

		// La vencida no se apagó en la base: dejó de valer por la fecha
		expect(leerPromos(db).find((p) => p.id === vencida)!.activa).toBe(true);
		expect(promosVigentes(db, hoy).map((p) => p.id)).toEqual([tatuaje, blusas]);
		// Al llegar su día, la programada pasa a activa sin que nadie la toque
		expect(promosVigentes(db, '2026-12-20').map((p) => p.id)).toEqual([
			tatuaje,
			pronto,
			navidad,
			blusas
		]);
	});

	it('combo, varias prendas o catálogos, y alcance que se quedó sin prendas', () => {
		const db = base();
		const ids = [1, 2, 3].map((n) => prendaPorNumero(db, n).id);
		const combo = idDe(
			guardarPromo(
				db,
				v({ tipo: 'combo', comboPrecio: '11000', alcance: 'prendas', prendas: ids }),
				null
			)
		);
		const dos = idDe(guardarPromo(db, v({ alcance: 'prendas', prendas: ids.slice(0, 2) }), null));
		let filas = listarPromos(db, hoy).activas;
		expect(filas.find((f) => f.id === combo)).toMatchObject({
			etiqueta: '2 × ₡11.000',
			detalle: 'Combo 2 por ₡11.000 · 3 prendas'
		});
		expect(filas.find((f) => f.id === dos)!.detalle).toBe('Lleva 3, paga 2 · MV-001, MB-002');

		db.delete(producto).where(eq(producto.id, ids[0])).run();
		db.delete(producto).where(eq(producto.id, ids[1])).run();
		filas = listarPromos(db, hoy).activas;
		expect(filas.find((f) => f.id === dos)!.detalle).toBe('Lleva 3, paga 2 · Sin prendas');
	});
});

it('las prendas para elegir traen los ids de sus catálogos', () => {
	const db = base();
	const otono = catalogoPorNombre(db, 'Otoño / Invierno');
	const prendas = prendasParaPromo(db);
	expect(prendas).toHaveLength(161);
	expect(prendas.some((p) => p.catalogos.includes(otono.id))).toBe(true);
});
