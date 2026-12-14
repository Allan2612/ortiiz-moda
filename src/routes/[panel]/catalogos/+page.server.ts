import { fail } from '@sveltejs/kit';
import {
	cambiarVisibleCatalogo,
	listarCatalogos,
	moverCatalogo,
	ordenarCatalogos,
	prendasVisibles
} from '#lib/server/catalogos.ts';
import { base } from '#lib/server/db/index.ts';
import type { Lado } from '#lib/referencia.ts';

const ladoDe = (url: URL): Lado => (url.searchParams.get('lado') === 'hombre' ? 'hombre' : 'mujer');

export function load({ url }) {
	const lado = ladoDe(url);
	return { lado, catalogos: listarCatalogos(base(), lado), todo: prendasVisibles(base(), lado) };
}

const idDe = (datos: FormData) => {
	const id = Number(datos.get('id'));
	return Number.isInteger(id) && id > 0 ? id : 0;
};

export const actions = {
	visible: async ({ request }) => {
		const datos = await request.formData();
		if (!cambiarVisibleCatalogo(base(), idDe(datos), datos.get('visible') === '1')) {
			return fail(400, { error: 'No se encontró el catálogo' });
		}
		return { ok: true };
	},
	// ↑/↓: funciona sin JavaScript
	mover: async ({ request }) => {
		const datos = await request.formData();
		const paso = datos.get('paso') === 'arriba' ? -1 : 1;
		if (!moverCatalogo(base(), idDe(datos), paso))
			return fail(400, { error: 'No se encontró el catálogo' });
		return { ok: true };
	},
	// Al soltar después de arrastrar
	ordenar: async ({ request, url }) => {
		const ids = (await request.formData()).getAll('id').map(Number);
		if (!ordenarCatalogos(base(), ladoDe(url), ids)) {
			return fail(400, {
				error: 'No se pudo guardar el orden. Recargue la página e intente de nuevo.'
			});
		}
		return { ok: true };
	}
};
