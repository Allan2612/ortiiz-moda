import { error } from '@sveltejs/kit';
import { ADMIN_PATH } from '$app/env/private';
import { base } from '#lib/server/db/index.ts';
import { configRespaldo } from '#lib/server/almacen.ts';
import { leerEspacio } from '#lib/server/espacio.ts';
import { estadoRespaldo } from '#lib/server/respaldo.ts';

export function load({ params, locals }) {
	// Si no es la dirección secreta, se ve igual que una página que no existe
	if (`/${params.panel}` !== ADMIN_PATH) error(404, 'Not Found');
	// Espacio de R2 (#64): Ajustes lo muestra siempre; las demás pantallas avisan desde el 80 %
	if (!locals.conSesion) return { espacio: null, respaldo: null };
	return {
		espacio: leerEspacio(base()),
		// Sin bucket de respaldos (desarrollo, pruebas) no hay nada que avisar (#215)
		respaldo: configRespaldo() ? estadoRespaldo(base()) : null
	};
}
