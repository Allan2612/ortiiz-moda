// Galería de tatuajes de la tienda (#229, D-094): las fotos visibles, en el orden del panel, de a 24 con
// "Ver más" (?ver=N, #260, D-040).
import { base } from '#lib/server/db/index.ts';
import { tatuajesVisibles } from '#lib/server/tatuajes.ts';
import { contacto } from '#lib/server/tienda.ts';
import { hasta } from '#lib/tienda.ts';

export function load({ url }) {
	const db = base();
	const todas = tatuajesVisibles(db);
	return {
		tatuajes: todas.slice(0, hasta(url.searchParams.get('ver'), todas.length)),
		total: todas.length,
		contacto: contacto(db)
	};
}
