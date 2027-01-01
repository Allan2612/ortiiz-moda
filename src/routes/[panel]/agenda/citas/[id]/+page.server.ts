// Una cita (#262): sus datos, confirmar el pago y cancelar (con pregunta; sin JavaScript, ?cancelar).
import { error, fail, redirect } from '@sveltejs/kit';
import { ahoraCR } from '#lib/agenda.ts';
import { formatoWhatsapp } from '#lib/server/ajustes.ts';
import { cancelarCita, confirmarCita, leerCitaPorId } from '#lib/server/agenda.ts';
import { base } from '#lib/server/db/index.ts';

function idDe(param: string) {
	if (!/^\d{1,9}$/.test(param)) error(404, 'Not Found');
	return Number(param);
}

export function load({ params, url }) {
	const cita = leerCitaPorId(base(), idDe(params.id));
	if (!cita) error(404, 'Not Found');
	const activa = cita.estado === 'solicitada' || cita.estado === 'reservada';
	return {
		cita,
		telefono: formatoWhatsapp(cita.whatsapp),
		// Una descartada cuya hora ya pasó no se puede confirmar de todos modos
		paso: `${cita.dia} ${cita.inicio}` <= ahoraCR(),
		cancelar: url.searchParams.has('cancelar') && activa
	};
}

export const actions = {
	confirmar: ({ params }) => {
		const r = confirmarCita(base(), idDe(params.id));
		if (r.error) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/agenda/citas/${params.id}?aviso=reservada`);
	},
	cancelar: ({ params }) => {
		const r = cancelarCita(base(), idDe(params.id));
		if (r.error) return fail(400, { error: r.error });
		redirect(303, `/${params.panel}/agenda/citas/${params.id}?aviso=cancelada`);
	}
};
