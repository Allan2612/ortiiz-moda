import { describe, expect, it } from 'vitest';
import { leer, MAXIMO, revisar, sumar } from './bolsa.svelte';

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

describe('revisar la bolsa al abrirla', () => {
	const linea = { ...vestido, cantidad: 3 };
	const prenda = {
		nombre: 'Blusa',
		precio: 3000,
		foto: null,
		apartada: false,
		encargo: null,
		catalogos: []
	};

	it('pone al día nombre, precio y foto; el máximo es lo que queda de esa talla', () => {
		const [r] = revisar([linea], {
			'MV-001': {
				nombre: 'Vestido café',
				precio: 4000,
				foto: 'f.webp',
				tallas: { M: 2, L: MAXIMO },
				apartada: false,
				encargo: null,
				catalogos: []
			}
		});
		expect(r.problema).toBeNull();
		expect(r.maximo).toBe(2);
		expect(r.linea).toMatchObject({
			nombre: 'Vestido café',
			precio: 4000,
			foto: 'f.webp',
			cantidad: 3
		});
	});

	it('marca la prenda que ya no está y la talla agotada o que ya no existe', () => {
		const [oculta, agotada, sinTalla, sinTallas] = revisar(
			[
				linea,
				{ ...linea, ref: 'MB-002' },
				{ ...linea, ref: 'MB-003' },
				{ ...linea, ref: 'MB-004', talla: '' }
			],
			{
				'MB-002': { ...prenda, tallas: { M: 0 } },
				'MB-003': { ...prenda, tallas: { S: 4 } },
				'MB-004': { ...prenda, nombre: 'Bolso', tallas: {} }
			}
		);
		expect(oculta.problema).toBe('no-esta');
		expect(agotada.problema).toBe('agotada');
		expect(sinTalla.problema).toBe('agotada');
		expect(sinTallas).toMatchObject({ problema: null, maximo: MAXIMO });
	});

	it('apartada no va en el pedido; por encargo trae los días al día (#38)', () => {
		const [apartada, encargo, yaNo] = revisar(
			[linea, { ...linea, ref: 'MB-002' }, { ...linea, ref: 'MB-003', encargo: '8' }],
			{
				'MV-001': { ...prenda, tallas: { M: 2 }, apartada: true },
				'MB-002': { ...prenda, tallas: { M: 2 }, encargo: '3 a 5' },
				'MB-003': { ...prenda, tallas: { M: 2 } }
			}
		);
		expect(apartada).toMatchObject({ problema: 'apartada', maximo: 0 });
		expect(encargo.linea.encargo).toBe('3 a 5');
		expect(yaNo.problema).toBeNull();
		expect(yaNo.linea).not.toHaveProperty('encargo');
	});
});
