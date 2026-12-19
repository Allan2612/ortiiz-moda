import { expect, test } from 'vitest';
import { filaEn } from './ordenar.ts';

const caja = (left: number, top: number) => ({
	left,
	top,
	right: left + 100,
	bottom: top + 50
});

test('en una lista cuenta solo la altura: el puntero puede salirse a los lados', () => {
	const lista = [caja(0, 0), caja(0, 50), caja(0, 100)];
	expect(filaEn(lista, 900, 60)).toBe(1);
	expect(filaEn(lista, 10, 400)).toBe(-1);
});

test('en tarjetas también cuenta el ancho; entre dos tarjetas no hay ninguna', () => {
	const tarjetas = [caja(0, 0), caja(120, 0), caja(0, 70), caja(120, 70)];
	expect(filaEn(tarjetas, 130, 80)).toBe(3);
	expect(filaEn(tarjetas, 110, 80)).toBe(-1);
});
