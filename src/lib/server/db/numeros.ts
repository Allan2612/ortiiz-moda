import { eq, max } from 'drizzle-orm';
import type { Db } from './conexion.ts';
import { ajuste, producto } from './schema.ts';

const CLAVE = 'ultimo_numero';

/** La base o una transacción abierta. */
type Consultas = Pick<Db, 'select' | 'insert'>;

/** Siguiente número libre. Nunca reutiliza el de una prenda borrada (docs/etiquetado.md). */
export function siguienteNumero(db: Consultas): number {
	const guardado = db.select().from(ajuste).where(eq(ajuste.clave, CLAVE)).get();
	const enUso =
		db
			.select({ n: max(producto.numero) })
			.from(producto)
			.get()?.n ?? 0;
	return Math.max(Number(guardado?.valor ?? 0), enUso) + 1;
}

/** Recuerda el número más alto usado; se llama al crear cada prenda. */
export function registrarNumero(db: Consultas, numero: number) {
	const actual = Number(db.select().from(ajuste).where(eq(ajuste.clave, CLAVE)).get()?.valor ?? 0);
	if (numero <= actual) return;
	db.insert(ajuste)
		.values({ clave: CLAVE, valor: String(numero) })
		.onConflictDoUpdate({ target: ajuste.clave, set: { valor: String(numero) } })
		.run();
}
