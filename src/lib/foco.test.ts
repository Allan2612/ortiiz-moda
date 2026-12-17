import { describe, expect, it } from 'vitest';
import { leerFoco, moverFoco, posicion, textoFoco } from './foco.ts';

describe('foco de la portada', () => {
	it('lee "x,y" del formulario y lo devuelve igual', () => {
		expect(leerFoco('0.25,0.8')).toEqual({ x: 0.25, y: 0.8 });
		expect(leerFoco(' 1,0 ')).toEqual({ x: 1, y: 0 });
		expect(textoFoco(leerFoco('0.25,0.8'))).toBe('0.25,0.8');
	});

	it('vacío, fuera de 0 a 1 o con basura es sin punto', () => {
		for (const t of ['', '0.5', '1.2,0.5', '-0.1,0.5', '0.5,0.5;x', 'a,b']) {
			expect(leerFoco(t), t).toBeNull();
		}
	});

	it('da object-position en porcentaje y nada sin punto', () => {
		expect(posicion({ x: 0.25, y: 0.333 })).toBe('25% 33.3%');
		expect(posicion(null)).toBeUndefined();
	});

	it('las flechas no lo sacan de la foto', () => {
		expect(moverFoco({ x: 0.98, y: 0.02 }, 0.05, -0.05)).toEqual({ x: 1, y: 0 });
	});
});
