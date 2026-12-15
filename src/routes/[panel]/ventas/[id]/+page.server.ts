// Una venta: sus prendas, lo cobrado y anular con confirmación (RV-04).
import { error, fail, redirect } from '@sveltejs/kit';
import { base } from '#lib/server/db/index.ts';
import { modoInventario } from '#lib/server/ajustes.ts';
import { anularVenta, leerVenta } from '#lib/server/ventas.ts';

function idDe(param: string) {
	if (!/^\d{1,9}$/.test(param)) error(404, 'Not Found');
	return Number(param);
}

export function load({ params, url }) {
	const venta = leerVenta(base(), idDe(params.id));
	if (!venta) error(404, 'Not Found');
	return {
		venta,
		modo: modoInventario(base()),
		anular: url.searchParams.has('anular') && !venta.anulada
	};
}

export const actions = {
	anular: ({ params }) => {
		const r = anularVenta(base(), idDe(params.id));
		if (r.error) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/ventas/${params.id}?aviso=anulada`);
	}
};
