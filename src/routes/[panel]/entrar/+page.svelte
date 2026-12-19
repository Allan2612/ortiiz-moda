<script lang="ts">
	let { form } = $props();
	let visible = $state(false);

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
			sizes="112px"
			width="112"
			height="112"
			alt="Ortiiz Ink Tatto · Moda Studio"
		/>
		<h1 class="t1">Hola de nuevo</h1>
		<p class="muted">Escriba su contraseña para entrar al panel.</p>
		<!-- Se envía siempre como password: así el navegador no la guarda como texto -->
		<form method="POST" class="campo" onsubmit={() => (visible = false)}>
			<label for="contrasena">Contraseña</label>
			<div class="clave">
				<input
					id="contrasena"
					name="contrasena"
					placeholder="Su contraseña"
					class="entrada"
					type={visible ? 'text' : 'password'}
					autocomplete="current-password"
					autocapitalize="none"
					spellcheck="false"
					required
					aria-invalid={mensaje ? 'true' : undefined}
					aria-describedby={mensaje ? 'error-entrar' : undefined}
				/>
				<button
					type="button"
					class="ver"
					aria-controls="contrasena"
					onclick={() => (visible = !visible)}
				>
					{visible ? 'Ocultar' : 'Mostrar'}
				</button>
			</div>
			{#if mensaje}
				<p id="error-entrar" class="error" role="alert">{mensaje}</p>
			{/if}
			<button class="btn">Entrar</button>
		</form>
	</div>
	<a class="lnk muted" href="/">Ir a la tienda</a>
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 28px;
		padding: 32px 20px;
	}
	.caja {
		width: 100%;
		max-width: 400px;
		text-align: center;
	}
	.sello {
		display: block;
		margin: 0 auto 24px;
	}
	h1 {
		margin-bottom: 8px;
	}
	form {
		margin-top: 28px;
		text-align: left;
	}
	.clave {
		position: relative;
	}
	.clave .entrada {
		min-height: 52px;
		padding-right: 92px;
	}
	.ver {
		position: absolute;
		inset: 0 0 0 auto;
		padding: 0 14px;
		color: var(--muted);
		font-size: 13px;
		font-weight: 500;
	}
	.ver:hover {
		color: var(--ink);
	}
	/* Sin JavaScript el botón no haría nada */
	@media (scripting: none) {
		.ver {
			display: none;
		}
	}
	.btn {
		margin-top: 10px;
	}
	/* Con espacio, la caja se separa del fondo; en el celular sería un marco dentro de otro */
	@media (min-width: 640px) {
		.caja {
			max-width: 440px;
			padding: 44px 40px 40px;
			border: 1px solid var(--line);
			border-radius: 2px;
			background: var(--surface);
		}
	}
</style>
