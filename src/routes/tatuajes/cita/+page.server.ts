// Pedir cita de tatuaje (#264, D-102): se elige un espacio libre y se dejan nombre y WhatsApp. La cita queda
// solicitada y la página muestra la referencia para el SINPE. Sirve sin JavaScript (un POST común).
import { fail } from '@sveltejs/kit';
import {
	anotarPedido,
	citaDeEsteTelefono,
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
import { HORAS_POR_TANDA } from '#lib/agenda.ts';

/** Lo que la página de éxito necesita de una cita; nada de nombre ni WhatsApp. La idea va en el mensaje. */
const paraMostrar = (c: {
	referencia: string;
	dia: string;
	inicio: string;
	fin: string;
	adelanto: number;
	estado: string;
	creada: string;
	idea: string | null;
}) => ({
	referencia: c.referencia,
	dia: c.dia,
	inicio: c.inicio,
	fin: c.fin,
	adelanto: c.adelanto,
	estado: c.estado,
	creada: c.creada,
	idea: c.idea
});

export function load({ url, cookies }) {
	const db = base();
	const todos = espaciosLibres(db);
	const activa = citaDeEsteTelefono(db, cookies.get('cita'));
	return {
		// Si este teléfono ya tiene una cita activa, se le muestra en vez del formulario
		activa: activa && paraMostrar(activa),
		espacios: todos.slice(0, hasta(url.searchParams.get('ver'), todos.length, HORAS_POR_TANDA)),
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
		if (String(fd.get('sitio') ?? ''))
			return fail(400, {
				valores,
				errores: { espacio: 'No se pudo enviar: intente de nuevo' } as ErroresCita
			});
		const ip = getClientAddress();
		if (demasiadosPedidos(ip))
			return fail(429, {
				valores,
				errores: { espacio: 'Son muchos intentos: pruebe en unos minutos' } as ErroresCita
			});
		const r = pedirCita(base(), valores, new Date(), cookies.get('cita'));
		if (r.errores) return fail(400, { valores, errores: r.errores });
		anotarPedido(ip);
		// La clave al azar del pedido, no la referencia (4 cifras, se adivina): con ella el mismo teléfono ve su
		// cita y no pide otra mientras esta siga activa (RC-06)
		cookies.set('cita', r.cita.pedido!, {
			path: '/tatuajes',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 365
		});
		return { cita: paraMostrar(r.cita) };
	}
};
