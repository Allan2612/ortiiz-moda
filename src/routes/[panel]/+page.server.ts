import { redirect } from '@sveltejs/kit';
import { salir } from '#lib/server/auth.ts';
import { base } from '#lib/server/db/index.ts';

export const actions = {
	salir: ({ cookies, params }) => {
		salir(base(), cookies.get('sesion'));
		cookies.delete('sesion', { path: `/${params.panel}` });
		redirect(303, `/${params.panel}/entrar`);
	}
};
