// T6 · Detalle de producto (RT-05, RT-06, RT-10).
import { error, redirect } from '@sveltejs/kit';
import { base } from '#lib/server/db/index.ts';
import { contacto, prendaDeTienda } from '#lib/server/tienda.ts';

export function load({ params, url }) {
	const db = base();
	const desde = url.searchParams.get('de') ?? undefined;
	const prenda = prendaDeTienda(db, params.ref, desde);
	if (!prenda) error(404, 'Esta prenda ya no está');
	// "mv130" o "130" llevan a "MV-130": un solo link por prenda
	if (params.ref !== prenda.ref) redirect(308, `/p/${prenda.ref}${url.search}`);
	return { prenda, deTodo: desde === 'todo', contacto: contacto(db) };
}
