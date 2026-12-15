// Los colores de una prenda se escriben a mano en el panel ("Blanca, negra y café"): la tienda los separa
// para que se pueda elegir uno (RT-05, RT-07).

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * "Rojo y negro" → [Rojo, Negro]; "Blanca, negra y café" → [Blanca, Negra, Café].
 * Si una parte separada por comas ya lleva "y" ("Azul y gris, gris y negro"), cada parte es una combinación
 * y no se parte más.
 */
export function coloresDe(texto: string | null): string[] {
	const t = (texto ?? '').trim();
	if (!t) return [];
	const partes = t.split(/\s*,\s*/).filter(Boolean);
	const conY = (s: string) => /\s+y\s+/i.test(s);
	if (partes.length === 1)
		return t
			.split(/\s+y\s+/i)
			.filter(Boolean)
			.map(mayuscula);
	if (partes.slice(0, -1).some(conY)) return partes.map(mayuscula);
	return [...partes.slice(0, -1), ...partes.at(-1)!.split(/\s+y\s+/i)]
		.filter(Boolean)
		.map(mayuscula);
}
