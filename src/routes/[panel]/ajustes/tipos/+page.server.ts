// Tipos de prenda (RA-12): renombrar, agregar con una letra libre y borrar uno sin prendas.
import { fail, redirect } from '@sveltejs/kit';
import { base } from '#lib/server/db/index.ts';
import { borrarTipo, crearTipo, listarTipos, renombrarTipo } from '#lib/server/tipos.ts';

export function load({ url }) {
	const tipos = listarTipos(base());
	const letra = url.searchParams.get('borrar');
	return { tipos, borrar: tipos.find((t) => t.letra === letra) ?? null };
}

const texto = (fd: FormData, k: string) => String(fd.get(k) ?? '');

export const actions = {
	crear: async ({ request }) => {
		const fd = await request.formData();
		const r = crearTipo(base(), texto(fd, 'letra'), texto(fd, 'nombre'));
		if (r.errores) {
			return fail(400, {
				nuevo: { letra: texto(fd, 'letra'), nombre: texto(fd, 'nombre') },
				errores: r.errores
			});
		}
		return { aviso: `Se agregó la ${r.letra}.` };
	},

	renombrar: async ({ request }) => {
		const fd = await request.formData();
		const letra = texto(fd, 'letra');
		const errores = renombrarTipo(base(), letra, texto(fd, 'nombre'));
		if (errores) return fail(400, { letra, nombre: texto(fd, 'nombre'), errores });
		return { aviso: `Se cambió el nombre de la ${letra}.` };
	},

	borrar: async ({ request, params }) => {
		const letra = texto(await request.formData(), 'letra');
		const error = borrarTipo(base(), letra);
		if (error) return fail(400, { error });
		redirect(303, `/${params.panel}/ajustes/tipos?borrado=${letra}`);
	}
};
