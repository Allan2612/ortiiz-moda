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
	e.preventDefault();
	let i = desde;
	let movio = false;
	let x = e.clientX;
	let y = e.clientY;
	let arrastrando = true;
	const buscar = () => {
		const filas = [...lista.children] as HTMLElement[];
		const j = filaEn(
			filas.map((f) => f.getBoundingClientRect()),
			x,
			y
		);
		if (j >= 0 && j !== i) {
			mover(i, j);
			i = j;
			movio = true;
		}
	};
	const alMover = (ev: PointerEvent) => {
		if (ev.pointerId !== e.pointerId) return;
		x = ev.clientX;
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
		if (ev.pointerId !== e.pointerId) return;
		alMover(ev);
		arrastrando = false;
		window.removeEventListener('pointermove', alMover);
		window.removeEventListener('pointerup', fin);
		window.removeEventListener('pointercancel', fin);
		if (movio) soltar();
	};
	// En la ventana y no en el asa: al reordenar, el asa cambia de lugar en el DOM, pierde la captura del puntero
	// y con ella los movimientos y el soltar (no se guardaba)
	window.addEventListener('pointermove', alMover);
	window.addEventListener('pointerup', fin);
	window.addEventListener('pointercancel', fin);
}

/**
 * La fila bajo el dedo. En una lista basta la altura (el dedo puede salirse a los lados); en tarjetas, con
 * varias a la misma altura, también cuenta el ancho.
 */
export function filaEn(
	filas: { left: number; right: number; top: number; bottom: number }[],
	x: number,
	y: number
) {
	const aLaAltura = filas.filter((r) => y >= r.top && y < r.bottom);
	return filas.indexOf(
		aLaAltura.length > 1 ? aLaAltura.find((r) => x >= r.left && x < r.right)! : aLaAltura[0]
	);
}

/** Mueve un elemento de la posición `de` a la `a`, en el mismo arreglo. */
export function moverEn<T>(lista: T[], de: number, a: number) {
	lista.splice(a, 0, ...lista.splice(de, 1));
}
