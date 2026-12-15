// La bolsa pregunta al abrirse cómo están hoy sus prendas (RT-07). Solo lee lo que la tienda ya muestra.
import { json } from '@sveltejs/kit';
import { MAXIMO } from '#lib/bolsa.svelte.ts';
import { base } from '#lib/server/db/index.ts';
import { estadoBolsa } from '#lib/server/tienda.ts';

export function GET({ url }) {
	// Una bolsa real no pasa de unas decenas de líneas: más que eso no se busca
	const refs = (url.searchParams.get('refs') ?? '')
		.split(',')
		.filter(Boolean)
		.slice(0, MAXIMO * 5);
	return json(estadoBolsa(base(), refs), { headers: { 'cache-control': 'no-store' } });
}
