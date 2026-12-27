<!-- Cambiar la contraseña del panel (RA-09). Pide la actual; al cambiarla se cierran las sesiones
     abiertas en otros aparatos y esta sigue abierta. -->
<script lang="ts">
	import { avisarSinGuardar } from '#lib/sinGuardar.svelte.ts';
	import ResumenErrores from '#lib/components/ResumenErrores.svelte';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import Icono from '#lib/components/Icono.svelte';

	let { form } = $props();

	// Aviso al salir sin guardar (#222)
	let formulario = $state<HTMLFormElement>();
	avisarSinGuardar(() => formulario);

	const volver = $derived(`/${page.params.panel}/ajustes`);
	const e = $derived(form?.errores ?? {});
	let enviando = $state(false);

	const CAMPOS = [
		{
			id: 'actual',
			nombre: 'Contraseña actual',
			autocomplete: 'current-password',
			ejemplo: 'La que usa ahora'
		},
		{
			id: 'nueva',
			nombre: 'Contraseña nueva',
			autocomplete: 'new-password',
			ejemplo: 'Una frase fácil de recordar'
		},
		{
			id: 'repetir',
			nombre: 'Repita la nueva',
			autocomplete: 'new-password',
			ejemplo: 'La misma, otra vez'
		}
	] as const;
</script>

<svelte:head>
	<title>Cambiar contraseña · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href={volver} aria-label="Volver a ajustes sin cambiar">
			<Icono nombre="cerrar" />
		</a>
		<h1 class="fuerte">Cambiar contraseña</h1>
	</header>

	<form
		bind:this={formulario}
		method="POST"
		novalidate
		use:enhance={({ formElement }) => {
			enviando = true;
			return async ({ update }) => {
				// Las contraseñas no se quedan escritas después de un error (update() solo limpia si sale bien)
				formElement.reset();
				await update();
				enviando = false;
				await tick();
				document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			};
		}}
	>
		<ResumenErrores errores={form?.errores} />
		<section class="grupo ultimo">
			{#if form?.minutos}
				<p class="error" role="alert">
					Demasiados intentos. Espere {form.minutos}
					{form.minutos === 1 ? 'minuto' : 'minutos'} y vuelva a probar.
				</p>
			{/if}
			{#each CAMPOS as c (c.id)}
				<div class="campo">
					<label for={c.id}>{c.nombre}</label>
					<input
						id={c.id}
						name={c.id}
						placeholder={c.ejemplo}
						type="password"
						class="entrada"
						autocomplete={c.autocomplete}
						aria-invalid={!!e[c.id]}
						aria-describedby={[
							e[c.id] ? `${c.id}-error` : '',
							c.id === 'nueva' ? 'nueva-ayuda' : ''
						]
							.filter(Boolean)
							.join(' ') || undefined}
					/>
					{#if c.id === 'nueva'}
						<p id="nueva-ayuda" class="small muted">
							Al menos 10 caracteres. Una frase fácil de recordar sirve.
						</p>
					{/if}
					{#if e[c.id]}<p id="{c.id}-error" class="error">{e[c.id]}</p>{/if}
				</div>
			{/each}
			<p class="small muted">
				Se cerrará la sesión en los otros aparatos donde esté abierto el panel.
			</p>
		</section>

		<BarraInferior panel>
			<button class="btn" disabled={enviando}>
				{enviando ? 'Cambiando…' : 'Cambiar contraseña'}
			</button>
		</BarraInferior>
	</form>
</main>

<style>
	.cabeza {
		display: flex;
		align-items: center;
		gap: 4px;
		height: 52px;
		padding: 0 8px;
		border-bottom: 1px solid var(--line);
	}
	.cabeza h1 {
		font-size: 16px;
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.btn {
		width: 100%;
	}
</style>
