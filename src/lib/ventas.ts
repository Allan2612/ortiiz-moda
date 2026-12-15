// Ventas (RV-01, RV-02, RP-05): la cuenta de una venta, en colones enteros. Pura: la usan la pantalla
// Nueva venta (lo que se ve) y el servidor (lo que se guarda), con el mismo cálculo de promos que la bolsa.
import { calcular, type Promo } from './promos.ts';

export const PAGOS = ['sinpe', 'efectivo', 'otro'] as const;
export type Pago = (typeof PAGOS)[number];
export const NOMBRE_PAGO: Record<Pago, string> = {
	sinpe: 'SINPE',
	efectivo: 'Efectivo',
	otro: 'Otro'
};

export const LINEAS_MAX = 30;
export const CANTIDAD_VENTA_MAX = 99;
export const PRECIO_MAX = 9_999_999;
export const CLIENTA_MAX = 60;

export type LineaVenta = {
	numero: number;
	catalogos: number[];
	cantidad: number;
	/** El precio de la prenda (null si no tiene) */
	precioLista: number | null;
	/** El de una unidad en esta venta; si no es el de lista, la línea no entra en promos */
	precio: number;
};

/** Una fila de venta_item: parte (o toda) una línea, con la promo que le tocó. */
export type FilaVenta = { linea: number; cantidad: number; pagado: number; promoId: number | null };

/** Si se cambió el precio a mano, la dueña ya decidió cuánto cobra: no se le suma una promo (RP-04). */
const aMano = (l: LineaVenta) => l.precio !== l.precioLista;

/**
 * La cuenta de la venta con las promos vigentes ese día y el descuento a mano (RV-02). El descuento de
 * cada promo se reparte entre sus unidades según el precio, para saber lo pagado por fila (RP-05).
 */
export function cuentaVenta(lineas: LineaVenta[], promos: Promo[], descuento = 0) {
	const { descuentos } = calcular(
		lineas.map((l) => ({ ...l, precio: aMano(l) ? null : l.precio })),
		promos
	);
	const sinPromo = lineas.map((l, linea) => ({
		linea,
		cantidad: l.cantidad,
		pagado: l.cantidad * l.precio,
		promoId: null
	}));
	const conPromo: FilaVenta[] = [];
	for (const d of descuentos) {
		const precios = d.unidades.map((i) => lineas[i].precio);
		const suma = precios.reduce((s, p) => s + p, 0);
		const partes = precios.map((p) => Math.floor((d.monto * p) / suma));
		// Lo que el redondeo dejó va a la primera unidad, la más cara
		partes[0] += d.monto - partes.reduce((s, p) => s + p, 0);
		const porLinea = new Map<number, { cantidad: number; rebaja: number }>();
		d.unidades.forEach((i, k) => {
			const x = porLinea.get(i) ?? { cantidad: 0, rebaja: 0 };
			porLinea.set(i, { cantidad: x.cantidad + 1, rebaja: x.rebaja + partes[k] });
		});
		for (const [linea, x] of porLinea) {
			const bruto = x.cantidad * lineas[linea].precio;
			sinPromo[linea].cantidad -= x.cantidad;
			sinPromo[linea].pagado -= bruto;
			conPromo.push({ linea, cantidad: x.cantidad, pagado: bruto - x.rebaja, promoId: d.promo.id });
		}
	}
	const subtotal = lineas.reduce((s, l) => s + l.cantidad * l.precio, 0);
	const promo = descuentos.reduce((s, d) => s + d.monto, 0);
	return {
		subtotal,
		descuentos,
		/** Lo más que puede ser el descuento a mano */
		tope: subtotal - promo,
		total: Math.max(subtotal - promo - descuento, 0),
		filas: [...sinPromo.filter((f) => f.cantidad > 0), ...conPromo].sort(
			(a, b) => a.linea - b.linea
		)
	};
}

/** "₡3.500" escrito como "3.500", "3500" o "₡ 3,500" → 3500; null si no es un entero válido. */
export function leerColones(texto: string): number | null {
	const limpio = texto.replace(/[₡\s.,]/g, '');
	return /^\d{1,7}$/.test(limpio) ? Number(limpio) : null;
}
