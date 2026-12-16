// El original de una foto, desde el mismo dominio del panel (#39): el editor de encuadre lo dibuja en
// un canvas y el navegador no deja leer un canvas con una imagen de otro dominio sin CORS. hooks.server.ts
// exige la dirección del panel y la sesión (con otra dirección ni llega aquí); solo sirve claves de
// fotos, nunca otra cosa del bucket.
import { error } from '@sveltejs/kit';
import { configS3 } from '#lib/server/almacen.ts';
import { leerObjeto } from '#lib/server/fotos.ts';

export async function GET({ url }) {
	const clave = url.searchParams.get('clave') ?? '';
	if (!/^fotos\/[0-9a-f]{16}\.webp$/.test(clave)) error(404, 'Not Found');
	const r = await leerObjeto(configS3(), clave);
	if (!r.ok) error(r.status === 404 ? 404 : 502, 'No se pudo leer la foto');
	return new Response(r.body, {
		headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=3600' }
	});
}
