// Manifest del panel instalable (RA-10, D-040). hooks.server.ts exige sesión con la dirección correcta.
import { ADMIN_PATH } from '$app/env/private';

export function GET({ params, fetch }) {
	// Con otra dirección el handle deja pasar el GET para que el layout dé el 404, pero un +server.ts no
	// pasa por el layout: se responde la página de /404, igual a la de /no-existe (/404 nunca es ADMIN_PATH)
	if (`/${params.panel}` !== ADMIN_PATH) return fetch('/404');
	return Response.json(
		{
			name: 'Panel Ortiiz Moda',
			short_name: 'Panel Ortiiz',
			lang: 'es',
			start_url: ADMIN_PATH,
			scope: ADMIN_PATH,
			display: 'standalone',
			// base/bg claro (docs/diseno.md): el manifest no acepta variables CSS
			theme_color: '#F7F3EE',
			background_color: '#F7F3EE',
			icons: [
				{ src: '/icono-192.png', sizes: '192x192', type: 'image/png' },
				{ src: '/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
			]
		},
		{ headers: { 'content-type': 'application/manifest+json' } }
	);
}
