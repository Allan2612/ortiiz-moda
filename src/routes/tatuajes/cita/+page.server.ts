// Pedir cita de tatuaje (#264, D-102): se elige un espacio libre y se dejan nombre y WhatsApp. La cita queda
// solicitada y la página muestra la referencia para el SINPE. Sirve sin JavaScript (un POST común).
import { fail } from '@sveltejs/kit';
import {
	demasiadosPedidos,
	espaciosLibres,
	leerCita,
	pedirCita,
	type ErroresCita
} from '#lib/server/agenda.ts';
import { base } from '#lib/server/db/index.ts';
import { contacto } from '#lib/server/tienda.ts';

export function load() {
	const db = base();
	return { espacios: espaciosLibres(db), contacto: contacto(db) };
}

export const actions = {
	default: async ({ request, getClientAddress }) => {
		const fd = await request.formData();
		const valores = leerCita(fd);
		// Campo trampa: la gente no lo ve; un robot que llena todo, sí
		if (String(fd.get('sitio') ?? '')) return fail(400, { valores, errores: {} as ErroresCita });
		if (demasiadosPedidos(getClientAddress()))
			return fail(429, {
				valores,
				errores: { espacio: 'Son muchos intentos: pruebe en unos minutos' } as ErroresCita
			});
		const r = pedirCita(base(), valores);
		if (r.errores) return fail(400, { valores, errores: r.errores });
		const { referencia, dia, inicio, fin, adelanto } = r.cita;
		return { cita: { referencia, dia, inicio, fin, adelanto } };
	}
};
