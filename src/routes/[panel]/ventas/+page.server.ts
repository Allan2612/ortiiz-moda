// Ventas: historial por día con el total del día y búsqueda (RV-05). El resumen (A10) llega con #43.
import { base } from '#lib/server/db/index.ts';
import { historialVentas } from '#lib/server/ventas.ts';

const PASO = 100;

export function load({ url }) {
	const q = (url.searchParams.get('q') ?? '').slice(0, 60);
	const cuantas = Math.min(Math.max(Number(url.searchParams.get('mas')) || PASO, PASO), 5000);
	return { q, cuantas, paso: PASO, ...historialVentas(base(), q, cuantas) };
}
