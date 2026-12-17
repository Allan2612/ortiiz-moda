import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import { ADMIN_PASSWORD, ADMIN_PATH, S3_ENDPOINT } from '$app/env/private';
import { PUBLIC_IMG_URL } from '$app/env/public';
import { configRespaldo, configS3 } from '#lib/server/almacen.ts';
import { contrasenaInicial, sesionValida } from '#lib/server/auth.ts';
import { conOrigenes } from '#lib/server/csp.ts';
import { base } from '#lib/server/db/index.ts';
import { programarMedicion } from '#lib/server/espacio.ts';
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
	// Fotos y respaldos cuentan juntos para lo gratis de R2 (#64)
	programarMedicion(base, () => ({ fotos: configS3(), respaldos: respaldo ?? undefined }));
};

// Guardia del panel (RA-01). Va aquí y no en el layout porque las acciones (POST) no pasan por el layout.
export const handle: Handle = async ({ event, resolve: resolver }) => {
	// La CSP de SvelteKit más las fotos de este entorno (#129). El S3 (sube fotos) solo en el panel de verdad:
	// su dirección lleva el ID de la cuenta de Cloudflare (#142)
	const panel = event.route.id?.startsWith('/[panel]') && `/${event.params.panel}` === ADMIN_PATH;
	const resolve = async (e: typeof event) => {
		const r = await resolver(e);
		const csp = r.headers.get('content-security-policy');
		if (csp)
			r.headers.set(
				'content-security-policy',
				conOrigenes(csp, PUBLIC_IMG_URL, panel ? S3_ENDPOINT : undefined)
			);
		return r;
	};
	if (!event.route.id?.startsWith('/[panel]')) return resolve(event);

	if (`/${event.params.panel}` !== ADMIN_PATH) {
		// La página /[panel] responde el 404 de siempre (su layout). Todo lo demás (páginas, endpoints
		// +server.ts, cualquier método) pide esa misma página y devuelve su respuesta tal cual: así ninguna
		// ruta del panel, hoy o futura, se distingue de una página que no existe. El GET de /[panel] no vuelve
		// a entrar aquí (se resuelve arriba), así que no hay bucle.
		if (event.route.id === '/[panel]' && event.request.method === 'GET') return resolve(event);
		return event.fetch(`/${encodeURIComponent(event.params.panel!)}`, {
			headers: { accept: 'text/html' }
		});
	}

	event.locals.conSesion = sesionValida(base(), event.cookies.get('sesion'));
	// Sin sesión solo se ven la entrada y el manifest (el celular lo pide sin cookies para instalar)
	const libre =
		event.route.id === '/[panel]/entrar' || event.route.id === '/[panel]/manifest.webmanifest';
	if (!event.locals.conSesion && !libre) {
		return new Response(null, { status: 303, headers: { location: `${ADMIN_PATH}/entrar` } });
	}

	const respuesta = await resolve(event);
	respuesta.headers.set('x-robots-tag', 'noindex, nofollow');
	respuesta.headers.set('cache-control', 'no-store');
	return respuesta;
};
