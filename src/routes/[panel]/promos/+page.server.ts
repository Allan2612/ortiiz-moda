// A14 · Promos (RP-01, RP-02): activas, programadas y apagadas o terminadas según el día de Costa Rica.
import { fail } from '@sveltejs/kit';
import { base } from '#lib/server/db/index.ts';
import { cambiarActiva, listarPromos } from '#lib/server/promos.ts';
import { hasta } from '#lib/tienda.ts';

export function load({ url }) {
	const { terminadas, ...vivas } = listarPromos(base());
	// No se borran (D-049): las viejas se acumulan y van de a 24 (#212)
	const ver = hasta(url.searchParams.get('ver'), terminadas.length);
	return { ...vivas, terminadas: terminadas.slice(0, ver), totalTerminadas: terminadas.length };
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
