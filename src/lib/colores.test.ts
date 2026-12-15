import { describe, expect, it } from 'vitest';
import { coloresDe } from './colores';

describe('colores de una prenda', () => {
	it('separa por comas y por la "y" final, con mayúscula', () => {
		expect(coloresDe('Café')).toEqual(['Café']);
		expect(coloresDe('Rojo y negro')).toEqual(['Rojo', 'Negro']);
		expect(coloresDe('Blanca, negra y café')).toEqual(['Blanca', 'Negra', 'Café']);
		expect(coloresDe('Negro, gris claro, gris oscuro')).toEqual([
			'Negro',
			'Gris claro',
			'Gris oscuro'
		]);
		expect(coloresDe('Blanco, negro,')).toEqual(['Blanco', 'Negro']);
	});

	it('combinaciones con "y" dentro de cada parte quedan juntas', () => {
		expect(coloresDe('Azul y gris, gris y negro')).toEqual(['Azul y gris', 'Gris y negro']);
	});

	it('vacío o sin colores: nada que elegir', () => {
		expect(coloresDe(null)).toEqual([]);
		expect(coloresDe('  ')).toEqual([]);
	});
});
