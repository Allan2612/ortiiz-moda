import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter(),
			// Rutas absolutas a /_app: así el HTML de un 404 no cambia con la profundidad de la URL y el del
			// panel con otra dirección es idéntico al de cualquier página que no existe (RA-01, #102)
			paths: { relative: false },
			// CSP completa (#129): los scripts de SvelteKit llevan nonce. Los estilos en atributos (style=, style:)
			// necesitan 'unsafe-inline'. Las fotos y el S3 dependen del entorno: los suma hooks.server.ts
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					// Svelte guarda el error de una <img> antes de hidratar con onerror="this.__e=event": solo ese texto (#142)
					'script-src': [
						'self',
						'unsafe-hashes',
						'sha256-7dQwUgLau1NFCCGjfn9FsYptB6ZtWxJin6VohGIu20I='
					],
					'style-src': ['self'],
					'style-src-attr': ['unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					'font-src': ['self'],
					'connect-src': ['self'],
					'manifest-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			}
		})
	],
	// Docker en Windows no avisa cambios de archivos: hay que preguntar (compose.yaml lo activa)
	server: {
		watch: { usePolling: process.env.CHOKIDAR_USEPOLLING === 'true' },
		// Fotos de las maquetas para la muestra de componentes (/componentes, solo desarrollo)
		fs: { allow: ['design/img'] }
	},
	test: {
		include: ['src/**/*.test.ts']
	}
});
