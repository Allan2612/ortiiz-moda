// Pide URLs firmadas para subir una foto (RIM-02). hooks.server.ts exige sesión.
// Cerca del tope de lo gratis de R2 ya no firma más subidas (#64, RA-15).
import { error, json } from '@sveltejs/kit';
import { configS3 } from '#lib/server/almacen.ts';
import { base } from '#lib/server/db/index.ts';
import { hayEspacio } from '#lib/server/espacio.ts';
import { pedirSubida } from '#lib/server/fotos.ts';

export async function POST({ request }) {
	const datos = await request.json().catch(() => ({}));
	try {
		const permiso = pedirSubida(configS3(), { foto: datos?.foto, mini: datos?.mini });
		if (!hayEspacio(base(), datos.foto + datos.mini)) error(507, 'Sin espacio gratis para fotos');
		return json(permiso);
	} catch (e) {
		if (e instanceof RangeError) error(400, e.message);
		throw e;
	}
}
