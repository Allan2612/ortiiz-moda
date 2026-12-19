// Crear (/catalogos/nuevo) o editar (/catalogos/3) un catálogo (RA-07) y ordenar sus prendas (RA-08), que se
// ven de a 24 con "Ver más" (?ver=, #112, D-058).
import { error, fail, redirect } from '@sveltejs/kit';
import { configS3 } from '#lib/server/almacen.ts';
import {
	guardarCatalogo,
	moverPrenda,
	ordenarPrimeras,
	PASOS,
	prendasDelCatalogo,
	quitarPrenda,
	valoresDeCatalogo,
	valoresDeFormulario,
	type Paso
} from '#lib/server/catalogos.ts';
import { base } from '#lib/server/db/index.ts';
import { borrarArchivos, borrarObjeto } from '#lib/server/fotos.ts';
import { buscar } from '#lib/producto.ts';
import { hasta } from '#lib/tienda.ts';

function idDe(param: string) {
	if (param === 'nuevo') return null;
	if (!/^\d{1,9}$/.test(param)) error(404, 'Not Found');
	return Number(param);
}

/** Las acciones de prendas solo existen al editar */
function catalogoDe(param: string) {
	const id = idDe(param);
	if (id === null || !valoresDeCatalogo(base(), id)) error(404, 'Not Found');
	return id;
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
					portada: '',
					encuadre: ''
				}
			: valoresDeCatalogo(base(), id);
	if (!valores) error(404, 'Not Found');
	const todas = id === null ? [] : prendasDelCatalogo(base(), id);
	// Buscar una entre todas (#212): cada una lleva su lugar en el catálogo, que el menú sigue usando
	const q = url.searchParams.get('q')?.trim() ?? '';
	const prendas = buscar(
		todas.map((p, lugar) => ({ ...p, lugar })),
		q
	);
	return {
		nuevo: id === null,
		valores,
		q,
		total: todas.length,
		encontradas: prendas.length,
		prendas: prendas.slice(0, hasta(url.searchParams.get('ver'), prendas.length))
	};
}

const NO_ESTA = 'Esa prenda ya no está en el catálogo. Recargue la página.';

export const actions = {
	guardar: async ({ request, params }) => {
		const id = idDe(params.id);
		const valores = valoresDeFormulario(await request.formData());
		const r = guardarCatalogo(base(), valores, id);
		if (r.errores) return fail(400, { valores, errores: r.errores });
		// Si S3 falla, la portada vieja la borra la limpieza de cada hora (#133)
		if (r.quitadas.length) await borrarArchivos(r.quitadas, (k) => borrarObjeto(configS3(), k));
		redirect(
			303,
			`/${params.panel}/catalogos?lado=${valores.lado}&aviso=${id === null ? 'creado' : 'guardado'}&nombre=${encodeURIComponent(valores.nombre)}`
		);
	},
	// Subir, bajar, al principio o al final: funciona sin JavaScript
	mover: async ({ request, params }) => {
		const id = catalogoDe(params.id);
		const datos = await request.formData();
		const paso = String(datos.get('paso')) as Paso;
		if (!PASOS.includes(paso) || !moverPrenda(base(), id, Number(datos.get('producto')), paso)) {
			return fail(400, { error: NO_ESTA });
		}
		// El menú mueve sobre todo el catálogo: dónde quedó se sabe aquí
		const prendas = prendasDelCatalogo(base(), id);
		const i = prendas.findIndex((p) => p.id === Number(datos.get('producto')));
		return { aviso: `${prendas[i].referencia} quedó en el lugar ${i + 1} de ${prendas.length}.` };
	},
	// Al soltar después de arrastrar, o con las flechas del teclado: las que se ven (D-058)
	ordenar: async ({ request, params }) => {
		const id = catalogoDe(params.id);
		const ids = (await request.formData()).getAll('producto').map(Number);
		if (!ordenarPrimeras(base(), id, ids)) {
			return fail(400, {
				error: 'No se pudo guardar el orden. Recargue la página e intente de nuevo.'
			});
		}
		return { ok: true };
	},
	quitar: async ({ request, params }) => {
		const id = catalogoDe(params.id);
		const producto = Number((await request.formData()).get('producto'));
		const nombre = prendasDelCatalogo(base(), id).find((p) => p.id === producto)?.nombre;
		if (!nombre || !quitarPrenda(base(), id, producto)) return fail(400, { error: NO_ESTA });
		return { aviso: `Se quitó "${nombre}" del catálogo; la prenda no se borra.` };
	}
};
