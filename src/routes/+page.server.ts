// T1 · Inicio (RT-01, RT-09): Mujer, Hombre y Todo, lo nuevo (#176), carrusel de catálogos y pie.
import { base } from '#lib/server/db/index.ts';
import { contacto, inicio, todo } from '#lib/server/tienda.ts';

export function load() {
	const db = base();
	return {
		...inicio(db),
		// Las 8 prendas más nuevas, como las ordena Todo
		nuevas: todo(db, {}).prendas.slice(0, 8),
		contacto: contacto(db),
		anio: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Costa_Rica' }).slice(0, 4)
	};
}
