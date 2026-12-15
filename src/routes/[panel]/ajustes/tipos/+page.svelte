<!-- Tipos de prenda (RA-12). La letra va en la referencia (MV-130) y no cambia nunca (D-041); el nombre
     sí. Todo funciona sin JavaScript: cada fila es un formulario y borrar abre una confirmación. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';

	let { data, form } = $props();

	const aqui = $derived(page.url.pathname);
	const volver = $derived(`/${page.params.panel}/ajustes`);
	const borrado = $derived(page.url.searchParams.get('borrado'));
	const aviso = $derived(
		form && 'aviso' in form ? form.aviso : borrado ? `Se borró la ${borrado}.` : ''
	);
	// Lo escrito en "Agregar" y sus errores, si no se pudo agregar
	const nv = $derived(form?.nuevo);
	const ne = $derived(form?.nuevo ? (form.errores ?? {}) : {});
	/** Errores de la fila que se intentó renombrar */
	const fila = $derived(form && 'letra' in form ? form : null);

	const usan = (n: number) =>
		n === 0 ? 'Sin prendas' : n === 1 ? 'Lo usa 1 prenda' : `Lo usan ${n} prendas`;

	let dialogo = $state<HTMLDialogElement>();
	$effect(() => {
		if (!dialogo || !data.borrar) return;
		// Sin JavaScript se ve abierto (atributo open); con JavaScript pasa a modal
		dialogo.removeAttribute('open');
		dialogo.showModal();
	});
	const cerrarDialogo = () => goto(aqui, { replace: true, reset: false });

	const enfocarError = async () => {
		await tick();
		document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
	};
</script>

<svelte:head>
	<title>Tipos de prenda · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href={volver} aria-label="Volver a ajustes">
			<Icono nombre="atras" />
		</a>
		<h1 class="fuerte">Tipos de prenda</h1>
	</header>

	<p class="aviso small" role="status">{aviso}</p>
	{#if form && 'error' in form}<p class="error general" role="alert">{form.error}</p>{/if}

	<section class="grupo" aria-label="Tipos">
		<p class="small muted">
			La letra va en la referencia (MV-130 es un vestido de mujer) y no se cambia nunca, porque ya
			está en las etiquetas. El nombre sí.
		</p>
		<ul>
			{#each data.tipos as t (t.letra)}
				{@const e = fila?.letra === t.letra ? fila.errores : null}
				<li>
					<form
						method="POST"
						action="?/renombrar"
						novalidate
						class="fila"
						use:enhance={() =>
							async ({ update }) => {
								await update({ reset: false });
								await enfocarError();
							}}
					>
						<input type="hidden" name="letra" value={t.letra} />
						<label class="letra" for="nombre-{t.letra}">
							<span aria-hidden="true">{t.letra}</span>
							<span class="solo-lectores">Nombre del tipo {t.letra}</span>
						</label>
						<input
							id="nombre-{t.letra}"
							name="nombre"
							class="entrada"
							value={e && fila ? fila.nombre : t.nombre}
							maxlength="30"
							autocomplete="off"
							aria-invalid={!!e}
							aria-describedby="prendas-{t.letra}{e ? ` error-${t.letra}` : ''}"
						/>
						<button class="btn sec peq">
							Guardar<span class="solo-lectores"> el nombre de la {t.letra}</span>
						</button>
						<p id="prendas-{t.letra}" class="small muted">{usan(t.prendas)}</p>
						<a
							class="lnk"
							href="?borrar={t.letra}"
							data-sveltekit-reset="false"
							data-sveltekit-replacestate
						>
							Borrar<span class="solo-lectores"> la {t.letra}</span>
						</a>
						{#if e}<p id="error-{t.letra}" class="error">{e.nombre ?? e.general}</p>{/if}
					</form>
				</li>
			{/each}
		</ul>
	</section>

	<form
		method="POST"
		action="?/crear"
		novalidate
		use:enhance={() =>
			async ({ update }) => {
				await update();
				await enfocarError();
			}}
	>
		<section class="grupo ultimo" aria-labelledby="agregar">
			<h2 id="agregar" class="t3">Agregar un tipo</h2>
			<div class="nuevo">
				<div class="campo">
					<label for="letra">Letra</label>
					<input
						id="letra"
						name="letra"
						class="entrada"
						value={nv?.letra ?? ''}
						maxlength="1"
						autocomplete="off"
						autocapitalize="characters"
						aria-invalid={!!ne.letra}
						aria-describedby="letra-ayuda{ne.letra ? ' letra-error' : ''}"
					/>
				</div>
				<div class="campo">
					<label for="nombre">Nombre</label>
					<input
						id="nombre"
						name="nombre"
						class="entrada"
						value={nv?.nombre ?? ''}
						maxlength="30"
						autocomplete="off"
						placeholder="Ej.: Kimono"
						aria-invalid={!!ne.nombre}
						aria-describedby={ne.nombre ? 'nombre-error' : undefined}
					/>
				</div>
			</div>
			<p id="letra-ayuda" class="small muted">
				Una letra libre de la A a la Z, sin tildes ni Ñ. Después no se puede cambiar.
			</p>
			{#if ne.letra}<p id="letra-error" class="error">{ne.letra}</p>{/if}
			{#if ne.nombre}<p id="nombre-error" class="error">{ne.nombre}</p>{/if}
			<button class="btn">Agregar tipo</button>
		</section>
	</form>

	{#if data.borrar}
		{@const b = data.borrar}
		<dialog
			bind:this={dialogo}
			open
			aria-labelledby="borrar-titulo"
			aria-describedby="borrar-texto"
			onclose={cerrarDialogo}
		>
			{#if b.prendas}
				<h2 id="borrar-titulo" class="t3">No se puede borrar "{b.nombre}"</h2>
				<p id="borrar-texto" class="small muted">
					{usan(b.prendas)}, contando las ocultas. Para borrarlo, primero cambie esas prendas a otro
					tipo.
				</p>
				<!-- svelte-ignore a11y_autofocus -->
				<a
					autofocus
					class="btn"
					href={aqui}
					data-sveltekit-replacestate
					data-sveltekit-reset="false"
				>
					Entendido
				</a>
			{:else}
				<h2 id="borrar-titulo" class="t3">¿Borrar "{b.nombre}"?</h2>
				<p id="borrar-texto" class="small muted">
					Ninguna prenda lo usa. La {b.letra} queda libre para otro tipo.
				</p>
				<form method="POST" action="?/borrar">
					<input type="hidden" name="letra" value={b.letra} />
					<button class="btn eliminar">Borrar</button>
				</form>
				<!-- Empieza en Cancelar: lo seguro -->
				<!-- svelte-ignore a11y_autofocus -->
				<a
					autofocus
					class="btn sec"
					href={aqui}
					data-sveltekit-replacestate
					data-sveltekit-reset="false"
				>
					Cancelar
				</a>
			{/if}
		</dialog>
	{/if}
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
	.general {
		margin: 12px 16px 0;
	}
	ul {
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	/* Letra | nombre | Guardar, y debajo cuántas prendas y Borrar */
	.fila {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr) auto;
		align-items: center;
		gap: 4px 8px;
		padding: 12px 0;
	}
	.fila > p,
	.fila > .lnk {
		grid-column: 2;
	}
	.fila > .lnk {
		grid-column: 3;
		justify-self: center;
	}
	.fila > .error {
		grid-column: 2 / -1;
	}
	.letra {
		display: grid;
		place-items: center;
		height: 48px;
		border-radius: 2px;
		background: var(--soft);
		font:
			700 22px/1 'DM Sans',
			sans-serif;
	}
	.nuevo {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr);
		gap: 12px;
	}
	#letra {
		text-align: center;
		text-transform: uppercase;
	}
	dialog {
		inset: auto 0 0;
		width: 100%;
		max-width: 480px;
		margin: 0 auto;
		padding: 20px 16px calc(20px + env(safe-area-inset-bottom));
		border: 0;
		border-radius: 2px 2px 0 0;
		background: var(--surface);
		color: var(--ink);
		display: grid;
		gap: 8px;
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
	dialog p {
		margin-bottom: 8px;
	}
	.eliminar {
		background: var(--estado-agotado);
		color: var(--base-surface);
	}
</style>
