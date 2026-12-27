// Galería de tatuajes en el panel (#228, D-094): se guarda toda de una vez, como las fotos de una prenda.
import { fail } from '@sveltejs/kit';
import { configS3 } from '#lib/server/almacen.ts';
import { base } from '#lib/server/db/index.ts';
import { borrarArchivos, borrarObjeto } from '#lib/server/fotos.ts';
import {
	guardarTatuajes,
	leerFormulario,
	MAX_TATUAJES,
	valoresDeTatuajes
} from '#lib/server/tatuajes.ts';

export function load() {
	return { ...valoresDeTatuajes(base()), max: MAX_TATUAJES };
}

export const actions = {
	default: async ({ request }) => {
		const r = guardarTatuajes(base(), leerFormulario(await request.formData()));
		if ('error' in r) return fail(400, { errores: { fotos: r.error } });
		// shortcut: si S3 falla, el archivo queda suelto y lo borra la limpieza de los 45 días
		if (r.quitadas.length) await borrarArchivos(r.quitadas, (k) => borrarObjeto(configS3(), k));
		return { guardado: true };
	}
};
