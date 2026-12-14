// Variables de entorno que usa la app (las lee SvelteKit al arrancar). Plantilla en .env.example.
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_PATH: {
		description: 'Archivo SQLite; en producción, dentro del volumen /data',
		schema: (valor) => valor || './data/ortiiz.db'
	},
	ADMIN_PATH: {
		description: 'Dirección secreta del panel (RA-01): una sola parte, ej. /panel-x7k2',
		// Puede faltar en la build (Docker no tiene .env); el arranque exige que exista
		schema: (valor) => {
			if (valor && !/^\/[a-z0-9-]{6,}$/.test(valor)) {
				throw new Error('ADMIN_PATH: una "/" y 6 o más letras minúsculas, números o guiones');
			}
			return valor || undefined;
		}
	},
	ADMIN_PASSWORD: {
		description: 'Contraseña inicial del panel; solo se usa si todavía no hay una guardada',
		schema: (valor) => valor || undefined
	}
});
