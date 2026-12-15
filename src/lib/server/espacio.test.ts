import { afterEach, describe, expect, it, vi } from 'vitest';
import { abrir } from './db/conexion';
import { GRATIS, hayEspacio, leerEspacio, medirBucket, medirEspacio } from './espacio';
import type { ConfigS3 } from './fotos';

const cfg = (bucket: string): ConfigS3 => ({
	endpoint: 'https://r2.test',
	endpointInterno: 'https://r2.test',
	bucket,
	region: 'auto',
	accessKeyId: 'clave',
	secretAccessKey: 'secreto'
});
const pagina = (tamanos: number[], siguiente?: string) =>
	`<?xml version="1.0"?><ListBucketResult><IsTruncated>${!!siguiente}</IsTruncated>` +
	tamanos.map((t, i) => `<Contents><Key>f${i}</Key><Size>${t}</Size></Contents>`).join('') +
	(siguiente ? `<NextContinuationToken>${siguiente}</NextContinuationToken>` : '') +
	'</ListBucketResult>';

afterEach(() => vi.unstubAllGlobals());

describe('espacio de R2', () => {
	it('suma todas las páginas del listado y sigue el token tal cual', async () => {
		const pedidos: URL[] = [];
		vi.stubGlobal('fetch', async (url: string) => {
			const u = new URL(url);
			pedidos.push(u);
			const token = u.searchParams.get('continuation-token');
			if (!token) return new Response(pagina([1000, 2000], 'a&amp;b'));
			expect(token).toBe('a&b');
			return new Response(pagina([500]));
		});
		expect(await medirBucket(cfg('ortiiz-img'))).toBe(3500);
		expect(pedidos).toHaveLength(2);
		expect(pedidos[0].pathname).toBe('/ortiiz-img/');
		expect(pedidos[0].searchParams.get('list-type')).toBe('2');
		expect(pedidos[0].searchParams.has('X-Amz-Signature')).toBe(true);
	});

	it('si R2 no responde bien, falla (no guarda un 0 que deje subir de más)', async () => {
		const db = abrir(':memory:');
		vi.stubGlobal('fetch', async () => new Response('no', { status: 403 }));
		await expect(medirEspacio(db, [cfg('ortiiz-img')])).rejects.toThrow('403');
		expect(leerEspacio(db)).toBeNull();
	});

	it('suma fotos y respaldos, y marca el estado por lo gratis', async () => {
		const db = abrir(':memory:');
		const tamanos: Record<string, number[]> = {
			'ortiiz-img': [4e9, 3e9],
			'ortiiz-respaldos': [1e9]
		};
		vi.stubGlobal('fetch', async (url: string) => {
			const bucket = new URL(url).pathname.split('/')[1];
			return new Response(pagina(tamanos[bucket]));
		});
		const ahora = new Date('2026-12-14T12:00:00Z');
		await medirEspacio(db, [cfg('ortiiz-img'), cfg('ortiiz-respaldos')], ahora);
		expect(leerEspacio(db)).toEqual({
			bytes: 8e9,
			fecha: ahora.toISOString(),
			fraccion: 0.8,
			quedan: 2e9,
			estado: 'aviso'
		});

		tamanos['ortiiz-img'] = [1e9];
		await medirEspacio(db, [cfg('ortiiz-img'), cfg('ortiiz-respaldos')]);
		expect(leerEspacio(db)?.estado).toBe('bien');

		tamanos['ortiiz-img'] = [9.6e9];
		await medirEspacio(db, [cfg('ortiiz-img'), cfg('ortiiz-respaldos')]);
		expect(leerEspacio(db)).toMatchObject({ estado: 'lleno', quedan: 0 });
	});

	it('deja de aceptar fotos antes de pasar de lo gratis', async () => {
		const db = abrir(':memory:');
		expect(hayEspacio(db, 2_000_000)).toBe(true); // sin medir todavía
		vi.stubGlobal('fetch', async () => new Response(pagina([GRATIS * 0.95 - 1_000_000])));
		await medirEspacio(db, [cfg('ortiiz-img')]);
		expect(hayEspacio(db, 1_000_000)).toBe(true);
		expect(hayEspacio(db, 1_000_001)).toBe(false);
	});
});
