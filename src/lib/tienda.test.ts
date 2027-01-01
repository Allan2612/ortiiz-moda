import { describe, expect, it } from 'vitest';
import { hasta, POR_PAGINA } from './tienda';
import { HORAS_POR_TANDA } from './agenda';

describe('hasta: el corte con ?ver= (#112)', () => {
	it('sin ver, la primera tanda', () => {
		expect(hasta(null, 160)).toBe(POR_PAGINA);
		expect(hasta(undefined, 160)).toBe(POR_PAGINA);
		expect(hasta('', 160)).toBe(POR_PAGINA);
	});

	it('tandas enteras: 48 es 48 y 30 se redondea a 48', () => {
		expect(hasta('48', 160)).toBe(48);
		expect(hasta('30', 160)).toBe(48);
		expect(hasta(72, 160)).toBe(72);
	});

	it('ver más grande que el total: todas', () => {
		expect(hasta('500', 160)).toBe(160);
		expect(hasta('Infinity', 52)).toBe(52);
		// Con menos de una tanda alcanza la primera
		expect(hasta('48', 10)).toBe(POR_PAGINA);
	});

	it('basura en la URL: la primera tanda', () => {
		for (const ver of ['abc', '-5', '0', '1e', 'NaN', ' '])
			expect(hasta(ver, 160)).toBe(POR_PAGINA);
	});
});

describe('hasta con otra tanda', () => {
	it('cuenta de a HORAS_POR_TANDA', () => {
		expect(hasta(null, 31, HORAS_POR_TANDA)).toBe(8);
		expect(hasta('16', 31, HORAS_POR_TANDA)).toBe(16);
		expect(hasta('40', 31, HORAS_POR_TANDA)).toBe(31);
	});
});
