// robots.txt (#25, RNF-09): no nombra el panel (eso lo revelaría); el panel se protege con noindex.
// La bolsa es de cada quien: no se indexa.
export function GET({ url }) {
	return new Response(`User-agent: *\nDisallow: /bolsa\n\nSitemap: ${url.origin}/sitemap.xml\n`, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=86400'
		}
	});
}
