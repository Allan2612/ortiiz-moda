import { describe, expect, it } from 'vitest';
import {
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
