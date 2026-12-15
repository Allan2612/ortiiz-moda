import { describe, expect, it } from 'vitest';
import type { Promo } from './promos';
import { cuentaVenta, leerColones, type LineaVenta } from './ventas';

const promo = (p: Partial<Promo>): Promo => ({
	id: 1,
	nombre: 'p',
	tipo: 'nxm',
	activa: true,
	desde: null,
	hasta: null,
	alcance: 'todo',
	precio: null,
	porcentaje: null,
	cantidad: null,
	paga: null,
	regalo: null,
	prendas: [],
	catalogos: [],
	...p
});
const linea = (numero: number, precio: number, cantidad = 1, aMano?: number): LineaVenta => ({
	numero,
	catalogos: [],
	cantidad,
	precioLista: precio,
	precio: aMano ?? precio
});
const pagado = (c: ReturnType<typeof cuentaVenta>) => c.filas.reduce((s, f) => s + f.pagado, 0);

describe('cuenta de la venta (RV-02, RP-05)', () => {
	it('sin promos: suma las líneas, una fila por línea', () => {
		const c = cuentaVenta([linea(1, 3500, 2), linea(2, 4000)], []);
		expect([c.subtotal, c.total, c.tope]).toEqual([11000, 11000, 11000]);
		expect(c.filas).toEqual([
			{ linea: 0, cantidad: 2, pagado: 7000, promoId: null },
			{ linea: 1, cantidad: 1, pagado: 4000, promoId: null }
		]);
	});

	it('3×2: regala la más barata y reparte el descuento entre las tres sin perder colones', () => {
		const c = cuentaVenta(
			[linea(1, 5000, 2), linea(2, 3000)],
			[promo({ id: 7, tipo: 'nxm', cantidad: 3, paga: 2 })]
		);
		expect(c.descuentos.map((d) => [d.texto, d.monto])).toEqual([['Promo 3×2', 3000]]);
		expect(c.total).toBe(10000);
		expect(pagado(c)).toBe(10000);
		expect(c.filas.every((f) => f.promoId === 7 && f.pagado >= 0)).toBe(true);
	});

	it('combo con una de más: dos filas, la del combo y la que quedó fuera', () => {
		const c = cuentaVenta(
			[linea(1, 7500, 3)],
			[promo({ id: 3, tipo: 'combo', cantidad: 2, precio: 11000 })]
		);
		expect(c.filas).toEqual([
			{ linea: 0, cantidad: 1, pagado: 7500, promoId: null },
			{ linea: 0, cantidad: 2, pagado: 11000, promoId: 3 }
		]);
		expect(c.total).toBe(18500);
	});

	it('un precio cambiado a mano no entra en promos (no se acumulan, RP-04)', () => {
		const c = cuentaVenta(
			[linea(1, 5000, 1, 4000), linea(2, 5000)],
			[promo({ tipo: 'rebaja', porcentaje: 10 })]
		);
		expect(c.descuentos[0].monto).toBe(500);
		expect(c.total).toBe(8500);
		expect(c.filas.find((f) => f.linea === 0)).toEqual({
			linea: 0,
			cantidad: 1,
			pagado: 4000,
			promoId: null
		});
	});

	it('el descuento a mano baja el total; el tope es lo que queda tras las promos', () => {
		const c = cuentaVenta(
			[linea(1, 7500, 2)],
			[promo({ tipo: 'combo', cantidad: 2, precio: 11000 })],
			1000
		);
		expect([c.tope, c.total]).toEqual([11000, 10000]);
		expect(cuentaVenta([linea(1, 3500)], [], 9000).total).toBe(0);
	});

	it('lee colones como los escribe la dueña', () => {
		expect(['3500', '3.500', '₡ 3,500', '0', '12345678', '3,5a', ''].map(leerColones)).toEqual([
			3500,
			3500,
			3500,
			0,
			null,
			null,
			null
		]);
	});
});
