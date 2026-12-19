// Lo que comparten el formulario de producto (navegador) y el servidor (RA-04).
import type { EstadoPrenda } from './estado.ts';
import { numeroDeReferencia, type Lado } from './referencia.ts';

export const TALLAS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única'] as const;
export const MAX_FOTOS = 8;

/** El formulario tal como se escribe: lo que manda el navegador y lo que se vuelve a mostrar si hay errores. */
export type Valores = {
	numero: string;
	lado: Lado;
	tipo: string;
	nombre: string;
	precio: string;
	tela: string;
	colores: string;
	descripcion: string;
	tallas: string[];
	/** Tallas que no son de la lista, separadas por coma: "28, 30" */
	tallasOtras: string;
	/**
	 * Inventario (#19), por talla: "" sin contar o la cantidad. null si el formulario no lo trajo
	 * (inventario apagado): entonces se conservan las guardadas (RI-01).
	 */
	existencias: Record<string, string> | null;
	/** Modo "agotados": tallas marcadas como agotadas */
	agotadas: string[];
	catalogos: number[];
	visible: boolean;
	/** Claves de las fotos en orden; la primera es la principal */
	fotos: string[];
	/** #39: clave → encuadre en JSON, solo de las fotos encuadradas (lib/encuadre.ts) */
	encuadres: Record<string, string>;
	/** #38: disponible, apartado (hasta una fecha, para alguien) o encargo (días de entrega) */
	estado: EstadoPrenda;
	apartadoHasta: string;
	apartadoPara: string;
	encargoDias: string;
};

export type Errores = Partial<Record<keyof Valores | 'general', string>>;

/** fotos/abc.webp → fotos/abc-mini.webp (así las nombra pedirSubida). */
export const miniDe = (clave: string) => clave.replace(/\.webp$/, '-mini.webp');

/**
 * srcset de una foto 4:5 desde su mini o su grande (#151): la mini (480 px) alcanza en el celular, la grande
 * (1200 px) se pide en pantallas densas o anchas. Sin pareja conocida, nada.
 */
export function juego(url: string) {
	// Solo fotos subidas (fotos/<16 hex>.webp y su -mini): las de ejemplo no tienen pareja
	if (!/fotos\/[0-9a-f]{16}(-mini)?\.webp$/.test(url)) return undefined;
	const grande = url.replace(/-mini\.webp$/, '.webp');
	return `${miniDe(grande)} 480w, ${grande} 1200w`;
}

/** Ancho de una tarjeta en la cuadrícula de la tienda: 2 columnas, 3 desde 768, 4 desde 1024, 6 desde 1800 */
export const ANCHO_TARJETA =
	'(min-width: 1800px) 270px, (min-width: 1024px) 330px, (min-width: 768px) 33vw, 50vw';

// "Café" se encuentra escribiendo "cafe"
export const normal = (texto: string) =>
	texto
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase();

const VACIAS = new Set(['de', 'del', 'con', 'para', 'a', 'y', 'o', 'en', 'el', 'la', 'los', 'las']);
const palabras = (texto: string) => normal(texto).match(/[a-z0-9]+/g) ?? [];
// Sin plural ni género: "negras", "negra" y "negro" comparten "negr"; "shorts" y "short", "short"
const raices = (p: string) =>
	[p, p.replace(/s$/, ''), p.replace(/es$/, '')]
		.filter((x) => x.length > 2 || x === p)
		.map((x) => (x.length > 3 ? x.replace(/[ao]$/, '') : x));

/** Si el texto tiene todas las palabras buscadas, en cualquier orden, sin importar tildes, plural ni género (#212). */
export function contiene(texto: string, q: string): boolean {
	const todas = palabras(q);
	const utiles = todas.filter((p) => !VACIAS.has(p));
	const hay = palabras(texto);
	// Solo signos ("¿?") no encuentra nada
	if (!todas.length) return !q.trim();
	return (utiles.length ? utiles : todas).every((b) =>
		hay.some((p) => p.startsWith(b) || raices(p).some((r) => raices(b).includes(r)))
	);
}

/** Lo que se busca de una prenda: lo escrito en ella y, aparte, el nombre de su tipo ("Abrigo / suéter"). */
export type Buscable = { numero: number; busca: string; clase: string };
export const buscable = (
	p: { lado: Lado; tipo: string; nombre: string; colores: string | null; tela: string | null },
	tipos: Map<string, string>
) => ({
	busca: [p.nombre, p.colores, p.tela, p.lado, p.lado[0] + p.tipo].filter(Boolean).join(' '),
	clase: tipos.get(p.tipo) ?? ''
});

/**
 * Las prendas que coinciden, en el mismo orden (RA-11): por número o referencia ("130", "0130", "MV-130") o
 * por palabras. El tipo solo cuenta si sin él no hay nada: "suéter" trae los abrigos, pero "body" no trae
 * todas las blusas por estar en "Blusa / top / body".
 */
export function buscar<T extends Buscable>(lista: T[], q: string): T[] {
	if (!q.trim()) return lista;
	const n = numeroDeReferencia(q);
	const directas = lista.filter((p) => p.numero === n || contiene(p.busca, q));
	return directas.length ? directas : lista.filter((p) => contiene(`${p.busca} ${p.clase}`, q));
}
