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
