import type { Buscable } from '#lib/producto.ts';

/** Lo que necesita ElegirPrendas de cada prenda */
export type Prenda = Buscable & {
	id: number;
	nombre: string;
	referencia: string;
	precio: number | null;
	mini?: string | null;
	lado?: 'mujer' | 'hombre';
};
