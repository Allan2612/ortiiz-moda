// T2 · Catálogos de un lado (RT-02): visibles y con alguna prenda visible, en el orden del panel.
import { base } from '#lib/server/db/index.ts';
import { catalogosVisibles, contacto, fotoDeLado, prendasVisibles } from '#lib/server/tienda.ts';

export function load({ params }) {
	const db = base();
	const catalogos = catalogosVisibles(db, params.lado);
	return {
		lado: params.lado,
		catalogos,
		// Para la vista previa al compartir (RT-11)
		foto: fotoDeLado(db, catalogos, params.lado),
		prendas: prendasVisibles(db, params.lado),
		contacto: contacto(db)
	};
}
