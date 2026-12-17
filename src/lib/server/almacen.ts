// Configuración de S3 a partir de las variables de entorno (ver .env.example).
import {
	S3_ACCESS_KEY_ID,
	S3_BUCKET,
	S3_ENDPOINT,
	S3_ENDPOINT_INTERNO,
	S3_REGION,
	S3_SECRET_ACCESS_KEY,
	RESPALDO_ACCESS_KEY_ID,
	RESPALDO_BUCKET,
	RESPALDO_SECRET_ACCESS_KEY,
	CLOUDFLARE_ZONA_ID,
	CLOUDFLARE_TOKEN_CACHE
} from '$app/env/private';
import { PUBLIC_IMG_URL } from '$app/env/public';
import type { ConfigS3 } from './fotos.ts';

export function configS3(): ConfigS3 {
	if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
		throw new Error('Faltan variables S3_* para subir fotos (ver .env.example)');
	}
	return {
		endpoint: S3_ENDPOINT,
		endpointInterno: S3_ENDPOINT_INTERNO || S3_ENDPOINT,
		bucket: S3_BUCKET,
		region: S3_REGION,
		accessKeyId: S3_ACCESS_KEY_ID,
		secretAccessKey: S3_SECRET_ACCESS_KEY,
		purga:
			CLOUDFLARE_ZONA_ID && CLOUDFLARE_TOKEN_CACHE && PUBLIC_IMG_URL
				? { zona: CLOUDFLARE_ZONA_ID, token: CLOUDFLARE_TOKEN_CACHE, base: PUBLIC_IMG_URL }
				: undefined
	};
}

/** El bucket privado de los respaldos (#31), o null si no está configurado (desarrollo). */
export function configRespaldo(): ConfigS3 | null {
	if (!RESPALDO_BUCKET) return null;
	if (!S3_ENDPOINT || !RESPALDO_ACCESS_KEY_ID || !RESPALDO_SECRET_ACCESS_KEY) {
		throw new Error(
			'RESPALDO_BUCKET necesita S3_ENDPOINT y las claves RESPALDO_* (ver .env.example)'
		);
	}
	return {
		endpoint: S3_ENDPOINT,
		endpointInterno: S3_ENDPOINT_INTERNO || S3_ENDPOINT,
		bucket: RESPALDO_BUCKET,
		region: S3_REGION,
		accessKeyId: RESPALDO_ACCESS_KEY_ID,
		secretAccessKey: RESPALDO_SECRET_ACCESS_KEY
	};
}
