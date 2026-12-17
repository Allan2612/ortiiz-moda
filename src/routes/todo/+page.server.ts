// T5 · Todo (RT-04): todas las prendas visibles, filtro en la URL para poder compartirlo.
import type { Lado } from '#lib/referencia.ts';
import { base } from '#lib/server/db/index.ts';
import { contacto, todo } from '#lib/server/tienda.ts';

export function load({ url }) {
	const q = url.searchParams;
	const l = q.get('lado');
	// Cualquier otro valor en la URL es "Todos": un link mal copiado igual muestra algo
	const lado: Lado | undefined = l === 'mujer' || l === 'hombre' ? l : undefined;
	const db = base();
	return {
		lado: lado ?? null,
		...todo(db, {
			lado,
			catalogo: q.get('catalogo') ?? undefined,
			ver: Number(q.get('ver')) || undefined,
			q: q.get('q') ?? undefined
		}),
		contacto: contacto(db)
	};
}
