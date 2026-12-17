// Ventas en el panel (RV-01 a RV-05, RP-05, D-052): anotar, anular y el historial. La cuenta vive en
// lib/ventas.ts; el inventario cambia en la misma transacción, con movimientos (lib/server/movimientos.ts).
import { and, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import { diaCR } from '../estado.ts';
import { cambiarExistencia } from '../inventario.ts';
import { normal } from '../producto.ts';
import { vigente } from '../promos.ts';
import { referencia } from '../referencia.ts';
import {
	CANTIDAD_VENTA_MAX,
	CLIENTA_MAX,
	cuentaVenta,
	leerColones,
	LINEAS_MAX,
	PAGOS,
	type LineaVenta,
	type Pago
} from '../ventas.ts';
import { modoInventario } from './ajustes.ts';
import type { Db } from './db/conexion.ts';
import { movimiento, producto, productoCatalogo, promo, venta, ventaItem } from './db/schema.ts';
import { anotarCambios, mover } from './movimientos.ts';
import { leerPromos } from './promos.ts';

/** Lo que manda la pantalla Nueva venta: una entrada por línea en el mismo orden. */
export type ValoresVenta = {
	lineas: { producto: number; talla: string; cantidad: number; precio: string; agotar: boolean }[];
	fecha: string;
	pago: string;
	clienta: string;
	descuento: string;
};

export function valoresDeVenta(fd: FormData): ValoresVenta {
	const texto = (k: string) => String(fd.get(k) ?? '').trim();
	const todos = (k: string) => fd.getAll(k).map(String);
	const tallas = todos('talla');
	const cantidades = todos('cantidad');
	const precios = todos('precio');
	const agotar = new Set(todos('agotar'));
	return {
		lineas: todos('producto').map((p, i) => ({
			producto: Number(p),
			talla: tallas[i] ?? '',
			cantidad: Number(cantidades[i]),
			precio: precios[i] ?? '',
			agotar: agotar.has(String(i))
		})),
		fecha: texto('fecha'),
		pago: texto('pago'),
		clienta: texto('clienta'),
		descuento: texto('descuento')
	};
}

const esDia = (t: string) =>
	/^\d{4}-\d{2}-\d{2}$/.test(t) && new Date(`${t}T00:00:00Z`).toISOString().startsWith(t);

/** Un error que deshace la transacción de la venta. */
class NoSeGuarda extends Error {}

/**
 * Anota la venta (RV-01, RV-02) y cambia el inventario según el modo (RV-03): `cantidades` baja las
 * tallas contadas (una sin contar no cambia), `agotados` marca agotadas las que se pidió, `apagado` no
 * toca nada. Si algo no se puede, no guarda nada.
 */
export function registrarVenta(
	db: Db,
	v: ValoresVenta,
	hoy = diaCR()
): { id: number; total: number } | { error: string } {
	if (!v.lineas.length) return { error: 'Agregue al menos una prenda.' };
	if (v.lineas.length > LINEAS_MAX) return { error: 'Son demasiadas prendas para una venta.' };
	if (!esDia(v.fecha)) return { error: 'Revise la fecha.' };
	if (v.fecha > hoy) return { error: 'La fecha no puede ser después de hoy.' };
	if (!(PAGOS as readonly string[]).includes(v.pago)) return { error: 'Elija cómo pagó.' };
	if (v.clienta.length > CLIENTA_MAX) return { error: 'El nombre de la clienta es muy largo.' };
	const descuento = v.descuento ? leerColones(v.descuento) : 0;
	if (descuento === null) return { error: 'Revise el descuento.' };

	const ids = v.lineas.map((l) => l.producto).filter(Number.isInteger);
	const prendas = new Map(
		db
			.select()
			.from(producto)
			.where(inArray(producto.id, ids))
			.all()
			.map((p) => [p.id, { ...p, referencia: referencia(p.lado, p.tipo, p.numero) }])
	);
	const catalogos = db
		.select()
		.from(productoCatalogo)
		.where(inArray(productoCatalogo.productoId, ids))
		.all();

	const lineas: (LineaVenta & { id: number; talla: string | null })[] = [];
	for (const l of v.lineas) {
		const p = prendas.get(l.producto);
		if (!p) return { error: 'Una de las prendas ya no existe. Quítela y vuelva a buscarla.' };
		const conTallas = Object.keys(p.tallas).length > 0;
		if (conTallas ? !(l.talla in p.tallas) : l.talla !== '')
			return { error: `${p.referencia}: elija la talla.` };
		if (!Number.isInteger(l.cantidad) || l.cantidad < 1 || l.cantidad > CANTIDAD_VENTA_MAX)
			return { error: `${p.referencia}: revise la cantidad.` };
		const precio = leerColones(l.precio);
		if (precio === null) return { error: `${p.referencia}: falta el precio.` };
		lineas.push({
			id: p.id,
			numero: p.numero,
			catalogos: catalogos.filter((c) => c.productoId === p.id).map((c) => c.catalogoId),
			talla: conTallas ? l.talla : null,
			cantidad: l.cantidad,
			precioLista: p.precio,
			precio
		});
	}

	const promos = leerPromos(db).filter((p) => vigente(p, v.fecha));
	const cuenta = cuentaVenta(lineas, promos, descuento);
	if (descuento > cuenta.tope) return { error: 'El descuento es más que el total.' };

	const modo = modoInventario(db);
	try {
		return db.transaction((tx) => {
			const { id } = tx
				.insert(venta)
				.values({
					fecha: v.fecha,
					clienta: v.clienta || null,
					pago: v.pago as Pago,
					descuento,
					total: cuenta.total
				})
				.returning({ id: venta.id })
				.get();
			tx.insert(ventaItem)
				.values(
					cuenta.filas.map((f) => {
						const l = lineas[f.linea];
						const p = prendas.get(l.id)!;
						return {
							ventaId: id,
							productoId: l.id,
							referencia: p.referencia,
							nombre: p.nombre,
							talla: l.talla,
							cantidad: f.cantidad,
							precioLista: l.precioLista,
							pagado: f.pagado,
							promoId: f.promoId
						};
					})
				)
				.run();

			v.lineas.forEach((original, i) => {
				const l = lineas[i];
				if (l.talla === null) return;
				const p = prendas.get(l.id)!;
				if (modo === 'cantidades') {
					// Leer de nuevo: otra línea pudo bajar la misma talla
					const actual = tx
						.select({ tallas: producto.tallas })
						.from(producto)
						.where(eq(producto.id, l.id))
						.get()!.tallas[l.talla];
					if (actual === null) return; // sin contar: no hay qué bajar
					const r = mover(tx, {
						productoId: l.id,
						talla: l.talla,
						cantidad: -l.cantidad,
						motivo: 'venta',
						ventaId: id
					});
					if ('error' in r) throw new NoSeGuarda(`${p.referencia}: ${r.error}.`);
				} else if (modo === 'agotados' && original.agotar) {
					const antes = tx
						.select({ tallas: producto.tallas })
						.from(producto)
						.where(eq(producto.id, l.id))
						.get()!.tallas;
					const despues = {
						...antes,
						[l.talla]: cambiarExistencia(antes[l.talla], { agotada: true })
					};
					tx.update(producto).set({ tallas: despues }).where(eq(producto.id, l.id)).run();
					anotarCambios(tx, l.id, antes, despues, 'Venta');
				}
			});
			return { id, total: cuenta.total };
		});
	} catch (e) {
		if (e instanceof NoSeGuarda) return { error: e.message };
		throw e;
	}
}

/**
 * Anula la venta (RV-04): deja de sumar y devuelve las unidades que bajó, con movimientos "Venta anulada"
 * (RI-08). Una talla que ya no existe en la prenda no se devuelve: anular siempre se puede.
 */
export function anularVenta(db: Db, id: number): { error?: string } {
	return db.transaction((tx) => {
		const v = tx.select().from(venta).where(eq(venta.id, id)).get();
		if (!v) return { error: 'Esta venta no existe.' };
		if (v.anulada) return { error: 'Esta venta ya estaba anulada.' };
		tx.update(venta).set({ anulada: true }).where(eq(venta.id, id)).run();
		const bajadas = tx
			.select()
			.from(movimiento)
			.where(and(eq(movimiento.ventaId, id), eq(movimiento.motivo, 'venta')))
			.all();
		for (const m of bajadas) {
			mover(tx, {
				productoId: m.productoId,
				talla: m.talla,
				cantidad: -m.cantidad,
				motivo: 'anulacion',
				ventaId: id
			});
		}
		return {};
	});
}

/** Una venta con sus filas y el nombre de la promo de cada una. */
export function leerVenta(db: Db, id: number) {
	const v = db.select().from(venta).where(eq(venta.id, id)).get();
	if (!v) return null;
	const filas = db
		.select({
			id: ventaItem.id,
			productoId: ventaItem.productoId,
			referencia: ventaItem.referencia,
			nombre: ventaItem.nombre,
			talla: ventaItem.talla,
			cantidad: ventaItem.cantidad,
			precioLista: ventaItem.precioLista,
			pagado: ventaItem.pagado,
			promo: promo.nombre
		})
		.from(ventaItem)
		.leftJoin(promo, eq(promo.id, ventaItem.promoId))
		.where(eq(ventaItem.ventaId, id))
		.orderBy(ventaItem.id)
		.all();
	return { ...v, filas };
}

export type FilaHistorial = {
	id: number;
	total: number;
	pago: Pago;
	clienta: string | null;
	anulada: boolean;
	/** "MV-001 Vestido color café · M × 2", la primera prenda */
	primera: string;
	/** Cuántas prendas más (unidades) */
	mas: number;
};

/**
 * Historial por día con el total del día (RV-05); las anuladas se ven pero no suman. Busca por clienta,
 * nombre o referencia, sin importar tildes.
 * shortcut: lee todas las ventas y filtra en memoria; sobra para miles de ventas, pasar a SQL si crecen mucho más.
 */
export function historialVentas(db: Db, q = '', limite = 100) {
	const filas = db
		.select({
			ventaId: ventaItem.ventaId,
			referencia: ventaItem.referencia,
			nombre: ventaItem.nombre,
			talla: ventaItem.talla,
			cantidad: ventaItem.cantidad
		})
		.from(ventaItem)
		.orderBy(ventaItem.id)
		.all();
	// Las filas de la misma prenda y talla (con y sin promo) se juntan: es una sola prenda para la dueña
	const porVenta = new Map<number, typeof filas>();
	for (const f of filas) {
		const suyas = porVenta.get(f.ventaId) ?? [];
		const igual = suyas.find((x) => x.referencia === f.referencia && x.talla === f.talla);
		if (igual) igual.cantidad += f.cantidad;
		else porVenta.set(f.ventaId, [...suyas, { ...f }]);
	}
	const buscado = normal(q.trim());
	const ventas = db
		.select()
		.from(venta)
		.orderBy(desc(venta.fecha), desc(venta.id))
		.all()
		.filter((v) => {
			if (!buscado) return true;
			const textos = [
				v.clienta ?? '',
				...(porVenta.get(v.id) ?? []).flatMap((f) => [f.nombre, f.referencia])
			];
			return textos.some((t) => normal(t).includes(buscado));
		});

	const dias: { fecha: string; total: number; ventas: FilaHistorial[] }[] = [];
	for (const v of ventas.slice(0, limite)) {
		const suyas = porVenta.get(v.id) ?? [];
		const f = suyas[0];
		let dia = dias.at(-1);
		if (dia?.fecha !== v.fecha) dias.push((dia = { fecha: v.fecha, total: 0, ventas: [] }));
		if (!v.anulada) dia.total += v.total;
		dia.ventas.push({
			id: v.id,
			total: v.total,
			pago: v.pago,
			clienta: v.clienta,
			anulada: v.anulada,
			primera: f
				? `${f.referencia} ${f.nombre}${f.talla ? ` · ${f.talla}` : ''}${f.cantidad > 1 ? ` × ${f.cantidad}` : ''}`
				: '',
			mas: suyas.slice(1).reduce((s, x) => s + x.cantidad, 0)
		});
	}
	return { dias, hayMas: ventas.length > limite };
}

/**
 * Lo cobrado por línea (D-073): `pagado` lleva la promo, y el descuento a mano de la venta se reparte al
 * leer entre sus líneas, en proporción a `pagado` y con el mayor resto, en colones enteros. Así los netos
 * de una venta suman su `total` exacto, también en las ventas guardadas antes. `donde` filtra ventas
 * enteras: el reparto necesita todas sus líneas.
 */
export function lineasNetas(db: Db, donde: SQL | undefined) {
	const filas = db
		.select({
			ventaId: ventaItem.ventaId,
			productoId: ventaItem.productoId,
			referencia: ventaItem.referencia,
			nombre: ventaItem.nombre,
			cantidad: ventaItem.cantidad,
			pagado: ventaItem.pagado,
			promoId: ventaItem.promoId,
			descuento: venta.descuento
		})
		.from(ventaItem)
		.innerJoin(venta, eq(venta.id, ventaItem.ventaId))
		.where(donde)
		.orderBy(ventaItem.id)
		.all();
	return [...Map.groupBy(filas, (f) => f.ventaId).values()].flatMap((suyas) => {
		const partes = repartir(
			suyas[0].descuento,
			suyas.map((f) => f.pagado)
		);
		return suyas.map(({ descuento, ...f }, k) => ({ ...f, neto: f.pagado - partes[k] }));
	});
}

/**
 * `monto` en partes enteras proporcionales a `pesos` que suman `monto` exacto: los colones del redondeo
 * van uno a uno a la de mayor resto y, a igual resto, a la más cara.
 */
function repartir(monto: number, pesos: number[]) {
	const suma = pesos.reduce((s, p) => s + p, 0);
	if (suma === 0) return pesos.map(() => 0);
	const partes = pesos.map((p) => Math.floor((monto * p) / suma));
	const sobra = monto - partes.reduce((s, x) => s + x, 0);
	pesos
		.map((p, k) => ({ k, resto: (monto * p) % suma, p }))
		.sort((a, b) => b.resto - a.resto || b.p - a.p)
		.slice(0, sobra)
		.forEach(({ k }) => partes[k]++);
	return partes;
}

/** Cuánto se vendió con cada promo, sin las anuladas (RP-05): lo cobrado, con el descuento a mano. */
export function vendidoPorPromo(db: Db): Map<number, number> {
	const vendido = new Map<number, number>();
	for (const l of lineasNetas(db, eq(venta.anulada, false))) {
		if (l.promoId !== null) vendido.set(l.promoId, (vendido.get(l.promoId) ?? 0) + l.neto);
	}
	return vendido;
}
