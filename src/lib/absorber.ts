// "La bolsa se traga la foto" (#168): al agregar, una copia de la foto viaja en curva hasta el ícono de la
// bolsa ([data-bolsa]), se encoge, se estira hacia él y se desvanece como absorbida; la bolsa traga con un
// salto. Solo adorno: la prenda ya está en la bolsa antes de que empiece, y con movimiento reducido no corre.

const DURACION = 900;

/** Punto de una curva cuadrática de (0,0) a (x2,y2) con control en (x1,y1). */
const curva = (t: number, x1: number, y1: number, x2: number, y2: number) => [
	2 * (1 - t) * t * x1 + t * t * x2,
	2 * (1 - t) * t * y1 + t * t * y2
];

export function absorber(foto: Element | null | undefined) {
	const bolsa = document.querySelector<HTMLElement>('[data-bolsa]');
	if (!foto || !bolsa || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	let a = foto.getBoundingClientRect();
	const b = bolsa.getBoundingClientRect();
	if (!a.width) return;
	// Si la foto ya quedó arriba al bajar la página, sale de una foto chica en medio de la pantalla
	if (a.bottom < 80) a = new DOMRect(innerWidth / 2 - 60, innerHeight * 0.45 - 75, 120, 150);

	const copia = foto.cloneNode(true) as HTMLElement;
	copia.removeAttribute('href');
	copia.setAttribute('aria-hidden', 'true');
	copia.inert = true;
	Object.assign(copia.style, {
		position: 'fixed',
		left: `${a.left}px`,
		top: `${a.top}px`,
		width: `${a.width}px`,
		height: `${a.height}px`,
		margin: '0',
		zIndex: '60',
		overflow: 'hidden',
		pointerEvents: 'none',
		transformOrigin: 'center'
	});
	document.body.append(copia);

	// De centro a centro; el control queda arriba del camino: primero sube, después cae dentro de la bolsa
	const dx = b.left + b.width / 2 - (a.left + a.width / 2);
	const dy = b.top + b.height / 2 - (a.top + a.height / 2);
	const cx = dx * 0.25;
	const cy = Math.min(dy, 0) - 90;
	const punto = 10 / a.width; // al final mide unos 10 px
	const pasos: [number, number, number, number, number][] = [
		// t, escala, estiramiento (alto/ancho), opacidad, desenfoque
		[0, 1, 1, 1, 0],
		[0.18, 0.5, 1, 1, 0],
		[0.45, 0.32, 1, 1, 0],
		[0.7, 0.16, 1.15, 1, 0],
		[0.86, punto * 3, 1.5, 0.9, 1],
		[1, punto, 2, 0, 3]
	];
	const cuadros = pasos.map(([t, s, alto, opacidad, blur]) => {
		const [x, y] = curva(t, cx, cy, dx, dy);
		return {
			offset: t,
			transform: `translate(${x}px, ${y}px) scale(${s}, ${s * alto})`,
			borderRadius: t < 0.6 ? '2px' : '50%',
			opacity: opacidad,
			filter: `blur(${blur}px)`
		};
	});
	copia
		.animate(cuadros, { duration: DURACION, easing: 'cubic-bezier(0.45, 0, 0.75, 0.3)' })
		.finished.then(() => {
			copia.remove();
			// La bolsa traga: se infla, se aprieta y vuelve
			bolsa.animate(
				[
					{ transform: 'scale(1)' },
					{ transform: 'scale(1.3)', offset: 0.35 },
					{ transform: 'scale(0.9)', offset: 0.7 },
					{ transform: 'scale(1)' }
				],
				{ duration: 420, easing: 'ease-out' }
			);
		})
		.catch(() => copia.remove());
}
