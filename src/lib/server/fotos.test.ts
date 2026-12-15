import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { foto, producto } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import {
	borrarFoto,
	borrarObjeto,
	borrarProducto,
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
