import { describe, expect, it } from 'vitest';
import { juego } from './producto';

describe('juego de una foto (#151)', () => {
	it('ofrece la mini y la grande, se le pase cualquiera de las dos', () => {
		const par =
			'https://img.ortiiz.com/fotos/0123456789abcdef-mini.webp 480w, https://img.ortiiz.com/fotos/0123456789abcdef.webp 1200w';
		expect(juego('https://img.ortiiz.com/fotos/0123456789abcdef-mini.webp')).toBe(par);
		expect(juego('https://img.ortiiz.com/fotos/0123456789abcdef.webp')).toBe(par);
	});
	it('las fotos de ejemplo no tienen pareja', () => {
		expect(juego('/componentes/blusa.webp')).toBeUndefined();
	});
});
