import { describe, expect, it } from 'vitest';
import { conOrigenes } from './csp.ts';

const BASE =
	"default-src 'self'; img-src 'self' data: blob:; connect-src 'self'; script-src 'self' 'nonce-abc'";

describe('conOrigenes', () => {
	it('suma el origen de las fotos a img-src y el de S3 a connect-src, sin ruta', () => {
		expect(
			conOrigenes(BASE, 'https://img.ejemplo.com/carpeta', 'https://cuenta.r2.ejemplo.com/')
		).toBe(
			"default-src 'self'; img-src 'self' data: blob: https://img.ejemplo.com; connect-src 'self' https://cuenta.r2.ejemplo.com; script-src 'self' 'nonce-abc'"
		);
	});

	it('sin valores o con valores rotos deja la CSP igual', () => {
		expect(conOrigenes(BASE)).toBe(BASE);
		expect(conOrigenes(BASE, '', 'no es una url')).toBe(BASE);
	});

	it('no confunde una directiva con el final de otra', () => {
		const csp = "script-src-elem 'self'; img-src 'self'";
		expect(conOrigenes(csp, 'http://localhost:9000/b')).toBe(
			"script-src-elem 'self'; img-src 'self' http://localhost:9000"
		);
	});
});
