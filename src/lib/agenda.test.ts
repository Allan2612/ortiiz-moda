import { describe, expect, it } from 'vitest';
import { ahoraCR, diaValido, digitosDe, hora, seLibera, semanasDelMes, sumarMeses } from './agenda';

describe('agenda: fechas y horas', () => {
	it('la hora de Costa Rica y en formato de 12 horas', () => {
		expect(ahoraCR(new Date('2027-01-04T05:30:00Z'))).toBe('2027-01-03 23:30');
		expect(hora('09:00')).toBe('9:00 a. m.');
		expect(hora('12:30')).toBe('12:30 p. m.');
		expect(hora('00:15')).toBe('12:15 a. m.');
		// Pedida a las 2:05 p. m. de Costa Rica: se libera a las 5:05 p. m.
		expect(seLibera('2027-01-04 20:05:00')).toBe('2027-01-04 17:05');
	});

	it('las semanas del mes van de lunes a domingo', () => {
		const enero = semanasDelMes('2027-01'); // el 1 es viernes
		expect(enero[0]).toEqual([null, null, null, null, '2027-01-01', '2027-01-02', '2027-01-03']);
		expect(enero.flat().filter(Boolean)).toHaveLength(31);
		expect(enero.every((s) => s.length === 7)).toBe(true);
		expect(sumarMeses('2027-01', -1)).toBe('2026-12');
		expect(sumarMeses('2027-12', 1)).toBe('2028-01');
	});

	it('días que existen y referencias escritas de cualquier forma', () => {
		expect(diaValido('2027-02-28')).toBe('2027-02-28');
		expect(diaValido('2027-02-31')).toBeNull();
		expect(diaValido('mañana')).toBeNull();
		expect(digitosDe('c-4827')).toBe('4827');
	});
});
