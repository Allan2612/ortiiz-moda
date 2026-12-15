import { describe, expect, it } from 'vitest';
import { dias, diaCR, diaDeFecha, fechaCorta, sumarDias, textoEstado, vencido } from './estado';

describe('estado de la prenda', () => {
	it('fechas de Costa Rica: hoy, sumar días y la forma corta', () => {
		// 23:30 del 14 en Costa Rica ya es 15 en UTC
		expect(diaCR(new Date('2026-12-15T05:30:00Z'))).toBe('2026-12-14');
		expect(sumarDias('2026-12-14', 15)).toBe('2026-12-29');
		expect(sumarDias('2026-12-20', 15)).toBe('2027-01-04');
		expect(fechaCorta('2026-12-29')).toBe('29 dic');
		expect(fechaCorta('2027-01-04')).toBe('4 ene');
	});

	it('un apartado vence el día después de su fecha, no antes', () => {
		expect(vencido('2026-12-14', '2026-12-14')).toBe(false);
		expect(vencido('2026-12-13', '2026-12-14')).toBe(true);
		expect(vencido(null, '2026-12-14')).toBe(false);
	});

	it('lo que ve la clienta', () => {
		expect(textoEstado({ estado: 'apartado', encargoDias: null })).toBe('Apartada');
		expect(textoEstado({ estado: 'encargo', encargoDias: '3 a 5' })).toBe(
			'Por encargo · 3 a 5 días'
		);
		expect(textoEstado({ estado: 'encargo', encargoDias: null })).toBe('Por encargo');
		expect(textoEstado({ estado: 'disponible', encargoDias: null })).toBe('');
		expect(dias('1')).toBe('1 día');
	});
});

describe('diaDeFecha', () => {
	it('pasa la hora UTC de SQLite al día de Costa Rica (UTC−6)', () => {
		expect(diaDeFecha('2026-12-15 03:10:00')).toBe('2026-12-14');
		expect(diaDeFecha('2026-12-15 06:00:00')).toBe('2026-12-15');
	});
});
