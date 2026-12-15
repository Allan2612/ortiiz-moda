import { describe, expect, it } from 'vitest';
import { firmar } from './s3';

// Ejemplo oficial de AWS: "Authenticating Requests: Using Query Parameters (AWS Signature Version 4)"
const aws = {
	region: 'us-east-1',
	accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
	secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'
};

describe('firma SigV4', () => {
	it('da la misma URL que el ejemplo de la documentación de AWS', () => {
		const url = firmar('GET', new URL('https://examplebucket.s3.amazonaws.com/test.txt'), aws, {
			segundos: 86400,
			ahora: new Date('2013-05-24T00:00:00Z')
		});
		expect(url).toBe(
			'https://examplebucket.s3.amazonaws.com/test.txt' +
				'?X-Amz-Algorithm=AWS4-HMAC-SHA256' +
				'&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request' +
				'&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host' +
				'&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404'
		);
	});

	it('los encabezados firmados cambian la firma (tipo y tamaño quedan fijos)', () => {
		const base = new URL('http://localhost:9000/ortiiz-img/fotos/a.webp');
		const opciones = { segundos: 300, ahora: new Date('2026-12-14T00:00:00Z') };
		const webp = firmar('PUT', base, aws, {
			...opciones,
			encabezados: { 'Content-Type': 'image/webp', 'Content-Length': '1000' }
		});
		const otroTamano = firmar('PUT', base, aws, {
			...opciones,
			encabezados: { 'Content-Type': 'image/webp', 'Content-Length': '1001' }
		});
		expect(webp).toContain('X-Amz-SignedHeaders=content-length%3Bcontent-type%3Bhost');
		expect(webp).not.toBe(otroTamano);
	});

	it('firma también la consulta de la URL (listar un bucket)', () => {
		const opciones = { segundos: 60, ahora: new Date('2026-12-14T00:00:00Z') };
		const sola = firmar('GET', new URL('https://r2.test/ortiiz-img/'), aws, opciones);
		const lista = new URL(
			firmar(
				'GET',
				new URL('https://r2.test/ortiiz-img/?list-type=2&continuation-token=a/b+c'),
				aws,
				opciones
			)
		);
		expect(lista.searchParams.get('list-type')).toBe('2');
		expect(lista.searchParams.get('continuation-token')).toBe('a/b c');
		expect(lista.search).toContain('continuation-token=a%2Fb%20c');
		expect(lista.searchParams.get('X-Amz-Signature')).not.toBe(
			new URL(sola).searchParams.get('X-Amz-Signature')
		);
	});
});
