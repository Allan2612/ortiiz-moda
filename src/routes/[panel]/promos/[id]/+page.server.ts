// A15 · Crear (/promos/nueva) o editar (/promos/3) una promo (RP-01, RP-02).
import { error, fail, redirect } from '@sveltejs/kit';
import { asc, desc } from 'drizzle-orm';
import { valoresNuevos } from '#lib/promos.ts';
import { base } from '#lib/server/db/index.ts';
import { catalogo } from '#lib/server/db/schema.ts';
import {
	guardarPromo,
	prendasParaPromo,
	valoresDeFormulario,
	valoresDePromo
} from '#lib/server/promos.ts';

function idDe(param: string) {
	if (param === 'nueva') return null;
	if (!/^\d{1,9}$/.test(param)) error(404, 'Not Found');
	return Number(param);
}

export function load({ params }) {
	const id = idDe(params.id);
	const valores = id === null ? valoresNuevos() : valoresDePromo(base(), id);
	if (!valores) error(404, 'Not Found');
	return {
		nueva: id === null,
		valores,
		prendas: prendasParaPromo(base()),
		// Mujer primero, cada lado en su orden
		catalogos: base()
			.select({ id: catalogo.id, lado: catalogo.lado, nombre: catalogo.nombre })
			.from(catalogo)
			.orderBy(desc(catalogo.lado), asc(catalogo.orden))
			.all()
	};
}

export const actions = {
	default: async ({ request, params }) => {
		const id = idDe(params.id);
		const valores = valoresDeFormulario(await request.formData());
		const r = guardarPromo(base(), valores, id);
		if (r.errores) return fail(400, { valores, errores: r.errores });
		redirect(
			303,
			`/${params.panel}/promos?aviso=${id === null ? 'creada' : 'guardada'}&nombre=${encodeURIComponent(valores.nombre)}`
		);
	}
};
