// A14 · Promos (RP-01, RP-02): activas, programadas y apagadas o terminadas según el día de Costa Rica.
import { fail } from '@sveltejs/kit';
import { base } from '#lib/server/db/index.ts';
import { cambiarActiva, listarPromos } from '#lib/server/promos.ts';

export function load() {
	return listarPromos(base());
}

export const actions = {
	// Las promos no se borran, se apagan (D-049)
	activa: async ({ request }) => {
		const datos = await request.formData();
		const id = Number(datos.get('id'));
		if (
			!Number.isInteger(id) ||
			id < 1 ||
			!cambiarActiva(base(), id, datos.get('activa') === '1')
		) {
			return fail(400, { error: 'No se encontró la promo' });
		}
		return { ok: true };
	}
};
