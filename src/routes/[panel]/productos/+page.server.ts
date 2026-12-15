import { fail, redirect } from '@sveltejs/kit';
import type { Cambio } from '#lib/inventario.ts';
import { configS3 } from '#lib/server/almacen.ts';
import { modoInventario } from '#lib/server/ajustes.ts';
import { base } from '#lib/server/db/index.ts';
import { borrarObjeto, borrarProducto } from '#lib/server/fotos.ts';
import {
	ajustarExistencia,
	buscarPorNumero,
	cambiarVisible,
	duplicarProducto,
	FILTROS,
	listaDelPanel,
	resumenParaBorrar,
	type Filtro
} from '#lib/server/productos.ts';
import { leerPedido } from '#lib/etiquetas.ts';
import { referencia } from '#lib/referencia.ts';

export function load({ url }) {
	const q = url.searchParams.get('q') ?? '';
	const f = url.searchParams.get('filtro');
	const filtro: Filtro = FILTROS.includes(f as Filtro) ? (f as Filtro) : 'todos';
	const { vencidos, ...lista } = listaDelPanel(base(), q, filtro, url.searchParams.get('ver'));
	const borrar = Number(url.searchParams.get('borrar'));
	return {
		q,
		filtro,
		...lista,
		vencidos: vencidos.map((p) => ({
			numero: p.numero,
			nombre: p.nombre,
			referencia: p.referencia
		})),
		// Modo etiquetas: lo ya marcado viene en la URL (n=…) al tocar "Ver más", buscar o filtrar (#112)
		marcadas: leerPedido(url.searchParams).numeros,
		borrar: borrar ? resumenParaBorrar(base(), borrar) : null,
		modo: modoInventario(base())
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

	// − / + o "Agotada" de una talla (RI-03): un toque guarda
	existencia: async ({ request }) => {
		const { datos, numero } = await leer(request);
		const talla = String(datos.get('talla') ?? '');
		const CAMBIOS: Record<string, Cambio> = {
			'paso:1': { paso: 1 },
			'paso:-1': { paso: -1 },
			'agotada:1': { agotada: true },
			'agotada:0': { agotada: false }
		};
		const clave = datos.has('paso')
			? `paso:${datos.get('paso')}`
			: `agotada:${datos.get('agotada')}`;
		const cambio = CAMBIOS[clave];
		if (!numero || !cambio) return fail(400, { error: 'No se pudo cambiar la existencia' });
		if (modoInventario(base()) === 'apagado') {
			return fail(400, { error: 'El inventario está apagado (Ajustes)' });
		}
		const tallas = ajustarExistencia(base(), numero, talla, cambio);
		if (!tallas) return fail(400, { error: 'No se encontró la prenda o la talla' });
		const n = tallas[talla];
		// numero: sin JavaScript la página vuelve con las existencias de esa prenda abiertas
		return {
			numero,
			aviso: `Talla ${talla}: ${n === null ? 'sin contar' : n === 0 ? 'agotada' : n}`
		};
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
