// Productos en el panel (RA-03, RA-05): lista con búsqueda, visible/oculto y duplicar.
import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { vencido, type EstadoPrenda } from '../estado.ts';
import { anotarCambios } from './movimientos.ts';
import {
	cambiarExistencia,
	productoAgotado,
	type Cambio,
	type Existencias,
	type ModoInventario
} from '../inventario.ts';
import { buscable, buscar, type Buscable } from '../producto.ts';
import { referencia, type Lado } from '../referencia.ts';
import { hasta } from '../tienda.ts';
import type { Db } from './db/conexion.ts';
import { registrarNumero, siguienteNumero } from './db/numeros.ts';
import { catalogo, foto, producto, productoCatalogo, tipoPrenda } from './db/schema.ts';

export type FilaProducto = Buscable & {
	id: number;
	referencia: string;
	nombre: string;
	lado: Lado;
	precio: number | null;
	visible: boolean;
	/** Cantidad por talla (inventario, #19) */
	tallas: Existencias;
	/** Clave de la miniatura de la foto principal, si tiene */
	mini: string | null;
	catalogos: string[];
	/** #38 */
	estado: EstadoPrenda;
	apartadoHasta: string | null;
};

// #225: visibles y, con inventario, agotadas (todas sus tallas en 0, como en la tienda); #226: por encargo
export const FILTROS = [
	'todos',
	'mujer',
	'hombre',
	'apartadas',
	'encargo',
	'visibles',
	'ocultos',
	'agotadas'
] as const;
export type Filtro = (typeof FILTROS)[number];

/** Letra → nombre del tipo, para buscar por él. */
export const nombresDeTipos = (db: Db) =>
	new Map(
		db
			.select()
			.from(tipoPrenda)
			.all()
			.map((t) => [t.letra, t.nombre])
	);

/** Todas las prendas, las más nuevas primero. */
export function listarProductos(db: Db): FilaProducto[] {
	const minis = new Map<number, string>();
	for (const f of db.select().from(foto).orderBy(desc(foto.orden)).all()) {
		minis.set(f.productoId, f.urlMini); // queda la de orden más bajo: la principal
	}
	const tipos = nombresDeTipos(db);
	const catalogos = new Map<number, string[]>();
	const pertenece = db
		.select({ productoId: productoCatalogo.productoId, nombre: catalogo.nombre })
		.from(productoCatalogo)
		.innerJoin(catalogo, eq(catalogo.id, productoCatalogo.catalogoId))
		.orderBy(asc(catalogo.orden))
		.all();
	for (const { productoId, nombre } of pertenece) {
		catalogos.set(productoId, [...(catalogos.get(productoId) ?? []), nombre]);
	}
	return db
		.select()
		.from(producto)
		.orderBy(desc(producto.numero))
		.all()
		.map((p) => ({
			id: p.id,
			numero: p.numero,
			referencia: referencia(p.lado, p.tipo, p.numero),
			nombre: p.nombre,
			lado: p.lado,
			precio: p.precio,
			visible: p.visible,
			tallas: p.tallas,
			mini: minis.get(p.id) ?? null,
			catalogos: catalogos.get(p.id) ?? [],
			estado: p.estado,
			apartadoHasta: p.apartadoHasta,
			...buscable(p, tipos)
		}));
}

/** Si la prenda entra en el filtro. Con el inventario apagado no hay agotadas. */
const enFiltro = (p: FilaProducto, filtro: Filtro, modo: ModoInventario) =>
	filtro === 'todos'
		? true
		: filtro === 'visibles'
			? p.visible
			: filtro === 'ocultos'
				? !p.visible
				: filtro === 'apartadas' || filtro === 'encargo'
					? p.estado === (filtro === 'apartadas' ? 'apartado' : 'encargo')
					: filtro === 'agotadas'
						? productoAgotado(p.tallas, modo)
						: p.lado === filtro;

/**
 * Busca con `buscar` y filtra por lado, estado, visibilidad o agotadas.
 * shortcut: filtra en memoria; sobra para unos miles de prendas, pasar a SQL si crecen mucho más.
 */
export function filtrar(
	lista: FilaProducto[],
	q: string,
	filtro: Filtro,
	modo: ModoInventario = 'apagado'
): FilaProducto[] {
	return buscar(
		lista.filter((p) => enFiltro(p, filtro, modo)),
		q
	);
}

/**
 * La lista del panel (RA-03): busca y filtra sobre todas las prendas, pero manda solo las primeras `ver`
 * (#112). Los conteos de los filtros y los apartados vencidos son siempre de todas.
 */
export function listaDelPanel(
	db: Db,
	q: string,
	filtro: Filtro,
	ver?: string | null,
	modo: ModoInventario = 'apagado'
) {
	const todos = listarProductos(db);
	const lista = filtrar(todos, q, filtro, modo);
	return {
		cuentas: contar(todos, modo),
		vencidos: vencidos(todos),
		total: lista.length,
		productos: lista.slice(0, hasta(ver, lista.length))
	};
}

export function contar(
	lista: FilaProducto[],
	modo: ModoInventario = 'apagado'
): Record<Filtro, number> {
	return Object.fromEntries(
		FILTROS.map((f) => [f, lista.filter((p) => enFiltro(p, f, modo)).length])
	) as Record<Filtro, number>;
}

/**
 * El bloque Inventario del resumen de Ventas (#226): las cuentas de los filtros de Productos (las mismas,
 * para que cada número lleve a su filtro), y con inventario las tallas en 0; con cantidades, las unidades y
 * lo que valen a precio de lista (las prendas sin precio no suman valor).
 */
export function inventario(lista: FilaProducto[], modo: ModoInventario) {
	const cuentas = contar(lista, modo);
	const tallas = lista.flatMap((p) =>
		Object.values(p.tallas).map((n) => ({ n, precio: p.precio }))
	);
	const contadas = tallas.filter((t) => t.n !== null && t.n > 0);
	return {
		cuentas,
		tallasAgotadas: modo === 'apagado' ? null : tallas.filter((t) => t.n === 0).length,
		unidades: modo === 'cantidades' ? contadas.reduce((s, t) => s + t.n!, 0) : null,
		valor: modo === 'cantidades' ? contadas.reduce((s, t) => s + t.n! * (t.precio ?? 0), 0) : null
	};
}

/** Apartados cuya fecha ya pasó: el panel avisa y la dueña decide (RA-13: no se liberan solos). */
export const vencidos = (lista: FilaProducto[], hoy?: string) =>
	lista.filter((p) => p.estado === 'apartado' && vencido(p.apartadoHasta, hoy));

export function buscarPorNumero(db: Db, numero: number) {
	return db.select().from(producto).where(eq(producto.numero, numero)).get();
}

export function cambiarVisible(db: Db, numero: number, visible: boolean): boolean {
	return db.update(producto).set({ visible }).where(eq(producto.numero, numero)).run().changes > 0;
}

/**
 * "Ocultar" con varias marcadas (EP2): todas de una vez. Las que no existen se ignoran y las ya ocultas
 * cuentan como ocultas. Devuelve cuántas existen.
 */
export function ocultarPrendas(db: Db, numeros: number[]): number {
	if (!numeros.length) return 0;
	return db.transaction((tx) => {
		const dondeEstan = inArray(producto.numero, numeros);
		tx.update(producto).set({ visible: false }).where(dondeEstan).run();
		return tx
			.select({ n: sql<number>`count(*)` })
			.from(producto)
			.where(dondeEstan)
			.get()!.n;
	});
}

/** − / + o "Agotada" de una talla desde la lista (RI-03). Devuelve las tallas nuevas, o null si no existe. */
export function ajustarExistencia(
	db: Db,
	numero: number,
	talla: string,
	cambio: Cambio
): Existencias | null {
	return db.transaction((tx) => {
		const p = tx.select().from(producto).where(eq(producto.numero, numero)).get();
		if (!p || !Object.hasOwn(p.tallas, talla)) return null;
		const tallas = { ...p.tallas, [talla]: cambiarExistencia(p.tallas[talla], cambio) };
		tx.update(producto).set({ tallas }).where(eq(producto.id, p.id)).run();
		anotarCambios(tx, p.id, p.tallas, tallas);
		return tallas;
	});
}

/**
 * Copia todo menos las fotos y la referencia (RA-05). Queda oculta, porque sin fotos todavía
 * no está lista para la tienda, y al final de los mismos catálogos. Devuelve el número nuevo.
 */
export function duplicarProducto(db: Db, numero: number): number | null {
	return db.transaction((tx) => {
		const original = tx.select().from(producto).where(eq(producto.numero, numero)).get();
		if (!original) return null;
		const { id, creado, ...datos } = original;
		void creado;
		const nuevo = siguienteNumero(tx);
		const copia = tx
			.insert(producto)
			.values({ ...datos, numero: nuevo, nombre: `${datos.nombre} (copia)`, visible: false })
			.returning({ id: producto.id })
			.get();
		registrarNumero(tx, nuevo);
		anotarCambios(tx, copia.id, {}, datos.tallas, 'Al duplicar');
		const enCatalogos = tx
			.select({ catalogoId: productoCatalogo.catalogoId })
			.from(productoCatalogo)
			.where(eq(productoCatalogo.productoId, id))
			.all();
		for (const { catalogoId } of enCatalogos) {
			const ultimo = tx
				.select({ n: sql<number>`coalesce(max(${productoCatalogo.orden}), -1)` })
				.from(productoCatalogo)
				.where(eq(productoCatalogo.catalogoId, catalogoId))
				.get()!.n;
			tx.insert(productoCatalogo)
				.values({ productoId: copia.id, catalogoId, orden: ultimo + 1 })
				.run();
		}
		return nuevo;
	});
}

/** Lo que se pierde al borrar, para la confirmación (A8). */
export function resumenParaBorrar(db: Db, numero: number) {
	const p = buscarPorNumero(db, numero);
	if (!p) return null;
	const cuenta = (tabla: typeof foto | typeof productoCatalogo) =>
		db
			.select({ n: sql<number>`count(*)` })
			.from(tabla)
			.where(eq(tabla.productoId, p.id))
			.get()!.n;
	return {
		numero: p.numero,
		referencia: referencia(p.lado, p.tipo, p.numero),
		nombre: p.nombre,
		fotos: cuenta(foto),
		catalogos: cuenta(productoCatalogo)
	};
}
