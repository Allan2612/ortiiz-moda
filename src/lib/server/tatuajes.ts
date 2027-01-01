// Galería de tatuajes (#228, D-094): solo fotos. Se edita como las fotos de una prenda (subir, encuadrar,
// ordenar, quitar) y se guarda toda de una vez; las ocultas siguen en el panel pero no en la tienda. Sin tope
// de fotos (#260): la tienda las muestra de a 24 con "Ver más".
import { asc, sql } from 'drizzle-orm';
import type { Encuadre } from '../encuadre.ts';
import { miniDe } from '../producto.ts';
import type { Db } from './db/conexion.ts';
import { foto, tatuaje } from './db/schema.ts';
import { archivosDe, validarFotos } from './producto.ts';

/** Lo que el formulario muestra: las claves en orden, sus encuadres (en texto) y cuáles están ocultas. */
export function valoresDeTatuajes(db: Db) {
	const filas = db.select().from(tatuaje).orderBy(asc(tatuaje.orden)).all();
	return {
		fotos: filas.map((f) => f.url),
		encuadres: Object.fromEntries(
			filas.flatMap((f) => (f.encuadre ? [[f.url, JSON.stringify(f.encuadre)]] : []))
		),
		ocultas: filas.filter((f) => !f.visible).map((f) => f.url)
	};
}

/** Las visibles, en orden: lo que muestra la tienda (#229). */
export const tatuajesVisibles = (db: Db) =>
	db
		.select({ url: tatuaje.url, urlMini: tatuaje.urlMini })
		.from(tatuaje)
		.where(sql`${tatuaje.visible} = 1`)
		.orderBy(asc(tatuaje.orden))
		.all();

export function leerFormulario(fd: FormData) {
	return {
		fotos: fd.getAll('foto').map(String),
		encuadres: Object.fromEntries(
			[...fd.entries()]
				.filter(([k]) => k.startsWith('encuadre:'))
				.map(([k, v]) => [k.slice('encuadre:'.length), String(v)])
		),
		ocultas: fd.getAll('oculta').map(String)
	};
}

/**
 * Guarda la galería tal como vino del formulario. Cada foto sigue siendo la misma fila mientras venga del
 * mismo original (al encuadrarla cambia la que se ve). Devuelve los archivos que ya no usa nadie, para
 * borrarlos de S3 después de la base (si S3 falla queda un archivo suelto, nunca una foto rota).
 */
export function guardarTatuajes(
	db: Db,
	v: ReturnType<typeof leerFormulario>
): { error: string } | { quitadas: string[] } {
	const { error, encuadres } = validarFotos(v.fotos, v.encuadres, Infinity);
	if (error) return { error };
	return db.transaction((tx) => {
		// Una foto de una prenda no se puede tomar: al quitarla aquí se borraría el archivo de la prenda
		for (const url of v.fotos) {
			const clave = encuadres[url]?.original ?? url;
			const deUnaPrenda = tx
				.select({ id: foto.id })
				.from(foto)
				.where(
					sql`${foto.url} IN (${url}, ${clave}) OR json_extract(${foto.encuadre}, '$.original') IN (${url}, ${clave})`
				)
				.get();
			if (deUnaPrenda) return { error: 'Una de las fotos es de una prenda' };
		}
		const previas = tx.select().from(tatuaje).all();
		const origen = (f: { url: string; encuadre: Encuadre | null }) => f.encuadre?.original ?? f.url;
		const siguen = new Set<number>();
		const nuevas = v.fotos.map((url, orden) => {
			const fila = {
				url,
				urlMini: miniDe(url),
				orden,
				visible: !v.ocultas.includes(url),
				encuadre: encuadres[url] ?? null
			};
			const ya = previas.find((f) => !siguen.has(f.id) && origen(f) === origen(fila));
			if (ya) {
				siguen.add(ya.id);
				tx.update(tatuaje)
					.set(fila)
					.where(sql`${tatuaje.id} = ${ya.id}`)
					.run();
			} else tx.insert(tatuaje).values(fila).run();
			return fila;
		});
		for (const f of previas)
			if (!siguen.has(f.id))
				tx.delete(tatuaje)
					.where(sql`${tatuaje.id} = ${f.id}`)
					.run();
		const usadas = new Set(nuevas.flatMap(archivosDe));
		return { quitadas: [...new Set(previas.flatMap(archivosDe))].filter((k) => !usadas.has(k)) };
	});
}
