// A6 · Ajustes (RA-09, RI-01): contacto, promo vigente, modo de inventario y fotos de Inicio (#151).
import { fail, redirect } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { configS3 } from '#lib/server/almacen.ts';
import {
	guardarAjustes,
	guardarFotoLado,
	leerAjustes,
	leerFotoLado,
	LUGARES_FOTO,
	validarAjustes,
	validarFotoLado,
	valoresDeAjustes
} from '#lib/server/ajustes.ts';
import { borrarArchivos, borrarObjeto } from '#lib/server/fotos.ts';
import { foto, tatuaje } from '#lib/server/db/schema.ts';
import { base } from '#lib/server/db/index.ts';
import { leerEspacio, partes } from '#lib/server/espacio.ts';

export function load() {
	const db = base();
	const espacio = leerEspacio(db);
	return {
		valores: valoresDeAjustes(leerAjustes(db)),
		fotosLado: {
			portada: leerFotoLado(db, 'portada'),
			mujer: leerFotoLado(db, 'mujer'),
			hombre: leerFotoLado(db, 'hombre')
		},
		espacio,
		partes: espacio && partes(espacio),
		// de la base, prendas y tatuajes: cada foto guarda en R2 también su original y su miniatura (D-051)
		cuantasFotos: [foto, tatuaje].reduce(
			(n, t) =>
				n +
				(db
					.select({ n: sql<number>`count(*)` })
					.from(t)
					.get()?.n ?? 0),
			0
		)
	};
}

export const actions = {
	guardar: async ({ request, params }) => {
		const r = validarAjustes(await request.formData());
		if (r.errores) return fail(400, { valores: r.valores, errores: r.errores });
		guardarAjustes(base(), r.ajustes);
		redirect(303, `/${params.panel}/ajustes?aviso=guardado`);
	},
	// Se guarda al terminar de encuadrar, aparte del formulario (#151); vacío quita la foto
	foto: async ({ request }) => {
		const fd = await request.formData();
		const pedido = fd.get('lado');
		const lado = LUGARES_FOTO.find((l) => l === pedido);
		if (!lado) return fail(400, { errorFoto: { lado: 'mujer', texto: 'La foto no es válida' } });
		const texto = String(fd.get('foto') ?? '');
		let foto = null;
		if (texto) {
			try {
				foto = validarFotoLado(JSON.parse(texto));
			} catch {
				foto = null;
			}
			if (!foto) return fail(400, { errorFoto: { lado, texto: 'La foto no es válida' } });
		}
		const quitadas = guardarFotoLado(base(), lado, foto);
		if (quitadas.length) await borrarArchivos(quitadas, (k) => borrarObjeto(configS3(), k));
		return { fotoGuardada: lado };
	}
};
