import { describe, expect, it } from 'vitest';
import {
	calcular,
	etiquetaPromo,
	numerosDe,
	precioConRebaja,
	promoEnTienda,
	rebajaDeLinea,
	validarPromo,
	valoresNuevos,
	vigente,
	type LineaPromo,
	type Promo,
	type ValoresPromo
} from './promos';

const promo = (c: Partial<Promo> = {}): Promo => ({
	id: 1,
	nombre: 'Promo',
	tipo: 'nxm',
	activa: true,
	desde: null,
	hasta: null,
	alcance: 'todo',
	precio: null,
	porcentaje: null,
	cantidad: null,
	paga: null,
	regalo: null,
	prendas: [],
	catalogos: [],
	...c
});
const tresPorDos = (c: Partial<Promo> = {}) => promo({ tipo: 'nxm', cantidad: 3, paga: 2, ...c });
const rebaja = (c: Partial<Promo>) => promo({ tipo: 'rebaja', ...c });
let siguiente = 1;
const linea = (precio: number | null, cantidad = 1, catalogos: number[] = []): LineaPromo => ({
	numero: siguiente++,
	precio,
	cantidad,
	catalogos
});
const total = (lineas: LineaPromo[], promos: Promo[]) => calcular(lineas, promos).total;

describe('lleva N paga M', () => {
	it('3×2 regala la más barata', () => {
		const r = calcular([linea(5000), linea(3500), linea(4000)], [tresPorDos()]);
		expect(r.total).toBe(3500);
		expect(r.descuentos).toEqual([
			{ promo: tresPorDos(), texto: 'Promo 3×2', monto: 3500, unidades: [0, 2, 1] }
		]);
	});

	it('con 3 prendas de ₡3.500 descuenta ₡3.500 (la vista previa de A15)', () => {
		expect(total([linea(3500, 3)], [tresPorDos()])).toBe(3500);
	});

	it('3×2 con 5 unidades descuenta solo un grupo', () => {
		expect(total([linea(3500, 5)], [tresPorDos()])).toBe(3500);
		// Grupos de la más cara a la más barata: {10, 9, 8} regala 8; 7 y 6 no completan grupo
		const r = calcular(
			[6000, 10000, 7000, 9000, 8000].map((p) => linea(p)),
			[tresPorDos()]
		);
		expect(r.total).toBe(8000);
		expect(r.descuentos[0].unidades).toEqual([1, 3, 4]);
	});

	it('2×1 con precios distintos regala la más barata de cada par', () => {
		const dosPorUno = promo({ tipo: 'nxm', cantidad: 2, paga: 1 });
		expect(total([linea(6000), linea(4000)], [dosPorUno])).toBe(4000);
		expect(
			total(
				[7000, 4000, 6000, 5000].map((p) => linea(p)),
				[dosPorUno]
			)
		).toBe(6000 + 4000);
	});

	it('sin grupo completo no descuenta', () => {
		expect(calcular([linea(3500, 2)], [tresPorDos()])).toEqual({ descuentos: [], total: 0 });
	});
});

describe('combo', () => {
	const combo = promo({ tipo: 'combo', cantidad: 2, precio: 11000 });

	it('2 × ₡11.000 con prendas de ₡6.000 y ₡7.000 descuenta ₡2.000', () => {
		const r = calcular([linea(6000), linea(7000)], [combo]);
		expect(r.total).toBe(2000);
		expect(r.descuentos[0].texto).toBe('Promo 2 × ₡11.000');
	});

	it('si el grupo no cuesta más que el combo, no aplica', () => {
		expect(calcular([linea(5000), linea(5500)], [combo])).toEqual({ descuentos: [], total: 0 });
		expect(total([linea(5500, 2)], [combo])).toBe(0);
	});

	it('cada grupo completo descuenta lo suyo', () => {
		// {7, 7} → 3.000; {6, 6} → 1.000
		expect(total([linea(7000, 2), linea(6000, 2)], [combo])).toBe(4000);
	});
});

describe('rebaja', () => {
	it('con precio nuevo descuenta la diferencia por unidad', () => {
		const r = calcular([linea(4500, 2)], [rebaja({ precio: 4000 })]);
		expect(r.total).toBe(1000);
		expect(r.descuentos[0].texto).toBe('Rebaja a ₡4.000');
	});

	it('con precio nuevo más alto que el de la prenda no descuenta', () => {
		expect(total([linea(3500)], [rebaja({ precio: 4000 })])).toBe(0);
	});

	it('con porcentaje redondea al colón', () => {
		expect(total([linea(3500)], [rebaja({ porcentaje: 15 })])).toBe(525);
		expect(total([linea(3333)], [rebaja({ porcentaje: 20 })])).toBe(667); // 666,6
		expect(total([linea(3335)], [rebaja({ porcentaje: 10 })])).toBe(334); // 333,5
		expect(calcular([linea(3500)], [rebaja({ porcentaje: 20 })]).descuentos[0].texto).toBe(
			'Rebaja 20 %'
		);
	});
});

describe('no se acumulan (RP-04)', () => {
	it('una prenda en rebaja y en 3×2 se queda con la que más ahorra', () => {
		const lineas = () => [linea(5000), linea(4000), linea(3000)];
		const enA = (lineas: LineaPromo[]) => [lineas[0].numero];

		// 3×2 ahorra 3.000; la rebaja del 50 % a la primera, 2.500
		let l = lineas();
		let r = calcular(l, [
			rebaja({ id: 1, alcance: 'prendas', prendas: enA(l), porcentaje: 50 }),
			tresPorDos({ id: 2 })
		]);
		expect(r.total).toBe(3000);
		expect(r.descuentos.map((d) => d.promo.id)).toEqual([2]);

		// Con 90 % la rebaja ahorra 4.500: gana, y sin ella las otras dos no completan el 3×2
		l = lineas();
		r = calcular(l, [
			rebaja({ id: 1, alcance: 'prendas', prendas: enA(l), porcentaje: 90 }),
			tresPorDos({ id: 2 })
		]);
		expect(r.total).toBe(4500);
		expect(r.descuentos.map((d) => d.promo.id)).toEqual([1]);
	});

	it('cada unidad se usa una sola vez y las libres siguen con otra promo', () => {
		// 20 % en toda la tienda y 3×2 en el catálogo 1: 3 blusas del catálogo y 2 vestidos de ₡10.000.
		// El 3×2 ahorra más en las blusas (10.000 > 3 × 2.000); los vestidos se quedan con el 20 %.
		const r = calcular(
			[linea(10000, 3, [1]), linea(10000, 2, [2])],
			[
				rebaja({ id: 1, porcentaje: 20 }),
				tresPorDos({ id: 2, alcance: 'catalogos', catalogos: [1] })
			]
		);
		expect(r.descuentos.map((d) => [d.promo.id, d.monto, d.unidades])).toEqual([
			[2, 10000, [0, 0, 0]],
			[1, 4000, [1, 1]]
		]);
		expect(r.total).toBe(14000);
	});

	it('si dos ahorran lo mismo, gana la de id menor', () => {
		const r = calcular(
			[linea(5000)],
			[rebaja({ id: 7, porcentaje: 20 }), rebaja({ id: 3, precio: 4000 })]
		);
		expect(r.descuentos.map((d) => d.promo.id)).toEqual([3]);
		expect(r.total).toBe(1000);
	});
});

describe('alcance', () => {
	it('por prendas: solo las elegidas', () => {
		const l = [linea(4000), linea(4000)];
		expect(total(l, [rebaja({ alcance: 'prendas', prendas: [l[1].numero], precio: 3000 })])).toBe(
			1000
		);
	});

	it('por catálogos: las que están en alguno de ellos', () => {
		const l = [linea(4000, 1, [1, 2]), linea(4000, 1, [3]), linea(4000)];
		expect(total(l, [rebaja({ alcance: 'catalogos', catalogos: [2, 5], precio: 3000 })])).toBe(
			1000
		);
	});

	it('toda la tienda: todas', () => {
		const l = [linea(4000, 1, [1]), linea(4000, 1, [3]), linea(4000)];
		expect(total(l, [rebaja({ precio: 3000 })])).toBe(3000);
	});
});

it('una prenda sin precio no entra en ninguna promo', () => {
	expect(total([linea(null), linea(3500, 2)], [tresPorDos()])).toBe(0);
	expect(total([linea(null)], [rebaja({ porcentaje: 50 })])).toBe(0);
	expect(precioConRebaja(linea(null), [rebaja({ porcentaje: 50 })])).toBeNull();
});

it('el regalo es solo un aviso: no descuenta', () => {
	const regalo = promo({ tipo: 'regalo', cantidad: 4, regalo: 'un tatuaje' });
	expect(calcular([linea(3500, 4)], [regalo])).toEqual({ descuentos: [], total: 0 });
});

describe('vigente', () => {
	const hoy = '2026-12-15';
	it('sin fechas, depende solo de si está activa', () => {
		expect(vigente(promo(), hoy)).toBe(true);
		expect(vigente(promo({ activa: false }), hoy)).toBe(false);
	});
	it('cuenta los días límite: empieza el día desde y termina al acabar el día hasta', () => {
		expect(vigente(promo({ desde: '2026-12-15' }), hoy)).toBe(true);
		expect(vigente(promo({ desde: '2026-12-16' }), hoy)).toBe(false);
		expect(vigente(promo({ hasta: '2026-12-15' }), hoy)).toBe(true);
		expect(vigente(promo({ hasta: '2026-12-14' }), hoy)).toBe(false);
		expect(vigente(promo({ desde: '2026-12-01', hasta: '2026-12-31' }), hoy)).toBe(true);
	});
	it('apagada no es vigente aunque esté en fechas', () => {
		expect(vigente(promo({ activa: false, desde: '2026-12-01', hasta: '2026-12-31' }), hoy)).toBe(
			false
		);
	});
});

it('etiquetaPromo: el texto corto de cada tipo', () => {
	expect(etiquetaPromo(tresPorDos())).toBe('3×2');
	expect(etiquetaPromo(promo({ tipo: 'combo', cantidad: 2, precio: 11000 }))).toBe('2 × ₡11.000');
	expect(etiquetaPromo(rebaja({ porcentaje: 20 }))).toBe('−20 %');
	expect(etiquetaPromo(rebaja({ precio: 4000 }))).toBe('₡4.000');
	expect(etiquetaPromo(promo({ tipo: 'regalo', cantidad: 4, regalo: 'un tatuaje' }))).toBe(
		'Regalo'
	);
});

describe('precioConRebaja (RP-03)', () => {
	it('el precio con la rebaja que más ahorra', () => {
		const p = linea(4500, 1, [2]);
		expect(precioConRebaja(p, [rebaja({ precio: 4000 })])).toBe(4000);
		expect(
			precioConRebaja(p, [
				rebaja({ precio: 4000 }),
				rebaja({ alcance: 'catalogos', catalogos: [2], porcentaje: 20 })
			])
		).toBe(3600);
	});
	it('null si no tiene rebaja que le toque o que ahorre', () => {
		const p = linea(3500);
		expect(precioConRebaja(p, [])).toBeNull();
		expect(precioConRebaja(p, [tresPorDos()])).toBeNull();
		expect(precioConRebaja(p, [rebaja({ precio: 4000 })])).toBeNull();
		expect(
			precioConRebaja(p, [rebaja({ alcance: 'prendas', prendas: [], porcentaje: 20 })])
		).toBeNull();
	});
});

describe('promoEnTienda (RP-03)', () => {
	it('rebaja: precio nuevo y el porcentaje; si no, la etiqueta del N×M o combo; el regalo no', () => {
		const p = linea(4500, 1, [2]);
		expect(promoEnTienda(p, [tresPorDos({ id: 1 }), rebaja({ id: 2, precio: 3500 })])).toEqual({
			rebaja: 3500,
			etiqueta: '−22 %'
		});
		expect(
			promoEnTienda(p, [
				promo({ id: 3, tipo: 'regalo', cantidad: 4, regalo: 'un tatuaje' }),
				promo({ id: 5, tipo: 'combo', cantidad: 2, precio: 8000 }),
				tresPorDos({ id: 4, alcance: 'catalogos', catalogos: [2] })
			])
		).toEqual({ rebaja: null, etiqueta: '3×2' });
		expect(promoEnTienda(p, [tresPorDos({ alcance: 'catalogos', catalogos: [9] })])).toEqual({
			rebaja: null,
			etiqueta: ''
		});
	});
});

describe('numerosDe: los campos del tipo elegido', () => {
	const v = (c: Partial<ValoresPromo>): ValoresPromo => ({
		nombre: 'X',
		tipo: 'rebaja',
		alcance: 'todo',
		desde: '',
		hasta: '',
		rebajaPrecio: '',
		rebajaPorcentaje: '',
		nxmLleva: '3',
		nxmPaga: '2',
		comboLleva: '2',
		comboPrecio: '',
		regaloCantidad: '4',
		regaloTexto: '',
		prendas: [],
		catalogos: [],
		...c
	});
	const vacio = { precio: null, porcentaje: null, cantidad: null, paga: null, regalo: null };

	it('cada tipo toma solo sus campos', () => {
		expect(numerosDe(v({ rebajaPrecio: '₡4.000' }))).toEqual({ ...vacio, precio: 4000 });
		expect(numerosDe(v({ rebajaPorcentaje: '20 %' }))).toEqual({ ...vacio, porcentaje: 20 });
		expect(numerosDe(v({ tipo: 'nxm' }))).toEqual({ ...vacio, cantidad: 3, paga: 2 });
		expect(numerosDe(v({ tipo: 'combo', comboPrecio: '11,000' }))).toEqual({
			...vacio,
			cantidad: 2,
			precio: 11000
		});
		expect(numerosDe(v({ tipo: 'regalo', regaloTexto: ' un tatuaje ' }))).toEqual({
			...vacio,
			cantidad: 4,
			regalo: 'un tatuaje'
		});
	});

	it('lo que no es un entero queda vacío (un % no lleva miles)', () => {
		expect(numerosDe(v({ rebajaPorcentaje: '1.5' })).porcentaje).toBeNull();
		expect(numerosDe(v({ rebajaPrecio: 'cuatro mil' })).precio).toBeNull();
		expect(numerosDe(v({ tipo: 'nxm', nxmLleva: '-3' })).cantidad).toBeNull();
	});
});

describe('validación', () => {
	const errores = (c: Partial<ValoresPromo>) =>
		validarPromo({ ...valoresNuevos(), nombre: 'Promo', alcance: 'todo', ...c });

	it('una promo correcta no tiene errores', () => {
		expect(errores({})).toEqual({});
	});

	it('nombre obligatorio, hasta 60 letras', () => {
		expect(errores({ nombre: '' })).toEqual({ nombre: 'Escriba el nombre de la promo' });
		expect(errores({ nombre: 'a'.repeat(61) }).nombre).toMatch(/máximo 60/);
		expect(errores({ nombre: 'a'.repeat(60) })).toEqual({});
	});

	it('rebaja: precio nuevo entero mayor que 0 o porcentaje de 1 a 90, uno solo', () => {
		const r = (rebajaPrecio: string, rebajaPorcentaje: string) =>
			errores({ tipo: 'rebaja', rebajaPrecio, rebajaPorcentaje });
		expect(r('', '')).toEqual({ rebajaPrecio: 'Escriba el precio nuevo o el porcentaje' });
		expect(r('4000', '20')).toEqual({
			rebajaPorcentaje: 'Use solo uno: el precio nuevo o el porcentaje'
		});
		expect(r('0', '').rebajaPrecio).toMatch(/colones/);
		expect(r('cuatro mil', '').rebajaPrecio).toMatch(/colones/);
		expect(r('₡4.000', '')).toEqual({});
		for (const malo of ['0', '91', '2.5', '-5'])
			expect(r('', malo)).toEqual({ rebajaPorcentaje: 'El porcentaje va de 1 a 90' });
		expect(r('', '1')).toEqual({});
		expect(r('', '90 %')).toEqual({});
	});

	it('lleva N paga M: N de 2 a 10 y M de 1 a N − 1', () => {
		const r = (nxmLleva: string, nxmPaga: string) => errores({ tipo: 'nxm', nxmLleva, nxmPaga });
		expect(r('1', '1')).toEqual({ nxmLleva: 'Lleva va de 2 a 10' });
		expect(r('11', '2')).toEqual({ nxmLleva: 'Lleva va de 2 a 10' });
		expect(r('3', '3')).toEqual({ nxmPaga: 'Paga va de 1 a 2' });
		expect(r('3', '0')).toEqual({ nxmPaga: 'Paga va de 1 a 2' });
		expect(r('2', '1')).toEqual({});
		expect(r('10', '9')).toEqual({});
	});

	it('combo: N de 2 a 10 y precio entero mayor que 0', () => {
		const r = (comboLleva: string, comboPrecio: string) =>
			errores({ tipo: 'combo', comboLleva, comboPrecio });
		expect(r('1', '11000')).toEqual({ comboLleva: 'Van de 2 a 10 prendas' });
		expect(r('2', '')).toEqual({
			comboPrecio: 'Escriba el precio del combo en colones, por ejemplo 11000'
		});
		expect(r('2', '0').comboPrecio).toBeDefined();
		expect(r('2', '11.000')).toEqual({});
	});

	it('regalo: cantidad de 1 a 20 y qué se regala, hasta 60 letras', () => {
		const r = (regaloCantidad: string, regaloTexto: string) =>
			errores({ tipo: 'regalo', regaloCantidad, regaloTexto });
		expect(r('0', 'un tatuaje')).toEqual({ regaloCantidad: 'Van de 1 a 20 prendas' });
		expect(r('21', 'un tatuaje')).toEqual({ regaloCantidad: 'Van de 1 a 20 prendas' });
		expect(r('4', '').regaloTexto).toMatch(/qué se regala/);
		expect(r('4', 'a'.repeat(61)).regaloTexto).toMatch(/máximo 60/);
		expect(r('1', 'un tatuaje')).toEqual({});
	});

	it('solo se revisan los campos del tipo elegido', () => {
		expect(
			errores({ tipo: 'rebaja', rebajaPorcentaje: '20', nxmLleva: 'x', comboPrecio: '' })
		).toEqual({});
	});

	it('alcance prendas o catálogos pide al menos uno', () => {
		expect(errores({ alcance: 'prendas' })).toEqual({ prendas: 'Elija al menos una prenda' });
		expect(errores({ alcance: 'catalogos' })).toEqual({
			catalogos: 'Elija al menos un catálogo'
		});
		expect(errores({ alcance: 'catalogos', catalogos: [1] })).toEqual({});
	});

	it('fechas válidas, opcionales, y desde no después de hasta', () => {
		expect(errores({ desde: '2026-02-30' })).toEqual({ desde: 'Fecha no válida' });
		expect(errores({ hasta: 'mañana' })).toEqual({ hasta: 'Fecha no válida' });
		expect(errores({ desde: '2026-12-20', hasta: '2026-12-19' })).toEqual({
			hasta: 'Termina antes de empezar: revise las fechas'
		});
		expect(errores({ desde: '2026-12-20', hasta: '2026-12-20' })).toEqual({});
		expect(errores({ desde: '2026-12-20' })).toEqual({});
	});

	it('una fecha imposible es "Fecha no válida", no un error del servidor', () => {
		for (const dia of ['2026-13-01', '2026-00-10', '2026-12-32', '2026-02-30']) {
			expect(errores({ desde: dia }), dia).toEqual({ desde: 'Fecha no válida' });
			expect(errores({ hasta: dia }), dia).toEqual({ hasta: 'Fecha no válida' });
		}
	});
});

it('la línea de la bolsa resta solo su rebaja; el 2×1 se ve en el resumen', () => {
	const promos = [
		rebaja({ id: 1, porcentaje: 20 }),
		promo({ id: 2, cantidad: 2, paga: 1, alcance: 'catalogos', catalogos: [7] })
	];
	// Dos blusas en el 2×1 y la tercera con la rebaja; el pantalón, las dos unidades con la rebaja
	const { descuentos } = calcular([linea(3500, 3, [7]), linea(10000, 2)], promos);
	expect(rebajaDeLinea(descuentos, 0, 3500)).toBe(700);
	expect(rebajaDeLinea(descuentos, 1, 10000)).toBe(4000);
	expect(rebajaDeLinea([], 0, 3500)).toBe(0);
});
