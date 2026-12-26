// Imprimir etiquetas (RA-14, #40): qué se pidió en la URL, cuántas propone y cómo se reparten en hojas.
// Puro: la página lo usa con las prendas de la base. Nada se guarda.
import type { Existencias, ModoInventario } from './inventario.ts';

export const MAX_PRENDAS = 60;
export const POR_HOJA = 16;
export const MAX_ETIQUETAS = 20 * POR_HOJA;
export const CANTIDAD_MAX = 99;

/** Nombre del campo de cantidad: c:130:M (prenda sin tallas: c:130:). */
export const campo = (numero: number, talla: string | null) => `c:${numero}:${talla ?? ''}`;

/** Lo que llega en el GET: ?n=130&n=131&c:130:M=3 */
export function leerPedido(params: URLSearchParams) {
	const pedidos = [...new Set(params.getAll('n').map(Number))].filter(
		(n) => Number.isInteger(n) && n > 0
	);
	// Lo que no es un número de 0 a 99 se ignora: queda lo propuesto
	const escritas = new Map<string, number>();
	for (const [k, v] of params) {
		if (k.startsWith('c:') && /^\d{1,2}$/.test(v.trim())) escritas.set(k, Number(v));
	}
	return {
		numeros: pedidos.slice(0, MAX_PRENDAS),
		sobranPrendas: pedidos.length > MAX_PRENDAS,
		escritas
	};
}

/** Cuántas propone para una talla según el modo de inventario (RI-01). */
export function propuesta(n: number | null, modo: ModoInventario): number {
	if (modo === 'cantidades') return n === null ? 1 : Math.min(n, CANTIDAD_MAX);
	if (modo === 'agotados') return n === 0 ? 0 : 1;
	return 1;
}

export type Linea = { talla: string | null; cantidad: number };

/** Cantidad por talla; lo que la dueña escribió manda. Sin tallas: una línea sin talla. */
export function lineas(
	p: { numero: number; tallas: Existencias },
	modo: ModoInventario,
	escritas: Map<string, number>
): Linea[] {
	const tallas = Object.entries(p.tallas);
	if (!tallas.length) return [{ talla: null, cantidad: escritas.get(campo(p.numero, null)) ?? 1 }];
	return tallas.map(([talla, n]) => ({
		talla,
		cantidad: escritas.get(campo(p.numero, talla)) ?? propuesta(n, modo)
	}));
}

export type Etiqueta = {
	referencia: string;
	nombre: string;
	talla: string | null;
	precio: number | null;
};

/** Una etiqueta por unidad, prenda por prenda y talla por talla; como mucho 20 hojas (320). */
export function etiquetas(
	prendas: { referencia: string; nombre: string; precio: number | null; lineas: Linea[] }[]
) {
	const todas: Etiqueta[] = prendas.flatMap(({ referencia, nombre, precio, lineas }) =>
		lineas.flatMap(({ talla, cantidad }) =>
			Array.from({ length: cantidad }, () => ({ referencia, nombre, talla, precio }))
		)
	);
	return { lista: todas.slice(0, MAX_ETIQUETAS), sobran: todas.length > MAX_ETIQUETAS };
}

/** La hoja tiene 4 columnas y 4 filas (#218). */
export const COLUMNAS = 4;

/**
 * El reverso de una hoja con `n` etiquetas (#105): true donde va el logo. Al imprimir a doble cara volteando
 * por el borde largo, cada fila sale espejada; así el logo cae detrás de su etiqueta aunque la hoja no esté llena.
 */
export const reverso = (n: number): boolean[] =>
	Array.from(
		{ length: POR_HOJA },
		(_, i) => Math.floor(i / COLUMNAS) * COLUMNAS + (COLUMNAS - 1 - (i % COLUMNAS)) < n
	);

/** De 16 en 16: cada grupo es una hoja carta. */
export const hojas = <T>(lista: T[]): T[][] =>
	Array.from({ length: Math.ceil(lista.length / POR_HOJA) }, (_, i) =>
		lista.slice(i * POR_HOJA, (i + 1) * POR_HOJA)
	);
