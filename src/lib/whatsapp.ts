// El pedido sale por WhatsApp (RT-08, D-004): este texto es exactamente lo que verá la dueña.
import { dias } from './estado.ts';
import { precio as formato } from './precio.ts';

export type LineaPedido = {
	ref: string;
	nombre: string;
	talla: string;
	color: string;
	precio: number | null;
	cantidad: number;
	/** Por encargo (#38): "3 a 5" */
	encargo?: string;
};

/** Suma de lo que tiene precio; las prendas sin precio se confirman por WhatsApp. */
export const subtotal = (lineas: LineaPedido[]) =>
	lineas.reduce((s, l) => s + (l.precio ?? 0) * l.cantidad, 0);

/** Lo que descuentan las promos (#45), como lo da `calcular` de promos.ts. */
export type DescuentoPedido = { texto: string; monto: number };

/** Lo que se paga: lo que tiene precio menos las promos. Es el total de la bolsa y el del mensaje. */
export const totalPedido = (lineas: LineaPedido[], descuentos: DescuentoPedido[] = []) =>
	subtotal(lineas) - descuentos.reduce((s, d) => s + d.monto, 0);

/**
 * "Hola, quiero pedir:
 *  • 2 × Camiseta Volcom azul (HT-128) · Talla L · Color negro · ₡15.000
 *  Promo 2 × ₡11.000: −₡4.000
 *  Total: ₡11.000"
 * Sin emojis: en algunas versiones de WhatsApp Web llegan como signos de pregunta.
 */
export function mensajePedido(
	lineas: LineaPedido[],
	promo?: string | null,
	descuentos: DescuentoPedido[] = []
): string {
	const filas = lineas.map((l) => {
		const partes = [
			`${l.cantidad > 1 ? `${l.cantidad} × ` : ''}${l.nombre} (${l.ref})`,
			l.talla && `Talla ${l.talla}`,
			l.color && `Color ${l.color.toLowerCase()}`,
			l.encargo && `Por encargo (${dias(l.encargo)})`,
			l.precio != null ? formato(l.precio * l.cantidad) : 'precio por confirmar'
		];
		return `• ${partes.filter(Boolean).join(' · ')}`;
	});
	const sinPrecio = lineas.some((l) => l.precio == null);
	const rebajas = descuentos.length
		? [descuentos.map((d) => `${d.texto}: −${formato(d.monto)}`).join(' · ')]
		: [];
	const total = `${sinPrecio ? 'Subtotal' : 'Total'}: ${formato(totalPedido(lineas, descuentos))}${sinPrecio ? ' (más lo que falta confirmar)' : ''}`;
	return [
		'Hola, quiero pedir:',
		...filas,
		...rebajas,
		total,
		...(promo ? [`Promo: ${promo}`] : [])
	].join('\n');
}

/**
 * Link que abre WhatsApp con el mensaje listo. `numero` en dígitos con código de país.
 * En el celular, wa.me abre la app directo. En computadora (`web`), wa.me muestra antes una pantalla
 * de "Abrir aplicación / Continuar en WhatsApp Web": se va directo a WhatsApp Web.
 */
export const enlaceWhatsapp = (numero: string, texto = '', web = false) => {
	const texto_ = texto ? encodeURIComponent(texto) : '';
	if (web) return `https://web.whatsapp.com/send?phone=${numero}${texto_ && `&text=${texto_}`}`;
	return `https://wa.me/${numero}${texto_ && `?text=${texto_}`}`;
};

/** Computadora: mouse o trackpad como puntero principal (en celular y tablet es el dedo). */
export const CONSULTA_COMPUTADORA = '(hover: hover) and (pointer: fine)';
