import { describe, expect, it } from 'vitest';
import { precio } from './precio';

describe('precio', () => {
	it('usa punto de miles', () => {
		expect(precio(0)).toBe('₡0');
		expect(precio(900)).toBe('₡900');
		expect(precio(3500)).toBe('₡3.500');
		expect(precio(186500)).toBe('₡186.500');
		expect(precio(1250000)).toBe('₡1.250.000');
	});

	it('rechaza decimales y negativos', () => {
		expect(() => precio(3500.5)).toThrow(RangeError);
		expect(() => precio(-1)).toThrow(RangeError);
	});
});
