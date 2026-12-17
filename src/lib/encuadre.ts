// Encuadre de fotos (RIM-06, #39): la misma cuenta para la vista del editor (CSS) y para hornear la
// foto 4:5 en un canvas. El original nunca se toca: se guarda su clave y desde ahí se vuelve a encuadrar.

/** Lo que se guarda en foto.encuadre: centro de lo que se ve (0 a 1 del original ya girado), zoom y giro. */
export type Encuadre = { x: number; y: number; zoom: number; giro: number; original: string };
export type Ajuste = Omit<Encuadre, 'original'>;

export const ZOOM_MAX = 3;
export const GIROS = [0, 90, 180, 270];
/** La foto horneada: grande para el detalle y la vista previa al compartir, mini para las tarjetas */
export const VISTA = { ancho: 1200, alto: 1500 };
export const VISTA_MINI = { ancho: 480, alto: 600 };
/** La foto de Mujer y Hombre en Inicio (#151): 2:1, nítida en computadora; la mini para el celular */
export const VISTA_LADO = { ancho: 1600, alto: 800 };
export const VISTA_LADO_MINI = { ancho: 800, alto: 400 };
export const SIN_AJUSTE: Ajuste = { x: 0.5, y: 0.5, zoom: 1, giro: 0 };

const entre = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Dónde va la foto de `ancho` × `alto` en un marco de `W` × `H`: cubre todo el marco, con el punto
 * (x, y) lo más al centro que se pueda. Devuelve la escala, el tamaño ya girado y su esquina.
 */
export function colocar(ancho: number, alto: number, a: Ajuste, W: number, H: number) {
	const [gw, gh] = a.giro % 180 ? [alto, ancho] : [ancho, alto];
	const escala = Math.max(W / gw, H / gh) * entre(a.zoom, 1, ZOOM_MAX);
	const dw = gw * escala;
	const dh = gh * escala;
	const izq = entre(W / 2 - a.x * dw, W - dw, 0);
	const arr = entre(H / 2 - a.y * dh, H - dh, 0);
	return { escala, dw, dh, izq, arr };
}

/**
 * El mismo ajuste con x e y donde de verdad quedan (al mover o alejar, la foto no deja huecos), en un
 * marco de alto `proporcion` × el ancho: 1.25 es la tarjeta 4:5, 0.5 la foto de un lado en Inicio (#151).
 */
export function normalizar(ancho: number, alto: number, a: Ajuste, proporcion = 1.25): Ajuste {
	const giro = (((Math.round(a.giro / 90) * 90) % 360) + 360) % 360;
	const zoom = entre(a.zoom, 1, ZOOM_MAX);
	const c = colocar(ancho, alto, { ...a, giro, zoom }, 1, proporcion);
	return { x: (0.5 - c.izq) / c.dw, y: (proporcion / 2 - c.arr) / c.dh, zoom, giro };
}

/** Estilo del <img> (sin girar) dentro de un marco de W × H con overflow oculto. */
export function estiloVista(ancho: number, alto: number, a: Ajuste, W: number, H: number) {
	const c = colocar(ancho, alto, a, W, H);
	const w = ancho * c.escala;
	const h = alto * c.escala;
	return {
		width: `${w}px`,
		height: `${h}px`,
		left: `${c.izq + c.dw / 2 - w / 2}px`,
		top: `${c.arr + c.dh / 2 - h / 2}px`,
		transform: `rotate(${a.giro}deg)`
	};
}

/** Dibuja la foto encuadrada en un canvas de W × H. */
export function dibujar(
	ctx: CanvasRenderingContext2D,
	foto: CanvasImageSource & { width: number; height: number },
	a: Ajuste,
	W: number,
	H: number
) {
	const c = colocar(foto.width, foto.height, a, W, H);
	ctx.imageSmoothingQuality = 'high';
	ctx.translate(c.izq + c.dw / 2, c.arr + c.dh / 2);
	ctx.rotate((a.giro * Math.PI) / 180);
	ctx.drawImage(
		foto,
		(-foto.width * c.escala) / 2,
		(-foto.height * c.escala) / 2,
		foto.width * c.escala,
		foto.height * c.escala
	);
}

const CLAVE = /^fotos\/[0-9a-f]{16}\.webp$/;

/** Lee el encuadre que manda el formulario (JSON). null si no es válido. */
export function leerEncuadre(texto: string): Encuadre | null {
	let e: Record<string, unknown>;
	try {
		e = JSON.parse(texto);
	} catch {
		return null;
	}
	if (!e || typeof e !== 'object') return null;
	const { x, y, zoom, giro, original } = e;
	const n = (v: unknown, min: number, max: number) =>
		typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
	if (!n(x, 0, 1) || !n(y, 0, 1) || !n(zoom, 1, ZOOM_MAX)) return null;
	if (!GIROS.includes(giro as number)) return null;
	if (typeof original !== 'string' || !CLAVE.test(original)) return null;
	return { x: x as number, y: y as number, zoom: zoom as number, giro: giro as number, original };
}
