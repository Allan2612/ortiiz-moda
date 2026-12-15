import { redirect } from '@sveltejs/kit';
import { salir } from '#lib/server/auth.ts';
import { base } from '#lib/server/db/index.ts';

// El panel abre en el resumen de ventas (A10, #43)
export function load({ params }) {
	redirect(303, `/${params.panel}/ventas`);
}

export const actions = {
	salir: ({ cookies, params }) => {
		salir(base(), cookies.get('sesion'));
		cookies.delete('sesion', { path: `/${params.panel}` });
		redirect(303, `/${params.panel}/entrar`);
	}
};
