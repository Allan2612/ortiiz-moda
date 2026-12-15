// T3 · Catálogo (RT-03, RT-06, RT-10): sus prendas visibles en el orden del panel, de a 24 con ?ver= (#112).
import { error } from '@sveltejs/kit';
import { base } from '#lib/server/db/index.ts';
import { catalogoDeTienda, catalogosVisibles, contacto } from '#lib/server/tienda.ts';

export function load({ params, url }) {
	const db = base();
	const catalogo = catalogoDeTienda(db, params.lado, params.catalogo, url.searchParams.get('ver'));
	// Oculto, vacío o inexistente: +error.svelte lo dice sin palabras técnicas (RT-14)
	if (!catalogo) error(404, 'Este catálogo ya no está');
	return {
		lado: params.lado,
		catalogo,
		otros: catalogosVisibles(db, params.lado),
		contacto: contacto(db)
	};
}
