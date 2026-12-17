// Catálogos en el panel (RA-07): lista por lado, crear y editar con portada, visible y orden.
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm';
import { leerEncuadre, type Encuadre } from '../encuadre.ts';
import { moverEn } from '../ordenar.ts';
import type { Lado } from '../referencia.ts';
import { miniDe } from '../producto.ts';
import type { Db } from './db/conexion.ts';
import { catalogo, foto, producto, productoCatalogo } from './db/schema.ts';
import { slug } from './db/seed.ts';
import { archivosDe } from './producto.ts';
import { listarProductos, type FilaProducto } from './productos.ts';

export type FilaCatalogo = {
	id: number;
	nombre: string;
	visible: boolean;
	prendas: number;
	/** Miniatura de la portada, si tiene */
	portada: string | null;
	/** Sin portada: miniaturas de las 3 primeras prendas con foto (D-014) */
	collage: string[];
};

export function listarCatalogos(db: Db, lado: Lado): FilaCatalogo[] {
	const filas = db
		.select()
		.from(catalogo)
		.where(eq(catalogo.lado, lado))
		.orderBy(asc(catalogo.orden), asc(catalogo.id))
		.all();
	return filas.map((c) => {
		const prendas = db
			.select({ n: sql<number>`count(*)` })
			.from(productoCatalogo)
			.where(eq(productoCatalogo.catalogoId, c.id))
			.get()!.n;
		// shortcut: una consulta por catálogo; son unos 10 por lado, juntar en una si pasan de 50
		const collage = c.portadaUrl
			? []
			: db
					.select({ mini: foto.urlMini, orden: foto.orden, productoId: foto.productoId })
					.from(productoCatalogo)
					.innerJoin(foto, eq(foto.productoId, productoCatalogo.productoId))
					.where(eq(productoCatalogo.catalogoId, c.id))
					.orderBy(asc(productoCatalogo.orden), asc(foto.orden))
					.all()
					.filter((f, i, todas) => todas.findIndex((x) => x.productoId === f.productoId) === i)
					.slice(0, 3)
					.map((f) => f.mini);
		return {
			id: c.id,
			nombre: c.nombre,
			visible: c.visible,
			prendas,
			portada: c.portadaUrl ? miniDe(c.portadaUrl) : null,
			collage
		};
	});
}

/** Lo que muestra "Todo" en la tienda para ese lado. */
export const prendasVisibles = (db: Db, lado: Lado) =>
	db
		.select({ n: sql<number>`count(*)` })
		.from(producto)
		.where(and(eq(producto.lado, lado), eq(producto.visible, true)))
		.get()!.n;

export function cambiarVisibleCatalogo(db: Db, id: number, visible: boolean): boolean {
	return db.update(catalogo).set({ visible }).where(eq(catalogo.id, id)).run().changes > 0;
}

/** Guarda el orden de un lado tal como quedó al arrastrar. Tiene que traer todos sus catálogos. */
export function ordenarCatalogos(db: Db, lado: Lado, ids: number[]): boolean {
	const delLado = db
		.select({ id: catalogo.id })
		.from(catalogo)
		.where(eq(catalogo.lado, lado))
		.all()
		.map((c) => c.id);
	if (ids.length !== delLado.length || !delLado.every((id) => ids.includes(id))) return false;
	db.transaction((tx) =>
		ids.forEach((id, orden) => tx.update(catalogo).set({ orden }).where(eq(catalogo.id, id)).run())
	);
	return true;
}

/** Sube (-1) o baja (+1) un lugar: la alternativa a arrastrar, también sin JavaScript. */
export function moverCatalogo(db: Db, id: number, paso: -1 | 1): boolean {
	const c = db.select().from(catalogo).where(eq(catalogo.id, id)).get();
	if (!c) return false;
	const ids = listarCatalogos(db, c.lado).map((x) => x.id);
	const i = ids.indexOf(id);
	const j = i + paso;
	if (j < 0 || j >= ids.length) return true;
	[ids[i], ids[j]] = [ids[j], ids[i]];
	return ordenarCatalogos(db, c.lado, ids);
}

export type ValoresCatalogo = {
	nombre: string;
	lado: Lado;
	descripcion: string;
	visible: boolean;
	/** Clave de la foto de portada, o vacío */
	portada: string;
	/** Encuadre de la portada (#151, JSON con el original), o vacío si se subió antes de encuadrar */
	encuadre: string;
};
export type ErroresCatalogo = Partial<Record<keyof ValoresCatalogo | 'general', string>>;

const CLAVE_FOTO = /^fotos\/[0-9a-f]{16}\.webp$/;

export function valoresDeFormulario(fd: FormData): ValoresCatalogo {
	const texto = (k: string) => String(fd.get(k) ?? '').trim();
	return {
		nombre: texto('nombre'),
		lado: texto('lado') === 'hombre' ? 'hombre' : 'mujer',
		descripcion: texto('descripcion'),
		visible: fd.get('visible') === 'on',
		portada: texto('portada'),
		encuadre: texto('encuadre')
	};
}

export function valoresDeCatalogo(db: Db, id: number): ValoresCatalogo | null {
	const c = db.select().from(catalogo).where(eq(catalogo.id, id)).get();
	if (!c) return null;
	return {
		nombre: c.nombre,
		lado: c.lado,
		descripcion: c.descripcion ?? '',
		visible: c.visible,
		portada: c.portadaUrl ?? '',
		encuadre: c.portadaEncuadre ? JSON.stringify(c.portadaEncuadre) : ''
	};
}

export const prendasDe = (db: Pick<Db, 'select'>, id: number) =>
	db
		.select({ n: sql<number>`count(*)` })
		.from(productoCatalogo)
		.where(eq(productoCatalogo.catalogoId, id))
		.get()!.n;

type Resultado =
	| { id: number; quitadas: string[]; errores?: undefined }
	| { errores: ErroresCatalogo; id?: undefined; quitadas?: undefined };

/**
 * Crea (`id` null) o edita un catálogo. El slug se elige al crear y no cambia al renombrar,
 * para que los links ya compartidos sigan funcionando (D-031). Devuelve la portada vieja si se cambió.
 */
export function guardarCatalogo(db: Db, v: ValoresCatalogo, id: number | null): Resultado {
	const e: ErroresCatalogo = {};
	if (!v.nombre) e.nombre = 'Escriba el nombre del catálogo';
	else if (v.nombre.length > 60) e.nombre = 'El nombre es muy largo (máximo 60 letras)';
	else if (!slug(v.nombre)) e.nombre = 'El nombre necesita al menos una letra o número';
	if (v.descripcion.length > 300) e.descripcion = 'Es muy larga (máximo 300 letras)';
	if (v.portada && !CLAVE_FOTO.test(v.portada)) e.portada = 'La portada no es válida';
	if (Object.keys(e).length) return { errores: e };

	return db.transaction((tx) => {
		const previo = id ? tx.select().from(catalogo).where(eq(catalogo.id, id)).get() : undefined;
		if (id && !previo) return { errores: { general: 'Este catálogo ya no existe' } };

		const repetido = tx
			.select()
			.from(catalogo)
			.where(
				and(
					eq(catalogo.lado, v.lado),
					sql`lower(${catalogo.nombre}) = lower(${v.nombre})`,
					previo ? ne(catalogo.id, previo.id) : undefined
				)
			)
			.get();
		if (repetido)
			return { errores: { nombre: `Ya hay un catálogo "${repetido.nombre}" en ese lado` } };

		// Una prenda solo va en catálogos de su lado
		if (previo && previo.lado !== v.lado && prendasDe(tx, previo.id) > 0) {
			return { errores: { lado: 'Tiene prendas: para cambiarlo de lado, primero quítelas' } };
		}

		const campos = {
			nombre: v.nombre,
			lado: v.lado,
			descripcion: v.descripcion || null,
			visible: v.visible,
			portadaUrl: v.portada || null,
			// Sin portada no hay encuadre; uno roto se olvida (la portada horneada sigue sirviendo)
			portadaEncuadre: v.portada ? leerEncuadre(v.encuadre) : null
		};
		if (previo) {
			tx.update(catalogo).set(campos).where(eq(catalogo.id, previo.id)).run();
			// Lo que ya no se usa: la portada vieja y su original, si la nueva no sale del mismo
			const sigue = new Set(archivosDePortada(campos.portadaUrl, campos.portadaEncuadre));
			const quitadas = archivosDePortada(previo.portadaUrl, previo.portadaEncuadre).filter(
				(c) => !sigue.has(c)
			);
			return { id: previo.id, quitadas };
		}

		// Slug libre en el lado: "verano", "verano-2"…
		const base = slug(v.nombre);
		const usados = new Set(
			tx
				.select({ slug: catalogo.slug })
				.from(catalogo)
				.where(eq(catalogo.lado, v.lado))
				.all()
				.map((c) => c.slug)
		);
		let libre = base;
		for (let n = 2; usados.has(libre); n++) libre = `${base}-${n}`;
		const orden =
			tx
				.select({ n: sql<number>`coalesce(max(${catalogo.orden}), -1)` })
				.from(catalogo)
				.where(eq(catalogo.lado, v.lado))
				.get()!.n + 1;
		const nuevo = tx
			.insert(catalogo)
			.values({ ...campos, slug: libre, orden })
			.returning({ id: catalogo.id })
			.get();
		return { id: nuevo.id, quitadas: [] };
	});
}

// ── Prendas dentro de un catálogo (RA-08): cada catálogo tiene su propio orden ──

const idsEnCatalogo = (db: Db, catalogoId: number) =>
	db
		.select({ id: productoCatalogo.productoId })
		.from(productoCatalogo)
		.where(eq(productoCatalogo.catalogoId, catalogoId))
		.orderBy(asc(productoCatalogo.orden), asc(productoCatalogo.productoId))
		.all()
		.map((r) => r.id);

/** Las prendas del catálogo en su orden, ocultas incluidas. */
export function prendasDelCatalogo(db: Db, catalogoId: number): FilaProducto[] {
	const ids = idsEnCatalogo(db, catalogoId);
	const porId = new Map(listarProductos(db).map((p) => [p.id, p]));
	return ids.map((id) => porId.get(id)!);
}

/** Prendas del mismo lado que todavía no están en el catálogo, las más nuevas primero. */
export function prendasParaAgregar(db: Db, catalogoId: number): FilaProducto[] {
	const c = db.select().from(catalogo).where(eq(catalogo.id, catalogoId)).get();
	if (!c) return [];
	const ya = new Set(idsEnCatalogo(db, catalogoId));
	return listarProductos(db).filter((p) => p.lado === c.lado && !ya.has(p.id));
}

/** Guarda el orden tal como quedó al arrastrar. Tiene que traer exactamente las prendas del catálogo. */
export function ordenarPrendas(db: Db, catalogoId: number, ids: number[]): boolean {
	const actuales = idsEnCatalogo(db, catalogoId);
	if (ids.length !== actuales.length || !actuales.every((id) => ids.includes(id))) return false;
	db.transaction((tx) =>
		ids.forEach((productoId, orden) =>
			tx
				.update(productoCatalogo)
				.set({ orden })
				.where(
					and(
						eq(productoCatalogo.catalogoId, catalogoId),
						eq(productoCatalogo.productoId, productoId)
					)
				)
				.run()
		)
	);
	return true;
}

/**
 * Al arrastrar con la lista cortada en "Ver más" (#112, D-058): `ids` son las primeras del catálogo en su
 * orden nuevo; las que no se ven quedan detrás, igual. Si no son justo las primeras (otra pestaña cambió el
 * catálogo), no guarda nada.
 */
export function ordenarPrimeras(db: Db, catalogoId: number, ids: number[]): boolean {
	const actuales = idsEnCatalogo(db, catalogoId);
	if (!actuales.slice(0, ids.length).every((id) => ids.includes(id))) return false;
	return ordenarPrendas(db, catalogoId, [...ids, ...actuales.slice(ids.length)]);
}

export const PASOS = ['arriba', 'abajo', 'inicio', 'fin'] as const;
export type Paso = (typeof PASOS)[number];

/** Sube, baja o lleva al principio o al final: la alternativa a arrastrar, también sin JavaScript. */
export function moverPrenda(db: Db, catalogoId: number, productoId: number, paso: Paso): boolean {
	const ids = idsEnCatalogo(db, catalogoId);
	const i = ids.indexOf(productoId);
	if (i < 0) return false;
	const destino = { arriba: i - 1, abajo: i + 1, inicio: 0, fin: ids.length - 1 }[paso];
	moverEn(ids, i, Math.min(Math.max(destino, 0), ids.length - 1));
	return ordenarPrendas(db, catalogoId, ids);
}

export function quitarPrenda(db: Db, catalogoId: number, productoId: number): boolean {
	return (
		db
			.delete(productoCatalogo)
			.where(
				and(
					eq(productoCatalogo.catalogoId, catalogoId),
					eq(productoCatalogo.productoId, productoId)
				)
			)
			.run().changes > 0
	);
}

/**
 * Agrega al final, en el orden elegido, las prendas del lado del catálogo que todavía no estén.
 * Devuelve cuántas agregó, o null si el catálogo no existe.
 */
export function agregarPrendas(db: Db, catalogoId: number, ids: number[]): number | null {
	const c = db.select().from(catalogo).where(eq(catalogo.id, catalogoId)).get();
	if (!c) return null;
	const ya = new Set(idsEnCatalogo(db, catalogoId));
	const delLado = new Set(
		ids.length
			? db
					.select({ id: producto.id })
					.from(producto)
					.where(and(eq(producto.lado, c.lado), inArray(producto.id, ids)))
					.all()
					.map((p) => p.id)
			: []
	);
	const nuevas = [...new Set(ids)].filter((id) => delLado.has(id) && !ya.has(id));
	db.transaction((tx) => {
		const ultimo = tx
			.select({ n: sql<number>`coalesce(max(${productoCatalogo.orden}), -1)` })
			.from(productoCatalogo)
			.where(eq(productoCatalogo.catalogoId, catalogoId))
			.get()!.n;
		nuevas.forEach((productoId, i) =>
			tx
				.insert(productoCatalogo)
				.values({ productoId, catalogoId, orden: ultimo + 1 + i })
				.run()
		);
	});
	return nuevas.length;
}

/** Los catálogos de los dos lados, para elegir uno al agregar desde Productos (EP2). */
export const nombresDeCatalogos = (db: Db) =>
	db
		.select({ id: catalogo.id, nombre: catalogo.nombre, lado: catalogo.lado })
		.from(catalogo)
		.orderBy(asc(catalogo.orden), asc(catalogo.id))
		.all();

/**
 * "Agregar a catálogo" con varias marcadas en Productos (EP2): por número de prenda y con `agregarPrendas`.
 * Las que no existen se ignoran. Cuenta las que no entraron y por qué. null si el catálogo no existe.
 */
export function agregarPorNumero(db: Db, catalogoId: number, numeros: number[]) {
	const c = db.select().from(catalogo).where(eq(catalogo.id, catalogoId)).get();
	if (!c) return null;
	const porNumero = new Map(
		(numeros.length
			? db
					.select({ id: producto.id, numero: producto.numero, lado: producto.lado })
					.from(producto)
					.where(inArray(producto.numero, numeros))
					.all()
			: []
		).map((p) => [p.numero, p])
	);
	// En el orden de la lista
	const prendas = [...new Set(numeros)].flatMap((n) => porNumero.get(n) ?? []);
	const otroLado = prendas.filter((p) => p.lado !== c.lado).length;
	const agregadas = agregarPrendas(
		db,
		catalogoId,
		prendas.map((p) => p.id)
	)!;
	return {
		nombre: c.nombre,
		lado: c.lado,
		encontradas: prendas.length,
		agregadas,
		otroLado,
		yaEstaban: prendas.length - otroLado - agregadas
	};
}

/** Archivos de una portada: la foto, su mini y, si está encuadrada, el original con su mini. */
export const archivosDePortada = (url: string | null, encuadre: Encuadre | null) =>
	url ? archivosDe({ url, urlMini: miniDe(url), encuadre }) : [];
