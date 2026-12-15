import { describe, expect, it } from 'vitest';
import { tamano } from './tamano';

describe('tamaño', () => {
	it('MB hasta 1 GB, después GB con coma y un decimal', () => {
		expect(tamano(0)).toBe('0\u00a0MB');
		expect(tamano(17_058)).toBe('menos de 1\u00a0MB');
		expect(tamano(600_000)).toBe('1\u00a0MB');
		expect(tamano(350_400_000)).toBe('350\u00a0MB');
		expect(tamano(999_000_000)).toBe('999\u00a0MB');
		expect(tamano(1e9)).toBe('1\u00a0GB');
		expect(tamano(1_250_000_000)).toBe('1,3\u00a0GB');
		expect(tamano(10e9)).toBe('10\u00a0GB');
	});
});
