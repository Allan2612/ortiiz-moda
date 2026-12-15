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
};

const CLAVE = 'ortiiz-bolsa';
const MAXIMO = 20;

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
				l.cantidad > 0
		);
	} catch {
		return [];
	}
}

export const bolsa = $state({ lineas: [] as Linea[] });

/** Se llama una vez al abrir la página (en el layout), no al importar: así el HTML del servidor y el primer
 *  dibujo en el navegador coinciden. */
export function cargarBolsa() {
	bolsa.lineas = leer(localStorage.getItem(CLAVE));
	// Otra pestaña cambió la bolsa
	addEventListener('storage', (e) => {
		if (e.key === CLAVE) bolsa.lineas = leer(e.newValue);
	});
}

export function agregar(nueva: Omit<Linea, 'cantidad'>) {
	bolsa.lineas = sumar(bolsa.lineas, nueva);
	try {
		localStorage.setItem(CLAVE, JSON.stringify(bolsa.lineas));
	} catch {
		// Navegación privada sin espacio: la bolsa dura mientras la página esté abierta
	}
}

export const prendasEnBolsa = () => bolsa.lineas.reduce((n, l) => n + l.cantidad, 0);
