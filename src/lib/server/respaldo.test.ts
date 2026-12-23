import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { abrir } from './db/conexion';
import { sembrar, type DatosCatalogo } from './db/seed';
import type { ConfigS3 } from './fotos';
import { diaCR, estadoRespaldo, respaldar, ultimoRespaldo } from './respaldo';

const cfg: ConfigS3 = {
	endpoint: 'https://cuenta.r2.cloudflarestorage.com',
	endpointInterno: 'https://cuenta.r2.cloudflarestorage.com',
	bucket: 'ortiiz-respaldos',
	region: 'auto',
	accessKeyId: 'clave',
	secretAccessKey: 'secreto'
};
const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));
// 15 dic a las 03:00 UTC son las 21:00 del 14 dic en Costa Rica
const ahora = new Date('2026-12-15T03:00:00Z');

afterEach(() => vi.unstubAllGlobals());

describe('respaldo diario', () => {
	it('avisa si el último tiene más de un día o si nunca se hizo (#215)', async () => {
		const db = abrir(':memory:');
		expect(estadoRespaldo(db, '2026-12-23')).toEqual({ ultimo: null, atrasado: true });
		vi.stubGlobal('fetch', async () => new Response(null, { status: 200 }));
		await respaldar(db, cfg, new Date('2026-12-21T18:00:00Z'));
		expect(estadoRespaldo(db, '2026-12-21').atrasado).toBe(false);
		expect(estadoRespaldo(db, '2026-12-22').atrasado).toBe(false);
		expect(estadoRespaldo(db, '2026-12-23')).toEqual({ ultimo: '2026-12-21', atrasado: true });
	});

	it('el día es el de Costa Rica, no el de UTC', () => {
		expect(diaCR(ahora)).toBe('2026-12-14');
		expect(diaCR(new Date('2026-12-15T06:00:00Z'))).toBe('2026-12-15');
	});

	it('sube una copia completa de la base con el día en la clave y lo anota', async () => {
		const db = abrir(':memory:');
		sembrar(db, datos);
		let pedido: { url: string; body: Uint8Array } | undefined;
		vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
			pedido = { url, body: init.body as Uint8Array };
			return new Response(null, { status: 200 });
		});

		expect(await respaldar(db, cfg, ahora)).toBe('respaldos/2026-12-14.db');
		const url = new URL(pedido!.url);
		expect(url.origin + url.pathname).toBe(
			'https://cuenta.r2.cloudflarestorage.com/ortiiz-respaldos/respaldos/2026-12-14.db'
		);
		expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
		// Lo subido es una base SQLite que se puede abrir y trae todas las prendas
		const copia = new Database(Buffer.from(pedido!.body));
		expect(copia.prepare('SELECT count(*) FROM producto').pluck().get()).toBe(161);
		expect(ultimoRespaldo(db)).toBe('2026-12-14');
	});

	it('si R2 rechaza la subida, falla y no anota el día (se reintenta)', async () => {
		const db = abrir(':memory:');
		vi.stubGlobal('fetch', async () => new Response(null, { status: 403 }));
		await expect(respaldar(db, cfg, ahora)).rejects.toThrow('R2 respondió 403');
		expect(ultimoRespaldo(db)).toBeNull();
	});
});
