// Cambiar la contraseña del panel (RA-09): pide la actual y cierra las demás sesiones.
import { fail, redirect } from '@sveltejs/kit';
import { cambiarContrasena } from '#lib/server/auth.ts';
import { base } from '#lib/server/db/index.ts';

export const actions = {
	default: async ({ request, cookies, params, getClientAddress }) => {
		const fd = await request.formData();
		const t = (k: string) => String(fd.get(k) ?? '');
		const r = cambiarContrasena(
			base(),
			{ actual: t('actual'), nueva: t('nueva'), repetir: t('repetir') },
			cookies.get('sesion'),
			getClientAddress()
		);
		// Las contraseñas nunca vuelven al formulario
		if (r.bloqueado) return fail(429, { minutos: Math.ceil(r.bloqueado / 60) });
		if (r.errores) return fail(400, { errores: r.errores });
		redirect(303, `/${params.panel}/ajustes?aviso=contrasena&cerradas=${r.ok ? r.cerradas : 0}`);
	}
};
