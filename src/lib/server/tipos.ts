// Tipos de prenda en Ajustes (RA-12). La letra no cambia nunca, solo el nombre (D-041):
// es la llave, la usan las prendas y ya está impresa en etiquetas.
import { asc, count, eq } from 'drizzle-orm';
import { normal } from '../producto.ts';
import type { Db } from './db/conexion.ts';
import { producto, tipoPrenda } from './db/schema.ts';

export type FilaTipo = { letra: string; nombre: string; prendas: number };
export type ErroresTipo = Partial<Record<'letra' | 'nombre' | 'general', string>>;

/** Por letra, con cuántas prendas lo usan (ocultas incluidas). */
export function listarTipos(db: Db): FilaTipo[] {
	return db
		.select({ letra: tipoPrenda.letra, nombre: tipoPrenda.nombre, prendas: count(producto.id) })
		.from(tipoPrenda)
		.leftJoin(producto, eq(producto.tipo, tipoPrenda.letra))
		.groupBy(tipoPrenda.letra)
		.orderBy(asc(tipoPrenda.letra))
		.all();
}

/** Lo que sale en la cuadrícula del formulario: "Abrigo / suéter" → "Abrigo", "Conjunto (juego)" → "Conjunto". */
export const nombreCorto = (nombre: string) => nombre.split(/ \/ | \(/)[0].trim();

/** Error del nombre, o null si sirve. `letra` es la del tipo que se renombra (no choca consigo mismo). */
function errorDeNombre(db: Db, nombre: string, letra?: string): string | null {
	if (!nombre) return 'Escriba el nombre del tipo';
	if (nombre.length > 30) return 'El nombre es muy largo (máximo 30 letras)';
	const repetido = listarTipos(db).find(
		(t) => t.letra !== letra && normal(t.nombre) === normal(nombre)
	);
	return repetido ? `Ya se llama así el tipo ${repetido.letra}` : null;
}

/** Agrega un tipo. La letra va de la A a la Z (la referencia solo acepta esas) y no puede existir. */
export function crearTipo(
	db: Db,
	letraEscrita: string,
	nombreEscrito: string
): { letra: string; errores?: undefined } | { errores: ErroresTipo } {
	const letra = letraEscrita.trim().toUpperCase();
	const nombre = nombreEscrito.trim();
	const e: ErroresTipo = {};
	if (!/^[A-Z]$/.test(letra)) e.letra = 'Escriba una sola letra de la A a la Z, sin tildes ni Ñ';
	else {
		const ya = db.select().from(tipoPrenda).where(eq(tipoPrenda.letra, letra)).get();
		if (ya) e.letra = `La ${letra} ya es "${ya.nombre}"`;
	}
	const n = errorDeNombre(db, nombre);
	if (n) e.nombre = n;
	if (Object.keys(e).length) return { errores: e };
	db.insert(tipoPrenda).values({ letra, nombre }).run();
	return { letra };
}

export function renombrarTipo(db: Db, letra: string, nombreEscrito: string): ErroresTipo | null {
	const nombre = nombreEscrito.trim();
	const n = errorDeNombre(db, nombre, letra);
	if (n) return { nombre: n };
	const r = db.update(tipoPrenda).set({ nombre }).where(eq(tipoPrenda.letra, letra)).run();
	return r.changes ? null : { general: 'Ese tipo ya no existe' };
}

/** Borra un tipo que ninguna prenda use. Devuelve el porqué si no se pudo. */
export function borrarTipo(db: Db, letra: string): string | null {
	const t = listarTipos(db).find((x) => x.letra === letra);
	if (!t) return 'Ese tipo ya no existe';
	if (t.prendas) {
		return `No se puede borrar: lo ${t.prendas === 1 ? 'usa 1 prenda' : `usan ${t.prendas} prendas`}, contando las ocultas`;
	}
	db.delete(tipoPrenda).where(eq(tipoPrenda.letra, letra)).run();
	return null;
}
