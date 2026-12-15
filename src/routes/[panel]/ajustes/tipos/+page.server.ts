// Tipos de prenda (RA-12, #37): cambiar nombres, agregar con una letra libre y borrar los que no se usan.
import { fail, redirect } from '@sveltejs/kit';
import { base } from '#lib/server/db/index.ts';
import { agregarTipo, borrarTipo, listarTipos, renombrarTipos } from '#lib/server/tipos.ts';

export function load() {
	return { tipos: listarTipos(base()) };
}

export const actions = {
	nombres: async ({ request, params }) => {
		const r = renombrarTipos(base(), await request.formData());
		if (!r.ok) return fail(400, { nombres: r });
		redirect(303, `/${params.panel}/ajustes/tipos?aviso=nombres`);
	},
	agregar: async ({ request, params }) => {
		const r = agregarTipo(base(), await request.formData());
		if (!r.ok) return fail(400, { agregar: r });
		redirect(303, `/${params.panel}/ajustes/tipos?aviso=agregado&letra=${r.letra}`);
	},
	borrar: async ({ request, params }) => {
		const letra = String((await request.formData()).get('letra') ?? '');
		const r = borrarTipo(base(), letra);
		if (!r.ok) return fail(400, { borrar: { letra, error: r.error } });
		redirect(
			303,
			`/${params.panel}/ajustes/tipos?aviso=borrado&nombre=${encodeURIComponent(r.nombre)}`
		);
	}
};
