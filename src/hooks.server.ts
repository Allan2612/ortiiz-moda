import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import { ADMIN_PASSWORD, ADMIN_PATH } from '$app/env/private';
import { configRespaldo } from '#lib/server/almacen.ts';
import { contrasenaInicial, sesionValida } from '#lib/server/auth.ts';
import { base } from '#lib/server/db/index.ts';
import { programarRespaldo } from '#lib/server/respaldo.ts';

// Migra la base y guarda la contraseña inicial al arrancar, no en la primera visita
export const init: ServerInit = () => {
	if (!ADMIN_PATH) throw new Error('Falta ADMIN_PATH (ver .env.example)');
	if (!dev && ADMIN_PASSWORD === 'solo-para-el-primer-arranque') {
		throw new Error('ADMIN_PASSWORD tiene el valor de ejemplo: cámbielo antes de publicar');
	}
	contrasenaInicial(base(), ADMIN_PASSWORD);
	const respaldo = configRespaldo();
	if (respaldo) programarRespaldo(base, respaldo);
};

// Guardia del panel (RA-01). Va aquí y no en el layout porque las acciones (POST) no pasan por el layout.
export const handle: Handle = async ({ event, resolve }) => {
	if (!event.route.id?.startsWith('/[panel]')) return resolve(event);

	if (`/${event.params.panel}` !== ADMIN_PATH) {
		// Para GET el layout responde el mismo 404 que cualquier página que no existe
		if (event.request.method === 'GET' || event.request.method === 'HEAD') return resolve(event);
		return new Response('Not Found', { status: 404 });
	}

	event.locals.conSesion = sesionValida(base(), event.cookies.get('sesion'));
	if (!event.locals.conSesion && event.route.id !== '/[panel]/entrar') {
		return new Response(null, { status: 303, headers: { location: `${ADMIN_PATH}/entrar` } });
	}

	const respuesta = await resolve(event);
	respuesta.headers.set('x-robots-tag', 'noindex, nofollow');
	respuesta.headers.set('cache-control', 'no-store');
	return respuesta;
};
