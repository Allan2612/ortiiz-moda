// A11 · Nueva venta (RV-01 a RV-03). La pantalla arma la venta; el servidor la vuelve a calcular con los
// precios de la base y las promos vigentes en la fecha de la venta, y es lo que se guarda.
import { fail, redirect } from '@sveltejs/kit';
import { diaCR } from '#lib/estado.ts';
import { modoInventario } from '#lib/server/ajustes.ts';
import { base } from '#lib/server/db/index.ts';
import { leerPromos, prendasParaPromo } from '#lib/server/promos.ts';
import { registrarVenta, valoresDeVenta } from '#lib/server/ventas.ts';

export function load() {
	return {
		prendas: prendasParaPromo(base()),
		// Todas: la pantalla elige las vigentes en la fecha que se escoja
		promos: leerPromos(base()),
		modo: modoInventario(base()),
		hoy: diaCR()
	};
}

export const actions = {
	default: async ({ request, params }) => {
		const r = registrarVenta(base(), valoresDeVenta(await request.formData()));
		if ('error' in r) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/ventas?aviso=guardada&total=${r.total}`);
	}
};
