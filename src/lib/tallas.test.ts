import { describe, expect, it } from 'vitest';
import { rangoTallas } from './tallas';

describe('rango de tallas', () => {
	it('de la más chica a la más grande, sin importar el orden en que vengan', () => {
		expect(rangoTallas([['L', 'S'], ['M'], ['XL', 'Única']])).toBe('Tallas S a XL');
		expect(rangoTallas([['M'], ['M']])).toBe('Talla M');
		expect(rangoTallas([['Única'], []])).toBe('Talla única');
		expect(rangoTallas([[], []])).toBe('');
	});
});
