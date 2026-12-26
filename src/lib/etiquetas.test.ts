import { describe, expect, it } from 'vitest';
import { campo, etiquetas, hojas, leerPedido, lineas, propuesta, reverso } from './etiquetas';

const tallas = { S: null, M: 2, L: 0 };
const sinEscribir = new Map<string, number>();

describe('cantidad propuesta', () => {
	it('cantidades: una por unidad; sin contar propone 1; en 0 propone 0', () => {
		expect(lineas({ numero: 1, tallas }, 'cantidades', sinEscribir)).toEqual([
			{ talla: 'S', cantidad: 1 },
			{ talla: 'M', cantidad: 2 },
			{ talla: 'L', cantidad: 0 }
		]);
		expect(propuesta(500, 'cantidades')).toBe(99);
	});

	it('agotados: 1 por talla disponible y 0 por agotada', () => {
		expect(lineas({ numero: 1, tallas }, 'agotados', sinEscribir).map((l) => l.cantidad)).toEqual([
			1, 1, 0
		]);
	});

	it('apagado: 1 por talla, aunque haya cantidades guardadas', () => {
		expect(lineas({ numero: 1, tallas }, 'apagado', sinEscribir).map((l) => l.cantidad)).toEqual([
			1, 1, 1
		]);
	});

	it('sin tallas: 1 etiqueta sin línea de talla, en cualquier modo', () => {
		for (const modo of ['apagado', 'agotados', 'cantidades'] as const) {
			expect(lineas({ numero: 1, tallas: {} }, modo, sinEscribir)).toEqual([
				{ talla: null, cantidad: 1 }
			]);
		}
	});
});

describe('lo que llega en la URL', () => {
	const pedido = (q: string) => leerPedido(new URLSearchParams(q));

	it('lo escrito manda sobre lo propuesto, también en 0', () => {
		const { escritas } = pedido(`n=1&${campo(1, 'M')}=5&${campo(1, 'S')}=0&${campo(2, null)}=3`);
		expect(lineas({ numero: 1, tallas }, 'cantidades', escritas)).toEqual([
			{ talla: 'S', cantidad: 0 },
			{ talla: 'M', cantidad: 5 },
			{ talla: 'L', cantidad: 0 }
		]);
		expect(lineas({ numero: 2, tallas: {} }, 'apagado', escritas)).toEqual([
			{ talla: null, cantidad: 3 }
		]);
	});

	it('cantidades fuera de 0-99 o basura quedan en lo propuesto', () => {
		const { escritas } = pedido('c:1:S=100&c:1:M=-1&c:1:L=abc&c:1:XL=&c:1:2XL=1.5&c:1:3XL=%2099');
		expect(escritas).toEqual(new Map([['c:1:3XL', 99]]));
	});

	it('números: enteros positivos sin repetir, como mucho 60', () => {
		expect(pedido('n=130&n=abc&n=-3&n=130&n=1.5&n=7')).toMatchObject({
			numeros: [130, 7],
			sobranPrendas: false
		});
		const muchos = pedido(Array.from({ length: 61 }, (_, i) => `n=${i + 1}`).join('&'));
		expect(muchos.numeros).toHaveLength(60);
		expect(muchos.numeros.at(-1)).toBe(60);
		expect(muchos.sobranPrendas).toBe(true);
		expect(pedido('')).toMatchObject({ numeros: [], sobranPrendas: false });
	});
});

describe('armado en hojas', () => {
	const prenda = (referencia: string, ls: [string | null, number][]) => ({
		referencia,
		nombre: `Prenda ${referencia}`,
		precio: 3500,
		lineas: ls.map(([talla, cantidad]) => ({ talla, cantidad }))
	});

	it('en orden: prenda por prenda y talla por talla', () => {
		const { lista, sobran } = etiquetas([
			prenda('MV-001', [
				['M', 1],
				['L', 2]
			]),
			prenda('HT-128', [[null, 1]])
		]);
		expect(lista.map((e) => `${e.referencia} ${e.talla}`)).toEqual([
			'MV-001 M',
			'MV-001 L',
			'MV-001 L',
			'HT-128 null'
		]);
		expect(sobran).toBe(false);
	});

	it('17 etiquetas son 2 hojas: 16 y 1 (#218)', () => {
		const { lista } = etiquetas([prenda('MV-001', [['M', 17]])]);
		expect(hojas(lista).map((h) => h.length)).toEqual([16, 1]);
		expect(hojas([])).toEqual([]);
	});

	it('como mucho 320 etiquetas (20 hojas); avisa que sobran', () => {
		const { lista, sobran } = etiquetas([
			prenda('MV-001', [
				['S', 99],
				['M', 99],
				['L', 99],
				['XL', 99]
			])
		]);
		expect(lista).toHaveLength(320);
		expect(hojas(lista)).toHaveLength(20);
		expect(sobran).toBe(true);
		expect(etiquetas([prenda('MV-001', [['M', 320]])]).sobran).toBe(false);
	});
});

describe('reverso (#105)', () => {
	const posiciones = (n: number) => reverso(n).flatMap((logo, i) => (logo ? [i] : []));
	it('hoja llena: logo en las 16', () => {
		expect(posiciones(16)).toHaveLength(16);
	});
	it('cada fila espejada: el logo cae detrás de su etiqueta al voltear por el borde largo', () => {
		expect(posiciones(1)).toEqual([3]);
		expect(posiciones(5)).toEqual([0, 1, 2, 3, 7]);
		expect(posiciones(10)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 10, 11]);
	});
});
