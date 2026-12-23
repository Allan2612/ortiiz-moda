import { readFileSync } from 'node:fs';
import { eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { migraciones } from './db/migraciones';
import { movimiento, producto } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import { anotarCambios, historial, mover, totalMovimientos } from './movimientos';
import { hasta, POR_PAGINA } from '../tienda';
import { ajustarExistencia, buscarPorNumero, duplicarProducto } from './productos';

const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));

function base() {
	const db = abrir(':memory:');
	sembrar(db, datos);
	return db;
}

/** RI-08: en cada talla, existencias = suma de sus movimientos (sin contar = 0). */
function cuadra(db: ReturnType<typeof base>, numero: number) {
	const p = buscarPorNumero(db, numero)!;
	const sumas = Object.fromEntries(
		db
			.select({ talla: movimiento.talla, n: sql<number>`sum(${movimiento.cantidad})` })
			.from(movimiento)
			.where(eq(movimiento.productoId, p.id))
			.groupBy(movimiento.talla)
			.all()
			.map((f) => [f.talla, f.n])
	);
	for (const [t, n] of Object.entries(p.tallas)) expect(sumas[t] ?? 0, `talla ${t}`).toBe(n ?? 0);
}

describe('movimientos de inventario (#41)', () => {
	it('llegó, ajuste y devolución suben y bajan la talla y quedan en el historial', () => {
		const db = base();
		const p = buscarPorNumero(db, 1)!; // MV-001: M, L, XL sin contar
		expect(mover(db, { productoId: p.id, talla: 'L', cantidad: 4, motivo: 'ingreso' })).toEqual({
			antes: null,
			despues: 4
		});
		mover(db, { productoId: p.id, talla: 'L', cantidad: -1, motivo: 'ajuste', nota: 'Dañada ' });
		mover(db, { productoId: p.id, talla: 'M', cantidad: 2, motivo: 'devolucion' });
		expect(buscarPorNumero(db, 1)!.tallas).toEqual({ M: 2, L: 3, XL: null });
		expect(historial(db, p.id).map((m) => [m.motivo, m.talla, m.cantidad, m.nota])).toEqual([
			['devolucion', 'M', 2, null],
			['ajuste', 'L', -1, 'Dañada'],
			['ingreso', 'L', 4, null]
		]);
		cuadra(db, 1);
	});

	it('no baja de 0, no pasa de 999, no inventa tallas y si falla no escribe nada', () => {
		const db = base();
		const p = buscarPorNumero(db, 1)!;
		const m = { productoId: p.id, motivo: 'ajuste' as const };
		expect(mover(db, { ...m, talla: 'L', cantidad: -1 })).toEqual({
			error: 'Solo hay 0 en talla L'
		});
		expect(mover(db, { ...m, talla: 'L', cantidad: 1000 })).toHaveProperty('error');
		expect(mover(db, { ...m, talla: 'S', cantidad: 1 })).toHaveProperty('error');
		// Ni nombres que todo objeto tiene por dentro (#215)
		for (const talla of ['toString', 'constructor', '__proto__'])
			expect(mover(db, { ...m, talla, cantidad: 1 })).toHaveProperty('error');
		expect(ajustarExistencia(db, 1, 'toString', { paso: 1 })).toBeNull();
		expect(mover(db, { ...m, talla: 'L', cantidad: 0 })).toHaveProperty('error');
		expect(mover(db, { ...m, productoId: 99999, talla: 'L', cantidad: 1 })).toHaveProperty('error');
		expect(historial(db, p.id)).toEqual([]);
		expect(buscarPorNumero(db, 1)!.tallas).toEqual({ M: null, L: null, XL: null });
	});

	it('dentro de otra transacción se deshace con ella (así lo usarán las ventas, #42)', () => {
		const db = base();
		const p = buscarPorNumero(db, 1)!;
		expect(() =>
			db.transaction((tx) => {
				mover(tx, { productoId: p.id, talla: 'L', cantidad: 2, motivo: 'ingreso' });
				throw new Error('la venta falló');
			})
		).toThrow();
		expect(historial(db, p.id)).toEqual([]);
		expect(buscarPorNumero(db, 1)!.tallas.L).toBeNull();
	});

	it('los − / + de la lista, el formulario y duplicar también dejan movimiento', () => {
		const db = base();
		ajustarExistencia(db, 1, 'M', { paso: 1 });
		ajustarExistencia(db, 1, 'M', { paso: 1 });
		ajustarExistencia(db, 1, 'M', { agotada: true }); // 2 → 0
		ajustarExistencia(db, 1, 'L', { paso: -1 }); // sin contar: no cambia, no anota
		const p = buscarPorNumero(db, 1)!;
		expect(historial(db, p.id).map((m) => m.cantidad)).toEqual([-2, 1, 1]);
		cuadra(db, 1);

		anotarCambios(db, p.id, { M: 0, L: null }, { M: 0, L: null }); // sin cambios: nada
		expect(historial(db, p.id)).toHaveLength(3);

		ajustarExistencia(db, 1, 'XL', { paso: 1 });
		const copia = duplicarProducto(db, 1)!;
		const c = buscarPorNumero(db, copia)!;
		expect(historial(db, c.id).map((m) => [m.talla, m.cantidad, m.nota])).toEqual([
			['XL', 1, 'Al duplicar']
		]);
		cuadra(db, copia);
	});

	it('la migración deja como "Conteo inicial" las cantidades que ya había', () => {
		const db = abrir(':memory:');
		sembrar(db, datos);
		db.update(producto)
			.set({ tallas: { S: 3, M: 0, L: null } })
			.where(eq(producto.numero, 2))
			.run();
		db.$client.exec(
			`DROP TABLE movimiento; ${migraciones.find((m) => m.nombre === '0004_movimiento')!.sql}
			ALTER TABLE movimiento ADD COLUMN venta_id INTEGER REFERENCES venta (id);`
		);
		const p = buscarPorNumero(db, 2)!;
		expect(historial(db, p.id).map((m) => [m.talla, m.cantidad, m.motivo, m.nota])).toEqual([
			['S', 3, 'ajuste', 'Conteo inicial']
		]);
		cuadra(db, 2);
	});
});

describe('historial de a 24 (#112)', () => {
	it('corta en los más nuevos y "Ver más" trae los anteriores, sin cambiar el orden', () => {
		const db = base();
		const p = buscarPorNumero(db, 1)!;
		for (let i = 0; i < 30; i++) ajustarExistencia(db, 1, 'M', { paso: 1 });
		const total = totalMovimientos(db, p.id);
		expect(total).toBe(30);
		const todos = historial(db, p.id, 1000).map((m) => m.id);

		const primera = historial(db, p.id, hasta(null, total)).map((m) => m.id);
		expect(primera).toEqual(todos.slice(0, POR_PAGINA));
		// "Ver más" pide ?ver=48: llegan los 30, los más viejos al final
		expect(historial(db, p.id, hasta('48', total)).map((m) => m.id)).toEqual(todos);
		expect(totalMovimientos(db, buscarPorNumero(db, 2)!.id)).toBe(0);
	});
});
