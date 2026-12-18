import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { ajuste, producto, promo, venta } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import { buscarPorNumero } from './productos';
import { cercaDelRegalo, haciaUltima, rango, resumenVentas, ventasDePrenda } from './resumen';
import {
	anularVenta,
	lineasNetas,
	registrarVenta,
	vendidoPorPromo,
	type ValoresVenta
} from './ventas';

const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));
const HOY = '2026-12-15'; // martes

function base() {
	const db = abrir(':memory:');
	sembrar(db, datos);
	return db;
}
type Db = ReturnType<typeof base>;

/** Una venta de `numero` (su primera talla, a su precio) en `fecha`. */
function vender(
	db: Db,
	numero: number,
	fecha: string,
	cambios: Partial<ValoresVenta> = {},
	cantidad = 1
) {
	const p = buscarPorNumero(db, numero)!;
	const r = registrarVenta(
		db,
		{
			lineas: [
				{
					producto: p.id,
					talla: Object.keys(p.tallas)[0] ?? '',
					cantidad,
					precio: String(p.precio),
					agotar: false
				}
			],
			fecha,
			pago: 'sinpe',
			clienta: '',
			descuento: '',
			...cambios
		},
		HOY
	);
	if ('error' in r) throw new Error(r.error);
	return r;
}

describe('periodos del resumen (RV-06)', () => {
	it('semana desde el lunes, mes desde el 1 y año desde enero, contra el mismo tramo anterior', () => {
		expect(rango('semana', HOY)).toMatchObject({
			desde: '2026-12-14',
			antesDesde: '2026-12-07',
			antesHasta: '2026-12-08'
		});
		expect(rango('semana', '2026-12-13').desde).toBe('2026-12-07'); // domingo
		expect(rango('mes', HOY)).toMatchObject({
			desde: '2026-12-01',
			antesDesde: '2026-11-01',
			antesHasta: '2026-11-15',
			nombre: 'Diciembre',
			antes: 'noviembre'
		});
		expect(rango('mes', '2026-03-31')).toMatchObject({
			antesDesde: '2026-02-01',
			antesHasta: '2026-02-28'
		});
		expect(rango('mes', '2027-01-10')).toMatchObject({
			antesDesde: '2026-12-01',
			antesHasta: '2026-12-10'
		});
		expect(rango('ano', '2028-02-29')).toMatchObject({
			desde: '2028-01-01',
			antesDesde: '2027-01-01',
			antesHasta: '2027-02-28',
			porMes: true
		});
	});
});

describe('resumen de ventas (RV-06)', () => {
	it('cifras del mes contra el mismo tramo del anterior, sin las anuladas', () => {
		const db = base();
		vender(db, 1, '2026-11-03'); // ₡3.500 en noviembre
		vender(db, 1, '2026-11-20'); // fuera del tramo (1 al 15 de noviembre)
		vender(db, 1, '2026-12-02', {}, 2); // ₡7.000
		vender(db, 3, HOY, { pago: 'efectivo' }); // MC-003 ₡4.000
		const anulada = vender(db, 2, HOY);
		anularVenta(db, anulada.id);

		const r = resumenVentas(db, 'mes', HOY);
		expect(r.ahora).toEqual({ ventas: 2, total: 11000, prendas: 3, promedio: 5500 });
		expect(r.cambio).toEqual({ total: 214, promedio: 57 });
		expect(r.barras).toHaveLength(15);
		expect(r.barras[1]).toEqual({ clave: '2026-12-02', total: 7000 });
		expect(r.top.map((t) => [t.referencia, t.unidades])).toEqual([
			['MV-001', 2],
			['MC-003', 1]
		]);
		expect(r.lados).toEqual({ mujer: 11000, hombre: 0 });
		expect(r.pagos).toEqual([
			{ pago: 'sinpe', total: 7000 },
			{ pago: 'efectivo', total: 4000 }
		]);
		expect(r.catalogos[0]).toMatchObject({ nombre: 'Otoño / Invierno', total: 11000 });
		expect(r.porAcabarse).toBeNull(); // inventario apagado
	});

	it('el año va por mes y sin ventas antes no hay comparación', () => {
		const db = base();
		vender(db, 1, '2026-03-10');
		const r = resumenVentas(db, 'ano', HOY);
		expect(r.barras.map((b) => b.total)).toEqual([0, 0, 3500, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
		expect(r.cambio.total).toBeNull();
	});

	it('sin ventas en el tramo de ahora no se compara (ni "▼ 100 %") y dice cuál fue la última', () => {
		const db = base();
		vender(db, 1, '2026-11-03');
		anularVenta(db, vender(db, 2, '2026-11-10').id); // la anulada no es la última
		const r = resumenVentas(db, 'mes', HOY);
		expect(r.ahora.ventas).toBe(0);
		expect(r.cambio).toEqual({ total: null, promedio: null });
		expect(r.ultimaVenta).toBe('2026-11-03');
		expect(r.hacia).toBe('ano');
		expect(r.top).toEqual([]);
	});

	it('sin ninguna venta (o solo anuladas) no hay última', () => {
		const db = base();
		expect(resumenVentas(db, 'mes', HOY)).toMatchObject({ ultimaVenta: null, hacia: null });
		anularVenta(db, vender(db, 1, HOY).id);
		expect(resumenVentas(db, 'semana', HOY)).toMatchObject({ ultimaVenta: null, hacia: null });
	});

	it('el aviso de un periodo vacío lleva al mes, al año o al historial', () => {
		expect(haciaUltima('2026-12-02', HOY)).toBe('mes');
		expect(haciaUltima('2026-11-03', HOY)).toBe('ano');
		expect(haciaUltima('2025-06-15', HOY)).toBe('historial');
		// Fin de año: unos días antes, pero de otro año
		expect(haciaUltima('2026-12-28', '2027-01-03')).toBe('historial');
		expect(haciaUltima('2026-01-01', '2026-12-31')).toBe('ano');
	});

	it('tallas por acabarse: con 1 a 3 unidades, de lo vendido en el periodo (modo cantidades)', () => {
		const db = base();
		db.insert(ajuste).values({ clave: 'inventario_modo', valor: 'cantidades' }).run();
		db.update(producto)
			.set({ tallas: { M: 3, L: 9, XL: null } })
			.where(eq(producto.numero, 1))
			.run();
		vender(db, 1, HOY);
		expect(resumenVentas(db, 'mes', HOY).porAcabarse).toEqual([
			{ numero: 1, nombre: 'Vestido color café', talla: 'M', quedan: 2 }
		]);
	});

	it('la ficha de la prenda (RV-07): unidades, ingresos y la última venta', () => {
		const db = base();
		vender(db, 1, '2026-12-01', {}, 2);
		vender(db, 1, '2026-12-10');
		expect(ventasDePrenda(db, buscarPorNumero(db, 1)!.id)).toEqual({
			unidades: 3,
			ingresos: 10500,
			ultima: '2026-12-10'
		});
		expect(ventasDePrenda(db, buscarPorNumero(db, 2)!.id)).toEqual({
			unidades: 0,
			ingresos: 0,
			ultima: null
		});
	});
});

describe('descuento a mano en el resumen (RV-02, D-073)', () => {
	it('se reparte entre las líneas: lo de cada parte no pasa de Vendido y cada venta cuadra al colón', () => {
		const db = base();
		const { id: tresPorDos } = db
			.insert(promo)
			.values({ nombre: 'Navidad', tipo: 'nxm', alcance: 'todo', cantidad: 3, paga: 2 })
			.returning({ id: promo.id })
			.get();
		// MV-001 ₡3.500, MC-003 ₡4.000 y HT-127 ₡7.500: el 3×2 regala ₡3.500 y quedan ₡11.500; con ₡1.000 a
		// mano se cobran ₡10.500, que no se reparten exactos (11.500 no divide a 1.000 × lo de cada línea)
		const lineas = [1, 3, 127].map((n) => {
			const p = buscarPorNumero(db, n)!;
			const talla = Object.keys(p.tallas)[0] ?? '';
			return { producto: p.id, talla, cantidad: 1, precio: String(p.precio), agotar: false };
		});
		const r = registrarVenta(
			db,
			{ lineas, fecha: HOY, pago: 'sinpe', clienta: '', descuento: '1000' },
			HOY
		);
		if ('error' in r) throw new Error(r.error);
		vender(db, 2, HOY); // MB-002 ₡3.500 sin descuento

		const netos = lineasNetas(db, eq(venta.id, r.id));
		expect(netos.map((l) => [l.referencia, l.pagado, l.neto])).toEqual([
			['MV-001', 2684, 2451],
			['MC-003', 3067, 2800],
			['HT-127', 5749, 5249] // los 2 colones del redondeo, a los dos mayores restos
		]);
		expect(netos.reduce((s, l) => s + l.neto, 0)).toBe(10500);

		const sin = lineasNetas(db, eq(venta.descuento, 0));
		expect(sin.map((l) => [l.referencia, l.pagado, l.neto])).toEqual([['MB-002', 3500, 3500]]);

		const res = resumenVentas(db, 'mes', HOY);
		expect(res.ahora.total).toBe(14000);
		expect(res.lados).toEqual({ mujer: 2451 + 2800 + 3500, hombre: 5249 });
		expect(res.lados.mujer + res.lados.hombre).toBe(res.ahora.total);
		for (const c of res.catalogos) expect(c.total).toBeLessThanOrEqual(res.ahora.total);
		expect(res.catalogos.find((c) => c.nombre === 'Otoño / Invierno')!.total).toBe(
			2451 + 2800 + 3500
		);
		expect(vendidoPorPromo(db).get(tresPorDos)).toBe(10500);
		expect(ventasDePrenda(db, buscarPorNumero(db, 1)!.id).ingresos).toBe(2451);
	});
});

describe('clientas cerca del regalo (RV-08)', () => {
	it('con la promo de regalo vigente: las que llevan una menos o ya llegaron este mes', () => {
		const db = base();
		expect(cercaDelRegalo(db, HOY)).toBeNull();
		db.insert(promo)
			.values({
				nombre: '4 en el mes',
				tipo: 'regalo',
				alcance: 'todo',
				cantidad: 4,
				regalo: 'un tatuaje'
			})
			.run();
		vender(db, 1, '2026-11-30', { clienta: 'Ana R.' }, 3); // otro mes: no cuenta
		vender(db, 1, '2026-12-01', { clienta: 'Ana R.' }, 2);
		vender(db, 2, HOY, { clienta: 'ana r. ' }); // la misma clienta
		vender(db, 3, HOY, { clienta: 'Karla' }, 4);
		vender(db, 1, HOY, { clienta: 'Sofía' }, 2); // le faltan 2
		const anulada = vender(db, 2, HOY, { clienta: 'Sofía' });
		anularVenta(db, anulada.id);
		expect(cercaDelRegalo(db, HOY)).toEqual({
			regalo: 'un tatuaje',
			meta: 4,
			clientas: [
				{ nombre: 'Karla', lleva: 4 },
				{ nombre: 'Ana R.', lleva: 3 }
			]
		});
	});
});
