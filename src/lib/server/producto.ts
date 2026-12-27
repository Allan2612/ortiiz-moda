// Crear y editar una prenda (RA-04): leer el formulario, validarlo y guardarlo con sus catálogos y fotos.
import { and, asc, eq, sql } from 'drizzle-orm';
import { leerEncuadre, type Encuadre } from '../encuadre.ts';
import { ESTADOS, type EstadoPrenda } from '../estado.ts';
import { precio } from '../precio.ts';
import { CANTIDAD_MAX, type Existencias } from '../inventario.ts';
import { MAX_FOTOS, miniDe, TALLAS, type Errores, type Valores } from '../producto.ts';
import type { Lado } from '../referencia.ts';
import type { Db } from './db/conexion.ts';
import { registrarNumero, siguienteNumero } from './db/numeros.ts';
import { anotarCambios } from './movimientos.ts';
import { catalogo, foto, producto, productoCatalogo, tipoPrenda } from './db/schema.ts';

export type Datos = {
	numero: number;
	lado: Lado;
	tipo: string;
	nombre: string;
	precio: number | null;
	tela: string | null;
	colores: string | null;
	descripcion: string | null;
	tallas: string[];
	/** null: no vino en el formulario y se conservan las guardadas */
	existencias: Existencias | null;
	catalogos: number[];
	visible: boolean;
	fotos: string[];
	/** Solo las fotos encuadradas (#39) */
	encuadres: Record<string, Encuadre>;
	estado: EstadoPrenda;
	apartadoHasta: string | null;
	apartadoPara: string | null;
	encargoDias: string | null;
};

const CLAVE_FOTO = /^fotos\/[0-9a-f]{16}\.webp$/;
const PRECIO_MAX = 10_000_000;

export function valoresDe(fd: FormData): Valores {
	const texto = (k: string) => String(fd.get(k) ?? '').trim();
	return {
		numero: texto('numero'),
		lado: texto('lado') === 'hombre' ? 'hombre' : 'mujer',
		tipo: texto('tipo'),
		nombre: texto('nombre'),
		precio: texto('precio'),
		tela: texto('tela'),
		colores: texto('colores'),
		descripcion: texto('descripcion'),
		tallas: fd.getAll('talla').map(String),
		tallasOtras: texto('tallasOtras'),
		// Los campos de inventario solo vienen si el modo no es "apagado" (marca: inventario)
		existencias: fd.has('inventario')
			? Object.fromEntries(
					[...fd.entries()]
						.filter(([k]) => k.startsWith('existencia:'))
						.map(([k, v]) => [k.slice('existencia:'.length), String(v).trim()])
				)
			: null,
		agotadas: fd.getAll('agotada').map(String),
		catalogos: fd.getAll('catalogo').map(Number).filter(Number.isInteger),
		visible: fd.get('visible') === 'on',
		fotos: fd.getAll('foto').map(String),
		encuadres: Object.fromEntries(
			[...fd.entries()]
				.filter(([k]) => k.startsWith('encuadre:'))
				.map(([k, v]) => [k.slice('encuadre:'.length), String(v)])
		),
		estado: (ESTADOS as readonly string[]).includes(texto('estado'))
			? (texto('estado') as EstadoPrenda)
			: 'disponible',
		apartadoHasta: texto('apartadoHasta'),
		apartadoPara: texto('apartadoPara'),
		encargoDias: texto('encargoDias')
	};
}

/** Revisa todo lo que manda el navegador; devuelve los datos limpios o los errores en español. */
export function validar(v: Valores, tipos: string[]): { datos: Datos } | { errores: Errores } {
	const e: Errores = {};

	const numero = Number(v.numero);
	if (!/^\d{1,6}$/.test(v.numero) || numero < 1) e.numero = 'Escriba un número entre 1 y 999999';

	if (!tipos.includes(v.tipo)) e.tipo = 'Elija el tipo de prenda';

	if (!v.nombre) e.nombre = 'Escriba el nombre de la prenda';
	else if (v.nombre.length > 120) e.nombre = 'El nombre es muy largo (máximo 120 letras)';

	// "₡3.500", "3500" o "3,500" son lo mismo: el precio es en colones enteros
	let precio: number | null = null;
	if (v.precio) {
		const limpio = v.precio.replace(/[₡\s.,]/g, '');
		if (!/^\d+$/.test(limpio)) e.precio = 'Escriba solo el número, por ejemplo 3500';
		else if (Number(limpio) > PRECIO_MAX) e.precio = 'El precio es demasiado alto';
		else precio = Number(limpio);
	}

	for (const [k, max] of [
		['tela', 60],
		['colores', 60],
		['descripcion', 1000]
	] as const) {
		if (v[k].length > max) e[k] = `Es muy largo (máximo ${max} letras)`;
	}

	const otras = v.tallasOtras
		.split(',')
		.map((t) => t.trim())
		.filter(Boolean);
	if (otras.some((t) => t.length > 10)) e.tallasOtras = 'Cada talla puede tener hasta 10 letras';
	const tallas = [...new Set([...TALLAS.filter((t) => v.tallas.includes(t)), ...otras])];
	if (tallas.length > 15) e.tallasOtras = 'Son demasiadas tallas (máximo 15)';

	// "Agotada" manda sobre la cantidad: en modo agotados, la cantidad oculta es la que había antes
	let existencias: Existencias | null = null;
	if (v.existencias) {
		const ex = v.existencias;
		if (Object.values(ex).some((n) => n && (!/^\d{1,3}$/.test(n) || Number(n) > CANTIDAD_MAX))) {
			e.existencias = `Las cantidades van de 0 a ${CANTIDAD_MAX}, o vacías si no se cuentan`;
		}
		existencias = Object.fromEntries(
			tallas.map((t) => [t, v.agotadas.includes(t) ? 0 : ex[t] ? Number(ex[t]) : null])
		);
	}

	const { error: errorFotos, encuadres } = validarFotos(v.fotos, v.encuadres, MAX_FOTOS);
	if (errorFotos) e.fotos = errorFotos;

	// Estado (#38): cada estado guarda solo sus datos; "3 a 5 días" se guarda "3 a 5"
	const encargoDias = v.encargoDias.replace(/\s*d[ií]as?\s*$/i, '').trim();
	if (v.estado === 'apartado') {
		const d = new Date(`${v.apartadoHasta}T00:00:00Z`);
		if (!/^\d{4}-\d{2}-\d{2}$/.test(v.apartadoHasta) || isNaN(d.getTime()))
			e.apartadoHasta = 'Elija hasta qué día está apartada';
		if (v.apartadoPara.length > 60) e.apartadoPara = 'Es muy largo (máximo 60 letras)';
	}
	if (v.estado === 'encargo') {
		if (!encargoDias) e.encargoDias = 'Escriba en cuántos días se entrega, por ejemplo 3 a 5';
		else if (encargoDias.length > 20) e.encargoDias = 'Es muy largo (máximo 20 letras)';
	}

	if (Object.keys(e).length) return { errores: e };
	return {
		datos: {
			numero,
			lado: v.lado,
			tipo: v.tipo,
			nombre: v.nombre,
			precio,
			tela: v.tela || null,
			colores: v.colores || null,
			descripcion: v.descripcion || null,
			tallas,
			existencias,
			catalogos: [...new Set(v.catalogos)],
			visible: v.visible,
			fotos: v.fotos,
			encuadres,
			estado: v.estado,
			apartadoHasta: v.estado === 'apartado' ? v.apartadoHasta : null,
			apartadoPara: (v.estado === 'apartado' && v.apartadoPara.trim()) || null,
			encargoDias: v.estado === 'encargo' ? encargoDias : null
		}
	};
}

export const letrasDeTipo = (db: Db) =>
	db
		.select({ letra: tipoPrenda.letra })
		.from(tipoPrenda)
		.all()
		.map((t) => t.letra);

/** Formulario vacío para una prenda nueva, con el siguiente número libre. */
export function valoresNuevos(db: Db, lado: Lado): Valores {
	return {
		numero: String(siguienteNumero(db)),
		lado,
		tipo: '',
		nombre: '',
		precio: '',
		tela: '',
		colores: '',
		descripcion: '',
		tallas: [],
		tallasOtras: '',
		existencias: {},
		agotadas: [],
		catalogos: [],
		visible: true,
		fotos: [],
		encuadres: {},
		estado: 'disponible',
		apartadoHasta: '',
		apartadoPara: '',
		encargoDias: ''
	};
}

export function valoresDeProducto(db: Db, numero: number): Valores | null {
	const p = db.select().from(producto).where(eq(producto.numero, numero)).get();
	if (!p) return null;
	const tallas = Object.keys(p.tallas);
	return {
		numero: String(p.numero),
		lado: p.lado,
		tipo: p.tipo,
		nombre: p.nombre,
		precio: p.precio == null ? '' : precio(p.precio).replace('₡', ''),
		tela: p.tela ?? '',
		colores: p.colores ?? '',
		descripcion: p.descripcion ?? '',
		tallas: tallas.filter((t) => (TALLAS as readonly string[]).includes(t)),
		tallasOtras: tallas.filter((t) => !(TALLAS as readonly string[]).includes(t)).join(', '),
		existencias: Object.fromEntries(
			Object.entries(p.tallas).map(([t, n]) => [t, n === null ? '' : String(n)])
		),
		agotadas: tallas.filter((t) => p.tallas[t] === 0),
		catalogos: db
			.select({ id: productoCatalogo.catalogoId })
			.from(productoCatalogo)
			.where(eq(productoCatalogo.productoId, p.id))
			.all()
			.map((c) => c.id),
		visible: p.visible,
		...fotosDe(db, p.id),
		estado: p.estado,
		apartadoHasta: p.apartadoHasta ?? '',
		apartadoPara: p.apartadoPara ?? '',
		encargoDias: p.encargoDias ?? ''
	};
}

function fotosDe(db: Db, productoId: number) {
	const filas = db
		.select({ url: foto.url, encuadre: foto.encuadre })
		.from(foto)
		.where(eq(foto.productoId, productoId))
		.orderBy(asc(foto.orden))
		.all();
	return {
		fotos: filas.map((f) => f.url),
		encuadres: Object.fromEntries(
			filas.flatMap((f) => (f.encuadre ? [[f.url, JSON.stringify(f.encuadre)]] : []))
		)
	};
}

/**
 * Las fotos de un formulario (las de una prenda o la galería de tatuajes): claves de `fotos/`, sin repetir,
 * hasta `max`, y sus encuadres (#39): la foto horneada y su original son claves distintas, y ningún
 * original se repite.
 */
export function validarFotos(fotos: string[], textos: Record<string, string>, max: number) {
	const encuadres: Record<string, Encuadre> = {};
	let error: string | undefined;
	if (fotos.length > max) error = `Puede tener hasta ${max} fotos`;
	else if (fotos.some((f) => !CLAVE_FOTO.test(f))) error = 'Una de las fotos no es válida';
	else if (new Set(fotos).size !== fotos.length) error = 'Hay una foto repetida';
	for (const url of fotos) {
		if (!(url in textos)) continue;
		const enc = leerEncuadre(textos[url]);
		if (!enc || enc.original === url) error ??= 'Una de las fotos no es válida';
		else encuadres[url] = enc;
	}
	const origenes = fotos.map((url) => encuadres[url]?.original ?? url);
	if (!error && new Set(origenes).size !== origenes.length) error = 'Hay una foto repetida';
	return { error, encuadres };
}

/** Los archivos de una foto en S3: la que se ve y su mini, y si está encuadrada, el original y su mini. */
export const archivosDe = (f: { url: string; urlMini: string; encuadre: Encuadre | null }) => [
	f.url,
	f.urlMini,
	...(f.encuadre ? [f.encuadre.original, miniDe(f.encuadre.original)] : [])
];

type Resultado =
	| { numero: number; quitadas: string[]; errores?: undefined }
	| { errores: Errores; numero?: undefined; quitadas?: undefined };

/**
 * Crea la prenda (`actual` null) o edita la que tiene el número `actual`. El número no cambia al
 * editar (RA-11). Devuelve las claves de las fotos que se quitaron, para borrarlas de S3 después.
 */
export function guardarProducto(db: Db, d: Datos, actual: number | null): Resultado {
	return db.transaction((tx) => {
		const previo = actual
			? tx.select().from(producto).where(eq(producto.numero, actual)).get()
			: undefined;
		if (actual && !previo) return { errores: { general: 'Esta prenda ya no existe' } };

		// Una foto de otra prenda no se puede tomar: al borrar una se borraría el archivo de la otra
		const claves = d.fotos.flatMap((url) => [url, d.encuadres[url]?.original ?? url]);
		for (const clave of new Set(claves)) {
			const duena = tx
				.select({ id: foto.productoId })
				.from(foto)
				.where(
					sql`${foto.url} = ${clave} OR json_extract(${foto.encuadre}, '$.original') = ${clave}`
				)
				.get();
			if (duena && duena.id !== previo?.id)
				return { errores: { fotos: 'Una de las fotos es de otra prenda' } };
		}

		// Inventario: lo del formulario, o si no vino (modo apagado) lo guardado, en las tallas que siguen
		const tallas = Object.fromEntries(
			d.tallas.map((t) => [
				t,
				d.existencias ? (d.existencias[t] ?? null) : (previo?.tallas[t] ?? null)
			])
		);
		const campos = {
			lado: d.lado,
			tipo: d.tipo,
			nombre: d.nombre,
			precio: d.precio,
			tela: d.tela,
			colores: d.colores,
			descripcion: d.descripcion,
			tallas,
			visible: d.visible,
			estado: d.estado,
			apartadoHasta: d.apartadoHasta,
			apartadoPara: d.apartadoPara,
			encargoDias: d.encargoDias
		};

		let id: number;
		if (previo) {
			id = previo.id;
			tx.update(producto).set(campos).where(eq(producto.id, id)).run();
		} else {
			const otra = tx.select().from(producto).where(eq(producto.numero, d.numero)).get();
			if (otra) return { errores: { numero: `El número ${d.numero} ya lo usa otra prenda` } };
			id = tx
				.insert(producto)
				.values({ ...campos, numero: d.numero })
				.returning({ id: producto.id })
				.get().id;
			registrarNumero(tx, d.numero);
		}
		anotarCambios(tx, id, previo?.tallas ?? {}, tallas, 'Desde el formulario');

		// Catálogos: solo los del mismo lado; los que se marcan de nuevo van al final
		const delLado = new Set(
			tx
				.select({ id: catalogo.id })
				.from(catalogo)
				.where(eq(catalogo.lado, d.lado))
				.all()
				.map((c) => c.id)
		);
		const quiere = new Set(d.catalogos.filter((c) => delLado.has(c)));
		const tiene = tx
			.select()
			.from(productoCatalogo)
			.where(eq(productoCatalogo.productoId, id))
			.all();
		for (const c of tiene) {
			if (!quiere.has(c.catalogoId)) {
				tx.delete(productoCatalogo)
					.where(
						and(eq(productoCatalogo.productoId, id), eq(productoCatalogo.catalogoId, c.catalogoId))
					)
					.run();
			}
		}
		for (const catalogoId of quiere) {
			if (tiene.some((c) => c.catalogoId === catalogoId)) continue;
			const ultimo = tx
				.select({ n: sql<number>`coalesce(max(${productoCatalogo.orden}), -1)` })
				.from(productoCatalogo)
				.where(eq(productoCatalogo.catalogoId, catalogoId))
				.get()!.n;
			tx.insert(productoCatalogo)
				.values({ productoId: id, catalogoId, orden: ultimo + 1 })
				.run();
		}

		// Fotos: cada una es la misma fila mientras venga del mismo original (al encuadrarla cambia la
		// que se ve); las nuevas se agregan y el orden es el del formulario. Se borran de S3 los archivos
		// que ninguna foto usa ya: la que se quitó, o la horneada que reemplazó un encuadre nuevo.
		const previas = tx.select().from(foto).where(eq(foto.productoId, id)).all();
		const origen = (f: { url: string; encuadre: Encuadre | null }) => f.encuadre?.original ?? f.url;
		const siguen = new Set<number>();
		const nuevas = d.fotos.map((url, orden) => {
			const fila = { url, urlMini: miniDe(url), orden, encuadre: d.encuadres[url] ?? null };
			const ya = previas.find((f) => !siguen.has(f.id) && origen(f) === origen(fila));
			if (ya) {
				siguen.add(ya.id);
				tx.update(foto).set(fila).where(eq(foto.id, ya.id)).run();
			} else
				tx.insert(foto)
					.values({ productoId: id, ...fila })
					.run();
			return fila;
		});
		for (const f of previas) if (!siguen.has(f.id)) tx.delete(foto).where(eq(foto.id, f.id)).run();
		const usadas = new Set(nuevas.flatMap(archivosDe));

		return {
			numero: previo?.numero ?? d.numero,
			quitadas: [...new Set(previas.flatMap(archivosDe))].filter((k) => !usadas.has(k))
		};
	});
}
