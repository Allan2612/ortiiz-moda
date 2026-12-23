import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { ajuste, movimiento, producto, promo, venta, ventaItem } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import { historial } from './movimientos';
import { buscarPorNumero } from './productos';
import { listarPromos } from './promos';
import {
	anularVenta,
	historialVentas,
	leerVenta,
	registrarVenta,
	valoresDeVenta,
	type ValoresVenta
} from './ventas';

const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));
const HOY = '2026-12-15';

function base(modo?: 'agotados' | 'cantidades') {
	const db = abrir(':memory:');
	sembrar(db, datos);
	if (modo) db.insert(ajuste).values({ clave: 'inventario_modo', valor: modo }).run();
	return db;
}
type Db = ReturnType<typeof base>;
const idDe = (db: Db, numero: number) => buscarPorNumero(db, numero)!.id;
const tallasDe = (db: Db, numero: number) => buscarPorNumero(db, numero)!.tallas;

/** MV-001 (₡3.500, M L XL) talla M por defecto */
function venta1(db: Db, cambios: Partial<ValoresVenta> = {}, linea = {}): ValoresVenta {
	return {
		lineas: [
			{ producto: idDe(db, 1), talla: 'M', cantidad: 1, precio: '3500', agotar: false, ...linea }
		],
		fecha: HOY,
		pago: 'sinpe',
		clienta: '',
		descuento: '',
		...cambios
	};
}
const guardar = (db: Db, v: ValoresVenta) => {
	const r = registrarVenta(db, v, HOY);
	if ('error' in r) throw new Error(r.error);
	return r;
};

describe('registrar una venta (RV-01 a RV-03)', () => {
	it('guarda la venta con referencia, nombre y precio de lista; con inventario apagado no toca tallas', () => {
		const db = base();
		const { id, total } = guardar(db, venta1(db, { clienta: 'Ana R.' }, { cantidad: 2 }));
		expect(total).toBe(7000);
		const v = leerVenta(db, id)!;
		expect([v.fecha, v.pago, v.clienta, v.anulada]).toEqual([HOY, 'sinpe', 'Ana R.', false]);
		expect(
			v.filas.map((f) => [f.referencia, f.nombre, f.talla, f.cantidad, f.precioLista, f.pagado])
		).toEqual([['MV-001', 'Vestido color café', 'M', 2, 3500, 7000]]);
		expect(tallasDe(db, 1)).toEqual({ M: null, L: null, XL: null });
		expect(db.select().from(movimiento).all()).toHaveLength(0);
	});

	it('lee lo que manda la pantalla: una entrada por línea y "agotar" por índice', () => {
		const fd = new FormData();
		for (const [p, t, c, pr] of [
			['5', 'M', '1', '3500'],
			['9', 'L', '2', '4.000']
		]) {
			fd.append('producto', p);
			fd.append('talla', t);
			fd.append('cantidad', c);
			fd.append('precio', pr);
		}
		fd.append('agotar', '1');
		fd.set('fecha', HOY);
		fd.set('pago', 'efectivo');
		const v = valoresDeVenta(fd);
		expect(v.lineas).toEqual([
			{ producto: 5, talla: 'M', cantidad: 1, precio: '3500', agotar: false },
			{ producto: 9, talla: 'L', cantidad: 2, precio: '4.000', agotar: true }
		]);
	});

	it('cantidades: baja las tallas contadas con un movimiento "venta"; una sin contar no cambia', () => {
		const db = base('cantidades');
		db.update(producto)
			.set({ tallas: { M: 2, L: null, XL: 0 } })
			.where(eq(producto.numero, 1))
			.run();
		const { id } = guardar(db, {
			...venta1(db),
			lineas: [
				{ producto: idDe(db, 1), talla: 'M', cantidad: 2, precio: '3500', agotar: false },
				{ producto: idDe(db, 1), talla: 'L', cantidad: 1, precio: '3500', agotar: false }
			]
		});
		expect(tallasDe(db, 1)).toEqual({ M: 0, L: null, XL: 0 });
		expect(historial(db, idDe(db, 1)).map((m) => [m.talla, m.cantidad, m.motivo])).toEqual([
			['M', -2, 'venta']
		]);
		expect(db.select().from(movimiento).where(eq(movimiento.ventaId, id)).all()).toHaveLength(1);
	});

	it('cantidades: si no alcanza no guarda nada, ni la venta ni las otras líneas', () => {
		const db = base('cantidades');
		db.update(producto)
			.set({ tallas: { M: 3, L: 1, XL: null } })
			.where(eq(producto.numero, 1))
			.run();
		const r = registrarVenta(
			db,
			{
				...venta1(db),
				lineas: [
					{ producto: idDe(db, 1), talla: 'M', cantidad: 1, precio: '3500', agotar: false },
					{ producto: idDe(db, 1), talla: 'L', cantidad: 2, precio: '3500', agotar: false }
				]
			},
			HOY
		);
		expect(r).toEqual({ error: 'MV-001: Solo hay 1 en talla L.' });
		expect(tallasDe(db, 1)).toEqual({ M: 3, L: 1, XL: null });
		expect(db.select().from(venta).all()).toHaveLength(0);
		expect(db.select().from(ventaItem).all()).toHaveLength(0);
	});

	it('agotados: marca agotada solo la talla que se pidió', () => {
		const db = base('agotados');
		guardar(db, venta1(db, {}, { agotar: true }));
		expect(tallasDe(db, 1)).toEqual({ M: 0, L: null, XL: null });
		guardar(db, venta1(db, {}, { talla: 'L' }));
		expect(tallasDe(db, 1)).toEqual({ M: 0, L: null, XL: null });
	});

	it('usa las promos vigentes en la fecha de la venta y guarda la promo de cada fila (RP-05)', () => {
		const db = base();
		const { id: combo } = db
			.insert(promo)
			.values({
				nombre: '2 por 6000',
				tipo: 'combo',
				alcance: 'todo',
				cantidad: 2,
				precio: 6000,
				hasta: '2026-12-10'
			})
			.returning({ id: promo.id })
			.get();
		const dos = venta1(db, {}, { cantidad: 3 });
		expect(guardar(db, { ...dos, fecha: '2026-12-09' }).total).toBe(9500);
		expect(guardar(db, dos).total).toBe(10500); // ya terminó
		const filas = leerVenta(db, 1)!.filas.map((f) => [f.cantidad, f.pagado, f.promo]);
		expect(filas).toEqual([
			[1, 3500, null],
			[2, 6000, '2 por 6000']
		]);
		expect(listarPromos(db, HOY).terminadas.find((p) => p.id === combo)!.vendido).toBe(6000);
	});

	it('el precio sale de la base para saber si se cambió a mano; el descuento no pasa del total', () => {
		const db = base();
		expect(guardar(db, venta1(db, { descuento: '₡500' }, { precio: '3000' })).total).toBe(2500);
		expect(leerVenta(db, 1)!.filas[0].precioLista).toBe(3500);
		expect(registrarVenta(db, venta1(db, { descuento: '4000' }), HOY)).toEqual({
			error: 'El descuento es más que el total.'
		});
	});

	it('rechaza lo que no se puede guardar', () => {
		const db = base();
		const errores = [
			venta1(db, { lineas: [] }),
			venta1(db, { fecha: '2026-12-16' }),
			venta1(db, { fecha: '2026-02-30' }),
			venta1(db, { pago: 'tarjeta' }),
			venta1(db, {}, { talla: 'XXL' }),
			venta1(db, {}, { talla: 'toString' }),
			venta1(db, {}, { cantidad: 0 }),
			venta1(db, {}, { precio: '' }),
			venta1(db, {}, { producto: 99999 })
		].map((v) => (registrarVenta(db, v, HOY) as { error: string }).error);
		expect(errores).toEqual([
			'Agregue al menos una prenda.',
			'La fecha no puede ser después de hoy.',
			'Revise la fecha.',
			'Elija cómo pagó.',
			'MV-001: elija la talla.',
			'MV-001: elija la talla.',
			'MV-001: revise la cantidad.',
			'MV-001: falta el precio.',
			'Una de las prendas ya no existe. Quítela y vuelva a buscarla.'
		]);
		expect(db.select().from(venta).all()).toHaveLength(0);
	});
});

describe('anular y el historial (RV-04, RV-05)', () => {
	it('anular devuelve las unidades con "Venta anulada" y deja de sumar en el día', () => {
		const db = base('cantidades');
		db.update(producto)
			.set({ tallas: { M: 2, L: null, XL: null } })
			.where(eq(producto.numero, 1))
			.run();
		const a = guardar(db, venta1(db, { clienta: 'Ána' }));
		guardar(db, venta1(db, {}, { cantidad: 1, precio: '3000' }));
		expect(tallasDe(db, 1).M).toBe(0);

		expect(anularVenta(db, a.id)).toEqual({});
		expect(tallasDe(db, 1).M).toBe(1);
		expect(historial(db, idDe(db, 1))[0]).toMatchObject({
			talla: 'M',
			cantidad: 1,
			motivo: 'anulacion'
		});
		expect(anularVenta(db, a.id)).toEqual({ error: 'Esta venta ya estaba anulada.' });
		expect(anularVenta(db, 999)).toEqual({ error: 'Esta venta no existe.' });

		const { dias } = historialVentas(db);
		expect(dias).toHaveLength(1);
		expect(dias[0].total).toBe(3000);
		expect(dias[0].ventas.map((v) => [v.total, v.anulada, v.primera])).toEqual([
			[3000, false, 'MV-001 Vestido color café · M'],
			[3500, true, 'MV-001 Vestido color café · M']
		]);
		// Sin tildes, por clienta o por prenda
		expect(historialVentas(db, 'ana').dias[0].ventas.map((v) => v.id)).toEqual([a.id]);
		expect(historialVentas(db, 'vestido').dias[0].ventas).toHaveLength(2);
		expect(historialVentas(db, 'blusa').dias).toEqual([]);
	});

	it('borrar la prenda no borra la venta: queda con su referencia y nombre', () => {
		const db = base();
		const { id } = guardar(db, venta1(db));
		db.delete(producto).where(eq(producto.numero, 1)).run();
		expect(leerVenta(db, id)!.filas[0]).toMatchObject({ productoId: null, referencia: 'MV-001' });
	});
});
