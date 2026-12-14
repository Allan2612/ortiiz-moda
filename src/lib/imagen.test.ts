import { describe, expect, it } from 'vitest';
import { medidas } from './imagen';

describe('medidas de la foto', () => {
	it('achica el lado mayor y mantiene la proporción', () => {
		expect(medidas(4032, 3024, 1600)).toEqual({ ancho: 1600, alto: 1200 });
		expect(medidas(3024, 4032, 1600)).toEqual({ ancho: 1200, alto: 1600 });
		expect(medidas(4032, 3024, 600)).toEqual({ ancho: 600, alto: 450 });
	});

	it('no agranda fotos chicas', () => {
		expect(medidas(800, 600, 1600)).toEqual({ ancho: 800, alto: 600 });
	});

	it('nunca da 0 px en fotos muy angostas', () => {
		expect(medidas(10000, 2, 600)).toEqual({ ancho: 600, alto: 1 });
	});
});
