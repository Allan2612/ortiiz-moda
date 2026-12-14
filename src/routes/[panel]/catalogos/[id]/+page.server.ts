// Crear (/catalogos/nuevo) o editar (/catalogos/3) un catálogo (RA-07).
import { error, fail, redirect } from '@sveltejs/kit';
import { configS3 } from '#lib/server/almacen.ts';
import {
	guardarCatalogo,
	prendasDe,
	valoresDeCatalogo,
	valoresDeFormulario
} from '#lib/server/catalogos.ts';
import { base } from '#lib/server/db/index.ts';
import { borrarArchivos, borrarObjeto } from '#lib/server/fotos.ts';

function idDe(param: string) {
	if (param === 'nuevo') return null;
	if (!/^\d{1,9}$/.test(param)) error(404, 'Not Found');
	return Number(param);
}

export function load({ params, url }) {
	const id = idDe(params.id);
	const valores =
		id === null
			? {
					nombre: '',
					lado:
						url.searchParams.get('lado') === 'hombre' ? ('hombre' as const) : ('mujer' as const),
					descripcion: '',
					visible: true,
					portada: ''
				}
			: valoresDeCatalogo(base(), id);
	if (!valores) error(404, 'Not Found');
	return { nuevo: id === null, valores, prendas: id === null ? 0 : prendasDe(base(), id) };
}

export const actions = {
	default: async ({ request, params }) => {
		const id = idDe(params.id);
		const valores = valoresDeFormulario(await request.formData());
		const r = guardarCatalogo(base(), valores, id);
		if (r.errores) return fail(400, { valores, errores: r.errores });
		// shortcut: si S3 falla, la portada vieja queda suelta en el bucket; ver pedirSubida
		if (r.quitadas.length) await borrarArchivos(r.quitadas, (k) => borrarObjeto(configS3(), k));
		redirect(
			303,
			`/${params.panel}/catalogos?lado=${valores.lado}&aviso=${id === null ? 'creado' : 'guardado'}&nombre=${encodeURIComponent(valores.nombre)}`
		);
	}
};
