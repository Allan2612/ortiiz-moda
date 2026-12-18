// La bolsa vive en el navegador (RT-07): se guarda en localStorage y sobrevive a cerrar la página.
export type Linea = {
	ref: string;
	nombre: string;
	/** "" si la prenda no tiene tallas */
	talla: string;
	/** "" si no tiene colores o tiene uno solo */
	color: string;
	precio: number | null;
	/** Clave de la miniatura */
	foto: string | null;
	cantidad: number;
	/** Por encargo (#38): días de entrega, "3 a 5" */
	encargo?: string;
};

const CLAVE = 'ortiiz-bolsa';
export const MAXIMO = 20;

/** La misma prenda, talla y color suma cantidad; si no, es una línea nueva. Puro, para probarlo. */
export function sumar(lineas: Linea[], nueva: Omit<Linea, 'cantidad'>): Linea[] {
	const igual = (l: Linea) =>
		l.ref === nueva.ref && l.talla === nueva.talla && l.color === nueva.color;
	if (!lineas.some(igual)) return [...lineas, { ...nueva, cantidad: 1 }];
	return lineas.map((l) => (igual(l) ? { ...l, cantidad: Math.min(l.cantidad + 1, MAXIMO) } : l));
}

/** Lo guardado puede venir viejo o tocado a mano: solo pasan líneas con la forma correcta. */
export function leer(texto: string | null): Linea[] {
	try {
		const datos: unknown = JSON.parse(texto ?? '[]');
		if (!Array.isArray(datos)) return [];
		return datos.filter(
			(l): l is Linea =>
				typeof l?.ref === 'string' &&
				typeof l.nombre === 'string' &&
				typeof l.talla === 'string' &&
				typeof l.color === 'string' &&
				Number.isInteger(l.cantidad) &&
				l.cantidad > 0 &&
				(l.encargo === undefined || typeof l.encargo === 'string')
		);
	} catch {
		return [];
	}
}

/** Cómo está hoy cada prenda en la tienda, según el servidor (bolsa/estado). Falta = oculta o borrada. */
export type Estado = Record<
	string,
	{
		nombre: string;
		precio: number | null;
		foto: string | null;
		tallas: Record<string, number>;
		/** #38: apartada no se puede pedir; por encargo lleva los días */
		apartada: boolean;
		encargo: string | null;
		/** Para las promos por catálogo (#45) */
		catalogos: number[];
	}
>;

/** Lo que puede pasar con una línea al abrir la bolsa (D-042). */
export type Revision = {
	linea: Linea;
	problema: 'no-esta' | 'apartada' | 'agotada' | null;
	maximo: number;
};

/**
 * Pone al día nombre, precio, foto y días de encargo, y marca lo que ya no se puede pedir: prenda oculta,
 * borrada o apartada, o talla agotada. `maximo` es lo que queda de esa talla (o MAXIMO si no se cuenta). Puro, para probarlo.
 */
export function revisar(lineas: Linea[], estado: Estado): Revision[] {
	return lineas.map((l) => {
		const e = estado[l.ref];
		if (!e) return { linea: l, problema: 'no-esta', maximo: 0 };
		if (e.apartada) return { linea: l, problema: 'apartada', maximo: 0 };
		// Una talla que ya no está en la prenda cuenta como agotada
		const hay = l.talla ? (e.tallas[l.talla] ?? 0) : MAXIMO;
		const { encargo: _, ...resto } = l;
		const linea = {
			...resto,
			nombre: e.nombre,
			precio: e.precio,
			foto: e.foto,
			...(e.encargo ? { encargo: e.encargo } : {})
		};
		return { linea, problema: hay === 0 ? 'agotada' : null, maximo: Math.min(hay, MAXIMO) };
	});
}

// agregadaEn: cuándo se agregó algo por última vez, para que el contador salte (#146); fotoAgregada: la miniatura
// de esa prenda, para el aviso que sale de la bolsa (#168)
export const bolsa = $state({
	lineas: [] as Linea[],
	lista: false,
	agregadaEn: 0,
	fotoAgregada: null as string | null
});

/** Se llama una vez al abrir la página (en el layout), no al importar: así el HTML del servidor y el primer
 *  dibujo en el navegador coinciden. */
export function cargarBolsa() {
	bolsa.lineas = leer(localStorage.getItem(CLAVE));
	bolsa.lista = true;
	// Otra pestaña cambió la bolsa
	addEventListener('storage', (e) => {
		if (e.key === CLAVE) bolsa.lineas = leer(e.newValue);
	});
}

function guardar(lineas: Linea[]) {
	bolsa.lineas = lineas;
	try {
		localStorage.setItem(CLAVE, JSON.stringify(lineas));
	} catch {
		// Navegación privada sin espacio: la bolsa dura mientras la página esté abierta
	}
}

export function agregar(nueva: Omit<Linea, 'cantidad'>) {
	guardar(sumar(bolsa.lineas, nueva));
	bolsa.fotoAgregada = nueva.foto;
	bolsa.agregadaEn = Date.now();
}
export const quitar = (i: number) => guardar(bolsa.lineas.filter((_, j) => j !== i));
export const cambiarCantidad = (i: number, cantidad: number) =>
	guardar(
		bolsa.lineas.map((l, j) =>
			j === i ? { ...l, cantidad: Math.max(1, Math.min(cantidad, MAXIMO)) } : l
		)
	);
/** Al abrir la bolsa: guarda nombre, precio y foto al día */
export const actualizar = (lineas: Linea[]) => guardar(lineas);
export const vaciar = () => guardar([]);

export const prendasEnBolsa = () => bolsa.lineas.reduce((n, l) => n + l.cantidad, 0);
