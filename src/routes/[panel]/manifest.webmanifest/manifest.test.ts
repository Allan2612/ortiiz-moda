import { existsSync } from 'node:fs';
import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { handle } from '../../../hooks.server.ts';
import { GET } from './+server.ts';

const PANEL = '/panel-de-prueba';
vi.mock('$app/env/private', () => ({ ADMIN_PATH: '/panel-de-prueba', DATABASE_PATH: ':memory:' }));

// Lo mínimo de un RequestEvent de SvelteKit para el GET del manifest y el handle
function evento(panel: string, conCookie = false) {
	const pagina404 = new Response('<h1>Not Found</h1>', { status: 404 });
	return {
		route: { id: '/[panel]/manifest.webmanifest' },
		params: { panel },
		url: new URL(`http://localhost/${panel}/manifest.webmanifest`),
		request: new Request(`http://localhost/${panel}/manifest.webmanifest`),
		cookies: { get: () => (conCookie ? 'token-que-no-existe' : undefined) },
		locals: {},
		fetch: vi.fn(async () => pagina404)
	} as unknown as RequestEvent<{ panel: string }, '/[panel]/manifest.webmanifest'>;
}

describe('manifest del panel (RA-10)', () => {
	it('con la dirección correcta: start_url y scope = ADMIN_PATH, tipo de manifest e íconos que existen', async () => {
		const r = await GET(evento(PANEL.slice(1)));
		expect(r.status).toBe(200);
		expect(r.headers.get('content-type')).toBe('application/manifest+json');
		const m = await r.json();
		expect(m.start_url).toBe(PANEL);
		expect(m.scope).toBe(PANEL);
		expect(m.display).toBe('standalone');
		expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512']);
		for (const icono of m.icons) expect(existsSync(`static${icono.src}`), icono.src).toBe(true);
	});

	it('con otra dirección: el mismo 404 que una página que no existe, sin la dirección secreta', async () => {
		for (const otra of ['admin', 'panel', 'panel-de-prueba-x', 'mujer']) {
			const e = evento(otra);
			// El handle deja pasar el GET (el layout responde el 404 de las páginas); aquí resolve llega al endpoint
			const r = await handle({ event: e, resolve: async (ev) => GET(ev as typeof e) });
			expect(r.status).toBe(404);
			expect(await r.text()).not.toContain(PANEL);
			expect(e.fetch).toHaveBeenCalledWith('/404');
		}
	});

	it('sin sesión con la dirección correcta: lleva a entrar y no llega al manifest', async () => {
		for (const conCookie of [false, true]) {
			const resolve = vi.fn();
			const r = await handle({ event: evento(PANEL.slice(1), conCookie), resolve });
			expect(r.status).toBe(303);
			expect(r.headers.get('location')).toBe(`${PANEL}/entrar`);
			expect(resolve).not.toHaveBeenCalled();
		}
	});
});
