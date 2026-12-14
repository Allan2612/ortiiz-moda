// Configuración de S3 a partir de las variables de entorno (ver .env.example).
import {
	S3_ACCESS_KEY_ID,
	S3_BUCKET,
	S3_ENDPOINT,
	S3_ENDPOINT_INTERNO,
	S3_REGION,
	S3_SECRET_ACCESS_KEY
} from '$app/env/private';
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
		secretAccessKey: S3_SECRET_ACCESS_KEY
	};
}
