// T1 · Inicio (RT-01, RT-09): Mujer, Hombre y Todo, carrusel de catálogos y pie.
import { base } from '#lib/server/db/index.ts';
import { contacto, inicio } from '#lib/server/tienda.ts';

export function load() {
	const db = base();
	return {
		...inicio(db),
		contacto: contacto(db),
		anio: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Costa_Rica' }).slice(0, 4)
	};
}
