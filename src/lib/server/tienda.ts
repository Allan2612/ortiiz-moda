// Lo que lee la tienda (RT-01, RT-02): solo prendas visibles y catálogos visibles con alguna prenda visible.
import { and, asc, desc, eq, sql, type SQL } from 'drizzle-orm';
import type { Lado } from '../referencia.ts';
import { leerAjustes } from './ajustes.ts';
import type { Db } from './db/conexion.ts';
import { catalogo, foto, producto, productoCatalogo } from './db/schema.ts';

export type CatalogoTienda = {
	lado: Lado;
	slug: string;
	nombre: string;
	/** Prendas visibles */
	prendas: number;
	/** Clave de la portada (tamaño completo), si tiene */
	portada: string | null;
	/** Sin portada: miniaturas de las 3 primeras prendas con foto (D-014) */
	collage: string[];
};

export type LadoInicio = { catalogos: number; prendas: number; foto: string | null };

const visible = eq(producto.visible, true);

/** Catálogos visibles y no vacíos, en el orden del panel (Mujer antes que Hombre si son los dos). */
export function catalogosVisibles(db: Db, lado?: Lado): CatalogoTienda[] {
	const filas = db
		.select({
			id: catalogo.id,
			lado: catalogo.lado,
			slug: catalogo.slug,
			nombre: catalogo.nombre,
			portada: catalogo.portadaUrl,
			prendas: sql<number>`count(${producto.id})`
		})
		.from(catalogo)
		.innerJoin(productoCatalogo, eq(productoCatalogo.catalogoId, catalogo.id))
		.innerJoin(producto, and(eq(producto.id, productoCatalogo.productoId), visible))
		.where(and(eq(catalogo.visible, true), lado ? eq(catalogo.lado, lado) : undefined))
		.groupBy(catalogo.id)
		.orderBy(sql`${catalogo.lado} = 'hombre'`, asc(catalogo.orden), asc(catalogo.id))
		.all();
	// shortcut: una consulta de collage por catálogo sin portada; son unos 10, juntar si pasan de 50
	return filas.map(({ id, portada, ...c }) => ({
		...c,
		portada,
		collage: portada ? [] : primerasFotos(db, eq(productoCatalogo.catalogoId, id), 3)
	}));
}

/** Miniatura de la primera foto de las primeras `n` prendas visibles que tengan foto. */
function primerasFotos(db: Db, donde: SQL, n: number): string[] {
	return db
		.select({ mini: foto.urlMini, productoId: foto.productoId })
		.from(productoCatalogo)
		.innerJoin(producto, and(eq(producto.id, productoCatalogo.productoId), visible))
		.innerJoin(foto, eq(foto.productoId, producto.id))
		.where(donde)
		.orderBy(asc(productoCatalogo.orden), asc(foto.orden))
		.all()
		.filter((f, i, todas) => todas.findIndex((x) => x.productoId === f.productoId) === i)
		.slice(0, n)
		.map((f) => f.mini);
}

/** Primeras fotos (de la más nueva a la más vieja) de prendas visibles, de un lado o de las dos. */
function fotosNuevas(db: Db, n: number, lado?: Lado) {
	return db
		.select({ url: foto.url, mini: foto.urlMini, productoId: foto.productoId })
		.from(producto)
		.innerJoin(foto, eq(foto.productoId, producto.id))
		.where(and(visible, lado ? eq(producto.lado, lado) : undefined))
		.orderBy(desc(producto.numero), asc(foto.orden))
		.all()
		.filter((f, i, todas) => todas.findIndex((x) => x.productoId === f.productoId) === i)
		.slice(0, n);
}

export const prendasVisibles = (db: Db, lado?: Lado) =>
	db
		.select({ n: sql<number>`count(*)` })
		.from(producto)
		.where(and(visible, lado ? eq(producto.lado, lado) : undefined))
		.get()!.n;

/** Inicio: Mujer y Hombre con su foto y cantidades, "Todo" con mosaico y el carrusel de catálogos. */
export function inicio(db: Db) {
	const catalogos = catalogosVisibles(db);
	const lado = (l: Lado): LadoInicio => {
		const suyos = catalogos.filter((c) => c.lado === l);
		// La portada del primer catálogo; si no tiene, la foto de la prenda más nueva del lado
		const conPortada = suyos.find((c) => c.portada);
		return {
			catalogos: suyos.length,
			prendas: prendasVisibles(db, l),
			foto: conPortada?.portada ?? fotosNuevas(db, 1, l)[0]?.url ?? null
		};
	};
	return {
		mujer: lado('mujer'),
		hombre: lado('hombre'),
		todo: { prendas: prendasVisibles(db), mosaico: fotosNuevas(db, 4).map((f) => f.mini) },
		catalogos
	};
}

export type Contacto = {
	/** Solo dígitos con código de país, para wa.me */
	whatsapp: string;
	sinpe: string;
	instagram: string;
	facebook: string;
	tiktok: string;
	/** Texto de la promo vigente, o null si está apagada */
	promo: string | null;
};

/** Lo que muestra el pie (RT-09), tomado de Ajustes. */
export function contacto(db: Db): Contacto {
	const { whatsapp, sinpe, instagram, facebook, tiktok, promoActiva, promoTexto } = leerAjustes(db);
	return {
		whatsapp,
		sinpe,
		instagram,
		facebook,
		tiktok,
		promo: promoActiva && promoTexto.trim() ? promoTexto.trim() : null
	};
}
