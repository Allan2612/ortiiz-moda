/** Precio en colones con punto de miles: 3500 → "₡3.500". */
export function precio(colones: number): string {
	if (!Number.isInteger(colones) || colones < 0) {
		throw new RangeError(`Precio inválido: ${colones}`);
	}
	return '₡' + String(colones).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
