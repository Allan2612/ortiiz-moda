// "La bolsa se traga la foto" (#168): al agregar, una copia de la foto viaja en arco hasta el ícono de la
// bolsa ([data-bolsa]), se encoge, se estira hacia él y se desvanece como absorbida; la bolsa traga justo
// cuando llega. Solo adorno: la prenda ya está en la bolsa antes de que empiece, y con movimiento reducido
// no corre.
//
// Para que sea fluido solo se animan translate, scale y opacity (los mueve la tarjeta de video, sin
// repintar). El arco sale de mover el eje X y el Y por separado, cada uno con su curva: la caja exterior va
// a lo ancho acelerando y la foto de adentro sube frenando, así primero sube y después entra de lado.

export const DURACION = 720;
const ACELERA = 'cubic-bezier(0.55, 0, 0.85, 0.35)';
const FRENA = 'cubic-bezier(0.15, 0.7, 0.35, 1)';

export function absorber(foto: Element | null | undefined) {
	const bolsa = document.querySelector<HTMLElement>('[data-bolsa]');
	if (!foto || !bolsa || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	let a = foto.getBoundingClientRect();
	const b = bolsa.getBoundingClientRect();
	if (!a.width) return;
	// Si la foto ya quedó arriba al bajar la página, sale de una foto chica en medio de la pantalla
	if (a.bottom < 80) a = new DOMRect(innerWidth / 2 - 60, innerHeight * 0.45 - 75, 120, 150);

	// Solo la imagen (no el link con sus marcas); sin foto, el cuadro de "Foto pendiente"
	const img = foto.querySelector('img');
	const pieza = img ? new Image() : (foto.cloneNode(true) as HTMLElement);
	if (pieza instanceof HTMLImageElement && img) {
		pieza.src = img.currentSrc || img.src;
		pieza.alt = '';
	}
	const caja = document.createElement('div');
	caja.setAttribute('aria-hidden', 'true');
	Object.assign(caja.style, {
		position: 'fixed',
		left: `${a.left}px`,
		top: `${a.top}px`,
		width: `${a.width}px`,
		height: `${a.height}px`,
		zIndex: '60',
		pointerEvents: 'none',
		willChange: 'translate'
	});
	Object.assign(pieza.style, {
		display: 'block',
		width: '100%',
		height: '100%',
		margin: '0',
		objectFit: 'cover',
		borderRadius: '4px',
		willChange: 'translate, scale, opacity'
	});
	caja.append(pieza);
	document.body.append(caja);

	// De centro a centro
	const dx = b.left + b.width / 2 - (a.left + a.width / 2);
	const dy = b.top + b.height / 2 - (a.top + a.height / 2);
	const fin = 12 / a.width; // al llegar mide unos 12 px
	const comun = { duration: DURACION, fill: 'forwards' } as const;

	caja.animate({ translate: ['0 0', `${dx}px 0`] }, { ...comun, easing: ACELERA });
	pieza.animate({ translate: ['0 0', `0 ${dy}px`] }, { ...comun, easing: FRENA });
	// Se achica rápido al despegar; al final se estira hacia la bolsa, como absorbida
	pieza.animate(
		[
			{ scale: '1', easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
			{ scale: `${fin * 4}`, offset: 0.78 },
			{ scale: `${fin * 0.6} ${fin * 1.8}` }
		],
		comun
	);
	const viaje = pieza.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], comun);

	// La bolsa traga un poco antes de que la foto termine de desaparecer
	bolsa.animate(
		[
			{ scale: '1' },
			{ scale: '1.25', offset: 0.35 },
			{ scale: '0.92', offset: 0.7 },
			{ scale: '1' }
		],
		{ duration: 420, delay: DURACION - 90, easing: 'ease-out' }
	);
	viaje.finished.then(
		() => caja.remove(),
		() => caja.remove()
	);
}
