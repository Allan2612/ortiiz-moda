// Fotos en el navegador (RIM-01, RIM-02): comprime a WebP y sube directo a S3/R2 con URL firmada.
// Sin librerías: createImageBitmap ya respeta la orientación EXIF y canvas sabe exportar WebP.

export const LADO_FOTO = 1600;
export const LADO_MINI = 600;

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
		throw new Error('No se pudo abrir la foto. Pruebe con una en JPG o PNG.');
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
	const canvas = document.createElement('canvas');
	canvas.width = ancho;
	canvas.height = alto;
	const ctx = canvas.getContext('2d')!;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(bitmap, 0, 0, ancho, alto);
	const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', calidad));
	// Navegadores viejos devuelven PNG en silencio en lugar de WebP
	if (!blob || blob.type !== 'image/webp') {
		throw new Error('Este navegador no puede preparar la foto. Actualícelo e intente de nuevo.');
	}
	return blob;
}

/** Comprime y sube una foto. Devuelve las claves para guardar en la prenda. */
export async function subirFoto(panel: string, archivo: Blob) {
	const { foto, mini } = await comprimir(archivo);
	const r = await fetch(`${panel}/fotos`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ foto: foto.size, mini: mini.size })
	});
	if (!r.ok)
		throw new Error('No se pudo preparar la subida. Revise la conexión e intente de nuevo.');
	const permiso: {
		foto: { clave: string; url: string };
		mini: { clave: string; url: string };
		encabezados: Record<string, string>;
	} = await r.json();

	await Promise.all(
		[
			[permiso.foto.url, foto],
			[permiso.mini.url, mini]
		].map(async ([url, cuerpo]) => {
			const s = await fetch(url as string, {
				method: 'PUT',
				headers: permiso.encabezados,
				body: cuerpo as Blob
			});
			if (!s.ok) throw new Error('No se pudo subir la foto. Intente de nuevo.');
		})
	);
	return { url: permiso.foto.clave, urlMini: permiso.mini.clave, bytes: foto.size + mini.size };
}
