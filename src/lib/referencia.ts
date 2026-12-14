// Referencias de prenda: lado + tipo + número único (docs/etiquetado.md, D-016).

export type Lado = 'mujer' | 'hombre';

const LETRA_LADO = { mujer: 'M', hombre: 'H' } as const;

/** referencia('mujer', 'V', 130) → "MV-130". El número va con 3 cifras como mínimo. */
export function referencia(lado: Lado, tipo: string, numero: number): string {
	if (!Number.isInteger(numero) || numero < 1) throw new RangeError(`Número inválido: ${numero}`);
	if (!/^[A-Z]$/.test(tipo)) throw new RangeError(`Tipo inválido: ${tipo}`);
	return `${LETRA_LADO[lado]}${tipo}-${String(numero).padStart(3, '0')}`;
}

/**
 * Lo que alguien escribe para buscar una prenda: "MV-130", "mv130", "MV 130" o solo "130".
 * Devuelve el número, que es lo único que identifica la prenda; null si no parece una referencia.
 */
export function numeroDeReferencia(texto: string): number | null {
	const m = /^\s*(?:[MH][A-Z]\s*-?\s*)?0*(\d{1,6})\s*$/i.exec(texto);
	if (!m) return null;
	const n = Number(m[1]);
	return n > 0 ? n : null;
}
