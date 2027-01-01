/** Cuántas por tanda en las listas largas (Todo, catálogos, panel): la primera y cada "Ver más" (#112). */
export const POR_PAGINA = 24;

/**
 * Cuántas mostrar con `?ver=N` (D-040): tandas enteras, al menos una y no más de las que hay. Lo que no es
 * un número (un link mal copiado) es la primera tanda.
 */
export function hasta(ver: string | number | null | undefined, total: number, tanda = POR_PAGINA) {
	const tandas = Math.ceil((Number(ver) || 0) / tanda);
	return Math.min(Math.max(tanda, tandas * tanda), Math.max(total, tanda));
}
