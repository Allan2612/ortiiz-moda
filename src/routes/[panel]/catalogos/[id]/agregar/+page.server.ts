// Agregar prendas a un catálogo (RA-08): las del mismo lado que todavía no están. Entran al final.
import { error, fail, redirect } from '@sveltejs/kit';
import { agregarPrendas, prendasParaAgregar, valoresDeCatalogo } from '#lib/server/catalogos.ts';
import { base } from '#lib/server/db/index.ts';

function catalogoDe(param: string) {
	const id = /^\d{1,9}$/.test(param) ? Number(param) : 0;
	const valores = id ? valoresDeCatalogo(base(), id) : null;
	if (!valores) error(404, 'Not Found');
	return { id, valores };
}

export function load({ params, url }) {
	const { id, valores } = catalogoDe(params.id);
	return {
		nombre: valores.nombre,
		lado: valores.lado,
		q: url.searchParams.get('q') ?? '',
		prendas: prendasParaAgregar(base(), id)
	};
}

export const actions = {
	default: async ({ request, params }) => {
		const { id } = catalogoDe(params.id);
		const ids = (await request.formData()).getAll('producto').map(Number);
		const n = agregarPrendas(base(), id, ids);
		if (!n) return fail(400, { error: 'Elija al menos una prenda.' });
		redirect(303, `/${params.panel}/catalogos/${id}?aviso=agregadas&n=${n}#prendas`);
	}
};
