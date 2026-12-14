// Catálogos en el panel (RA-07): lista por lado, crear y editar con portada, visible y orden.
import { and, asc, eq, ne, sql } from 'drizzle-orm';
import type { Lado } from '../referencia.ts';
import { miniDe } from '../producto.ts';
import type { Db } from './db/conexion.ts';
import { catalogo, foto, producto, productoCatalogo } from './db/schema.ts';
import { slug } from './db/seed.ts';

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
		portada: texto('portada')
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
		portada: c.portadaUrl ?? ''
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
			portadaUrl: v.portada || null
		};
		if (previo) {
			tx.update(catalogo).set(campos).where(eq(catalogo.id, previo.id)).run();
			const vieja = previo.portadaUrl && previo.portadaUrl !== v.portada ? previo.portadaUrl : null;
			return { id: previo.id, quitadas: vieja ? [vieja, miniDe(vieja)] : [] };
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
