<!-- La bolsa como panel lateral (#168): la misma página de la bolsa dentro de un <dialog> modal que se desliza
     desde la derecha. Se cierra con la ×, tocando afuera, con Esc o con Atrás: todos vuelven en el historial,
     así la URL deja de ser /bolsa. -->
<script lang="ts">
	import Icono from '#lib/components/Icono.svelte';
	import { fly } from 'svelte/transition';
	import Bolsa from './bolsa/+page.svelte';
	import type { PageData } from './bolsa/$types';

	let { data }: { data: PageData } = $props();
	let panel = $state<HTMLDialogElement>();
	$effect(() => panel?.showModal());

	const cerrar = () => history.back();
	const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
	const deslizar = (n: Element) =>
		fly(n, { x: 420, opacity: 1, duration: quieto() ? 0 : 320, easing: (t) => 1 - (1 - t) ** 4 });
</script>

<dialog
	class="panel-bolsa"
	bind:this={panel}
	aria-label="Tu bolsa"
	transition:deslizar
	oncancel={(e) => {
		e.preventDefault();
		cerrar();
	}}
	onclick={(e) => e.target === e.currentTarget && cerrar()}
>
	<button type="button" class="cerrar icono" aria-label="Cerrar la bolsa" onclick={cerrar}>
		<Icono nombre="cerrar" />
	</button>
	<Bolsa {data} enPanel />
</dialog>

<style>
	.panel-bolsa {
		width: min(440px, 100vw);
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0 0 0 auto;
		padding: 0;
		border: 0;
		background: var(--bg);
		color: var(--ink);
		overflow-y: auto;
		overscroll-behavior: contain;
		box-shadow: -16px 0 32px -16px var(--scrim);
	}
	.panel-bolsa::backdrop {
		background: var(--scrim);
		animation: entrar var(--medio) ease-out;
	}
	.cerrar {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		position: sticky;
		top: 0;
		z-index: 2;
		margin: calc(4px + env(safe-area-inset-top)) 4px -48px auto;
	}
</style>
