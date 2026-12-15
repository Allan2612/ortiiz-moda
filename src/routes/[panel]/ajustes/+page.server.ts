// A6 · Ajustes (RA-09, RI-01): contacto, promo vigente y modo de inventario.
import { fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import {
	guardarAjustes,
	leerAjustes,
	validarAjustes,
	valoresDeAjustes
} from '#lib/server/ajustes.ts';
import { foto } from '#lib/server/db/schema.ts';
import { base } from '#lib/server/db/index.ts';
import { leerEspacio, partes } from '#lib/server/espacio.ts';

export function load() {
	const db = base();
	const espacio = leerEspacio(db);
	return {
		valores: valoresDeAjustes(leerAjustes(db)),
		espacio,
		partes: espacio && partes(espacio),
		// de la base: cada foto guarda en R2 también su original y su miniatura (D-051)
		cuantasFotos:
			db
				.select({ n: sql<number>`count(*)` })
				.from(foto)
				.get()?.n ?? 0
	};
}

export const actions = {
	default: async ({ request, params }) => {
		const r = validarAjustes(await request.formData());
		if (r.errores) return fail(400, { valores: r.valores, errores: r.errores });
		guardarAjustes(base(), r.ajustes);
		redirect(303, `/${params.panel}/ajustes?aviso=guardado`);
	}
};
