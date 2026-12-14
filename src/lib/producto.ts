// Lo que comparten el formulario de producto (navegador) y el servidor (RA-04).
import type { Lado } from './referencia.ts';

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
	catalogos: number[];
	visible: boolean;
	/** Claves de las fotos en orden; la primera es la principal */
	fotos: string[];
};

export type Errores = Partial<Record<keyof Valores | 'general', string>>;

/** fotos/abc.webp → fotos/abc-mini.webp (así las nombra pedirSubida). */
export const miniDe = (clave: string) => clave.replace(/\.webp$/, '-mini.webp');
