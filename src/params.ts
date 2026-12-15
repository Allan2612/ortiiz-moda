// Parámetros de ruta (SvelteKit 3: un esquema por nombre). `[lado=lado]` solo acepta mujer u hombre,
// así no choca con `[panel]` ni con /todo o /bolsa.
import type { ParamMatcher } from '@sveltejs/kit/params';
import type { Lado } from '#lib/referencia.ts';

const LADOS: readonly string[] = ['mujer', 'hombre'] satisfies Lado[];

const lado: ParamMatcher<Lado> = {
	'~standard': {
		version: 1,
		vendor: 'ortiiz',
		validate: (valor) =>
			typeof valor === 'string' && LADOS.includes(valor)
				? { value: valor as Lado }
				: { issues: [{ message: 'Lado inválido' }] }
	}
};

export const params = { lado };
