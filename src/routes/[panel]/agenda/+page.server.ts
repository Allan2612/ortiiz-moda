// Agenda (#262, #263, D-102): las citas por confirmar, el calendario del mes y, al tocar un día, sus espacios
// con el formulario para abrir otro. Todo va en la URL (?mes, ?dia): sirve sin JavaScript.
import { fail, redirect } from '@sveltejs/kit';
import { ahoraCR, diaValido, mesValido } from '#lib/agenda.ts';
import {
	abrirEspacio,
	cerrarEspacio,
	cobradoDelMes,
	espaciosDelMes,
	leerEspacio,
	porConfirmar,
	porMarcar,
	ultimoAdelanto
} from '#lib/server/agenda.ts';
import { leerAjustes } from '#lib/server/ajustes.ts';
import { base } from '#lib/server/db/index.ts';

export function load({ url }) {
	const db = base();
	const ahora = ahoraCR();
	const { sinpe, whatsapp } = leerAjustes(db);
	const dia = diaValido(url.searchParams.get('dia'));
	const mes = mesValido(url.searchParams.get('mes'), dia?.slice(0, 7) ?? ahora.slice(0, 7));
	return {
		mes,
		dia: dia?.startsWith(mes) ? dia : null,
		ahora,
		espacios: espaciosDelMes(db, mes),
		mesCobrado: cobradoDelMes(db, mes),
		porConfirmar: porConfirmar(db),
		porMarcar: porMarcar(db),
		adelanto: ultimoAdelanto(db),
		// Sin SINPE la tienda no dice a dónde pagar; sin WhatsApp, a dónde mandar el comprobante
		faltan: [!sinpe && 'SINPE', !whatsapp && 'WhatsApp'].filter((x): x is string => !!x)
	};
}

export const actions = {
	abrir: async ({ request, params }) => {
		const v = leerEspacio(await request.formData());
		const r = abrirEspacio(base(), v);
		if (r.errores) return fail(400, { errores: r.errores, valores: v });
		redirect(303, `/${params.panel}/agenda?dia=${v.dia}&aviso=abierto#dia-titulo`);
	},
	cerrar: async ({ request, params }) => {
		const fd = await request.formData();
		const r = cerrarEspacio(base(), Number(fd.get('id')));
		if (r.error) return fail(400, { error: r.error });
		redirect(
			303,
			`/${params.panel}/agenda?dia=${String(fd.get('dia') ?? '')}&aviso=cerrado#dia-titulo`
		);
	}
};
