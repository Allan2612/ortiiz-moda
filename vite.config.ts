import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter(),
			// Rutas absolutas a /_app: así el HTML de un 404 no cambia con la profundidad de la URL y el del
			// panel con otra dirección es idéntico al de cualquier página que no existe (RA-01, #102)
			paths: { relative: false }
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
