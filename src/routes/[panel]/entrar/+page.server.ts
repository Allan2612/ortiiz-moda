import { fail, redirect } from '@sveltejs/kit';
import { DURACION_SESION, entrar } from '#lib/server/auth.ts';
import { base } from '#lib/server/db/index.ts';

export function load({ locals, params }) {
	if (locals.conSesion) redirect(303, `/${params.panel}`);
}

export const actions = {
	default: async ({ request, cookies, params, getClientAddress }) => {
		// hooks.server.ts ya comprobó que es la dirección del panel
		const panel = `/${params.panel}`;
		const contrasena = String((await request.formData()).get('contrasena') ?? '');
		const r = entrar(base(), contrasena, getClientAddress());
		if (!r.ok) {
			const minutos = r.motivo === 'bloqueado' ? Math.ceil(r.espera / 60) : 0;
			const quedan = r.motivo === 'incorrecta' ? r.quedan : 0;
			return fail(r.motivo === 'bloqueado' ? 429 : 400, { motivo: r.motivo, minutos, quedan });
		}
		cookies.set('sesion', r.token, {
			path: panel,
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			maxAge: DURACION_SESION
		});
		redirect(303, panel);
	}
};
