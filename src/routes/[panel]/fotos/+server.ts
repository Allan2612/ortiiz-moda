// Pide URLs firmadas para subir una foto (RIM-02). hooks.server.ts exige sesión.
import { error, json } from '@sveltejs/kit';
import { configS3 } from '#lib/server/almacen.ts';
import { pedirSubida } from '#lib/server/fotos.ts';

export async function POST({ request }) {
	const datos = await request.json().catch(() => ({}));
	try {
		return json(pedirSubida(configS3(), { foto: datos?.foto, mini: datos?.mini }));
	} catch (e) {
		if (e instanceof RangeError) error(400, e.message);
		throw e;
	}
}
