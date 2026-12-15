// Manifest del panel instalable (RA-10, #20). Vive dentro de la ruta del panel: su dirección y el
// start_url solo los ve quien ya sabe ADMIN_PATH (RA-01). Sin service worker: Chrome ya instala sin él
// y así nada del panel queda guardado en el celular.
import { ADMIN_PATH } from '$app/env/private';

export function GET({ params, fetch }) {
	const panel = `/${params.panel}`;
	// Con otra dirección, exactamente el 404 en HTML de cualquier página que no existe: un error de
	// este endpoint saldría en JSON y delataría que aquí hay algo (hooks deja pasar los GET)
	if (panel !== ADMIN_PATH) return fetch(panel, { headers: { accept: 'text/html' } });
	const icono = (lado: number, purpose = 'any') => ({
		src: `/icono-${lado}.png`,
		sizes: `${lado}x${lado}`,
		type: 'image/png',
		purpose
	});
	return Response.json(
		{
			id: `${panel}/`,
			name: 'Ortiiz · Panel',
			short_name: 'Ortiiz',
			lang: 'es',
			start_url: `${panel}/productos`,
			scope: `${panel}/`,
			display: 'standalone',
			// El JSON no lee los tokens: --p-crema-100 (fondo) y --p-carbon-850 (barra), de src/app.css
			background_color: '#f7f3ee',
			theme_color: '#1c1714',
			icons: [icono(192), icono(512), icono(512, 'maskable')]
		},
		{ headers: { 'content-type': 'application/manifest+json' } }
	);
}
