import { describe, expect, it } from 'vitest';
import { colocar, estiloVista, leerEncuadre, normalizar, SIN_AJUSTE } from './encuadre';

describe('encuadre (#39)', () => {
	it('sin ajuste, una foto 3:4 cubre el marco 4:5 centrada', () => {
		const c = colocar(1200, 1600, SIN_AJUSTE, 400, 500);
		expect(c.escala).toBeCloseTo(1 / 3);
		expect([c.dw, c.dh]).toEqual([400, expect.closeTo(533.33, 1)]);
		expect(c.izq).toBe(0);
		expect(c.arr).toBeCloseTo(-16.67, 1);
	});

	it('nunca deja huecos: el punto se corre hasta el borde y normalizar lo dice', () => {
		const a = { x: 0, y: 0, zoom: 1, giro: 0 };
		expect(colocar(1600, 1600, a, 400, 500)).toMatchObject({ izq: 0, arr: 0 });
		expect(normalizar(1600, 1600, a)).toEqual({ x: 0.4, y: 0.5, zoom: 1, giro: 0 });
	});

	it('con giro de 90 cambia ancho por alto, y el zoom se queda entre 1 y 3', () => {
		const c = colocar(1600, 1200, { ...SIN_AJUSTE, giro: 90 }, 400, 500);
		expect(c.dw / c.dh).toBeCloseTo(1200 / 1600);
		expect(colocar(1600, 1200, { ...SIN_AJUSTE, zoom: 9 }, 400, 500).escala).toBeCloseTo(
			3 * colocar(1600, 1200, SIN_AJUSTE, 400, 500).escala
		);
		expect(normalizar(800, 1000, { ...SIN_AJUSTE, giro: -90 }).giro).toBe(270);
	});

	it('el estilo del editor pone la foto girada en el mismo lugar que el canvas', () => {
		const s = estiloVista(1600, 1200, { ...SIN_AJUSTE, giro: 90 }, 400, 500);
		// sin girar mide 533×400; girada queda 400×533, centrada en el marco
		expect(parseFloat(s.width)).toBeCloseTo(533.33, 1);
		expect(parseFloat(s.left) + parseFloat(s.width) / 2).toBeCloseTo(200);
		expect(parseFloat(s.top) + parseFloat(s.height) / 2).toBeCloseTo(250);
		expect(s.transform).toBe('rotate(90deg)');
	});

	it('del formulario solo acepta números en rango, giros de 90 y una clave de foto', () => {
		const bien = { x: 0.5, y: 0.3, zoom: 1.4, giro: 90, original: 'fotos/0123456789abcdef.webp' };
		expect(leerEncuadre(JSON.stringify(bien))).toEqual(bien);
		for (const mal of [
			{ ...bien, x: 2 },
			{ ...bien, zoom: 0.5 },
			{ ...bien, giro: 45 },
			{ ...bien, original: '../otra.webp' },
			{ ...bien, y: '0.3' }
		])
			expect(leerEncuadre(JSON.stringify(mal))).toBeNull();
		expect(leerEncuadre('no es json')).toBeNull();
		expect(leerEncuadre('null')).toBeNull();
	});
});
