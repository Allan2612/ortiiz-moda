/** Tamaño para la dueña, en MB o GB de 10⁹ (como los cobra Cloudflare): 1_250_000_000 → "1,3 GB" (con espacio duro, para que no se separe). */
export function tamano(bytes: number): string {
	if (bytes > 0 && bytes < 500_000) return 'menos de 1\u00a0MB';
	if (bytes < 1e9) return `${Math.round(bytes / 1e6)}\u00a0MB`;
	return `${(Math.round(bytes / 1e8) / 10).toString().replace('.', ',')}\u00a0GB`;
}
