<!-- Tatuajes (#228, D-094): la galería de la tienda, solo fotos. Se suben, encuadran, ordenan, ocultan y
     quitan como las fotos de una prenda (Fotos.svelte con `galeria`), y todo se guarda con un botón. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { avisarSinGuardar } from '#lib/sinGuardar.svelte.ts';
	import Fotos from '../productos/[numero]/Fotos.svelte';
	import PestanasTatuajes from '../PestanasTatuajes.svelte';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	let formulario = $state<HTMLFormElement>();
	avisarSinGuardar(() => formulario);

	let pendientes = $state(0);
	let enviando = $state(false);
	let espera = $state('');
	// "Se guardó" se va a los 4 s: si después cambia algo, no parece que eso también quedó guardado
	let guardado = $state(false);
	$effect(() => {
		if (!form?.guardado) return;
		guardado = true;
		const t = setTimeout(() => (guardado = false), 4000);
		return () => clearTimeout(t);
	});
	const aviso = $derived(guardado ? 'Se guardó la galería.' : espera);
</script>

<svelte:head>
	<title>Tatuajes · Panel</title>
</svelte:head>

<main class="lado-base">
	<PestanasTatuajes />
	<header class="cabeza">
		<h1 class="t1">Tatuajes</h1>
		<p class="small muted">Fotos de la galería de tatuajes de la tienda.</p>
	</header>

	<p class="aviso small" role="status">{aviso}</p>

	<form
		bind:this={formulario}
		method="POST"
		novalidate
		use:enhance={({ cancel }) => {
			if (pendientes) {
				espera = 'Espere a que terminen de subir las fotos.';
				cancel();
				return;
			}
			espera = '';
			enviando = true;
			return async ({ update }) => {
				await update({ reset: false });
				enviando = false;
				await tick();
			};
		}}
	>
		<Fotos
			{panel}
			inicial={data.fotos}
			encuadres={data.encuadres}
			ocultas={data.ocultas}
			max={Infinity}
			galeria
			error={form?.errores?.fotos}
			bind:pendientes
		/>
		<div class="guardar">
			<button class="btn" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar cambios'}</button>
		</div>
	</form>
</main>

<style>
	main {
		padding-bottom: calc(80px + env(safe-area-inset-bottom));
	}
	.cabeza {
		display: grid;
		gap: 4px;
		padding: 16px 16px 0;
	}
	.aviso:not(:empty) {
		margin: 8px 16px 0;
	}
	.guardar {
		padding: 16px;
	}
	.guardar .btn {
		width: 100%;
	}
	@media (min-width: 640px) {
		.guardar .btn {
			width: auto;
		}
	}
</style>
