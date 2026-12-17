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
	},
	// Fotos (R2 en producción, RustFS en desarrollo). Pueden faltar en la build; se exigen al subir
	S3_ENDPOINT: {
		description: 'S3 tal como lo ve el navegador; en R2: https://<cuenta>.r2.cloudflarestorage.com',
		schema: (valor) => valor || undefined
	},
	S3_ENDPOINT_INTERNO: {
		description: 'Solo en Docker de desarrollo: S3 tal como lo ve el servidor (http://s3:9000)',
		schema: (valor) => valor || undefined
	},
	S3_REGION: { description: 'auto en R2', schema: (valor) => valor || 'auto' },
	S3_BUCKET: { schema: (valor) => valor || undefined },
	S3_ACCESS_KEY_ID: { schema: (valor) => valor || undefined },
	S3_SECRET_ACCESS_KEY: { schema: (valor) => valor || undefined },
	// Respaldo diario de la base (#31): bucket privado aparte; mismo S3_ENDPOINT. Sin bucket, no se respalda
	RESPALDO_BUCKET: { schema: (valor) => valor || undefined },
	RESPALDO_ACCESS_KEY_ID: { schema: (valor) => valor || undefined },
	RESPALDO_SECRET_ACCESS_KEY: { schema: (valor) => valor || undefined },
	// Purga de la caché de img.<dominio> al borrar una foto (#133): token de Cloudflare solo con permiso
	// "Zone · Cache Purge" de esa zona. Sin los dos, las fotos borradas pueden seguir en la caché un tiempo
	CLOUDFLARE_ZONA_ID: { schema: (valor) => valor || undefined },
	CLOUDFLARE_TOKEN_CACHE: { schema: (valor) => valor || undefined },
	PUBLIC_IMG_URL: {
		public: true,
		description: 'Dirección pública de las fotos (img.<dominio> en producción)',
		schema: (valor) => valor || undefined
	}
});
