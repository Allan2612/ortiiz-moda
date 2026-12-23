// Movimientos de inventario (RI-07, RI-08, #41). producto.tallas guarda las existencias de cada talla
// y cambia siempre junto con un movimiento, así las existencias son la suma de los movimientos.
// Una talla sin contar (null) cuenta como 0.
import { desc, eq, sql } from 'drizzle-orm';
import { CANTIDAD_MAX, type Existencias, type Motivo } from '../inventario.ts';
import type { Db } from './db/conexion.ts';
import { movimiento, producto, venta } from './db/schema.ts';

/** La base o una transacción abierta. */
type Consultas = Pick<Db, 'select' | 'insert' | 'update'>;

/**
 * Anota lo que cambió cada talla entre antes y después, para los cambios que no son un movimiento
 * en sí (el formulario, los − / + de la lista, duplicar). Va dentro de la transacción que guarda.
 */
export function anotarCambios(
	db: Pick<Db, 'insert'>,
	productoId: number,
	antes: Existencias,
	despues: Existencias,
	nota: string | null = null
) {
	const filas = [...new Set([...Object.keys(antes), ...Object.keys(despues)])]
		.map((talla) => ({
			productoId,
			talla,
			cantidad: (despues[talla] ?? 0) - (antes[talla] ?? 0),
			motivo: 'ajuste' as const,
			nota
		}))
		.filter((f) => f.cantidad !== 0);
	if (filas.length) db.insert(movimiento).values(filas).run();
}

export type Movimiento = {
	productoId: number;
	talla: string;
	/** Con signo: + suma, − resta */
	cantidad: number;
	motivo: Motivo;
	nota?: string | null;
	/** La venta que la bajó o la anulación que la devolvió (#42) */
	ventaId?: number | null;
};

export type Resultado = { antes: number | null; despues: number } | { error: string };

/**
 * Sube o baja una talla y deja el movimiento. Llamarla dentro de una transacción (las ventas de #42,
 * dentro de la suya): si devuelve error no escribió nada. Las existencias no bajan de 0 ni pasan de 999.
 */
export function mover(db: Consultas, m: Movimiento): Resultado {
	if (!Number.isInteger(m.cantidad) || m.cantidad === 0) return { error: 'Falta la cantidad' };
	const p = db
		.select({ tallas: producto.tallas })
		.from(producto)
		.where(eq(producto.id, m.productoId))
		.get();
	if (!p) return { error: 'Esta prenda ya no existe' };
	if (!Object.hasOwn(p.tallas, m.talla)) return { error: `La prenda no tiene talla ${m.talla}` };
	const antes = p.tallas[m.talla];
	const despues = (antes ?? 0) + m.cantidad;
	if (despues < 0) return { error: `Solo hay ${antes ?? 0} en talla ${m.talla}` };
	if (despues > CANTIDAD_MAX) return { error: `No pueden ser más de ${CANTIDAD_MAX}` };
	db.update(producto)
		.set({ tallas: { ...p.tallas, [m.talla]: despues } })
		.where(eq(producto.id, m.productoId))
		.run();
	db.insert(movimiento)
		.values({ ...m, nota: m.nota?.trim() || null })
		.run();
	return { antes, despues };
}

/** Los `limite` más nuevos del historial de una prenda; las ventas traen la clienta si se anotó. */
export function historial(db: Db, productoId: number, limite = 100) {
	return db
		.select({
			id: movimiento.id,
			talla: movimiento.talla,
			cantidad: movimiento.cantidad,
			motivo: movimiento.motivo,
			nota: movimiento.nota,
			fecha: movimiento.fecha,
			clienta: venta.clienta
		})
		.from(movimiento)
		.leftJoin(venta, eq(venta.id, movimiento.ventaId))
		.where(eq(movimiento.productoId, productoId))
		.orderBy(desc(movimiento.id))
		.limit(limite)
		.all();
}

/** Cuántos movimientos tiene una prenda, para "Mostrando 24 de 130" (#112). */
export const totalMovimientos = (db: Db, productoId: number) =>
	db
		.select({ n: sql<number>`count(*)` })
		.from(movimiento)
		.where(eq(movimiento.productoId, productoId))
		.get()!.n;
