// Variables de entorno que usa la app (las lee SvelteKit al arrancar). Plantilla en .env.example.
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_PATH: {
		description: 'Archivo SQLite; en producción, dentro del volumen /data',
		schema: (valor) => valor || './data/ortiiz.db'
	}
});
