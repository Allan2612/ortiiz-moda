// A10 · Resumen de ventas (RV-06, RV-08): el inicio del panel. ?periodo=semana|mes|ano (mes por defecto).
import { base } from '#lib/server/db/index.ts';
import { PERIODOS, resumenVentas, type Periodo } from '#lib/server/resumen.ts';
import { historialVentas } from '#lib/server/ventas.ts';

export function load({ url }) {
	const pedido = url.searchParams.get('periodo') as Periodo;
	const periodo = PERIODOS.includes(pedido) ? pedido : 'mes';
	return {
		...resumenVentas(base(), periodo),
		ultimas: historialVentas(base(), '', 5).dias.flatMap((d) =>
			d.ventas.map((v) => ({ ...v, fecha: d.fecha }))
		)
	};
}
