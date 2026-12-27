// Fotos en S3/R2 (RIM-02, RA-06): URLs firmadas para subir desde el navegador y borrado de objetos.
import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { Db } from './db/conexion.ts';
import { catalogo, foto, producto, tatuaje } from './db/schema.ts';
import type { Objeto } from './espacio.ts';
import { archivosDeFotoLado, leerFotoLado } from './ajustes.ts';
import { archivosDePortada } from './catalogos.ts';
import { archivosDe } from './producto.ts';
import { firmar, type Credenciales } from './s3.ts';

export type ConfigS3 = Credenciales & {
	/** Como lo ve el navegador (las URLs de subida apuntan aquí) */
	endpoint: string;
	/** Como lo ve el servidor; igual a endpoint salvo en Docker de desarrollo */
	endpointInterno: string;
	bucket: string;
	/** Para sacar de la caché de Cloudflare lo que se borra (#133); sin esto, no se purga */
	purga?: { zona: string; token: string; base: string };
};

export const MAX_BYTES = 2_000_000;
export const VIGENCIA_SUBIDA = 5 * 60; // segundos
// Las claves son aleatorias y nunca se reescriben: se pueden cachear un año
const ENCABEZADOS = {
	'content-type': 'image/webp',
	'cache-control': 'public, max-age=31536000, immutable'
};

/**
 * URLs firmadas para subir una foto y su miniatura. El servidor elige la clave; la firma fija
 * el tipo (image/webp) y el tamaño exacto declarado, así que no se puede subir otra cosa.
 */
export function pedirSubida(cfg: ConfigS3, tamanos: { foto: unknown; mini: unknown }) {
	for (const t of [tamanos.foto, tamanos.mini]) {
		if (!Number.isInteger(t) || (t as number) <= 0 || (t as number) > MAX_BYTES) {
			throw new RangeError(`Cada archivo debe pesar entre 1 byte y ${MAX_BYTES} bytes`);
		}
	}
	const id = randomBytes(8).toString('hex');
	const una = (clave: string, tamano: number) => ({
		clave,
		url: firmar('PUT', urlObjeto(cfg.endpoint, cfg, clave), cfg, {
			segundos: VIGENCIA_SUBIDA,
			encabezados: { ...ENCABEZADOS, 'content-length': String(tamano) }
		})
	});
	return {
		foto: una(`fotos/${id}.webp`, tamanos.foto as number),
		mini: una(`fotos/${id}-mini.webp`, tamanos.mini as number),
		// El navegador tiene que mandar exactamente estos (el tamaño lo pone solo)
		encabezados: ENCABEZADOS
	};
}

export async function borrarObjeto(cfg: ConfigS3, clave: string): Promise<void> {
	if (!/^fotos\/[\w-]+\.webp$/.test(clave)) throw new Error(`Clave de foto inválida: ${clave}`);
	const url = firmar('DELETE', urlObjeto(cfg.endpointInterno, cfg, clave), cfg, { segundos: 60 });
	const r = await fetch(url, { method: 'DELETE' });
	if (!r.ok && r.status !== 404) throw new Error(`S3 respondió ${r.status} al borrar ${clave}`);
	await purgar(cfg, clave);
}

/**
 * Saca la foto de la caché de Cloudflare (img.<dominio> la guarda hasta un año): sin esto, una foto borrada
 * se seguiría viendo en su dirección vieja. Si falla, el archivo ya no existe: solo queda en el log.
 */
async function purgar(cfg: ConfigS3, clave: string) {
	if (!cfg.purga) return;
	const { zona, token, base } = cfg.purga;
	try {
		const r = await fetch(`https://api.cloudflare.com/client/v4/zones/${zona}/purge_cache`, {
			method: 'POST',
			headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
			body: JSON.stringify({ files: [`${base.replace(/\/$/, '')}/${clave}`] })
		});
		if (!r.ok) console.error(`Cloudflare respondió ${r.status} al purgar ${clave}`);
	} catch (e) {
		console.error(`No se pudo purgar ${clave} de la caché`, e);
	}
}

/** GET firmado desde el servidor (el original para el editor de encuadre, #39). */
export function leerObjeto(cfg: ConfigS3, clave: string): Promise<Response> {
	return fetch(firmar('GET', urlObjeto(cfg.endpointInterno, cfg, clave), cfg, { segundos: 60 }));
}

type Borrar = (clave: string) => Promise<void>;

/** Borra la prenda (y por cascada sus fotos en la base) y después sus archivos. */
export async function borrarProducto(db: Db, id: number, borrar: Borrar) {
	const claves = db.select().from(foto).where(eq(foto.productoId, id)).all().flatMap(archivosDe);
	db.delete(producto).where(eq(producto.id, id)).run();
	return borrarArchivos(claves, borrar);
}

export async function borrarFoto(db: Db, id: number, borrar: Borrar) {
	const f = db.select().from(foto).where(eq(foto.id, id)).get();
	if (!f) return 0;
	db.delete(foto).where(eq(foto.id, id)).run();
	return borrarArchivos(archivosDe(f), borrar);
}

// Primero la base y después los archivos: si S3 falla queda un archivo suelto, nunca una foto rota
export async function borrarArchivos(claves: string[], borrar: Borrar): Promise<number> {
	const r = await Promise.allSettled(claves.map(borrar));
	const fallos = r.filter((x) => x.status === 'rejected');
	for (const f of fallos) console.error('No se pudo borrar una foto de S3:', f.reason);
	return fallos.length;
}

/**
 * Cuánto espera una foto suelta antes de borrarse: más que los 30 días que se guardan los respaldos (#142).
 * Así, restaurar cualquier respaldo no deja sin archivo lo que se subió después, y un formulario abierto
 * por días no guarda una foto ya borrada.
 */
export const ESPERA_SUELTAS = 45 * 24 * 60 * 60 * 1000;

/**
 * Todos los archivos que la base usa: fotos de prendas y de tatuajes y portadas (con sus originales) y fotos
 * de Inicio. Lo que falte aquí se borra a los 45 días.
 */
export function clavesEnUso(db: Db): Set<string> {
	const claves = [db.select().from(foto).all(), db.select().from(tatuaje).all()]
		.flat()
		.flatMap(archivosDe);
	for (const c of db.select().from(catalogo).all()) {
		claves.push(...archivosDePortada(c.portadaUrl, c.portadaEncuadre));
	}
	for (const l of ['mujer', 'hombre'] as const)
		claves.push(...archivosDeFotoLado(leerFotoLado(db, l)));
	return new Set(claves);
}

/**
 * Borra de `fotos/` lo que nadie usa y tiene más de 45 días (#133, #142): fotos subidas que no se guardaron (quitadas
 * antes de guardar, formulario cerrado, encuadre sin guardar) y borrados que fallaron. Si sobra más de la
 * mitad del bucket, algo raro pasa (¿base vacía o restaurada?): no borra nada y lo deja en el log.
 */
export async function limpiarSueltas(
	db: Db,
	objetos: Objeto[],
	borrar: Borrar,
	ahora = new Date()
): Promise<{ borradas: number; fallos: number; frenado: boolean }> {
	const enUso = clavesEnUso(db);
	const fotos = objetos.filter((o) => o.clave.startsWith('fotos/'));
	const sueltas = fotos.filter(
		(o) => !enUso.has(o.clave) && ahora.getTime() - o.fecha.getTime() >= ESPERA_SUELTAS
	);
	if (sueltas.length > 10 && sueltas.length > fotos.length / 2) {
		console.error(
			`Sobran ${sueltas.length} de ${fotos.length} fotos en R2: no se borra nada hasta revisar la base.`
		);
		return { borradas: 0, fallos: 0, frenado: true };
	}
	// De a una (#142): la primera vez pueden ser cientos, cada una con su purga de Cloudflare
	let fallos = 0;
	for (const o of sueltas) fallos += await borrarArchivos([o.clave], borrar);
	return { borradas: sueltas.length - fallos, fallos, frenado: false };
}

export function urlObjeto(endpoint: string, cfg: ConfigS3, clave: string): URL {
	return new URL(`${endpoint.replace(/\/$/, '')}/${cfg.bucket}/${clave}`);
}
