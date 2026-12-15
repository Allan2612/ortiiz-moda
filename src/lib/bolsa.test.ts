import { describe, expect, it } from 'vitest';
import { leer, sumar } from './bolsa.svelte';

const vestido = {
	ref: 'MV-001',
	nombre: 'Vestido',
	talla: 'M',
	color: '',
	precio: 3500,
	foto: null
};

describe('bolsa', () => {
	it('la misma prenda, talla y color suma; otra talla o color es otra línea', () => {
		let l = sumar([], vestido);
		l = sumar(l, vestido);
		expect(l).toHaveLength(1);
		expect(l[0].cantidad).toBe(2);
		l = sumar(l, { ...vestido, talla: 'L' });
		l = sumar(l, { ...vestido, color: 'Negro' });
		expect(l.map((x) => [x.talla, x.color, x.cantidad])).toEqual([
			['M', '', 2],
			['L', '', 1],
			['M', 'Negro', 1]
		]);
	});

	it('no pasa de 20 de la misma línea', () => {
		let l = sumar([], vestido);
		for (let i = 0; i < 30; i++) l = sumar(l, vestido);
		expect(l[0].cantidad).toBe(20);
	});

	it('lo guardado roto o tocado a mano no rompe la bolsa', () => {
		expect(leer(null)).toEqual([]);
		expect(leer('no es json')).toEqual([]);
		expect(leer('{"ref":"x"}')).toEqual([]);
		const buena = { ...vestido, cantidad: 1 };
		expect(leer(JSON.stringify([buena, { ref: 'MV-2' }, { ...buena, cantidad: 0 }, null]))).toEqual(
			[buena]
		);
	});
});
