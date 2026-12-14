import { DATABASE_PATH } from '$app/env/private';
import { abrir, type Db } from './conexion.ts';

let db: Db | undefined;

/** La base de la app; se abre (y migra) la primera vez que se pide. */
export function base(): Db {
	db ??= abrir(DATABASE_PATH);
	return db;
}
