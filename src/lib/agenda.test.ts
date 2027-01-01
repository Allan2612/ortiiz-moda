import { describe, expect, it } from 'vitest';
import { ahoraCR, diaValido, digitosDe, hora, momento, semanasDelMes, sumarMeses } from './agenda';

describe('agenda: fechas y horas', () => {
	it('la hora de Costa Rica y en formato de 12 horas', () => {
		expect(ahoraCR(new Date('2027-01-04T05:30:00Z'))).toBe('2027-01-03 23:30');
		expect(hora('09:00')).toBe('9:00 a. m.');
		expect(hora('12:30')).toBe('12:30 p. m.');
		expect(hora('00:15')).toBe('12:15 a. m.');
		// SQLite guarda en UTC: las 4:00 del 5 son las 10 p. m. del 4 en Costa Rica
		expect(momento('2027-01-05 04:00:00')).toMatch(/^4 .+, 10:00 p\. m\.$/);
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
