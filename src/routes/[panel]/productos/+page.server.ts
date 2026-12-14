import { fail, redirect } from '@sveltejs/kit';
import { configS3 } from '#lib/server/almacen.ts';
import { base } from '#lib/server/db/index.ts';
import { borrarObjeto, borrarProducto } from '#lib/server/fotos.ts';
import {
	buscarPorNumero,
	cambiarVisible,
	contar,
	duplicarProducto,
	filtrar,
	FILTROS,
	listarProductos,
	resumenParaBorrar,
	type Filtro
} from '#lib/server/productos.ts';
import { referencia } from '#lib/referencia.ts';

export function load({ url }) {
	const q = url.searchParams.get('q') ?? '';
	const f = url.searchParams.get('filtro');
	const filtro: Filtro = FILTROS.includes(f as Filtro) ? (f as Filtro) : 'todos';
	const todos = listarProductos(base());
	const borrar = Number(url.searchParams.get('borrar'));
	return {
		q,
		filtro,
		cuentas: contar(todos),
		productos: filtrar(todos, q, filtro),
		borrar: borrar ? resumenParaBorrar(base(), borrar) : null
	};
}

/** Número de prenda del formulario, o error 400. */
async function leer(request: Request) {
	const datos = await request.formData();
	const numero = Number(datos.get('numero'));
	return { datos, numero: Number.isInteger(numero) && numero > 0 ? numero : null };
}

/** Vuelve a la lista con la misma búsqueda y filtro (vienen en la URL de la acción). */
function volver(url: URL, aviso: Record<string, string>) {
	const params = new URLSearchParams(
		[...url.searchParams].filter(([k]) => !k.startsWith('/') && k !== 'borrar')
	);
	for (const [k, v] of Object.entries(aviso)) params.set(k, v);
	return `${url.pathname}?${params}`;
}

export const actions = {
	visible: async ({ request }) => {
		const { datos, numero } = await leer(request);
		if (!numero || !cambiarVisible(base(), numero, datos.get('visible') === '1')) {
			return fail(400, { error: 'No se encontró la prenda' });
		}
		return { ok: true };
	},

	duplicar: async ({ request, url }) => {
		const { numero } = await leer(request);
		const nuevo = numero ? duplicarProducto(base(), numero) : null;
		if (!nuevo) return fail(400, { error: 'No se encontró la prenda' });
		const p = buscarPorNumero(base(), nuevo)!;
		const ref = referencia(p.lado, p.tipo, nuevo);
		// Se busca la copia para que aparezca arriba, lista para editar
		redirect(303, volver(url, { aviso: 'duplicado', ref, q: ref }));
	},

	borrar: async ({ request, url }) => {
		const { numero } = await leer(request);
		const resumen = numero ? resumenParaBorrar(base(), numero) : null;
		if (!resumen) return fail(400, { error: 'No se encontró la prenda' });
		const p = buscarPorNumero(base(), resumen.numero)!;
		await borrarProducto(base(), p.id, (clave) => borrarObjeto(configS3(), clave));
		redirect(303, volver(url, { aviso: 'eliminado', ref: resumen.referencia }));
	}
};
