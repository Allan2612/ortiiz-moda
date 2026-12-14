// Muestra de componentes para revisar el diseño. Solo existe en desarrollo.
import { error } from '@sveltejs/kit';
import { dev } from '$app/env';

export function load() {
	if (!dev) error(404, 'Not Found');
	// Las fotos de las maquetas se piden a Vite por su ruta absoluta (/@fs/)
	return { raiz: process.cwd().replace(/\\/g, '/') };
}
