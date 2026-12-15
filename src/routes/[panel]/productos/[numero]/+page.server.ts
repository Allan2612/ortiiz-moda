// Crear (/productos/nuevo) o editar (/productos/130) una prenda (RA-04).
import { error, fail, redirect } from '@sveltejs/kit';
import { asc } from 'drizzle-orm';
import { configS3 } from '#lib/server/almacen.ts';
import { modoInventario } from '#lib/server/ajustes.ts';
import { base } from '#lib/server/db/index.ts';
import { catalogo, tipoPrenda } from '#lib/server/db/schema.ts';
import { borrarArchivos, borrarObjeto } from '#lib/server/fotos.ts';
import {
	guardarProducto,
	letrasDeTipo,
	validar,
	valoresDe,
	valoresDeProducto,
	valoresNuevos
} from '#lib/server/producto.ts';
import { nombreCorto } from '#lib/server/tipos.ts';
import { referencia } from '#lib/referencia.ts';

/** null = prenda nueva; si no, el número de la prenda (404 si no es un número). */
function numeroDe(param: string) {
	if (param === 'nuevo') return null;
	if (!/^\d{1,6}$/.test(param)) error(404, 'Not Found');
	return Number(param);
}

export function load({ params, url }) {
	const numero = numeroDe(params.numero);
	const valores =
		numero === null
			? valoresNuevos(base(), url.searchParams.get('lado') === 'hombre' ? 'hombre' : 'mujer')
			: valoresDeProducto(base(), numero);
	if (!valores) error(404, 'Not Found');
	return {
		nuevo: numero === null,
		valores,
		modo: modoInventario(base()),
		tipos: base()
			.select()
			.from(tipoPrenda)
			.orderBy(asc(tipoPrenda.letra))
			.all()
			.map((t) => ({ letra: t.letra, corto: nombreCorto(t.nombre) })),
		catalogos: base()
			.select({ id: catalogo.id, lado: catalogo.lado, nombre: catalogo.nombre })
			.from(catalogo)
			.orderBy(asc(catalogo.orden))
			.all()
	};
}

export const actions = {
	default: async ({ request, params }) => {
		const actual = numeroDe(params.numero);
		const valores = valoresDe(await request.formData());
		if (actual !== null) valores.numero = String(actual); // el número no cambia al editar (RA-11)

		const r = validar(valores, letrasDeTipo(base()));
		if ('errores' in r) return fail(400, { valores, errores: r.errores });
		const g = guardarProducto(base(), r.datos, actual);
		if (g.errores) return fail(400, { valores, errores: g.errores });

		// shortcut: si S3 falla, el archivo queda suelto (ya no lo usa ninguna prenda); ver pedirSubida
		if (g.quitadas.length) await borrarArchivos(g.quitadas, (k) => borrarObjeto(configS3(), k));

		const ref = referencia(r.datos.lado, r.datos.tipo, g.numero);
		redirect(
			303,
			`/${params.panel}/productos?aviso=${actual === null ? 'creado' : 'guardado'}&ref=${ref}`
		);
	}
};
