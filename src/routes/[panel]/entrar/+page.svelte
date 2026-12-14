<script lang="ts">
	let { form } = $props();

	const mensaje = $derived(
		form?.motivo === 'bloqueado'
			? `Demasiados intentos. Hay que esperar ${form.minutos} ${form.minutos === 1 ? 'minuto' : 'minutos'} para volver a probar.`
			: form?.motivo === 'incorrecta'
				? 'Contraseña incorrecta. Después de 5 intentos hay que esperar 15 minutos.'
				: form?.motivo === 'sin-contrasena'
					? 'El panel todavía no tiene contraseña: falta configurar ADMIN_PASSWORD.'
					: ''
	);
</script>

<svelte:head>
	<title>Entrar · Ortiiz Moda</title>
</svelte:head>

<main>
	<h1>Hola de nuevo</h1>
	<form method="POST">
		<label for="contrasena">Contraseña</label>
		<input
			id="contrasena"
			name="contrasena"
			type="password"
			autocomplete="current-password"
			required
			aria-invalid={mensaje ? 'true' : undefined}
			aria-describedby={mensaje ? 'error-entrar' : undefined}
		/>
		{#if mensaje}
			<p id="error-entrar" role="alert">{mensaje}</p>
		{/if}
		<button>Entrar</button>
	</form>
</main>

<style>
	/* Solo estructura; colores y tipografía llegan con los tokens de #13 */
	main {
		max-width: 22rem;
		margin: 0 auto;
		padding: 3rem 1.25rem;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	input,
	button {
		min-height: 44px;
		font: inherit;
		font-size: 1rem;
	}
	button {
		margin-top: 0.75rem;
	}
</style>
