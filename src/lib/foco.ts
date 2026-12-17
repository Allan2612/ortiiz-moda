// Punto de interés de una portada (#134): qué parte de la foto tiene que verse cuando se recorta a 4:5, 4:3
// o ancha. Va de 0 a 1 desde la esquina de arriba a la izquierda. Sin punto, el recorte va al centro.
export type Foco = { x: number; y: number };

const fraccion = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;

/** Para `object-position`: el punto de la foto queda en el mismo lugar del marco */
export const posicion = (f: Foco | null | undefined) =>
	f ? `${+(f.x * 100).toFixed(1)}% ${+(f.y * 100).toFixed(1)}%` : undefined;

/** "x,y" del formulario; vacío o inválido es sin punto */
export function leerFoco(texto: string): Foco | null {
	const m = /^(\d(?:\.\d+)?),(\d(?:\.\d+)?)$/.exec(texto.trim());
	if (!m) return null;
	const [x, y] = [Number(m[1]), Number(m[2])];
	if (x > 1 || y > 1) return null;
	return { x: fraccion(x), y: fraccion(y) };
}

export const textoFoco = (f: Foco | null) => (f ? `${f.x},${f.y}` : '');

/** Mueve el punto (con las flechas) sin salirse de la foto */
export const moverFoco = (f: Foco, dx: number, dy: number): Foco => ({
	x: fraccion(f.x + dx),
	y: fraccion(f.y + dy)
});
