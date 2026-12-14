// Ordenar una lista arrastrando con el dedo o el mouse (RA-07, RA-08). Sin librerías: Pointer Events.
// La lista se reordena mientras se arrastra (mover) y se guarda una sola vez al soltar.

/**
 * Llamar desde onpointerdown del asa (el ⠿). `lista` es el elemento cuyos hijos son las filas.
 * Cerca del borde de arriba o de abajo la página se desplaza sola, para listas largas (un catálogo con 60 prendas).
 */
export function arrastrar(
	e: PointerEvent,
	lista: HTMLElement,
	desde: number,
	mover: (de: number, a: number) => void,
	soltar: () => void
) {
	const asa = e.currentTarget as HTMLElement;
	try {
		asa.setPointerCapture(e.pointerId);
	} catch {
		// Sin puntero activo (eventos sintéticos): se sigue sin captura
	}
	e.preventDefault();
	let i = desde;
	let movio = false;
	let y = e.clientY;
	let arrastrando = true;
	const buscar = () => {
		const filas = [...lista.children] as HTMLElement[];
		const j = filas.findIndex((f) => {
			const r = f.getBoundingClientRect();
			return y >= r.top && y < r.bottom;
		});
		if (j >= 0 && j !== i) {
			mover(i, j);
			i = j;
			movio = true;
		}
	};
	const alMover = (ev: PointerEvent) => {
		y = ev.clientY;
		buscar();
	};
	// Abajo el margen es mayor: ahí están las barras fijas del panel
	const desplazar = () => {
		if (!arrastrando) return;
		const v = y < 80 ? -12 : y > innerHeight - 140 ? 12 : 0;
		if (v) {
			scrollBy(0, v);
			buscar();
		}
		requestAnimationFrame(desplazar);
	};
	requestAnimationFrame(desplazar);
	// Al soltar también cuenta dónde quedó el dedo: puede no haber un pointermove ahí
	const fin = (ev: PointerEvent) => {
		alMover(ev);
		arrastrando = false;
		asa.removeEventListener('pointermove', alMover);
		asa.removeEventListener('pointerup', fin);
		asa.removeEventListener('pointercancel', fin);
		if (movio) soltar();
	};
	asa.addEventListener('pointermove', alMover);
	asa.addEventListener('pointerup', fin);
	asa.addEventListener('pointercancel', fin);
}

/** Mueve un elemento de la posición `de` a la `a`, en el mismo arreglo. */
export function moverEn<T>(lista: T[], de: number, a: number) {
	lista.splice(a, 0, ...lista.splice(de, 1));
}
