// Aviso al salir de un formulario del panel con cambios sin guardar (#222). Se llama en el <script> de la
// página con el formulario que se cuida.
import { afterNavigate, beforeNavigate } from '$app/navigation';
import { page } from '$app/state';
import { tick, untrack } from 'svelte';

export const AVISO_SIN_GUARDAR = 'Tiene cambios sin guardar. ¿Salir sin guardar?';

/** Lo que el formulario mandaría, para comparar con cómo estaba al abrir. */
export const estadoDe = (f: HTMLFormElement) =>
	JSON.stringify(
		[...new FormData(f)].map(([k, v]) => [k, typeof v === 'string' ? v : `${v.name}:${v.size}`])
	);

/**
 * Pregunta antes de irse con un enlace, con Atrás o al cerrar la pestaña si el formulario cambió.
 * Guardar no pregunta: el panel guarda con enhance y vuelve con goto, que no se cuida. Lo guardado pasa a
 * ser el punto de partida: después de cada navegación y cuando este formulario guarda sin errores.
 */
export function avisarSinGuardar(formulario: () => HTMLFormElement | undefined) {
	let inicial: string | null = null;
	let envio = false;

	const tomar = async () => {
		await tick();
		const f = formulario();
		inicial = f ? estadoDe(f) : null;
	};

	afterNavigate(tomar);

	$effect(() => {
		const f = formulario();
		const alEnviar = () => (envio = true);
		f?.addEventListener('submit', alEnviar);
		return () => f?.removeEventListener('submit', alEnviar);
	});

	// La respuesta de este formulario: sin errores, lo de ahora ya está guardado
	$effect(() => {
		const r = page.form as { errores?: unknown } | null;
		untrack(() => {
			if (!envio) return;
			envio = false;
			if (!r?.errores) void tomar();
		});
	});

	beforeNavigate(({ type, willUnload, cancel }) => {
		if (type !== 'link' && type !== 'popstate' && type !== 'leave') return;
		const f = formulario();
		if (!f || inicial === null || estadoDe(f) === inicial) return;
		// Al cerrar o recargar, cancelar hace que pregunte el navegador
		if (willUnload) cancel();
		else if (!confirm(AVISO_SIN_GUARDAR)) cancel();
	});
}
