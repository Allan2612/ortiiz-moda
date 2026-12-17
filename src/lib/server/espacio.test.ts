import { afterEach, describe, expect, it, vi } from 'vitest';
import { abrir } from './db/conexion';
import { ajuste } from './db/schema';
import {
	GRATIS,
	MINIMO,
	hayEspacio,
	leerEspacio,
	listarBucket,
	medirBucket,
	medirEspacio,
	partes,
	type EstadoEspacio
} from './espacio';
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
	it('lista clave, tamaño y fecha, con el prefijo pedido (#133)', async () => {
		let pedido: URL | undefined;
		vi.stubGlobal('fetch', async (url: string) => {
			pedido = new URL(url);
			return new Response(
				'<ListBucketResult><IsTruncated>false</IsTruncated><Contents><Key>fotos/a&amp;b.webp</Key>' +
					'<LastModified>2026-12-01T10:00:00.000Z</LastModified><Size>42</Size></Contents></ListBucketResult>'
			);
		});
		expect(await listarBucket(cfg('ortiiz-img'), 'fotos/')).toEqual([
			{ clave: 'fotos/a&b.webp', bytes: 42, fecha: new Date('2026-12-01T10:00:00.000Z') }
		]);
		expect(pedido?.searchParams.get('prefix')).toBe('fotos/');
	});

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
		await expect(medirEspacio(db, { fotos: cfg('ortiiz-img') })).rejects.toThrow('403');
		expect(leerEspacio(db)).toBeNull();
	});

	it('guarda fotos y respaldos por separado, y marca el estado por lo gratis', async () => {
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
		const buckets = { fotos: cfg('ortiiz-img'), respaldos: cfg('ortiiz-respaldos') };
		await medirEspacio(db, buckets, ahora);
		const guardado = db.select().from(ajuste).get()!;
		expect(JSON.parse(guardado.valor)).toEqual({
			fotos: 7e9,
			respaldos: 1e9,
			fecha: ahora.toISOString()
		});
		expect(leerEspacio(db)).toEqual({
			bytes: 8e9,
			fotos: 7e9,
			respaldos: 1e9,
			fecha: ahora.toISOString(),
			fraccion: 0.8,
			quedan: 2e9,
			estado: 'aviso'
		});

		tamanos['ortiiz-img'] = [1e9];
		await medirEspacio(db, buckets);
		expect(leerEspacio(db)?.estado).toBe('bien');

		tamanos['ortiiz-img'] = [8.4e9]; // 94 %: todavía aviso
		await medirEspacio(db, buckets);
		expect(leerEspacio(db)?.estado).toBe('aviso');

		tamanos['ortiiz-img'] = [8.5e9]; // 95 %
		await medirEspacio(db, buckets);
		expect(leerEspacio(db)?.estado).toBe('lleno');

		tamanos['ortiiz-img'] = [9.6e9];
		await medirEspacio(db, buckets);
		expect(leerEspacio(db)).toMatchObject({ estado: 'lleno', quedan: 0 });
	});

	it('deja de aceptar fotos antes de pasar de lo gratis', async () => {
		const db = abrir(':memory:');
		expect(hayEspacio(db, 2_000_000)).toBe(true); // sin medir todavía
		vi.stubGlobal('fetch', async () => new Response(pagina([GRATIS * 0.95 - 1_000_000])));
		await medirEspacio(db, { fotos: cfg('ortiiz-img') });
		expect(hayEspacio(db, 1_000_000)).toBe(true);
		expect(hayEspacio(db, 1_000_001)).toBe(false);
	});

	// Producción tiene guardado `{ bytes, fecha }` hasta la primera medición después de publicar (#115)
	const guardar = (db: ReturnType<typeof abrir>, valor: string) =>
		db.insert(ajuste).values({ clave: 'espacio_r2', valor }).run();

	it('lee el formato viejo sin partir y hayEspacio sigue frenando', () => {
		const db = abrir(':memory:');
		const fecha = '2026-12-14T12:00:00.000Z';
		guardar(db, JSON.stringify({ bytes: GRATIS * 0.95 - 1_000_000, fecha }));
		expect(leerEspacio(db)).toMatchObject({ fotos: null, respaldos: null, fecha, estado: 'aviso' });
		expect(hayEspacio(db, 1_000_000)).toBe(true);
		expect(hayEspacio(db, 1_000_001)).toBe(false);
	});

	it('un valor que no entiende cuenta como sin medir, sin romper', () => {
		for (const valor of ['no es json', 'null', '{}', '{"fotos":1,"fecha":"x"}']) {
			const db = abrir(':memory:');
			guardar(db, valor);
			expect(leerEspacio(db)).toBeNull();
			expect(hayEspacio(db, 1)).toBe(true);
		}
	});
});

describe('partes del gráfico', () => {
	const estado = (fotos: number | null, respaldos: number | null, bytes = 0): EstadoEspacio => {
		const total = fotos === null || respaldos === null ? bytes : fotos + respaldos;
		return {
			bytes: total,
			fotos,
			respaldos,
			fecha: '',
			fraccion: total / GRATIS,
			quedan: Math.max(0, GRATIS - total),
			estado: 'bien'
		};
	};
	const ancho = (ps: ReturnType<typeof partes>, nombre: string) =>
		ps.find((p) => p.nombre === nombre)?.ancho;

	it('con menos de 1 MB lo usado no desaparece', () => {
		const ps = partes(estado(300_000, 200_000));
		expect(ancho(ps, 'fotos')).toBe(MINIMO);
		expect(ancho(ps, 'respaldos')).toBe(MINIMO);
		expect(ancho(ps, 'libre')).toBe(100 - 2 * MINIMO);
	});

	it('al 85 % y al 96 % se reparte en proporción', () => {
		const a = partes(estado(8e9, 0.5e9));
		expect(a.map((p) => p.nombre)).toEqual(['fotos', 'respaldos', 'libre']);
		expect(ancho(a, 'fotos')).toBeCloseTo(80);
		expect(ancho(a, 'respaldos')).toBeCloseTo(5);
		expect(ancho(a, 'libre')).toBeCloseTo(15);
		const b = partes(estado(9e9, 0.6e9));
		expect(ancho(b, 'fotos')).toBeCloseTo(90);
		expect(ancho(b, 'libre')).toBeCloseTo(4);
	});

	it('pasado de lo gratis, llena sin salirse', () => {
		const ps = partes(estado(11e9, 1e9));
		expect(ps.map((p) => p.nombre)).toEqual(['fotos', 'respaldos']);
		expect(ps.reduce((s, p) => s + p.ancho, 0)).toBeCloseTo(100);
	});

	it('sin respaldos no dibuja esa parte; el formato viejo va en una sola', () => {
		expect(partes(estado(1e9, 0)).map((p) => p.nombre)).toEqual(['fotos', 'libre']);
		expect(partes(estado(null, null, 2e9))).toEqual([
			{ nombre: 'usado', ancho: 20 },
			{ nombre: 'libre', ancho: 80 }
		]);
	});
});
