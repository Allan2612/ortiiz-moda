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

/** Busca por nombre (sin importar tildes) o por número o referencia: "130", "0130" o "MV-130". */
export function coincide(p: { numero: number; nombre: string }, q: string): boolean {
	const texto = normal(q.trim());
	return !texto || p.numero === numeroDeReferencia(q) || normal(p.nombre).includes(texto);
}
