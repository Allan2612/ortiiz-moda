import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { normal } from '../../producto.ts';
import { migraciones } from './migraciones.ts';
import * as schema from './schema.ts';

export type Db = ReturnType<typeof abrir>;

/** Abre la base (":memory:" en tests), activa llaves foráneas y aplica las migraciones pendientes. */
export function abrir(ruta: string) {
	if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
	const sqlite = new Database(ruta);
	sqlite.pragma('journal_mode = WAL');
	sqlite.pragma('foreign_keys = ON');
	// Para buscar sin fijarse en tildes ni mayúsculas: normal(nombre) LIKE '%sofia%'
	sqlite.function('normal', { deterministic: true }, (t) =>
		typeof t === 'string' ? normal(t) : t
	);
	migrar(sqlite);
	return drizzle(sqlite, { schema });
}

export function migrar(sqlite: Database.Database) {
	sqlite.exec(`CREATE TABLE IF NOT EXISTS migracion (
		nombre TEXT PRIMARY KEY,
		aplicada TEXT NOT NULL DEFAULT (datetime('now'))
	)`);
	const hechas = new Set(sqlite.prepare('SELECT nombre FROM migracion').pluck().all() as string[]);
	for (const m of migraciones) {
		if (hechas.has(m.nombre)) continue;
		sqlite.transaction(() => {
			sqlite.exec(m.sql);
			sqlite.prepare('INSERT INTO migracion (nombre) VALUES (?)').run(m.nombre);
		})();
	}
}
