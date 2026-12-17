// Guardia del panel (RA-01, #102): con otra dirección, toda ruta del panel, página o endpoint y con
// cualquier método, responde lo mismo que una página que no existe. Sin lista a mano: los +server.ts
// se buscan en la carpeta, así uno nuevo queda cubierto solo.
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { expect, test } from '@playwright/test';
import { PANEL, PUERTO } from './datos.ts';

const OTRA = '/panel-otra-direccion';
const RAIZ = join('src', 'routes', '[panel]');

const endpoints = readdirSync(RAIZ, { recursive: true, encoding: 'utf8' })
	.filter((f) => f.endsWith('+server.ts'))
	.map((f) => '/' + relative(RAIZ, join(RAIZ, f)).split(sep).slice(0, -1).join('/'))
	.map((ruta) => ruta.replace(/\[[^\]]+\]/g, '1'));

test('hay endpoints que recorrer', () => {
	expect(endpoints).toContain('/fotos/original');
	expect(endpoints).toContain('/manifest.webmanifest');
});

// Con el Origin del sitio, como un navegador: sin él SvelteKit corta antes con 403 (CSRF) para cualquier
// dirección, exista o no
const MISMO_SITIO = { headers: { origin: `http://localhost:${PUERTO}` } };
const METODOS = ['get', 'head', 'post', 'put', 'delete'] as const;
// Cabeceras que cambian con cada respuesta y no dicen nada de la ruta
const variables = new Set(['date', 'content-length', 'keep-alive', 'connection']);
// El nonce de la CSP es nuevo en cada respuesta (#129): se compara todo lo demás
const sinNonce = (t: string) => t.replace(/nonce-[\w+/=-]+|nonce="[\w+/=-]+"/g, 'nonce');

// /entrar con POST: la acción de entrar no corre, así no dice cuántos intentos quedan (D-057, #154)
const rutas = [
	'',
	'/ventas',
	'/entrar',
	'/fotos/original?clave=fotos/0123456789abcdef.webp',
	...endpoints
];
for (const ruta of rutas) {
	test(`otra dirección: ${ruta || '/'} responde como una página que no existe`, async ({
		request
	}) => {
		for (const metodo of METODOS) {
			const inexistente = await request[metodo]('/pagina/que/no-existe', MISMO_SITIO);
			const r = await request[metodo](`${OTRA}${ruta}`, MISMO_SITIO);
			const donde = `${metodo} ${ruta}`;
			expect(inexistente.status(), donde).toBe(404);
			expect(r.status(), donde).toBe(404);
			const cabeceras = (h: Record<string, string>) =>
				Object.fromEntries(
					Object.entries(h)
						.filter(([k]) => !variables.has(k))
						.map(([k, v]) => [k, sinNonce(v)])
				);
			expect(cabeceras(r.headers()), donde).toEqual(cabeceras(inexistente.headers()));
			expect(sinNonce(await r.text()), donde).toBe(sinNonce(await inexistente.text()));
		}
	});
}

test('dirección correcta sin sesión: 303 a entrar, salvo entrar y el manifest', async ({
	request
}) => {
	for (const ruta of ['/fotos/original?clave=fotos/0123456789abcdef.webp', '/fotos', '/ventas']) {
		const r = await request.get(`${PANEL}${ruta}`, { maxRedirects: 0 });
		expect(r.status(), ruta).toBe(303);
		expect(r.headers().location).toBe(`${PANEL}/entrar`);
	}
	expect((await request.get(`${PANEL}/manifest.webmanifest`)).status()).toBe(200);
	expect((await request.get(`${PANEL}/entrar`)).status()).toBe(200);
});
