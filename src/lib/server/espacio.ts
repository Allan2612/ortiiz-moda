// Espacio usado en R2 (#64, RA-15): que la dueña vea cuánto le queda gratis y que no le cobren sin saberlo.
// R2 regala 10 GB-mes de almacenamiento Standard por cuenta (developers.cloudflare.com/r2/pricing).
// Las lecturas y escrituras también tienen tope gratis, pero la API de S3 no las informa y una tienda
// de este tamaño queda muy por debajo: se ven en el panel de Cloudflare.
import { eq } from 'drizzle-orm';
import type { Db } from './db/conexion.ts';
import { ajuste } from './db/schema.ts';
import type { ConfigS3 } from './fotos.ts';
import { firmar } from './s3.ts';

export const GRATIS = 10e9; // bytes; GB de 10⁹, el más chico de los dos que podría usar Cloudflare
export const AVISO = 0.8;
export const TOPE = 0.95; // margen: la medición tiene hasta una hora de atraso
const CLAVE = 'espacio_r2';
const HORA = 60 * 60 * 1000;

export type Espacio = { bytes: number; fecha: string };
export type EstadoEspacio = Espacio & {
	/** 0 a 1 (o más) de lo gratis */
	fraccion: number;
	quedan: number;
	estado: 'bien' | 'aviso' | 'lleno';
};

/** Suma el tamaño de todo lo que hay en un bucket (ListObjectsV2, de 1000 en 1000). */
export async function medirBucket(cfg: ConfigS3): Promise<number> {
	let bytes = 0;
	let siguiente: string | undefined;
	do {
		const url = new URL(`${cfg.endpointInterno.replace(/\/$/, '')}/${cfg.bucket}/`);
		url.searchParams.set('list-type', '2');
		if (siguiente) url.searchParams.set('continuation-token', siguiente);
		const r = await fetch(firmar('GET', url, cfg, { segundos: 60 }));
		if (!r.ok) throw new Error(`R2 respondió ${r.status} al medir ${cfg.bucket}`);
		const xml = await r.text();
		for (const m of xml.matchAll(/<Size>(\d+)<\/Size>/g)) bytes += Number(m[1]);
		siguiente = xml.includes('<IsTruncated>true</IsTruncated>')
			? desescapar(xml.match(/<NextContinuationToken>([^<]+)</)?.[1])
			: undefined;
	} while (siguiente);
	return bytes;
}

const desescapar = (t?: string) =>
	t?.replace(
		/&(amp|lt|gt|quot|apos);/g,
		(_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[e as 'amp']
	);

/** Mide todos los buckets (fotos y respaldos: lo gratis es por cuenta) y lo guarda. */
export async function medirEspacio(db: Db, buckets: ConfigS3[], ahora = new Date()) {
	let bytes = 0;
	for (const b of buckets) bytes += await medirBucket(b);
	const valor = JSON.stringify({ bytes, fecha: ahora.toISOString() } satisfies Espacio);
	db.insert(ajuste)
		.values({ clave: CLAVE, valor })
		.onConflictDoUpdate({ target: ajuste.clave, set: { valor } })
		.run();
	return bytes;
}

/** La última medición, o null si todavía no hay. */
export function leerEspacio(db: Db): EstadoEspacio | null {
	const fila = db.select({ valor: ajuste.valor }).from(ajuste).where(eq(ajuste.clave, CLAVE)).get();
	if (!fila) return null;
	const e: Espacio = JSON.parse(fila.valor);
	const fraccion = e.bytes / GRATIS;
	return {
		...e,
		fraccion,
		quedan: Math.max(0, GRATIS - e.bytes),
		estado: fraccion >= TOPE ? 'lleno' : fraccion >= AVISO ? 'aviso' : 'bien'
	};
}

/** ¿Caben `nuevos` bytes sin pasar del tope? Sin medición todavía, deja subir. */
export function hayEspacio(db: Db, nuevos: number): boolean {
	const e = leerEspacio(db);
	return !e || e.bytes + nuevos <= GRATIS * TOPE;
}

/** Mide al arrancar y cada hora (~1500 listados al mes de 1 millón gratis). */
export function programarMedicion(db: () => Db, buckets: () => ConfigS3[]) {
	const medir = async () => {
		try {
			await medirEspacio(db(), buckets());
		} catch (e) {
			console.error('No se pudo medir el espacio de R2; se intenta en una hora.', e);
		}
	};
	void medir();
	setInterval(medir, HORA).unref();
}
