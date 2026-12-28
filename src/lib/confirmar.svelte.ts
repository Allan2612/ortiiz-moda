// Preguntas antes de borrar o salir sin guardar: una sola ventana (Confirmar.svelte) puesta en el layout
// del panel. confirmar() la abre y espera la respuesta.

export type Pregunta = {
	titulo: string;
	texto: string;
	/** El botón rojo: lo que pasa si sigue, como "Eliminar" o "Salir sin guardar" */
	boton: string;
	cancelar?: string;
};

// raw: con $state el objeto guardado sería un proxy y `actual === esta` nunca daría true en el navegador,
// así que la pregunta respondida no se quitaba
let actual = $state.raw<(Pregunta & { responder: (si: boolean) => void }) | null>(null);

/** La pregunta abierta, para el layout */
export const pregunta = {
	get actual() {
		return actual;
	}
};

/** Abre la pregunta; responde true si toca el botón rojo y false si cancela o cierra. */
export function confirmar(p: Pregunta): Promise<boolean> {
	actual?.responder(false);
	return new Promise((resolver) => {
		const esta = {
			...p,
			responder: (si: boolean) => {
				if (actual === esta) actual = null;
				resolver(si);
			}
		};
		actual = esta;
	});
}

/** Cerrar sesión: en el menú lateral y en Ajustes */
export const CERRAR_SESION: Pregunta = {
	titulo: '¿Cerrar sesión?',
	texto: 'Para volver al panel tendrá que escribir la contraseña.',
	boton: 'Cerrar sesión'
};

/** Para un botón que envía un formulario: pregunta antes y, si sigue, lo envía con ese botón. */
export function preguntarAntes(boton: HTMLButtonElement, p: Pregunta) {
	let pedir = p;
	const alTocar = async (e: MouseEvent) => {
		e.preventDefault();
		if (await confirmar(pedir)) boton.form?.requestSubmit(boton);
	};
	boton.addEventListener('click', alTocar);
	return {
		update: (nueva: Pregunta) => (pedir = nueva),
		destroy: () => boton.removeEventListener('click', alTocar)
	};
}
