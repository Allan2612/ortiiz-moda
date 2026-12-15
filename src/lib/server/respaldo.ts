// Respaldo diario de la base a un bucket privado de R2 (#31, RNF-05, D-037).
// Lo corre la app misma: no hace falta cron, sqlite3 ni aws-cli en el droplet.
// Los 30 días los borra una regla de ciclo de vida del bucket, no este código.
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import type { Db } from './db/conexion.ts';
import { ajuste } from './db/schema.ts';
import { urlObjeto, type ConfigS3 } from './fotos.ts';
import { firmar } from './s3.ts';

const CLAVE = 'ultimo_respaldo';
const HORA = 60 * 60 * 1000;

/** AAAA-MM-DD en hora de Costa Rica. */
export const diaCR = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Costa_Rica' });

export const ultimoRespaldo = (db: Db) =>
	db.select({ valor: ajuste.valor }).from(ajuste).where(eq(ajuste.clave, CLAVE)).get()?.valor ??
	null;

/** Copia la base sin pararla (API de respaldo de SQLite) y la sube como respaldos/AAAA-MM-DD.db. */
export async function respaldar(db: Db, cfg: ConfigS3, ahora = new Date()): Promise<string> {
	const dia = diaCR(ahora);
	const clave = `respaldos/${dia}.db`;
	const copia = join(tmpdir(), `ortiiz-respaldo-${process.pid}-${ahora.getTime()}.db`);
	try {
		await db.$client.backup(copia);
		const url = firmar('PUT', urlObjeto(cfg.endpointInterno, cfg, clave), cfg, { segundos: 300 });
		const r = await fetch(url, { method: 'PUT', body: readFileSync(copia) });
		if (!r.ok) throw new Error(`R2 respondió ${r.status} al subir ${clave}`);
	} finally {
		rmSync(copia, { force: true });
	}
	db.insert(ajuste)
		.values({ clave: CLAVE, valor: dia })
		.onConflictDoUpdate({ target: ajuste.clave, set: { valor: dia } })
		.run();
	return clave;
}

/** Revisa al arrancar y cada hora; respalda una vez por día. Si falla, reintenta a la hora siguiente. */
export function programarRespaldo(db: () => Db, cfg: ConfigS3) {
	let corriendo = false;
	const revisar = async () => {
		if (corriendo || ultimoRespaldo(db()) === diaCR(new Date())) return;
		corriendo = true;
		try {
			console.log(`Respaldo subido: ${await respaldar(db(), cfg)}`);
		} catch (e) {
			console.error('El respaldo falló; se reintenta en una hora.', e);
		} finally {
			corriendo = false;
		}
	};
	void revisar();
	setInterval(revisar, HORA).unref();
}
