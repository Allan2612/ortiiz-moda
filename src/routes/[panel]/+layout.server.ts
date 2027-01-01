import { error } from '@sveltejs/kit';
import { ADMIN_PATH } from '$app/env/private';
import { porConfirmar } from '#lib/server/agenda.ts';
import { base } from '#lib/server/db/index.ts';
import { configRespaldo } from '#lib/server/almacen.ts';
import { leerEspacio } from '#lib/server/espacio.ts';
import { estadoRespaldo } from '#lib/server/respaldo.ts';

export function load({ params, locals }) {
	// Si no es la dirección secreta, se ve igual que una página que no existe
	if (`/${params.panel}` !== ADMIN_PATH) error(404, 'Not Found');
	// Espacio de R2 (#64): Ajustes lo muestra siempre; las demás pantallas avisan desde el 80 %
	if (!locals.conSesion) return { espacio: null, respaldo: null, citas: 0 };
	return {
		espacio: leerEspacio(base()),
		// El número sobre "Tatuajes" en el menú: citas que esperan la confirmación del pago
		citas: porConfirmar(base()).length,
		// Sin bucket de respaldos (desarrollo, pruebas) no hay nada que avisar (#215)
		respaldo: configRespaldo() ? estadoRespaldo(base()) : null
	};
}
