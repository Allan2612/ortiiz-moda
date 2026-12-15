import { describe, expect, it } from 'vitest';
import { enlaceWhatsapp, mensajePedido, subtotal, totalPedido } from './whatsapp';

const vestido = {
	ref: 'MV-001',
	nombre: 'Vestido color café',
	talla: 'M',
	color: '',
	precio: 3500,
	cantidad: 1
};
const camiseta = {
	ref: 'HT-128',
	nombre: 'Camiseta Volcom',
	talla: 'L',
	color: 'Negro',
	precio: 5500,
	cantidad: 2
};

describe('mensaje del pedido', () => {
	it('una línea por prenda con referencia, talla, color, cantidad y precio; total al final', () => {
		expect(mensajePedido([vestido, camiseta])).toBe(
			[
				'Hola, quiero pedir:',
				'• Vestido color café (MV-001) · Talla M · ₡3.500',
				'• 2 × Camiseta Volcom (HT-128) · Talla L · Color negro · ₡11.000',
				'Total: ₡14.500'
			].join('\n')
		);
	});

	it('sin talla ni precio: lo dice sin inventar, y la promo va al final', () => {
		const sinPrecio = { ...vestido, talla: '', precio: null };
		expect(mensajePedido([sinPrecio, camiseta], '4 prendas = tatuaje de regalo')).toBe(
			[
				'Hola, quiero pedir:',
				'• Vestido color café (MV-001) · precio por confirmar',
				'• 2 × Camiseta Volcom (HT-128) · Talla L · Color negro · ₡11.000',
				'Subtotal: ₡11.000 (más lo que falta confirmar)',
				'Promo: 4 prendas = tatuaje de regalo'
			].join('\n')
		);
		expect(subtotal([sinPrecio, camiseta])).toBe(11000);
	});

	it('las promos van en una línea antes del total, que ya las resta (#45)', () => {
		const descuentos = [
			{ texto: 'Promo 2 × ₡10.000', monto: 1000 },
			{ texto: 'Rebaja 20 %', monto: 700 }
		];
		expect(mensajePedido([vestido, camiseta], null, descuentos)).toBe(
			[
				'Hola, quiero pedir:',
				'• Vestido color café (MV-001) · Talla M · ₡3.500',
				'• 2 × Camiseta Volcom (HT-128) · Talla L · Color negro · ₡11.000',
				'Promo 2 × ₡10.000: −₡1.000 · Rebaja 20 %: −₡700',
				'Total: ₡12.800'
			].join('\n')
		);
		expect(totalPedido([vestido, camiseta], descuentos)).toBe(12800);
	});

	it('por encargo dice los días en la línea (#38)', () => {
		expect(mensajePedido([{ ...camiseta, encargo: '3 a 5' }])).toContain(
			' · Por encargo (3 a 5 días) · '
		);
	});

	it('el link de wa.me lleva el texto completo, también saltos de línea, ₡ y ×', () => {
		const texto = mensajePedido([camiseta]);
		const url = new URL(enlaceWhatsapp('50688887777', texto));
		expect(url.origin + url.pathname).toBe('https://wa.me/50688887777');
		expect(url.searchParams.get('text')).toBe(texto);
		expect(url.search).not.toMatch(/[\n ₡×]/);
	});

	it('en computadora va directo a WhatsApp Web con el mismo texto; sin texto, solo el número', () => {
		const texto = mensajePedido([camiseta]);
		const web = new URL(enlaceWhatsapp('50688887777', texto, true));
		expect(web.origin + web.pathname).toBe('https://web.whatsapp.com/send');
		expect(web.searchParams.get('phone')).toBe('50688887777');
		expect(web.searchParams.get('text')).toBe(texto);
		expect(enlaceWhatsapp('50688887777')).toBe('https://wa.me/50688887777');
		expect(enlaceWhatsapp('50688887777', '', true)).toBe(
			'https://web.whatsapp.com/send?phone=50688887777'
		);
	});
});
