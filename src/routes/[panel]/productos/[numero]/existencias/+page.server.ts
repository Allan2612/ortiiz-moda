// A12 · Ventas y existencias de una prenda (RV-07, #43) y A13 · Movimiento de inventario (RI-07, RI-08, #41).
// Lo vendido se ve siempre; existencias y movimientos solo con el inventario en "cantidades" (en "agotados"
// no se cuentan unidades, D-033).
import { error, fail, redirect } from '@sveltejs/kit';
import { modoInventario } from '#lib/server/ajustes.ts';
import { base } from '#lib/server/db/index.ts';
import { historial, mover, totalMovimientos } from '#lib/server/movimientos.ts';
import { ventasDePrenda } from '#lib/server/resumen.ts';
import { ajustarExistencia, buscarPorNumero } from '#lib/server/productos.ts';
import { RAZONES_AJUSTE } from '#lib/inventario.ts';
import { referencia } from '#lib/referencia.ts';
import { hasta } from '#lib/tienda.ts';

const NOTA_MAX = 80;

function buscar(params: { numero: string }) {
	if (!/^\d{1,6}$/.test(params.numero)) error(404, 'Not Found');
	const p = buscarPorNumero(base(), Number(params.numero));
	if (!p) error(404, 'Not Found');
	return p;
}

/** Las acciones cambian existencias: solo en modo cantidades. */
function prenda(params: { numero: string; panel: string }) {
	const p = buscar(params);
	if (modoInventario(base()) !== 'cantidades') {
		redirect(303, `/${params.panel}/productos/${p.numero}`);
	}
	return p;
}

export function load({ params, url }) {
	const p = buscar(params);
	const modo = modoInventario(base());
	// Movimientos de a 24 con "Ver más" (?ver=, #112)
	const total = modo === 'cantidades' ? totalMovimientos(base(), p.id) : 0;
	return {
		modo,
		ventas: ventasDePrenda(base(), p.id),
		numero: p.numero,
		referencia: referencia(p.lado, p.tipo, p.numero),
		nombre: p.nombre,
		tallas: p.tallas,
		movimientos: total ? historial(base(), p.id, hasta(url.searchParams.get('ver'), total)) : [],
		totalMovimientos: total
	};
}

export const actions = {
	/** − / + de una talla: un toque, un movimiento de ajuste (A12). */
	paso: async ({ params, request }) => {
		const p = prenda(params);
		const fd = await request.formData();
		const talla = String(fd.get('talla') ?? '');
		const paso = fd.get('paso') === '1' ? 1 : -1;
		if (!ajustarExistencia(base(), p.numero, talla, { paso })) {
			return fail(400, { error: 'No se encontró la talla' });
		}
	},

	/** Hoja de movimiento (A13): llegó, ajuste o devolución. */
	mover: async ({ params, request, url }) => {
		const p = prenda(params);
		const fd = await request.formData();
		const motivo = String(fd.get('motivo'));
		const talla = String(fd.get('talla') ?? '');
		const n = Number(fd.get('cantidad'));
		const razon = String(fd.get('razon') ?? '');
		const nota = String(fd.get('nota') ?? '').trim();
		const valores = { motivo, talla, cantidad: String(fd.get('cantidad') ?? ''), razon, nota };

		const errores: Record<string, string> = {};
		if (!['ingreso', 'ajuste', 'devolucion'].includes(motivo)) errores.motivo = 'Elija el motivo';
		if (!Object.hasOwn(p.tallas, talla)) errores.talla = 'Elija la talla';
		if (!Number.isInteger(n) || n < 1 || n > 999) errores.cantidad = 'Escriba de 1 a 999';
		if (nota.length > NOTA_MAX) errores.nota = `Hasta ${NOTA_MAX} letras`;
		if (Object.keys(errores).length) return fail(400, { valores, errores });

		const quita = motivo === 'ajuste' && fd.get('sentido') !== 'sumar';
		const conRazon = motivo === 'ajuste' && (RAZONES_AJUSTE as readonly string[]).includes(razon);
		const r = base().transaction((tx) =>
			mover(tx, {
				productoId: p.id,
				talla,
				cantidad: quita ? -n : n,
				motivo: motivo as 'ingreso' | 'ajuste' | 'devolucion',
				nota: [conRazon ? razon : '', nota].filter(Boolean).join(' · ')
			})
		);
		if ('error' in r) return fail(400, { valores, errores: { cantidad: r.error } });
		const aviso =
			r.antes === null
				? `Talla ${talla}: ahora hay ${r.despues} (antes sin contar).`
				: `Talla ${talla}: pasó de ${r.antes} a ${r.despues}.`;
		redirect(303, `${url.pathname}?aviso=${encodeURIComponent(aviso)}`);
	}
};
