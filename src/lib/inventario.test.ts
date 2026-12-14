import { describe, expect, it } from 'vitest';
import { cambiarExistencia, estadoTallas, productoAgotado } from './inventario';

const tallas = { S: null, M: 2, L: 0, XL: 7 };

describe('estado de las tallas', () => {
	it('apagado: todo disponible, aunque haya cantidades guardadas', () => {
		expect(estadoTallas(tallas, 'apagado').every((t) => !t.agotada && t.quedan === null)).toBe(
			true
		);
		expect(productoAgotado({ S: 0, M: 0 }, 'apagado')).toBe(false);
	});

	it('agotados: solo las tallas en 0; sin "Quedan N"', () => {
		expect(estadoTallas(tallas, 'agotados')).toEqual([
			{ talla: 'S', agotada: false, quedan: null },
			{ talla: 'M', agotada: false, quedan: null },
			{ talla: 'L', agotada: true, quedan: null },
			{ talla: 'XL', agotada: false, quedan: null }
		]);
	});

	it('cantidades: además "Quedan N" con 3 o menos; la talla sin cantidad no es 0', () => {
		expect(estadoTallas(tallas, 'cantidades')).toEqual([
			{ talla: 'S', agotada: false, quedan: null },
			{ talla: 'M', agotada: false, quedan: 2 },
			{ talla: 'L', agotada: true, quedan: null },
			{ talla: 'XL', agotada: false, quedan: null }
		]);
	});

	it('agotado solo si todas sus tallas están en 0', () => {
		expect(productoAgotado({ S: 0, M: 0 }, 'agotados')).toBe(true);
		expect(productoAgotado({ S: 0, M: null }, 'cantidades')).toBe(false);
		expect(productoAgotado({}, 'cantidades')).toBe(false);
	});
});

describe('cambiar existencia', () => {
	it('− / + de a uno, sin bajar de 0; sin contar y − no cambia', () => {
		expect(cambiarExistencia(null, { paso: 1 })).toBe(1);
		expect(cambiarExistencia(2, { paso: 1 })).toBe(3);
		expect(cambiarExistencia(999, { paso: 1 })).toBe(999);
		expect(cambiarExistencia(1, { paso: -1 })).toBe(0);
		expect(cambiarExistencia(0, { paso: -1 })).toBe(0);
		expect(cambiarExistencia(null, { paso: -1 })).toBeNull();
	});

	it('agotada pone 0; quitarla devuelve lo que había o la deja sin contar', () => {
		expect(cambiarExistencia(4, { agotada: true })).toBe(0);
		expect(cambiarExistencia(0, { agotada: false })).toBeNull();
		expect(cambiarExistencia(4, { agotada: false })).toBe(4);
		expect(cambiarExistencia(null, { agotada: false })).toBeNull();
	});
});
