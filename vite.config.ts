import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [sveltekit({ adapter: adapter() })],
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
