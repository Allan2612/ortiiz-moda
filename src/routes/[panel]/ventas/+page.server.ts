// A10 · Resumen de ventas (RV-06, RV-08): el inicio del panel. ?periodo=semana|mes|ano (mes por defecto).
import { modoInventario } from '#lib/server/ajustes.ts';
import { base } from '#lib/server/db/index.ts';
import { inventario, listarProductos } from '#lib/server/productos.ts';
import { PERIODOS, resumenVentas, type Periodo } from '#lib/server/resumen.ts';
import { historialVentas } from '#lib/server/ventas.ts';

export function load({ url }) {
	const pedido = url.searchParams.get('periodo') as Periodo;
	const periodo = PERIODOS.includes(pedido) ? pedido : 'mes';
	return {
		...resumenVentas(base(), periodo),
		inventario: inventario(listarProductos(base()), modoInventario(base())),
		ultimas: historialVentas(base(), '', 5).dias.flatMap((d) =>
			d.ventas.map((v) => ({ ...v, fecha: d.fecha }))
		)
	};
}
