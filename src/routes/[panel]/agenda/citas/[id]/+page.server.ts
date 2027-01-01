// Una cita (#262): sus datos, confirmar el pago (con pregunta, ?confirmar) y deshacerlo, cancelar (con pregunta; sin JavaScript, ?cancelar), moverla a
// otro espacio libre (?mover) y, después de la sesión, marcarla hecha con lo cobrado (D-107).
import { error, fail, redirect } from '@sveltejs/kit';
import { ahoraCR } from '#lib/agenda.ts';
import { formatoWhatsapp } from '#lib/server/ajustes.ts';
import {
	cancelarCita,
	confirmarCita,
	deshacerConfirmacion,
	espaciosLibres,
	leerCitaPorId,
	marcarHecha,
	moverCita
} from '#lib/server/agenda.ts';
import { base } from '#lib/server/db/index.ts';
import { leerColones } from '#lib/ventas.ts';

function idDe(param: string) {
	if (!/^\d{1,9}$/.test(param)) error(404, 'Not Found');
	return Number(param);
}

export function load({ params, url }) {
	const db = base();
	const cita = leerCitaPorId(db, idDe(params.id));
	if (!cita) error(404, 'Not Found');
	const activa = cita.estado === 'solicitada' || cita.estado === 'reservada';
	const mover = url.searchParams.has('mover') && activa;
	return {
		cita,
		telefono: formatoWhatsapp(cita.whatsapp),
		// Una descartada cuya hora ya pasó no se puede confirmar de todos modos; una reservada que empezó se
		// puede marcar hecha
		paso: `${cita.dia} ${cita.inicio}` <= ahoraCR(),
		cancelar: url.searchParams.has('cancelar') && activa,
		// "Confirmar pago" pregunta antes (sin JavaScript, ?confirmar)
		confirmar:
			url.searchParams.has('confirmar') &&
			(cita.estado === 'solicitada' || cita.estado === 'descartada'),
		mover,
		libres: mover ? espaciosLibres(db) : [],
		corregir: url.searchParams.has('cobrado') && cita.estado === 'hecha'
	};
}

export const actions = {
	confirmar: ({ params }) => {
		const r = confirmarCita(base(), idDe(params.id));
		if (r.error) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/agenda/citas/${params.id}?aviso=reservada`);
	},
	deshacer: ({ params }) => {
		const r = deshacerConfirmacion(base(), idDe(params.id));
		if (r.error) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/agenda/citas/${params.id}?aviso=deshecha`);
	},
	cancelar: ({ params }) => {
		const r = cancelarCita(base(), idDe(params.id));
		if (r.error) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/agenda/citas/${params.id}?aviso=cancelada`);
	},
	mover: async ({ params, request }) => {
		const espacio = Number((await request.formData()).get('espacio'));
		const r = moverCita(base(), idDe(params.id), espacio);
		if (r.error) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/agenda/citas/${params.id}?aviso=movida`);
	},
	hecha: async ({ params, request }) => {
		const texto = String((await request.formData()).get('cobrado') ?? '');
		const r = marcarHecha(base(), idDe(params.id), leerColones(texto));
		if (r.errorCobrado) return fail(400, { errorCobrado: r.errorCobrado, cobrado: texto });
		if (r.error) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/agenda/citas/${params.id}?aviso=hecha`);
	}
};
