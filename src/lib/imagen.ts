// Fotos en el navegador (RIM-01, RIM-02): comprime a WebP y sube directo a S3/R2 con URL firmada.
// Sin librerías: createImageBitmap ya respeta la orientación EXIF y canvas sabe exportar WebP.
import { dibujar, VISTA, VISTA_MINI, type Ajuste } from './encuadre.ts';

// 1500 y no 1600 (#133): pesa ~10 % menos con el mismo SSIM (0,986) en fotos de celular, y una vertical
// 4:5 queda de 1200 × 1500, como la encuadrada
export const LADO_FOTO = 1500;
export const LADO_MINI = 600;
export const FOTO_INVALIDA = 'No se pudo abrir la foto. Pruebe con una en JPG o PNG.';

/** Medidas para que el lado mayor no pase de `max`, sin agrandar fotos chicas. */
export function medidas(ancho: number, alto: number, max: number) {
	const f = Math.min(1, max / Math.max(ancho, alto));
	return { ancho: Math.max(1, Math.round(ancho * f)), alto: Math.max(1, Math.round(alto * f)) };
}

export async function comprimir(archivo: Blob): Promise<{ foto: Blob; mini: Blob }> {
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(archivo);
	} catch {
		throw new Error(FOTO_INVALIDA);
	}
	try {
		return {
			foto: await aWebp(bitmap, LADO_FOTO, 0.82),
			mini: await aWebp(bitmap, LADO_MINI, 0.8)
		};
	} finally {
		bitmap.close();
	}
}

async function aWebp(bitmap: ImageBitmap, max: number, calidad: number): Promise<Blob> {
	const { ancho, alto } = medidas(bitmap.width, bitmap.height, max);
	return lienzo(ancho, alto, calidad, (ctx) => {
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(bitmap, 0, 0, ancho, alto);
	});
}

/** La foto encuadrada (#39), grande y mini, horneada desde el original: 4:5 o los tamaños que se pidan. */
export async function hornear(
	original: Blob,
	a: Ajuste,
	[grande, chica] = [VISTA, VISTA_MINI]
): Promise<{ foto: Blob; mini: Blob }> {
	const bitmap = await createImageBitmap(original);
	try {
		const una = (m: { ancho: number; alto: number }, calidad: number) =>
			lienzo(m.ancho, m.alto, calidad, (ctx) => dibujar(ctx, bitmap, a, m.ancho, m.alto));
		return { foto: await una(grande, 0.82), mini: await una(chica, 0.8) };
	} finally {
		bitmap.close();
	}
}

async function lienzo(
	ancho: number,
	alto: number,
	calidad: number,
	pintar: (ctx: CanvasRenderingContext2D) => void
): Promise<Blob> {
	const canvas = document.createElement('canvas');
	canvas.width = ancho;
	canvas.height = alto;
	pintar(canvas.getContext('2d')!);
	const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', calidad));
	// Navegadores viejos devuelven PNG en silencio en lugar de WebP
	if (!blob || blob.type !== 'image/webp') {
		throw new Error('Este navegador no puede preparar la foto. Actualícelo e intente de nuevo.');
	}
	return blob;
}

/**
 * Comprime y sube una foto. Devuelve las claves para guardar en la prenda.
 * `alAvanzar` recibe de 0 a 1 lo que va subido (fetch no informa el progreso de subida; XHR sí).
 */
export async function subirFoto(
	panel: string,
	archivo: Blob,
	alAvanzar?: (fraccion: number) => void
) {
	const { foto, mini } = await comprimir(archivo);
	return subirPar(panel, foto, mini, alAvanzar);
}

/** Sube una foto ya preparada y su mini con un permiso nuevo (claves nuevas). */
export async function subirPar(
	panel: string,
	foto: Blob,
	mini: Blob,
	alAvanzar?: (fraccion: number) => void
) {
	const r = await fetch(`${panel}/fotos`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ foto: foto.size, mini: mini.size })
	});
	if (r.status === 507)
		throw new Error(
			'Se llenó el espacio gratis para fotos. Borre fotos o prendas que ya no use para subir más (ver Ajustes).'
		);
	if (!r.ok)
		throw new Error('No se pudo preparar la subida. Revise la conexión e intente de nuevo.');
	const permiso: {
		foto: { clave: string; url: string };
		mini: { clave: string; url: string };
		encabezados: Record<string, string>;
	} = await r.json();

	const total = foto.size + mini.size;
	const subido = [0, 0];
	await Promise.all(
		(
			[
				[permiso.foto.url, foto],
				[permiso.mini.url, mini]
			] as const
		).map(
			([url, cuerpo], i) =>
				new Promise<void>((listo, falla) => {
					const xhr = new XMLHttpRequest();
					xhr.open('PUT', url);
					for (const [k, v] of Object.entries(permiso.encabezados)) xhr.setRequestHeader(k, v);
					xhr.upload.onprogress = (e) => {
						subido[i] = e.loaded;
						alAvanzar?.((subido[0] + subido[1]) / total);
					};
					const error = () => falla(new Error('No se pudo subir la foto. Intente de nuevo.'));
					xhr.onload = () => (xhr.status < 300 ? listo() : error());
					xhr.onerror = error;
					xhr.send(cuerpo);
				})
		)
	);
	return { url: permiso.foto.clave, urlMini: permiso.mini.clave, bytes: total };
}
