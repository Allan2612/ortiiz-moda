/** Cuántas por tanda en las listas largas (Todo, catálogos, panel): la primera y cada "Ver más" (#112). */
export const POR_PAGINA = 24;

/**
 * Cuántas mostrar con `?ver=N` (D-040): tandas enteras, al menos una y no más de las que hay. Lo que no es
 * un número (un link mal copiado) es la primera tanda.
 */
export function hasta(ver: string | number | null | undefined, total: number) {
	const tandas = Math.ceil((Number(ver) || 0) / POR_PAGINA);
	return Math.min(Math.max(POR_PAGINA, tandas * POR_PAGINA), Math.max(total, POR_PAGINA));
}
