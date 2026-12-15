import { TALLAS } from './producto.ts';

/** Las tallas de un catálogo en una línea: "Tallas S a XL", "Talla M", "Talla única" o "" si no hay. */
export function rangoTallas(tallasDeCadaPrenda: string[][]): string {
	const hay = new Set(tallasDeCadaPrenda.flat());
	const orden = TALLAS.filter((t) => hay.has(t) && t !== 'Única');
	if (!orden.length) return hay.has('Única') ? 'Talla única' : '';
	if (orden.length === 1) return `Talla ${orden[0]}`;
	return `Tallas ${orden[0]} a ${orden.at(-1)}`;
}
