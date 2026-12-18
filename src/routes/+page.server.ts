// T1 · Inicio (RT-01, RT-09): Mujer, Hombre y Todo, lo nuevo con foto (#176, #180), carrusel de catálogos y pie.
import { base } from '#lib/server/db/index.ts';
import { contacto, inicio } from '#lib/server/tienda.ts';

export function load() {
	const db = base();
	return {
		...inicio(db),
		contacto: contacto(db)
	};
}
