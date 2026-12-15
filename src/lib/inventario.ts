// Inventario opcional (RI-01 a RI-06, D-006): qué tallas se pueden pedir según el modo.
// Puro, sin base de datos: lo usan el panel y la tienda. Talla sin cantidad (null) = disponible.

export const MODOS = ['apagado', 'agotados', 'cantidades'] as const;
export type ModoInventario = (typeof MODOS)[number];

/** Cantidad por talla: { S: null, M: 2, L: 0 }. */
export type Existencias = Record<string, number | null>;

/** "Quedan N" se muestra hasta este número (RI-05). */
export const QUEDAN_HASTA = 3;
export const CANTIDAD_MAX = 999;

export type EstadoTalla = { talla: string; agotada: boolean; quedan: number | null };

/** Cómo se ve cada talla en la tienda. Con el inventario apagado todas están disponibles (RI-06). */
export function estadoTallas(existencias: Existencias, modo: ModoInventario): EstadoTalla[] {
	return Object.entries(existencias).map(([talla, n]) => ({
		talla,
		agotada: modo !== 'apagado' && n === 0,
		quedan: modo === 'cantidades' && n !== null && n > 0 && n <= QUEDAN_HASTA ? n : null
	}));
}

/** "Agotado" solo si tiene tallas y todas están en 0 (RI-04). */
export function productoAgotado(existencias: Existencias, modo: ModoInventario): boolean {
	const ns = Object.values(existencias);
	return modo !== 'apagado' && ns.length > 0 && ns.every((n) => n === 0);
}

export type Cambio = { paso: 1 | -1 } | { agotada: boolean };

/**
 * Un toque en − / + (modo cantidades) o en "Agotada" (modo agotados), RI-03.
 * Sin contar (null) y − no cambia nada: así un toque de más no marca agotada una talla.
 * Quitar "Agotada" a una talla en 0 la deja sin contar (disponible); si tenía cantidad, no cambia.
 */
export function cambiarExistencia(actual: number | null, cambio: Cambio): number | null {
	if ('agotada' in cambio) return cambio.agotada ? 0 : actual || null;
	if (cambio.paso === 1) return Math.min((actual ?? 0) + 1, CANTIDAD_MAX);
	return actual === null ? null : Math.max(actual - 1, 0);
}

// Movimientos (#41). venta y anulación los anotan las ventas (#42).
export const MOTIVOS = ['venta', 'ingreso', 'ajuste', 'devolucion', 'anulacion'] as const;
export type Motivo = (typeof MOTIVOS)[number];

export const NOMBRE_MOTIVO: Record<Motivo, string> = {
	venta: 'Venta',
	ingreso: 'Llegó mercadería',
	ajuste: 'Ajuste',
	devolucion: 'Devolución',
	anulacion: 'Venta anulada'
};

/** Razones rápidas de un ajuste (RI-07); se guardan como nota. */
export const RAZONES_AJUSTE = ['Dañada', 'Regalo', 'Conteo'] as const;
