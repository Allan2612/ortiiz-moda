import { fail, redirect } from '@sveltejs/kit';
import type { Cambio } from '#lib/inventario.ts';
import { configS3 } from '#lib/server/almacen.ts';
import { modoInventario } from '#lib/server/ajustes.ts';
import { agregarPorNumero, nombresDeCatalogos } from '#lib/server/catalogos.ts';
import { base } from '#lib/server/db/index.ts';
import { borrarObjeto, borrarProducto } from '#lib/server/fotos.ts';
import {
	ajustarExistencia,
	buscarPorNumero,
	cambiarVisible,
	duplicarProducto,
	FILTROS,
	listaDelPanel,
	ocultarPrendas,
	resumenParaBorrar,
	type Filtro
} from '#lib/server/productos.ts';
import { leerPedido } from '#lib/etiquetas.ts';
import { referencia } from '#lib/referencia.ts';

export function load({ url }) {
	const q = url.searchParams.get('q') ?? '';
	const f = url.searchParams.get('filtro');
	const modo = modoInventario(base());
	// Sin inventario no hay agotadas: ese filtro vuelve a Todos
	const filtro: Filtro =
		FILTROS.includes(f as Filtro) && !(f === 'agotadas' && modo === 'apagado')
			? (f as Filtro)
			: 'todos';
	const { vencidos, ...lista } = listaDelPanel(
		base(),
		q,
		filtro,
		url.searchParams.get('ver'),
		modo
	);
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
		// Para "Agregar a catálogo" con las marcadas (EP2)
		catalogos: url.searchParams.get('marcar') === '1' ? nombresDeCatalogos(base()) : [],
		modo
	};
}

/** Número de prenda del formulario, o error 400. */
async function leer(request: Request) {
	const datos = await request.formData();
	const numero = Number(datos.get('numero'));
	return { datos, numero: Number.isInteger(numero) && numero > 0 ? numero : null };
}

/**
 * Lo marcado que llega del formulario (n=…, frontera de confianza): enteros positivos y sin repetir.
 * Los que no existen los ignora la base.
 */
const marcadasDe = (datos: FormData) =>
	[...new Set(datos.getAll('n').map(Number))].filter((n) => Number.isInteger(n) && n > 0);

const SIN_MARCAR = 'Marque al menos una prenda.';
const NOMBRE = { mujer: 'Mujer', hombre: 'Hombre' } as const;

/** "Se agregaron 3 prendas a "Básicos". 2 de Hombre no se agregaron a un catálogo de Mujer. 1 ya estaba." */
function avisoAgregar(r: NonNullable<ReturnType<typeof agregarPorNumero>>) {
	const otro = NOMBRE[r.lado === 'mujer' ? 'hombre' : 'mujer'];
	return [
		r.agregadas === 0
			? `No se agregó ninguna prenda a "${r.nombre}".`
			: r.agregadas === 1
				? `Se agregó 1 prenda a "${r.nombre}".`
				: `Se agregaron ${r.agregadas} prendas a "${r.nombre}".`,
		r.otroLado === 1 && `1 de ${otro} no se agregó a un catálogo de ${NOMBRE[r.lado]}.`,
		r.otroLado > 1 &&
			`${r.otroLado} de ${otro} no se agregaron a un catálogo de ${NOMBRE[r.lado]}.`,
		r.yaEstaban === 1 && '1 ya estaba.',
		r.yaEstaban > 1 && `${r.yaEstaban} ya estaban.`
	]
		.filter(Boolean)
		.join(' ');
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

	// Con varias marcadas (EP2). La página vuelve en el modo Etiquetas con las mismas marcadas (marcadas),
	// para seguir con otra acción; la acción va a la URL de la lista con marcar=1.
	ocultar: async ({ request }) => {
		const marcadas = marcadasDe(await request.formData());
		const n = ocultarPrendas(base(), marcadas);
		if (!n) return fail(400, { error: SIN_MARCAR, marcadas });
		return { aviso: n === 1 ? 'Se ocultó 1 prenda.' : `Se ocultaron ${n} prendas.`, marcadas };
	},

	agregar: async ({ request }) => {
		const datos = await request.formData();
		const marcadas = marcadasDe(datos);
		const id = Number(datos.get('catalogo'));
		if (!marcadas.length) return fail(400, { error: SIN_MARCAR, marcadas });
		if (!Number.isInteger(id) || id <= 0) {
			return fail(400, { error: 'Elija un catálogo.', marcadas });
		}
		const r = agregarPorNumero(base(), id, marcadas);
		if (!r) return fail(400, { error: 'No se encontró el catálogo.', marcadas });
		if (!r.encontradas) return fail(400, { error: SIN_MARCAR, marcadas });
		return { aviso: avisoAgregar(r), marcadas };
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
