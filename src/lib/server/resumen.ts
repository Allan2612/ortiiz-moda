// Resumen de ventas (RV-06 a RV-08, #43, D-053): SQL con agregados sobre venta y venta_item, sin
// precalcular. Las anuladas no cuentan. Cada periodo va del primer día a hoy y se compara con el mismo
// tramo del periodo anterior (1 al 14 de diciembre contra 1 al 14 de noviembre).
import { and, asc, between, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { diaCR, sumarDias } from '../estado.ts';
import { QUEDAN_HASTA } from '../inventario.ts';
import { normal } from '../producto.ts';
import { aplica, vigente } from '../promos.ts';
import type { Pago } from '../ventas.ts';
import { modoInventario } from './ajustes.ts';
import type { Db } from './db/conexion.ts';
import { catalogo, foto, producto, productoCatalogo, venta, ventaItem } from './db/schema.ts';
import { leerPromos } from './promos.ts';

export const PERIODOS = ['semana', 'mes', 'ano'] as const;
export type Periodo = (typeof PERIODOS)[number];

const nombreMes = (dia: string) =>
	new Date(`${dia}T12:00:00Z`).toLocaleDateString('es-CR', { month: 'long', timeZone: 'UTC' });
const finDeMes = (anio: number, mes: number) =>
	new Date(Date.UTC(anio, mes, 0)).toISOString().slice(0, 10); // mes 1-12: día 0 del siguiente

/** Del primer día del periodo a hoy, y el mismo tramo del anterior. */
export function rango(periodo: Periodo, hoy = diaCR()) {
	const [a, m, d] = hoy.split('-').map(Number);
	if (periodo === 'semana') {
		const lunes = sumarDias(hoy, -((new Date(`${hoy}T12:00:00Z`).getUTCDay() + 6) % 7));
		return {
			desde: lunes,
			hasta: hoy,
			antesDesde: sumarDias(lunes, -7),
			antesHasta: sumarDias(hoy, -7),
			nombre: 'Semana',
			antes: 'la semana pasada',
			porMes: false
		};
	}
	if (periodo === 'mes') {
		const [pa, pm] = m === 1 ? [a - 1, 12] : [a, m - 1];
		const antesDesde = `${pa}-${String(pm).padStart(2, '0')}-01`;
		const fin = finDeMes(pa, pm);
		const mismo = `${antesDesde.slice(0, 8)}${String(d).padStart(2, '0')}`;
		const nombre = nombreMes(hoy);
		return {
			desde: `${hoy.slice(0, 8)}01`,
			hasta: hoy,
			antesDesde,
			antesHasta: mismo < fin ? mismo : fin,
			nombre: nombre[0].toUpperCase() + nombre.slice(1),
			antes: nombreMes(antesDesde),
			porMes: false
		};
	}
	const mmdd = hoy.slice(5) === '02-29' ? '02-28' : hoy.slice(5);
	return {
		desde: `${a}-01-01`,
		hasta: hoy,
		antesDesde: `${a - 1}-01-01`,
		antesHasta: `${a - 1}-${mmdd}`,
		nombre: String(a),
		antes: String(a - 1),
		porMes: true
	};
}

/** Cambio porcentual redondeado; null (no se compara) si alguno de los dos tramos está vacío. */
const cambio = (ahora: number, antes: number) =>
	ahora > 0 && antes > 0 ? Math.round(((ahora - antes) / antes) * 100) : null;

/**
 * Adónde lleva el aviso de un periodo sin ventas (#114): el resumen no navega a periodos pasados, así que
 * si la última venta es de este mes se ofrece el mes, si es de este año el año y si no, el historial.
 */
export const haciaUltima = (ultima: string, hoy = diaCR()) =>
	ultima.slice(0, 7) === hoy.slice(0, 7)
		? 'mes'
		: ultima.slice(0, 4) === hoy.slice(0, 4)
			? 'ano'
			: 'historial';

export function resumenVentas(db: Db, periodo: Periodo, hoy = diaCR()) {
	const r = rango(periodo, hoy);
	const valida = (desde: string, hasta: string) =>
		and(eq(venta.anulada, false), between(venta.fecha, desde, hasta));

	const cifras = (desde: string, hasta: string) => {
		const v = db
			.select({
				ventas: sql<number>`count(*)`,
				total: sql<number>`coalesce(sum(${venta.total}), 0)`
			})
			.from(venta)
			.where(valida(desde, hasta))
			.get()!;
		const { prendas } = db
			.select({ prendas: sql<number>`coalesce(sum(${ventaItem.cantidad}), 0)` })
			.from(ventaItem)
			.innerJoin(venta, eq(venta.id, ventaItem.ventaId))
			.where(valida(desde, hasta))
			.get()!;
		return { ...v, prendas, promedio: v.ventas ? Math.round(v.total / v.ventas) : 0 };
	};
	const ahora = cifras(r.desde, r.hasta);
	const antes = cifras(r.antesDesde, r.antesHasta);

	// Ventas por día (por mes en el año): una barra por cada día del tramo, también los de ₡0
	const grupo = r.porMes ? sql<string>`substr(${venta.fecha}, 1, 7)` : sql<string>`${venta.fecha}`;
	const sumas = new Map(
		db
			.select({ clave: grupo, total: sql<number>`sum(${venta.total})` })
			.from(venta)
			.where(valida(r.desde, r.hasta))
			.groupBy(grupo)
			.all()
			.map((f) => [f.clave, f.total])
	);
	const barras: { clave: string; total: number }[] = [];
	if (r.porMes) {
		for (let mes = 1; mes <= Number(hoy.slice(5, 7)); mes++) {
			const clave = `${hoy.slice(0, 4)}-${String(mes).padStart(2, '0')}`;
			barras.push({ clave, total: sumas.get(clave) ?? 0 });
		}
	} else {
		for (let dia = r.desde; dia <= r.hasta; dia = sumarDias(dia, 1)) {
			barras.push({ clave: dia, total: sumas.get(dia) ?? 0 });
		}
	}

	// Lo más vendido, por referencia (sigue aunque se borre la prenda)
	const top = db
		.select({
			referencia: ventaItem.referencia,
			nombre: sql<string>`max(${ventaItem.nombre})`,
			productoId: sql<number | null>`max(${ventaItem.productoId})`,
			unidades: sql<number>`sum(${ventaItem.cantidad})`
		})
		.from(ventaItem)
		.innerJoin(venta, eq(venta.id, ventaItem.ventaId))
		.where(valida(r.desde, r.hasta))
		.groupBy(ventaItem.referencia)
		.orderBy(desc(sql`sum(${ventaItem.cantidad})`), desc(sql`sum(${ventaItem.pagado})`))
		.limit(5)
		.all();
	const ids = top.flatMap((t) => t.productoId ?? []);
	const minis = new Map<number, string>();
	for (const f of db
		.select({ productoId: foto.productoId, mini: foto.urlMini })
		.from(foto)
		.where(inArray(foto.productoId, ids))
		.orderBy(desc(foto.orden))
		.all()) {
		minis.set(f.productoId, f.mini); // queda la de orden más bajo: la principal
	}

	// Por lado: la primera letra de la referencia (M o H), así cuenta aunque se borre la prenda
	const lados = db
		.select({
			lado: sql<string>`substr(${ventaItem.referencia}, 1, 1)`,
			total: sql<number>`sum(${ventaItem.pagado})`
		})
		.from(ventaItem)
		.innerJoin(venta, eq(venta.id, ventaItem.ventaId))
		.where(valida(r.desde, r.hasta))
		.groupBy(sql`substr(${ventaItem.referencia}, 1, 1)`)
		.all();
	const mujer = lados.find((l) => l.lado === 'M')?.total ?? 0;
	const hombre = lados.find((l) => l.lado === 'H')?.total ?? 0;

	// Por catálogo: una prenda en dos catálogos suma en los dos
	const porCatalogo = db
		.select({
			id: catalogo.id,
			nombre: catalogo.nombre,
			lado: catalogo.lado,
			total: sql<number>`sum(${ventaItem.pagado})`
		})
		.from(ventaItem)
		.innerJoin(venta, eq(venta.id, ventaItem.ventaId))
		.innerJoin(productoCatalogo, eq(productoCatalogo.productoId, ventaItem.productoId))
		.innerJoin(catalogo, eq(catalogo.id, productoCatalogo.catalogoId))
		.where(valida(r.desde, r.hasta))
		.groupBy(catalogo.id)
		.orderBy(desc(sql`sum(${ventaItem.pagado})`))
		.all();
	// "Otoño / Invierno" puede estar en Mujer y en Hombre: entonces se dice cuál
	const catalogos = porCatalogo.map((c) => ({
		id: c.id,
		total: c.total,
		nombre: porCatalogo.some((o) => o.id !== c.id && o.nombre === c.nombre)
			? `${c.nombre} · ${c.lado === 'mujer' ? 'Mujer' : 'Hombre'}`
			: c.nombre
	}));

	const pagos = db
		.select({ pago: venta.pago, total: sql<number>`sum(${venta.total})` })
		.from(venta)
		.where(valida(r.desde, r.hasta))
		.groupBy(venta.pago)
		.orderBy(desc(sql`sum(${venta.total})`))
		.all();

	const { ultimaVenta } = db
		.select({ ultimaVenta: sql<string | null>`max(${venta.fecha})` })
		.from(venta)
		.where(eq(venta.anulada, false))
		.get()!;

	return {
		periodo,
		rango: r,
		ahora,
		cambio: {
			total: cambio(ahora.total, antes.total),
			promedio: cambio(ahora.promedio, antes.promedio)
		},
		barras,
		top: top.map((t) => ({
			...t,
			mini: t.productoId ? (minis.get(t.productoId) ?? null) : null
		})),
		lados: { mujer, hombre },
		catalogos,
		pagos: pagos as { pago: Pago; total: number }[],
		porAcabarse: porAcabarse(db, r.desde, r.hasta),
		regalo: cercaDelRegalo(db, hoy),
		ultimaVenta,
		hacia: ultimaVenta ? haciaUltima(ultimaVenta, hoy) : null
	};
}

/**
 * Tallas con 1 a 3 unidades de las prendas que se vendieron en el periodo (solo en modo cantidades),
 * las más vendidas primero.
 */
function porAcabarse(db: Db, desde: string, hasta: string) {
	if (modoInventario(db) !== 'cantidades') return null;
	const vendidas = db
		.select({
			productoId: ventaItem.productoId,
			unidades: sql<number>`sum(${ventaItem.cantidad})`
		})
		.from(ventaItem)
		.innerJoin(venta, eq(venta.id, ventaItem.ventaId))
		.where(
			and(
				eq(venta.anulada, false),
				between(venta.fecha, desde, hasta),
				isNotNull(ventaItem.productoId)
			)
		)
		.groupBy(ventaItem.productoId)
		.orderBy(desc(sql`sum(${ventaItem.cantidad})`))
		.all();
	const prendas = new Map(
		db
			.select()
			.from(producto)
			.where(
				inArray(
					producto.id,
					vendidas.map((v) => v.productoId!)
				)
			)
			.all()
			.map((p) => [p.id, p])
	);
	return vendidas
		.flatMap((v) => {
			const p = prendas.get(v.productoId!);
			if (!p) return [];
			return Object.entries(p.tallas)
				.filter(([, n]) => n !== null && n >= 1 && n <= QUEDAN_HASTA)
				.map(([talla, n]) => ({ numero: p.numero, nombre: p.nombre, talla, quedan: n! }));
		})
		.slice(0, 6);
}

/**
 * Clientas cerca del regalo (RV-08): con la promo de regalo vigente ("4 prendas en el mes"), las que
 * este mes llevan una menos o ya llegaron. Cuenta las prendas de la promo en ventas con nombre;
 * "Ana" y "ana " son la misma clienta.
 */
export function cercaDelRegalo(db: Db, hoy = diaCR()) {
	const promo = leerPromos(db)
		.filter((p) => p.tipo === 'regalo' && vigente(p, hoy) && p.cantidad)
		.sort((a, b) => a.id - b.id)[0];
	if (!promo) return null;
	const filas = db
		.select({
			clienta: venta.clienta,
			cantidad: ventaItem.cantidad,
			productoId: ventaItem.productoId
		})
		.from(ventaItem)
		.innerJoin(venta, eq(venta.id, ventaItem.ventaId))
		.where(
			and(
				eq(venta.anulada, false),
				between(venta.fecha, `${hoy.slice(0, 8)}01`, hoy),
				isNotNull(venta.clienta)
			)
		)
		.orderBy(asc(venta.id))
		.all();
	const prendas = new Map(
		db
			.select({ id: producto.id, numero: producto.numero, precio: producto.precio })
			.from(producto)
			.all()
			.map((p) => [p.id, p])
	);
	const enCatalogos = new Map<number, number[]>();
	for (const c of db.select().from(productoCatalogo).all()) {
		enCatalogos.set(c.productoId, [...(enCatalogos.get(c.productoId) ?? []), c.catalogoId]);
	}
	const porClienta = new Map<string, { nombre: string; lleva: number }>();
	for (const f of filas) {
		const p = f.productoId ? prendas.get(f.productoId) : undefined;
		// Una prenda borrada solo cuenta si la promo es de toda la tienda
		const entra = p
			? aplica(promo, { numero: p.numero, precio: 0, catalogos: enCatalogos.get(p.id) ?? [] })
			: promo.alcance === 'todo';
		if (!entra) continue;
		const clave = normal(f.clienta!.trim());
		const c = porClienta.get(clave) ?? { nombre: f.clienta!.trim(), lleva: 0 };
		c.lleva += f.cantidad;
		porClienta.set(clave, c);
	}
	const meta = promo.cantidad!;
	return {
		regalo: promo.regalo ?? 'regalo',
		meta,
		clientas: [...porClienta.values()]
			.filter((c) => c.lleva >= meta - 1)
			.sort((a, b) => b.lleva - a.lleva || a.nombre.localeCompare(b.nombre))
	};
}

/** Ficha de ventas de una prenda (RV-07): unidades, ingresos y la última venta. */
export function ventasDePrenda(db: Db, productoId: number) {
	const r = db
		.select({
			unidades: sql<number>`coalesce(sum(${ventaItem.cantidad}), 0)`,
			ingresos: sql<number>`coalesce(sum(${ventaItem.pagado}), 0)`,
			ultima: sql<string | null>`max(${venta.fecha})`
		})
		.from(ventaItem)
		.innerJoin(venta, eq(venta.id, ventaItem.ventaId))
		.where(and(eq(venta.anulada, false), eq(ventaItem.productoId, productoId)))
		.get()!;
	return r;
}
