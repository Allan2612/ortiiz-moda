// Espacio usado en R2 (#64, RA-15): que la dueña vea cuánto le queda gratis y que no le cobren sin saberlo.
// R2 regala 10 GB-mes de almacenamiento Standard por cuenta (developers.cloudflare.com/r2/pricing).
// Las lecturas y escrituras también tienen tope gratis, pero la API de S3 no las informa y una tienda
// de este tamaño queda muy por debajo: se ven en el panel de Cloudflare.
import { eq } from 'drizzle-orm';
import type { Db } from './db/conexion.ts';
import { ajuste } from './db/schema.ts';
import { borrarObjeto, limpiarSueltas, type ConfigS3 } from './fotos.ts';
import { firmar } from './s3.ts';

export const GRATIS = 10e9; // bytes; GB de 10⁹, el más chico de los dos que podría usar Cloudflare
export const AVISO = 0.8;
export const TOPE = 0.95; // margen: la medición tiene hasta una hora de atraso
const CLAVE = 'espacio_r2';
const HORA = 60 * 60 * 1000;

/** Lo que se guarda en `ajuste`. Hasta #115 se guardaba `{ bytes, fecha }` (solo el total). */
export type Espacio = { fotos: number; respaldos: number; fecha: string };
export type EstadoEspacio = {
	/** total usado */
	bytes: number;
	/** null si la medición es del formato viejo, que no los separaba */
	fotos: number | null;
	respaldos: number | null;
	fecha: string;
	/** 0 a 1 (o más) de lo gratis */
	fraccion: number;
	quedan: number;
	estado: 'bien' | 'aviso' | 'lleno';
};

export type Objeto = { clave: string; bytes: number; fecha: Date };

/** Todo lo que hay en un bucket, con tamaño y fecha (ListObjectsV2, de 1000 en 1000). */
export async function listarBucket(cfg: ConfigS3, prefijo = ''): Promise<Objeto[]> {
	const objetos: Objeto[] = [];
	let siguiente: string | undefined;
	do {
		const url = new URL(`${cfg.endpointInterno.replace(/\/$/, '')}/${cfg.bucket}/`);
		url.searchParams.set('list-type', '2');
		if (prefijo) url.searchParams.set('prefix', prefijo);
		if (siguiente) url.searchParams.set('continuation-token', siguiente);
		const r = await fetch(firmar('GET', url, cfg, { segundos: 60 }));
		if (!r.ok) throw new Error(`R2 respondió ${r.status} al listar ${cfg.bucket}`);
		const xml = await r.text();
		for (const [, c] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
			const campo = (n: string) => c.match(new RegExp(`<${n}>([^<]*)</${n}>`))?.[1] ?? '';
			objetos.push({
				clave: desescapar(campo('Key'))!,
				bytes: Number(campo('Size')),
				fecha: new Date(campo('LastModified'))
			});
		}
		siguiente = xml.includes('<IsTruncated>true</IsTruncated>')
			? desescapar(xml.match(/<NextContinuationToken>([^<]+)</)?.[1])
			: undefined;
	} while (siguiente);
	return objetos;
}

/** Suma el tamaño de todo lo que hay en un bucket. */
export const medirBucket = async (cfg: ConfigS3) =>
	(await listarBucket(cfg)).reduce((s, o) => s + o.bytes, 0);

const desescapar = (t?: string) =>
	t?.replace(
		/&(amp|lt|gt|quot|apos);/g,
		(_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[e as 'amp']
	);

/** Mide fotos y respaldos (lo gratis es por cuenta) y guarda cada uno por separado (#115). */
export async function medirEspacio(
	db: Db,
	buckets: { fotos: ConfigS3; respaldos?: ConfigS3 },
	ahora = new Date()
) {
	const fotos = await medirBucket(buckets.fotos);
	const respaldos = buckets.respaldos ? await medirBucket(buckets.respaldos) : 0;
	const valor = JSON.stringify({ fotos, respaldos, fecha: ahora.toISOString() } satisfies Espacio);
	db.insert(ajuste)
		.values({ clave: CLAVE, valor })
		.onConflictDoUpdate({ target: ajuste.clave, set: { valor } })
		.run();
	return fotos + respaldos;
}

/** La última medición, o null si todavía no hay o no se entiende (nunca rompe Ajustes ni el aviso). */
export function leerEspacio(db: Db): EstadoEspacio | null {
	const fila = db.select({ valor: ajuste.valor }).from(ajuste).where(eq(ajuste.clave, CLAVE)).get();
	if (!fila) return null;
	let v: Record<string, unknown>;
	try {
		v = JSON.parse(fila.valor);
	} catch {
		return null;
	}
	const num = (x: unknown) => (typeof x === 'number' && x >= 0 ? x : null);
	const fotos = num(v?.fotos);
	const respaldos = num(v?.respaldos);
	const separado = fotos !== null && respaldos !== null;
	const bytes = separado ? fotos + respaldos : num(v?.bytes); // si no, formato viejo
	if (bytes === null || typeof v.fecha !== 'string') return null;
	const fraccion = bytes / GRATIS;
	return {
		bytes,
		fotos: separado ? fotos : null,
		respaldos: separado ? respaldos : null,
		fecha: v.fecha,
		fraccion,
		quedan: Math.max(0, GRATIS - bytes),
		estado: fraccion >= TOPE ? 'lleno' : fraccion >= AVISO ? 'aviso' : 'bien'
	};
}

/** ¿Caben `nuevos` bytes sin pasar del tope? Sin medición todavía, deja subir. */
export function hayEspacio(db: Db, nuevos: number): boolean {
	const e = leerEspacio(db);
	return !e || e.bytes + nuevos <= GRATIS * TOPE;
}

export const MINIMO = 2; // % del ancho: con menos de 1 MB usado la parte usada no desaparece
export type Parte = { nombre: 'fotos' | 'respaldos' | 'usado' | 'libre'; ancho: number };

/** Anchos (% del gráfico) de cada parte contra los 10 GB. Con el formato viejo, un solo "usado". */
export function partes(e: EstadoEspacio): Parte[] {
	const usadas: Parte[] = (
		e.fotos === null || e.respaldos === null
			? [{ nombre: 'usado' as const, bytes: e.bytes }]
			: [
					{ nombre: 'fotos' as const, bytes: e.fotos },
					{ nombre: 'respaldos' as const, bytes: e.respaldos }
				]
	)
		.filter((p) => p.bytes > 0)
		.map((p) => ({ nombre: p.nombre, ancho: Math.max(MINIMO, (p.bytes / GRATIS) * 100) }));
	const suma = usadas.reduce((s, p) => s + p.ancho, 0);
	if (suma > 100) for (const p of usadas) p.ancho = (p.ancho / suma) * 100; // pasado de lo gratis
	const libre = 100 - Math.min(100, suma);
	return libre > 0 ? [...usadas, { nombre: 'libre', ancho: libre }] : usadas;
}

/**
 * Mide al arrancar y cada hora (~3000 listados al mes de 1 millón gratis), y de paso borra las fotos que
 * ya nadie usa (#133): subidas que no se guardaron o borrados que fallaron. Al arrancar no borra (#142):
 * puede ser justo después de restaurar un respaldo.
 */
export function programarMedicion(
	db: () => Db,
	buckets: () => { fotos: ConfigS3; respaldos?: ConfigS3 }
) {
	const medir = async (limpiar: boolean) => {
		try {
			await medirEspacio(db(), buckets());
		} catch (e) {
			console.error('No se pudo medir el espacio de R2; se intenta en una hora.', e);
		}
		if (!limpiar) return;
		try {
			const { fotos } = buckets();
			const r = await limpiarSueltas(db(), await listarBucket(fotos, 'fotos/'), (k) =>
				borrarObjeto(fotos, k)
			);
			if (r.borradas) console.log(`Se borraron ${r.borradas} fotos que nadie usaba.`);
		} catch (e) {
			console.error('No se pudieron limpiar las fotos sueltas; se intenta en una hora.', e);
		}
	};
	void medir(false);
	setInterval(() => medir(true), HORA).unref();
}
