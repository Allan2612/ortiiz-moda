import { describe, expect, it } from 'vitest';
import { confirmar, pregunta } from './confirmar.svelte.ts';

const borrar = { titulo: '¿Borrar?', texto: 'No se deshace.', boton: 'Borrar' };

describe('confirmar', () => {
	it('abre la pregunta y responde lo que se toca; al responder se cierra', async () => {
		const si = confirmar(borrar);
		expect(pregunta.actual).toMatchObject(borrar);
		pregunta.actual!.responder(true);
		expect(pregunta.actual).toBeNull();
		expect(await si).toBe(true);

		const no = confirmar(borrar);
		pregunta.actual!.responder(false);
		expect(await no).toBe(false);
	});

	it('una pregunta nueva cancela la abierta: nunca quedan dos ni una sin respuesta', async () => {
		const primera = confirmar(borrar);
		const segunda = confirmar({ ...borrar, titulo: '¿Salir?' });
		expect(await primera).toBe(false);
		expect(pregunta.actual?.titulo).toBe('¿Salir?');
		pregunta.actual!.responder(true);
		expect(await segunda).toBe(true);
		expect(pregunta.actual).toBeNull();
	});

	it('responder dos veces la misma no cierra la que vino después', async () => {
		void confirmar(borrar);
		const vieja = pregunta.actual!;
		vieja.responder(false);
		const nueva = confirmar(borrar);
		vieja.responder(true);
		expect(pregunta.actual).not.toBeNull();
		pregunta.actual!.responder(false);
		expect(await nueva).toBe(false);
	});
});
