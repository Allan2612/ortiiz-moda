// Tipos de prenda editables en Ajustes (RA-12, #37). La letra va en la referencia (MV-130) y en las
// etiquetas ya impresas: se elige al agregar el tipo y no se cambia después; el nombre sí.
import { asc, eq, sql } from 'drizzle-orm';
import type { Db } from './db/conexion.ts';
import { producto, tipoPrenda } from './db/schema.ts';

export type Tipo = { letra: string; nombre: string; prendas: number };
export type Errores = Record<string, string>;

const LARGO = 40;

/** Los tipos con cuántas prendas usan cada uno (las que tienen alguna no se pueden borrar). */
export function listarTipos(db: Db): Tipo[] {
	return db
		.select({
			letra: tipoPrenda.letra,
			nombre: tipoPrenda.nombre,
			prendas: sql<number>`(select count(*) from ${producto} where ${producto.tipo} = ${tipoPrenda.letra})`
		})
		.from(tipoPrenda)
		.orderBy(asc(tipoPrenda.letra))
		.all();
}

/** Lo que sale en la cuadrícula del formulario: "Abrigo / suéter" → "Abrigo", "Conjunto (juego)" → "Conjunto". */
export const nombreCorto = (nombre: string) => nombre.split(/ \/ | \(/)[0].trim();

const errorDeNombre = (nombre: string) =>
	!nombre ? 'Escriba el nombre.' : nombre.length > LARGO ? `Hasta ${LARGO} letras.` : null;

/** Cambia los nombres que llegan como `nombre-<letra>`; si alguno no sirve, no guarda ninguno. */
export function renombrarTipos(db: Db, fd: FormData) {
	const valores: Record<string, string> = {};
	const errores: Errores = {};
	for (const { letra } of listarTipos(db)) {
		const nombre = String(fd.get(`nombre-${letra}`) ?? '').trim();
		valores[letra] = nombre;
		const error = errorDeNombre(nombre);
		if (error) errores[letra] = error;
	}
	if (Object.keys(errores).length) return { valores, errores };
	db.transaction((tx) => {
		for (const [letra, nombre] of Object.entries(valores))
			tx.update(tipoPrenda).set({ nombre }).where(eq(tipoPrenda.letra, letra)).run();
	});
	return { ok: true as const };
}

/** Agrega un tipo con una letra libre de la A a la Z (sin tildes ni Ñ: va en la referencia). */
export function agregarTipo(db: Db, fd: FormData) {
	const letra = String(fd.get('letra') ?? '')
		.trim()
		.toUpperCase();
	const nombre = String(fd.get('nombre') ?? '').trim();
	const errores: Errores = {};
	if (!/^[A-Z]$/.test(letra)) errores.letra = 'Una sola letra, de la A a la Z.';
	else if (db.select().from(tipoPrenda).where(eq(tipoPrenda.letra, letra)).get())
		errores.letra = `La ${letra} ya está en uso.`;
	const error = errorDeNombre(nombre);
	if (error) errores.nombre = error;
	if (Object.keys(errores).length) return { valores: { letra, nombre }, errores };
	db.insert(tipoPrenda).values({ letra, nombre }).run();
	return { ok: true as const, letra };
}

/** Borra un tipo solo si ninguna prenda lo usa. */
export function borrarTipo(db: Db, letra: string) {
	const tipo = listarTipos(db).find((t) => t.letra === letra);
	if (!tipo) return { error: 'Ese tipo ya no existe.' };
	if (tipo.prendas) {
		return {
			error: `La ${letra} la usa${tipo.prendas === 1 ? ' 1 prenda' : `n ${tipo.prendas} prendas`}: no se puede borrar.`
		};
	}
	db.delete(tipoPrenda).where(eq(tipoPrenda.letra, letra)).run();
	return { ok: true as const, nombre: tipo.nombre };
}
