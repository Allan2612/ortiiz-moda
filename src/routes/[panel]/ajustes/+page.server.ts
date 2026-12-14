// A6 · Ajustes (RA-09, RI-01): contacto, promo vigente y modo de inventario.
import { fail, redirect } from '@sveltejs/kit';
import {
	guardarAjustes,
	leerAjustes,
	validarAjustes,
	valoresDeAjustes
} from '#lib/server/ajustes.ts';
import { base } from '#lib/server/db/index.ts';

export function load() {
	return { valores: valoresDeAjustes(leerAjustes(base())) };
}

export const actions = {
	default: async ({ request, params }) => {
		const r = validarAjustes(await request.formData());
		if (r.errores) return fail(400, { valores: r.valores, errores: r.errores });
		guardarAjustes(base(), r.ajustes);
		redirect(303, `/${params.panel}/ajustes?aviso=guardado`);
	}
};
