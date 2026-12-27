// Galería de tatuajes de la tienda (#229, D-094): las fotos visibles, en el orden del panel.
import { base } from '#lib/server/db/index.ts';
import { tatuajesVisibles } from '#lib/server/tatuajes.ts';
import { contacto } from '#lib/server/tienda.ts';

export function load() {
	const db = base();
	return { tatuajes: tatuajesVisibles(db), contacto: contacto(db) };
}
