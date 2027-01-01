// Lo que lee la tienda (RT-01, RT-02): solo prendas visibles y catálogos visibles con alguna prenda visible.
import { and, asc, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import { MAXIMO, type Estado } from '../bolsa.svelte.ts';
import { coloresDe } from '../colores.ts';
import { textoEstado, type EstadoPrenda } from '../estado.ts';
import { buscable, buscar } from '../producto.ts';
import { estadoTallas, productoAgotado, type ModoInventario } from '../inventario.ts';
import { promoEnTienda, type Promo } from '../promos.ts';
import { numeroDeReferencia, referencia, type Lado } from '../referencia.ts';
import { rangoTallas } from '../tallas.ts';
import { hasta } from '../tienda.ts';
import { leerAjustes, leerFotoLado } from './ajustes.ts';
import type { Db } from './db/conexion.ts';
import { nombresDeTipos } from './productos.ts';
import { promosVigentes } from './promos.ts';
import { espaciosLibres } from './agenda.ts';
import { tatuajesVisibles } from './tatuajes.ts';

/** /tatuajes tiene algo que ver: fotos en la galería o espacios para pedir cita. */
const hayTatuajes = (db: Db) => tatuajesVisibles(db).length > 0 || espaciosLibres(db).length > 0;
import { catalogo, foto, producto, productoCatalogo, type Tallas } from './db/schema.ts';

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

export type LadoInicio = {
	prendas: number;
	foto: string | null;
};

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

/** La foto de un lado (Inicio y vista previa al compartir): la propia (#151, Ajustes); si no hay, la portada
 *  del primer catálogo que tenga una; si ninguno tiene, la foto de la prenda más nueva del lado. */
export const fotoDeLado = (db: Db, catalogos: CatalogoTienda[], l: Lado) =>
	leerFotoLado(db, l)?.url ??
	catalogos.find((c) => c.lado === l && c.portada)?.portada ??
	fotosNuevas(db, 1, l)[0]?.url ??
	null;

/** Rutas públicas para el sitemap (#25): lados, Todo, catálogos visibles con prendas y prendas visibles. */
export function rutasPublicas(db: Db): string[] {
	const prendas = db
		.select({ lado: producto.lado, tipo: producto.tipo, numero: producto.numero })
		.from(producto)
		.where(visible)
		.orderBy(asc(producto.numero))
		.all();
	return [
		'/',
		'/mujer',
		'/hombre',
		'/todo',
		...(hayTatuajes(db) ? ['/tatuajes'] : []),
		...catalogosVisibles(db).map((c) => `/${c.lado}/${c.slug}`),
		...prendas.map((p) => `/p/${referencia(p.lado, p.tipo, p.numero)}`)
	];
}

/** Inicio: la portada, Mujer y Hombre con su foto y cantidades, cuántas hay en Todo, lo nuevo y los catálogos. */
export function inicio(db: Db) {
	const catalogos = catalogosVisibles(db);
	const lado = (l: Lado): LadoInicio => {
		return {
			prendas: prendasVisibles(db, l),
			foto: fotoDeLado(db, catalogos, l)
		};
	};
	return {
		// La foto de portada la elige la dueña en Ajustes; sin ella, la portada va sin foto (D-097)
		portada: leerFotoLado(db, 'portada')?.url ?? null,
		mujer: lado('mujer'),
		hombre: lado('hombre'),
		todo: { prendas: prendasVisibles(db) },
		nuevas: nuevasConFoto(db, 8),
		catalogos,
		// #229: una muestra de la galería, con link a /tatuajes
		tatuajes: tatuajesVisibles(db).slice(0, 4),
		// Sin fotos todavía, igual se puede pedir cita si la dueña abrió espacios
		citas: espaciosLibres(db).length > 0
	};
}

/** Lo nuevo del Inicio (#176): las `n` prendas visibles más nuevas que tienen foto (#180: sin foto no lucen). */
function nuevasConFoto(db: Db, n: number): PrendaTienda[] {
	const modo = leerAjustes(db).inventario;
	const promos = promosVigentes(db);
	return db
		.select(columnasPrenda)
		.from(producto)
		.where(and(visible, sql`exists (select 1 from foto f where f.producto_id = "producto"."id")`))
		.orderBy(desc(producto.numero))
		.limit(n)
		.all()
		.map((f) => aTarjeta(f, modo, promos));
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
	/** Si hay tatuajes visibles o espacios para pedir cita: el menú de computadora los muestra (#229) */
	tatuajes: boolean;
};

/**
 * Lo que muestra el pie (RT-09), tomado de Ajustes, y si hay tatuajes para el menú. Va con los datos de cada
 * página y no en un +layout.server.ts: sin red, un loader en la raíz impide la página de error de la tienda.
 */
export function contacto(db: Db): Contacto {
	const { whatsapp, sinpe, instagram, facebook, tiktok, promoActiva, promoTexto } = leerAjustes(db);
	return {
		whatsapp,
		sinpe,
		instagram,
		facebook,
		tiktok,
		promo: promoActiva && promoTexto.trim() ? promoTexto.trim() : null,
		tatuajes: hayTatuajes(db)
	};
}

export type PrendaTienda = {
	ref: string;
	lado: Lado;
	nombre: string;
	precio: number | null;
	/** Miniatura de la primera foto */
	foto: string | null;
	agotado: boolean;
	/** #38: "Apartada" no se agrega; "Por encargo · 3 a 5 días" sí */
	apartada: boolean;
	encargo: string;
	/** #45: precio con rebaja (el de lista va tachado) y la etiqueta sobre la foto */
	rebaja: number | null;
	promo: string;
};

const columnasPrenda = {
	numero: producto.numero,
	lado: producto.lado,
	tipo: producto.tipo,
	nombre: producto.nombre,
	precio: producto.precio,
	tallas: producto.tallas,
	estado: producto.estado,
	encargoDias: producto.encargoDias,
	// Nombres completos: sin tabla, "id" dentro de la subconsulta sería el de la foto, no el de la prenda
	foto: sql<
		string | null
	>`(select f.url_mini from foto f where f.producto_id = "producto"."id" order by f.orden limit 1)`,
	// Para ver qué promos le tocan: todos sus catálogos, también los ocultos (como en la bolsa y las ventas)
	catalogos: sql<
		string | null
	>`(select group_concat(pc.catalogo_id) from producto_catalogo pc where pc.producto_id = "producto"."id")`
};

type FilaPrenda = {
	numero: number;
	lado: Lado;
	tipo: string;
	nombre: string;
	precio: number | null;
	tallas: Tallas;
	foto: string | null;
	estado: EstadoPrenda;
	encargoDias: string | null;
	catalogos: string | null;
};

const idsCatalogos = (texto: string | null) => (texto ? texto.split(',').map(Number) : []);

const aTarjeta = (p: FilaPrenda, modo: ModoInventario, promos: Promo[]): PrendaTienda => ({
	...promoTarjeta(p, promos),
	ref: referencia(p.lado, p.tipo, p.numero),
	lado: p.lado,
	nombre: p.nombre,
	precio: p.precio,
	foto: p.foto,
	agotado: productoAgotado(p.tallas, modo),
	apartada: p.estado === 'apartado',
	encargo: p.estado === 'encargo' ? textoEstado(p) : ''
});

function promoTarjeta(p: FilaPrenda, promos: Promo[]) {
	const { rebaja, etiqueta } = promoEnTienda(
		{ numero: p.numero, precio: p.precio, catalogos: idsCatalogos(p.catalogos) },
		promos
	);
	return { rebaja, promo: etiqueta };
}

/**
 * T3 · Un catálogo visible con sus prendas visibles en el orden del panel, las primeras `ver` (#112); null si
 * no está o quedó vacío. La cantidad y las tallas son de todas.
 */
export function catalogoDeTienda(db: Db, lado: Lado, slugCatalogo: string, ver?: string | null) {
	const c = db
		.select()
		.from(catalogo)
		.where(
			and(eq(catalogo.lado, lado), eq(catalogo.slug, slugCatalogo), eq(catalogo.visible, true))
		)
		.get();
	if (!c) return null;
	const filas = db
		.select(columnasPrenda)
		.from(productoCatalogo)
		.innerJoin(producto, and(eq(producto.id, productoCatalogo.productoId), visible))
		.where(eq(productoCatalogo.catalogoId, c.id))
		.orderBy(asc(productoCatalogo.orden), asc(producto.numero))
		.all();
	if (!filas.length) return null;
	const modo = leerAjustes(db).inventario;
	const promos = promosVigentes(db);
	return {
		nombre: c.nombre,
		slug: c.slug,
		descripcion: c.descripcion,
		portada: c.portadaUrl,
		// Sin portada, la vista previa al compartir usa la foto grande de la primera prenda que tenga
		fotoPrenda:
			db
				.select({ url: foto.url })
				.from(productoCatalogo)
				.innerJoin(producto, and(eq(producto.id, productoCatalogo.productoId), visible))
				.innerJoin(foto, eq(foto.productoId, producto.id))
				.where(eq(productoCatalogo.catalogoId, c.id))
				.orderBy(asc(productoCatalogo.orden), asc(producto.numero), asc(foto.orden))
				.get()?.url ?? null,
		tallas: rangoTallas(filas.map((f) => Object.keys(f.tallas))),
		total: filas.length,
		prendas: filas.slice(0, hasta(ver, filas.length)).map((f) => aTarjeta(f, modo, promos))
	};
}

/** T5 · Todo: prendas visibles de la más nueva a la más vieja, de un lado o de los dos, y de un catálogo. */
export function todo(db: Db, filtro: { lado?: Lado; catalogo?: string; ver?: number; q?: string }) {
	// Búsqueda (#135, #212): la misma del panel (RA-11)
	const tipos = nombresDeTipos(db);
	const q = filtro.q?.trim().slice(0, 60) ?? '';
	const buscadas = q
		? buscar(
				db
					.select()
					.from(producto)
					.where(and(visible, filtro.lado ? eq(producto.lado, filtro.lado) : undefined))
					.all()
					.map((p) => ({ id: p.id, numero: p.numero, ...buscable(p, tipos) })),
				q
			).map((p) => p.id)
		: null;
	const catalogos = filtro.lado ? catalogosVisibles(db, filtro.lado) : [];
	// Un catálogo que no es de ese lado (o no se ve) se ignora: el link viejo sigue mostrando algo
	const elegido = catalogos.find((c) => c.slug === filtro.catalogo);
	const idElegido = elegido
		? db
				.select({ id: catalogo.id })
				.from(catalogo)
				.where(and(eq(catalogo.lado, elegido.lado), eq(catalogo.slug, elegido.slug)))
				.get()!.id
		: undefined;
	const donde = and(
		visible,
		filtro.lado ? eq(producto.lado, filtro.lado) : undefined,
		idElegido
			? sql`${producto.id} in (select ${productoCatalogo.productoId} from ${productoCatalogo} where ${productoCatalogo.catalogoId} = ${idElegido})`
			: undefined,
		buscadas ? inArray(producto.id, buscadas.length ? buscadas : [-1]) : undefined
	);
	const total = db
		.select({ n: sql<number>`count(*)` })
		.from(producto)
		.where(donde)
		.get()!.n;
	const ver = hasta(filtro.ver, total);
	const modo = leerAjustes(db).inventario;
	const promos = promosVigentes(db);
	const prendas = db
		.select(columnasPrenda)
		.from(producto)
		.where(donde)
		.orderBy(desc(producto.numero))
		.limit(ver)
		.all()
		.map((f) => aTarjeta(f, modo, promos));
	return { prendas, total, catalogos, catalogo: elegido?.slug ?? null, q };
}

/**
 * T6 · Detalle de una prenda visible por su referencia ("MV-130"; también "mv130" o "130": la página
 * redirige a la forma correcta). `desde` es el catálogo de donde vino, para la miga; si no es uno de los
 * suyos, se usa el primero. null si no existe o está oculta.
 */
export function prendaDeTienda(db: Db, ref: string, desde?: string) {
	const numero = numeroDeReferencia(ref);
	if (numero === null) return null;
	const p = db
		.select()
		.from(producto)
		.where(and(eq(producto.numero, numero), visible))
		.get();
	if (!p) return null;
	const modo = leerAjustes(db).inventario;
	const catalogos = db
		.select({ id: catalogo.id, slug: catalogo.slug, nombre: catalogo.nombre })
		.from(productoCatalogo)
		.innerJoin(
			catalogo,
			and(eq(catalogo.id, productoCatalogo.catalogoId), eq(catalogo.visible, true))
		)
		.where(eq(productoCatalogo.productoId, p.id))
		.orderBy(asc(catalogo.orden), asc(catalogo.id))
		.all();
	const elegido = catalogos.find((c) => c.slug === desde) ?? catalogos[0];
	const promos = promosVigentes(db);
	// "Completa el look": otras prendas visibles del mismo catálogo, en su orden
	const look = elegido
		? db
				.select(columnasPrenda)
				.from(productoCatalogo)
				.innerJoin(producto, and(eq(producto.id, productoCatalogo.productoId), visible))
				.where(and(eq(productoCatalogo.catalogoId, elegido.id), sql`${producto.id} <> ${p.id}`))
				.orderBy(asc(productoCatalogo.orden), asc(producto.numero))
				.limit(6)
				.all()
				.map((f) => aTarjeta(f, modo, promos))
		: [];
	return {
		ref: referencia(p.lado, p.tipo, p.numero),
		lado: p.lado,
		nombre: p.nombre,
		precio: p.precio,
		tela: p.tela,
		colores: coloresDe(p.colores),
		descripcion: p.descripcion,
		fotos: db
			.select({ url: foto.url, mini: foto.urlMini })
			.from(foto)
			.where(eq(foto.productoId, p.id))
			.orderBy(asc(foto.orden), asc(foto.id))
			.all(),
		tallas: estadoTallas(p.tallas, modo),
		agotado: productoAgotado(p.tallas, modo),
		apartada: p.estado === 'apartado',
		// Los días tal cual, para la bolsa, y el texto que se ve
		encargoDias: p.estado === 'encargo' ? p.encargoDias : null,
		encargo: p.estado === 'encargo' ? textoEstado(p) : '',
		catalogos: catalogos.map(({ slug, nombre }) => ({ slug, nombre })),
		desde: elegido ? { slug: elegido.slug, nombre: elegido.nombre } : null,
		...promoEnTienda(
			{
				numero: p.numero,
				precio: p.precio,
				catalogos: db
					.select({ id: productoCatalogo.catalogoId })
					.from(productoCatalogo)
					.where(eq(productoCatalogo.productoId, p.id))
					.all()
					.map((c) => c.id)
			},
			promos
		),
		look
	};
}

/**
 * Bolsa (RT-07): cómo están hoy las prendas que alguien guardó, para marcar lo que ya no se puede pedir.
 * Por talla, cuántas se pueden pedir: 0 agotada; sin contar o con el inventario apagado, MAXIMO.
 */
export function estadoBolsa(db: Db, refs: string[]): Estado {
	const numeros = refs.map(numeroDeReferencia).filter((n): n is number => n !== null);
	if (!numeros.length) return {};
	const modo = leerAjustes(db).inventario;
	const filas = db
		.select(columnasPrenda)
		.from(producto)
		.where(and(inArray(producto.numero, numeros), visible))
		.all();
	const estado: Estado = {};
	for (const f of filas) {
		const ref = referencia(f.lado, f.tipo, f.numero);
		// Solo la referencia exacta: si la prenda cambió de tipo, la línea guardada ya no es esa prenda
		if (!refs.includes(ref)) continue;
		estado[ref] = {
			nombre: f.nombre,
			precio: f.precio,
			foto: f.foto,
			apartada: f.estado === 'apartado',
			encargo: f.estado === 'encargo' ? f.encargoDias : null,
			catalogos: idsCatalogos(f.catalogos),
			tallas: Object.fromEntries(
				Object.entries(f.tallas).map(([t, n]) => [
					t,
					modo === 'apagado' || n === null
						? MAXIMO
						: modo === 'agotados'
							? n === 0
								? 0
								: MAXIMO
							: n
				])
			)
		};
	}
	return estado;
}
