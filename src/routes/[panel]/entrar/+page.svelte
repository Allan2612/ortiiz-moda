<script lang="ts">
	let { form } = $props();

	const mensaje = $derived(
		form?.motivo === 'bloqueado'
			? `Demasiados intentos. Hay que esperar ${form.minutos} ${form.minutos === 1 ? 'minuto' : 'minutos'} para volver a probar.`
			: form?.motivo === 'incorrecta'
				? form.quedan === 0
					? 'Contraseña incorrecta. Ya no le quedan intentos: hay que esperar 15 minutos.'
					: `Contraseña incorrecta. ${form.quedan === 1 ? 'Le queda 1 intento' : `Le quedan ${form.quedan} intentos`}; después hay que esperar 15 minutos.`
				: form?.motivo === 'sin-contrasena'
					? 'El panel todavía no tiene contraseña: falta configurar ADMIN_PASSWORD.'
					: ''
	);
</script>

<svelte:head>
	<title>Entrar · Ortiiz Moda</title>
</svelte:head>

<main class="lado-base">
	<div class="caja">
		<img
			class="sello"
			src="/logo-256.webp"
			srcset="/logo-128.webp 128w, /logo-256.webp 256w"
			sizes="72px"
			width="72"
			height="72"
			alt=""
		/>
		<p class="marca">Ortiiz</p>
		<p class="eyebrow muted">Moda Studio · Panel</p>
		<h1 class="t1">Hola de nuevo</h1>
		<form method="POST" class="campo">
			<label for="contrasena">Contraseña</label>
			<input
				id="contrasena"
				name="contrasena"
				class="entrada"
				type="password"
				autocomplete="current-password"
				required
				aria-invalid={mensaje ? 'true' : undefined}
				aria-describedby={mensaje ? 'error-entrar' : undefined}
			/>
			{#if mensaje}
				<p id="error-entrar" class="error" role="alert">{mensaje}</p>
			{/if}
			<button class="btn">Entrar</button>
		</form>
	</div>
</main>

<style>
	.caja {
		max-width: 22rem;
		margin: 0 auto;
		padding: 4rem 1.25rem;
	}
	.sello {
		display: block;
		margin-bottom: 14px;
	}
	.marca {
		font:
			600 28px/28px 'Cormorant Garamond',
			serif;
	}
	h1 {
		margin: 2rem 0 1.5rem;
	}
	.btn {
		margin-top: 1rem;
	}
</style>
