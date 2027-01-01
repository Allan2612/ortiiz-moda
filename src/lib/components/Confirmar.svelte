<!-- Pregunta antes de algo que no se deshace (borrar, anular, salir sin guardar): ventana modal con
     aviso, el botón rojo con lo que pasa y Cancelar, que empieza enfocado por ser lo seguro. Escape o tocar
     fuera cancela.
     Dos usos: con `accion`, el botón rojo envía ese formulario y Cancelar es un enlace a `volver`; así
     funciona sin JavaScript (la página la muestra abierta con ?borrar o ?anular). Sin `accion`, responde a
     `onrespuesta` (confirmar() en #lib/confirmar.svelte.ts). Con `normal`, lo que se confirma no es peligroso
     (Confirmar pago): botón y aviso sin rojo. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Icono from './Icono.svelte';

	type Props = {
		titulo: string;
		texto: string;
		boton: string;
		cancelar?: string;
		accion?: string;
		campos?: Record<string, string | number>;
		volver?: string;
		normal?: boolean;
		onrespuesta?: (si: boolean) => void;
	};
	let {
		titulo,
		texto,
		boton,
		cancelar = 'Cancelar',
		accion,
		campos = {},
		volver = '',
		normal = false,
		onrespuesta
	}: Props = $props();

	const id = $props.id();
	let dialogo = $state<HTMLDialogElement>();
	let si = false;

	onMount(() => {
		// Sin JavaScript se ve abierta (atributo open); con JavaScript pasa a modal.
		// removeAttribute en vez de close(): close() dispararía onclose y la cerraría del todo
		dialogo?.removeAttribute('open');
		dialogo?.showModal();
	});

	function cerrada() {
		if (accion) void goto(volver, { replace: true, reset: false });
		else onrespuesta?.(si);
	}

	function responder(r: boolean) {
		si = r;
		dialogo?.close();
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={dialogo}
	open
	role="alertdialog"
	aria-labelledby="{id}-titulo"
	aria-describedby="{id}-texto"
	onclose={cerrada}
	onclick={(e) => {
		// Solo un toque fuera de la ventana cancela: el borde de adentro también es el <dialog>
		const r = dialogo!.getBoundingClientRect();
		const fuera =
			e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
		if (e.target === dialogo && fuera) responder(false);
	}}
>
	<span class="icono" class:normal aria-hidden="true">
		<Icono nombre={normal ? 'check' : 'aviso'} />
	</span>
	<h2 id="{id}-titulo" class="t3">{titulo}</h2>
	<p id="{id}-texto" class="small muted">{texto}</p>
	<div class="botones">
		{#if accion}
			<form method="POST" action={accion}>
				{#each Object.entries(campos) as [nombre, valor] (nombre)}
					<input type="hidden" name={nombre} value={valor} />
				{/each}
				<button class="btn" class:rojo={!normal}>{boton}</button>
			</form>
			<!-- svelte-ignore a11y_autofocus -->
			<a
				autofocus
				class="btn sec"
				href={volver}
				data-sveltekit-replacestate
				data-sveltekit-reset="false"
			>
				{cancelar}
			</a>
		{:else}
			<button type="button" class="btn" class:rojo={!normal} onclick={() => responder(true)}>
				{boton}
			</button>
			<!-- svelte-ignore a11y_autofocus -->
			<button type="button" class="btn sec" autofocus onclick={() => responder(false)}>
				{cancelar}
			</button>
		{/if}
	</div>
</dialog>

<style>
	/* Celular: hoja que sube desde abajo, al alcance del pulgar. Computadora: ventana al centro */
	dialog {
		inset: auto 0 0;
		width: 100%;
		max-width: 480px;
		margin: 0 auto;
		padding: 24px 16px calc(20px + env(safe-area-inset-bottom));
		border: 0;
		border-radius: 2px 2px 0 0;
		background: var(--surface);
		color: var(--ink);
		text-align: center;
	}
	dialog:not([open]) {
		display: none;
	}
	dialog:not(:modal) {
		position: fixed;
		z-index: 10;
		box-shadow: 0 0 0 100vmax var(--scrim);
	}
	dialog::backdrop {
		background: var(--scrim);
	}
	.icono {
		display: inline-grid;
		place-items: center;
		width: 48px;
		height: 48px;
		margin-bottom: 12px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--estado-agotado) 14%, transparent);
		color: var(--estado-agotado);
	}
	.icono.normal {
		background: var(--soft);
		color: var(--ink);
	}
	p {
		margin: 8px 0 20px;
	}
	.botones {
		display: grid;
		gap: 8px;
	}
	.botones form {
		display: grid;
	}
	.rojo {
		background: var(--estado-agotado);
		border-color: var(--estado-agotado);
		color: var(--base-surface);
	}
	@media (min-width: 640px) {
		dialog {
			inset: 0;
			margin: auto;
			max-width: 420px;
			height: fit-content;
			padding: 28px 24px 24px;
			border-radius: 2px;
		}
		/* Cancelar a la izquierda, el botón rojo a la derecha */
		.botones {
			grid-template-columns: 1fr 1fr;
		}
		.botones > :first-child {
			order: 2;
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		dialog[open] {
			animation: subir 0.18s ease-out;
		}
		@keyframes subir {
			from {
				transform: translateY(16px);
				opacity: 0;
			}
		}
	}
</style>
