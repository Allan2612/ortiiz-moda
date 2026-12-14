import { describe, expect, it } from 'vitest';
import { numeroDeReferencia, referencia } from './referencia';

describe('referencia', () => {
	it('arma lado + tipo + número con 3 cifras', () => {
		expect(referencia('mujer', 'V', 130)).toBe('MV-130');
		expect(referencia('mujer', 'V', 1)).toBe('MV-001');
		expect(referencia('hombre', 'T', 42)).toBe('HT-042');
	});

	it('pasa a 4 cifras cuando hace falta', () => {
		expect(referencia('hombre', 'J', 1000)).toBe('HJ-1000');
	});

	it('rechaza números y tipos inválidos', () => {
		expect(() => referencia('mujer', 'V', 0)).toThrow(RangeError);
		expect(() => referencia('mujer', 'V', 1.5)).toThrow(RangeError);
		expect(() => referencia('mujer', 'v', 1)).toThrow(RangeError);
		expect(() => referencia('mujer', 'VV', 1)).toThrow(RangeError);
	});
});

describe('numeroDeReferencia', () => {
	it('entiende cómo la escriben las clientas y la dueña', () => {
		for (const t of ['MV-130', 'mv-130', 'MV130', 'MV 130', ' 130 ', '0130', 'hj-130']) {
			expect(numeroDeReferencia(t)).toBe(130);
		}
		expect(numeroDeReferencia('MV-001')).toBe(1);
	});

	it('devuelve null si no es una referencia', () => {
		for (const t of ['', 'vestido', 'XV-130', 'MV-', '0', 'MV-13a']) {
			expect(numeroDeReferencia(t)).toBeNull();
		}
	});
});
