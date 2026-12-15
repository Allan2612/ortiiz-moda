// Sitemap (#25, RNF-09): la tienda pública. El panel nunca aparece.
import { base } from '#lib/server/db/index.ts';
import { rutasPublicas } from '#lib/server/tienda.ts';

export function GET({ url }) {
	const urls = rutasPublicas(base())
		.map((ruta) => `<url><loc>${url.origin}${ruta}</loc></url>`)
		.join('');
	return new Response(
		`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
		{ headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=3600' } }
	);
}
