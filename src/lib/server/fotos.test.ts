import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { abrir } from './db/conexion';
import { catalogo, foto, producto } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import {
	borrarFoto,
	borrarObjeto,
	borrarProducto,
	clavesEnUso,
	ESPERA_SUELTAS,
	limpiarSueltas,
	MAX_BYTES,
	pedirSubida,
	type ConfigS3
} from './fotos';

const cfg: ConfigS3 = {
	endpoint: 'http://localhost:9000',
	endpointInterno: 'http://s3:9000',
	bucket: 'ortiiz-img',
	region: 'auto',
	accessKeyId: 'clave',
	secretAccessKey: 'secreto'
};
afterEach(() => vi.unstubAllGlobals());

const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));

describe('pedir subida', () => {
	it('da URLs firmadas por 5 minutos con clave elegida por el servidor', () => {
		const r = pedirSubida(cfg, { foto: 300_000, mini: 40_000 });
		expect(r.foto.clave).toMatch(/^fotos\/[0-9a-f]{16}\.webp$/);
		expect(r.mini.clave).toBe(r.foto.clave.replace('.webp', '-mini.webp'));
		const url = new URL(r.foto.url);
		expect(url.origin + url.pathname).toBe(`http://localhost:9000/ortiiz-img/${r.foto.clave}`);
		expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
		expect(url.searchParams.get('X-Amz-SignedHeaders')).toBe(
			'cache-control;content-length;content-type;host'
		);
		expect(r.encabezados['content-type']).toBe('image/webp');
		expect(pedirSubida(cfg, { foto: 1, mini: 1 }).foto.clave).not.toBe(r.foto.clave);
	});

	it('rechaza tamaños vacíos, de más de 2 MB o que no son números enteros', () => {
		for (const malo of [0, -1, MAX_BYTES + 1, 1.5, '1000', undefined, null]) {
			expect(() => pedirSubida(cfg, { foto: malo, mini: 1000 })).toThrow(RangeError);
			expect(() => pedirSubida(cfg, { foto: 1000, mini: malo })).toThrow(RangeError);
		}
		expect(() => pedirSubida(cfg, { foto: MAX_BYTES, mini: 1 })).not.toThrow();
	});
});

describe('borrar', () => {
	function conFotos() {
		const db = abrir(':memory:');
		sembrar(db, datos);
		const p = db.select().from(producto).where(eq(producto.numero, 1)).get()!;
		db.insert(foto)
			.values([
				{ productoId: p.id, url: 'fotos/a.webp', urlMini: 'fotos/a-mini.webp' },
				{ productoId: p.id, url: 'fotos/b.webp', urlMini: 'fotos/b-mini.webp', orden: 1 }
			])
			.run();
		return { db, p };
	}

	it('borrar una prenda borra sus archivos después de la base', async () => {
		const { db, p } = conFotos();
		const borradas: string[] = [];
		const fallos = await borrarProducto(db, p.id, async (c) => {
			// Cuando se borra el archivo, la prenda ya no está en la base
			expect(db.select().from(producto).where(eq(producto.id, p.id)).get()).toBeUndefined();
			borradas.push(c);
		});
		expect(fallos).toBe(0);
		expect(borradas.sort()).toEqual([
			'fotos/a-mini.webp',
			'fotos/a.webp',
			'fotos/b-mini.webp',
			'fotos/b.webp'
		]);
		expect(db.select().from(foto).all()).toEqual([]);
	});

	it('si S3 falla, la prenda igual queda borrada y se cuentan los fallos', async () => {
		const { db, p } = conFotos();
		const error = console.error;
		console.error = () => {};
		const fallos = await borrarProducto(db, p.id, async (c) => {
			if (c.startsWith('fotos/a')) throw new Error('S3 caído');
		});
		console.error = error;
		expect(fallos).toBe(2);
		expect(db.select().from(producto).where(eq(producto.id, p.id)).get()).toBeUndefined();
	});

	it('borrar una foto borra solo esa y su miniatura', async () => {
		const { db } = conFotos();
		const a = db.select().from(foto).where(eq(foto.url, 'fotos/a.webp')).get()!;
		const borradas: string[] = [];
		await borrarFoto(db, a.id, async (c) => void borradas.push(c));
		expect(borradas).toEqual(['fotos/a.webp', 'fotos/a-mini.webp']);
		expect(
			db
				.select()
				.from(foto)
				.all()
				.map((f) => f.url)
		).toEqual(['fotos/b.webp']);
		expect(await borrarFoto(db, a.id, async () => {})).toBe(0);
	});

	it('una foto encuadrada (#39) también borra el original y su mini', async () => {
		const { db } = conFotos();
		db.update(foto)
			.set({ encuadre: { x: 0.5, y: 0.5, zoom: 1, giro: 90, original: 'fotos/o.webp' } })
			.where(eq(foto.url, 'fotos/a.webp'))
			.run();
		const a = db.select().from(foto).where(eq(foto.url, 'fotos/a.webp')).get()!;
		const borradas: string[] = [];
		await borrarFoto(db, a.id, async (c) => void borradas.push(c));
		expect(borradas).toEqual([
			'fotos/a.webp',
			'fotos/a-mini.webp',
			'fotos/o.webp',
			'fotos/o-mini.webp'
		]);
	});

	it('no borra nada fuera de fotos/', async () => {
		await expect(borrarObjeto(cfg, 'backups/2026-12-14.db')).rejects.toThrow(/inválida/);
		await expect(borrarObjeto(cfg, 'fotos/../backups/x.webp')).rejects.toThrow(/inválida/);
	});
});

describe('fotos sueltas (#133)', () => {
	const AHORA = new Date('2026-12-17T12:00:00Z');
	const hace = (ms: number) => new Date(AHORA.getTime() - ms);
	const VIEJA = hace(ESPERA_SUELTAS);
	function base() {
		const db = abrir(':memory:');
		sembrar(db, datos);
		const p = db.select().from(producto).where(eq(producto.numero, 1)).get()!;
		db.insert(foto)
			.values({
				productoId: p.id,
				url: 'fotos/a.webp',
				urlMini: 'fotos/a-mini.webp',
				encuadre: { x: 0.5, y: 0.5, zoom: 1, giro: 0, original: 'fotos/o.webp' }
			})
			.run();
		db.update(catalogo).set({ portadaUrl: 'fotos/p.webp' }).where(eq(catalogo.id, 1)).run();
		return db;
	}
	const usadas = [
		'fotos/a.webp',
		'fotos/a-mini.webp',
		'fotos/o.webp',
		'fotos/o-mini.webp',
		'fotos/p.webp',
		'fotos/p-mini.webp'
	];

	it('la base usa la foto, su mini, el original encuadrado y la portada con su mini', () => {
		expect([...clavesEnUso(base())].sort()).toEqual([...usadas].sort());
	});

	it('borra solo lo que nadie usa y tiene más de 45 días; nunca lo de afuera de fotos/', async () => {
		const objetos = [
			...usadas.map((clave) => ({ clave, bytes: 1, fecha: VIEJA })),
			{ clave: 'fotos/suelta.webp', bytes: 1, fecha: VIEJA },
			{ clave: 'fotos/suelta-mini.webp', bytes: 1, fecha: VIEJA },
			{ clave: 'fotos/recien.webp', bytes: 1, fecha: hace(ESPERA_SUELTAS - 1) },
			{ clave: 'otra/cosa.webp', bytes: 1, fecha: VIEJA }
		];
		const borradas: string[] = [];
		const r = await limpiarSueltas(base(), objetos, async (c) => void borradas.push(c), AHORA);
		expect(borradas).toEqual(['fotos/suelta.webp', 'fotos/suelta-mini.webp']);
		expect(r).toEqual({ borradas: 2, fallos: 0, frenado: false });
	});

	it('si sobra más de la mitad del bucket no borra nada (¿base vacía o restaurada?)', async () => {
		const objetos = Array.from({ length: 12 }, (_, i) => ({
			clave: `fotos/x${i}.webp`,
			bytes: 1,
			fecha: VIEJA
		}));
		const borrar = vi.fn(async () => {});
		const r = await limpiarSueltas(base(), objetos, borrar, AHORA);
		expect(r.frenado).toBe(true);
		expect(borrar).not.toHaveBeenCalled();
	});

	it('cuenta los fallos y sigue: se vuelven a intentar en la próxima hora', async () => {
		const objetos = ['fotos/s1.webp', 'fotos/s2.webp'].map((clave) => ({
			clave,
			bytes: 1,
			fecha: VIEJA
		}));
		const r = await limpiarSueltas(
			base(),
			[...usadas.map((clave) => ({ clave, bytes: 1, fecha: VIEJA })), ...objetos],
			async (c) => {
				if (c === 'fotos/s1.webp') throw new Error('503');
			},
			AHORA
		);
		expect(r).toEqual({ borradas: 1, fallos: 1, frenado: false });
	});
});

describe('purga de la caché (#133)', () => {
	const conPurga: ConfigS3 = {
		...cfg,
		purga: { zona: 'zona123', token: 'tok', base: 'https://img.ejemplo.com/' }
	};

	it('después de borrar, pide a Cloudflare sacar esa dirección de la caché', async () => {
		const pedidos: { url: string; init?: RequestInit }[] = [];
		vi.stubGlobal('fetch', async (url: string | URL, init?: RequestInit) => {
			pedidos.push({ url: String(url), init });
			return new Response('{}');
		});
		await borrarObjeto(conPurga, 'fotos/0123456789abcdef.webp');
		expect(pedidos[0].init?.method).toBe('DELETE');
		expect(pedidos[1].url).toBe('https://api.cloudflare.com/client/v4/zones/zona123/purge_cache');
		expect(new Headers(pedidos[1].init?.headers).get('authorization')).toBe('Bearer tok');
		expect(JSON.parse(String(pedidos[1].init?.body))).toEqual({
			files: ['https://img.ejemplo.com/fotos/0123456789abcdef.webp']
		});
	});

	it('sin configuración no purga, y si la purga falla el borrado igual cuenta', async () => {
		const llamadas: string[] = [];
		vi.stubGlobal('fetch', async (url: string | URL) => {
			llamadas.push(String(url));
			return String(url).includes('cloudflare')
				? new Response('', { status: 500 })
				: new Response('');
		});
		await borrarObjeto(cfg, 'fotos/0123456789abcdef.webp');
		expect(llamadas).toHaveLength(1);
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		await expect(borrarObjeto(conPurga, 'fotos/0123456789abcdef.webp')).resolves.toBeUndefined();
		expect(error).toHaveBeenCalled();
		error.mockRestore();
	});
});
