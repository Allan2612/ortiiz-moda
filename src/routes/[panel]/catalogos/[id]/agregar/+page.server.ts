// Agregar prendas a un catálogo (RA-08): las del mismo lado que todavía no están. Entran al final.
// Se ven de a 24 con "Ver más" (?ver=, #112); lo ya marcado viaja en la URL (producto=…) y no se pierde (D-058).
import { error, fail, redirect } from '@sveltejs/kit';
import { agregarPrendas, prendasParaAgregar, valoresDeCatalogo } from '#lib/server/catalogos.ts';
import { base } from '#lib/server/db/index.ts';
import { coincide } from '#lib/producto.ts';
import { hasta } from '#lib/tienda.ts';

function catalogoDe(param: string) {
	const id = /^\d{1,9}$/.test(param) ? Number(param) : 0;
	const valores = id ? valoresDeCatalogo(base(), id) : null;
	if (!valores) error(404, 'Not Found');
	return { id, valores };
}

const ids = (valores: FormDataEntryValue[]) =>
	valores.map(Number).filter((n) => Number.isInteger(n) && n > 0);

export function load({ params, url }) {
	const { id, valores } = catalogoDe(params.id);
	const q = url.searchParams.get('q') ?? '';
	const todas = prendasParaAgregar(base(), id);
	const lista = todas.filter((p) => coincide(p, q));
	return {
		nombre: valores.nombre,
		lado: valores.lado,
		q,
		hay: todas.length,
		total: lista.length,
		prendas: lista.slice(0, hasta(url.searchParams.get('ver'), lista.length)),
		marcadas: ids(url.searchParams.getAll('producto'))
	};
}

export const actions = {
	default: async ({ request, params }) => {
		const { id } = catalogoDe(params.id);
		const elegidas = ids((await request.formData()).getAll('producto'));
		// En el orden de la lista (las más nuevas primero), también las marcadas con otra búsqueda
		const orden = prendasParaAgregar(base(), id).map((p) => p.id);
		elegidas.sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
		const n = agregarPrendas(base(), id, elegidas);
		if (!n) return fail(400, { error: 'Elija al menos una prenda.' });
		redirect(303, `/${params.panel}/catalogos/${id}?aviso=agregadas&n=${n}#prendas`);
	}
};
