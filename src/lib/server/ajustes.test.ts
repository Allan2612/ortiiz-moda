import { describe, expect, it } from 'vitest';
import {
	guardarFotoLado,
	leerFotoLado,
	validarFotoLado,
	formatoWhatsapp,
	guardarAjustes,
	leerAjustes,
	normalizarFacebook,
	normalizarInstagram,
	normalizarSinpe,
	normalizarTiktok,
	normalizarWhatsapp,
	POR_DEFECTO,
	validarAjustes,
	valoresDeAjustes
} from './ajustes';
import { abrir } from './db/conexion';
import { clavesEnUso } from './fotos';

const formulario = (campos: Record<string, string>) => {
	const fd = new FormData();
	for (const [k, v] of Object.entries(campos)) fd.append(k, v);
	return fd;
};

describe('formatos', () => {
	it('WhatsApp: +506 por defecto, acepta otros países y rechaza lo que no es celular', () => {
		expect(normalizarWhatsapp('8888-7777')).toBe('50688887777');
		expect(normalizarWhatsapp('+506 8888 7777')).toBe('50688887777');
		expect(normalizarWhatsapp('00506 6000 1234')).toBe('50660001234');
		expect(normalizarWhatsapp('+1 (555) 123-4567')).toBe('15551234567');
		expect(normalizarWhatsapp('')).toBe('');
		expect(normalizarWhatsapp('2222 3333')).toBeNull(); // fijo
		expect(normalizarWhatsapp('8888 777')).toBeNull();
		expect(normalizarWhatsapp('+506 8888 77770')).toBeNull();
		expect(normalizarWhatsapp('8888 7777 ext')).toBeNull();
		expect(formatoWhatsapp('50688887777')).toBe('+506 8888 7777');
		expect(formatoWhatsapp('15551234567')).toBe('+15551234567');
	});

	it('SINPE: 8 dígitos de Costa Rica', () => {
		expect(normalizarSinpe('8888-7777')).toBe('88887777');
		expect(normalizarSinpe('+506 8888 7777')).toBe('88887777');
		expect(normalizarSinpe('')).toBe('');
		expect(normalizarSinpe('1234 5678')).toBeNull();
	});

	it('redes: usuario con o sin @, o el link del perfil', () => {
		expect(normalizarInstagram('@ortiiz.moda')).toBe('ortiiz.moda');
		expect(normalizarInstagram('https://www.instagram.com/ortiiz.moda/?hl=es')).toBe('ortiiz.moda');
		expect(normalizarInstagram('ortiiz moda')).toBeNull();
		expect(normalizarTiktok('https://www.tiktok.com/@ortiiz_moda')).toBe('ortiiz_moda');
		expect(normalizarFacebook('https://m.facebook.com/Ortiiz.Moda.Studio/')).toBe(
			'Ortiiz.Moda.Studio'
		);
		expect(normalizarFacebook('fb.com/ortiiz-moda')).toBe('ortiiz-moda');
		expect(normalizarFacebook('a b')).toBeNull();
	});
});

describe('ajustes', () => {
	it('sin nada guardado da los valores por defecto: inventario apagado', () => {
		expect(leerAjustes(abrir(':memory:'))).toEqual(POR_DEFECTO);
	});

	it('valida, normaliza y guarda; al leer vuelve igual', () => {
		const db = abrir(':memory:');
		const r = validarAjustes(
			formulario({
				whatsapp: '8888 7777',
				sinpe: '8888-7777',
				instagram: '@ortiiz.moda',
				facebook: '',
				tiktok: '',
				promoActiva: 'on',
				promoTexto: ' 4 prendas = tatuaje de regalo ',
				inventario: 'agotados'
			})
		);
		if (r.errores) throw new Error(JSON.stringify(r.errores));
		guardarAjustes(db, r.ajustes);
		const leidos = leerAjustes(db);
		expect(leidos).toEqual({
			whatsapp: '50688887777',
			sinpe: '88887777',
			instagram: 'ortiiz.moda',
			facebook: '',
			tiktok: '',
			promoActiva: true,
			promoTexto: '4 prendas = tatuaje de regalo',
			inventario: 'agotados'
		});
		expect(valoresDeAjustes(leidos).whatsapp).toBe('+506 8888 7777');
		// Guardar otra vez actualiza, no duplica
		guardarAjustes(db, { ...leidos, promoActiva: false });
		expect(leerAjustes(db).promoActiva).toBe(false);
	});

	it('devuelve los errores con lo que se escribió', () => {
		const r = validarAjustes(
			formulario({ whatsapp: '123', promoActiva: 'on', promoTexto: '', inventario: 'todo' })
		);
		expect(r.errores).toMatchObject({
			whatsapp: expect.any(String),
			promoTexto: expect.any(String),
			inventario: expect.any(String)
		});
		expect(r.errores && r.valores.whatsapp).toBe('123');
		expect(
			validarAjustes(formulario({ promoTexto: 'x'.repeat(121), inventario: 'apagado' })).errores
				?.promoTexto
		).toBeTruthy();
	});
});

describe('foto de Mujer y Hombre en Inicio (#151)', () => {
	const F1 = 'fotos/00000000000000a1.webp';
	const F2 = 'fotos/00000000000000a2.webp';
	const ORIGINAL = 'fotos/00000000000000b1.webp';
	const encuadre = { x: 0.5, y: 0.3, zoom: 1, giro: 0, original: ORIGINAL };

	it('valida lo que manda el panel', () => {
		expect(validarFotoLado({ url: F1, encuadre })).toEqual({ url: F1, encuadre });
		expect(validarFotoLado({ url: 'otra/cosa.webp', encuadre })).toBeNull();
		expect(validarFotoLado({ url: F1, encuadre: { ...encuadre, original: 'x' } })).toBeNull();
		expect(validarFotoLado({ url: F1 })).toBeNull();
		expect(validarFotoLado('texto')).toBeNull();
	});

	it('guarda cada lado aparte y devuelve solo los archivos que ya no se usan', () => {
		const db = abrir(':memory:');
		expect(guardarFotoLado(db, 'mujer', { url: F1, encuadre })).toEqual([]);
		expect(leerFotoLado(db, 'mujer')).toEqual({ url: F1, encuadre });
		expect(leerFotoLado(db, 'hombre')).toBeNull();
		// Reencuadrar: misma foto original, otra horneada
		expect(guardarFotoLado(db, 'mujer', { url: F2, encuadre })).toEqual([
			F1,
			'fotos/00000000000000a1-mini.webp'
		]);
		// Quitar: se va todo, original incluido
		expect(guardarFotoLado(db, 'mujer', null)).toEqual([
			F2,
			'fotos/00000000000000a2-mini.webp',
			ORIGINAL,
			'fotos/00000000000000b1-mini.webp'
		]);
		expect(leerFotoLado(db, 'mujer')).toBeNull();
	});

	it('la portada (D-097) se guarda aparte de los lados y sus archivos siguen en uso', () => {
		const db = abrir(':memory:');
		guardarFotoLado(db, 'portada', { url: F1, encuadre });
		expect(leerFotoLado(db, 'portada')).toEqual({ url: F1, encuadre });
		expect(leerFotoLado(db, 'mujer')).toBeNull();
		expect([...clavesEnUso(db)]).toEqual(expect.arrayContaining([F1, ORIGINAL]));
	});
});
