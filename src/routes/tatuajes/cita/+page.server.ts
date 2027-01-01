// Pedir cita de tatuaje (#264, D-102): se elige un espacio libre y se dejan nombre y WhatsApp. La cita queda
// solicitada y la página muestra la referencia para el SINPE. Sirve sin JavaScript (un POST común).
import { fail } from '@sveltejs/kit';
import {
	demasiadosPedidos,
	espaciosLibres,
	leerCita,
	nuevoPedido,
	pedirCita,
	type ErroresCita
} from '#lib/server/agenda.ts';
import { base } from '#lib/server/db/index.ts';
import { contacto } from '#lib/server/tienda.ts';
import { hasta } from '#lib/tienda.ts';

export function load({ url }) {
	const db = base();
	const todos = espaciosLibres(db);
	return {
		espacios: todos.slice(0, hasta(url.searchParams.get('ver'), todos.length)),
		total: todos.length,
		// Cada vez que se muestra el formulario, una clave nueva: mandarlo dos veces no pide dos citas (D-104)
		pedido: nuevoPedido(),
		contacto: contacto(db)
	};
}

export const actions = {
	default: async ({ request, getClientAddress, cookies }) => {
		const fd = await request.formData();
		const valores = leerCita(fd);
		// Campo trampa: la gente no lo ve; un robot que llena todo, sí
		if (String(fd.get('sitio') ?? '')) return fail(400, { valores, errores: {} as ErroresCita });
		if (demasiadosPedidos(getClientAddress()))
			return fail(429, {
				valores,
				errores: { espacio: 'Son muchos intentos: pruebe en unos minutos' } as ErroresCita
			});
		const r = pedirCita(base(), valores, new Date(), cookies.get('cita'));
		if (r.errores) return fail(400, { valores, errores: r.errores });
		const { referencia, dia, inicio, fin, adelanto } = r.cita;
		// Solo la referencia: así el mismo teléfono no pide otra mientras esta siga activa (RC-06)
		cookies.set('cita', referencia, {
			path: '/tatuajes',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 365
		});
		return { cita: { referencia, dia, inicio, fin, adelanto } };
	}
};
