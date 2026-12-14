// Ordenar una lista arrastrando con el dedo o el mouse (RA-07, RA-08). Sin librerías: Pointer Events.
// La lista se reordena mientras se arrastra (mover) y se guarda una sola vez al soltar.

/**
 * Llamar desde onpointerdown del asa (el ⠿). `lista` es el elemento cuyos hijos son las filas.
 * shortcut: no desplaza la página sola al llegar al borde; sobra con listas de una pantalla, agregarlo si crecen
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
	const alMover = (ev: PointerEvent) => {
		const filas = [...lista.children] as HTMLElement[];
		const j = filas.findIndex((f) => {
			const r = f.getBoundingClientRect();
			return ev.clientY >= r.top && ev.clientY < r.bottom;
		});
		if (j >= 0 && j !== i) {
			mover(i, j);
			i = j;
			movio = true;
		}
	};
	// Al soltar también cuenta dónde quedó el dedo: puede no haber un pointermove ahí
	const fin = (ev: PointerEvent) => {
		alMover(ev);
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
