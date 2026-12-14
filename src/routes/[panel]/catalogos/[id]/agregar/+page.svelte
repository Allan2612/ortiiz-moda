<!-- Agregar prendas a un catálogo (RA-08). Se marcan varias y entran al final, en el orden de esta
     lista (las más nuevas primero). La búsqueda filtra mientras se escribe; sin JavaScript, con el botón Buscar (?q=). -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { precio } from '#lib/precio.ts';
	import { coincide } from '#lib/producto.ts';

	let { data, form } = $props();

	const volver = $derived(`/${page.params.panel}/catalogos/${page.params.id}`);
	// svelte-ignore state_referenced_locally
	let q = $state(data.q);
	let elegidas = $state<number[]>([]);
	const visibles = $derived(data.prendas.filter((p) => coincide(p, q)).length);
</script>

<svelte:head>
	<title>Agregar a {data.nombre} · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href={volver} aria-label="Volver al catálogo sin agregar">
			<Icono nombre="cerrar" />
		</a>
		<h1 class="fuerte">Agregar a {data.nombre}</h1>
	</header>

	<form class="busca" method="GET" role="search" onsubmit={(e) => e.preventDefault()}>
		<Icono nombre="buscar" tamano={18} />
		<label for="q" class="solo-lectores">Buscar por nombre o referencia</label>
		<input
			id="q"
			name="q"
			type="search"
			bind:value={q}
			placeholder="Nombre o referencia"
			autocomplete="off"
		/>
		<noscript><button class="lnk">Buscar</button></noscript>
	</form>

	<form id="agregar" method="POST">
		{#if form?.error}<p class="error pad" role="alert">{form.error}</p>{/if}
		{#if data.prendas.length === 0}
			<p class="vacio muted">
				Todas las prendas de {data.lado === 'mujer' ? 'Mujer' : 'Hombre'} ya están en este catálogo.
			</p>
		{:else if visibles === 0}
			<p class="vacio muted">Ninguna prenda coincide con "{q}".</p>
		{/if}
		<ul class="lista">
			{#each data.prendas as p (p.id)}
				<!-- Las que no coinciden se esconden, no se quitan: así no se pierde lo ya marcado -->
				<li hidden={!coincide(p, q)}>
					<label class="fila">
						<input type="checkbox" name="producto" value={p.id} bind:group={elegidas} />
						{#if p.mini && PUBLIC_IMG_URL}
							<img class="mini" src="{PUBLIC_IMG_URL}/{p.mini}" alt="" loading="lazy" />
						{:else}
							<span class="mini sin-foto" aria-hidden="true">O</span>
						{/if}
						<span class="texto">
							<span class="t3 nombre">{p.nombre}</span>
							<span class="meta">
								{#if !p.visible}<span class="tag">Oculto</span>{/if}<span class="num">
									{p.referencia}{p.precio === null ? '' : ` · ${precio(p.precio)}`}
								</span>
							</span>
						</span>
					</label>
				</li>
			{/each}
		</ul>
	</form>

	<BarraInferior>
		<button class="btn" form="agregar">
			{elegidas.length === 0
				? 'Agregar al final'
				: `Agregar ${elegidas.length} ${elegidas.length === 1 ? 'prenda' : 'prendas'} al final`}
		</button>
	</BarraInferior>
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
		overflow: hidden;
		font-size: 16px;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.icono {
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
	}
	.busca {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 12px 16px 0;
		padding: 0 14px;
		border: 1px solid var(--muted);
		border-radius: 2px;
		color: var(--muted);
	}
	.busca:focus-within {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.busca input {
		flex: 1;
		min-width: 0;
		height: 46px;
		border: 0;
		outline: 0;
		background: none;
		color: var(--ink);
		font: inherit;
	}
	.lista {
		list-style: none;
		margin-top: 12px;
		border-top: 1px solid var(--line);
	}
	.fila {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 64px;
		padding: 8px 16px;
		border-bottom: 1px solid var(--line);
		cursor: pointer;
	}
	.fila:has(:checked) {
		background: var(--soft);
	}
	.fila input {
		flex: none;
		width: 22px;
		height: 22px;
		accent-color: var(--accent);
	}
	.mini {
		flex: none;
		width: 44px;
		height: 55px;
		border-radius: 2px;
		object-fit: cover;
		background: var(--soft);
	}
	.sin-foto {
		display: grid;
		place-items: center;
		color: var(--muted);
		font:
			italic 500 22px/1 'Cormorant Garamond',
			serif;
	}
	.texto {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
	}
	.nombre {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.meta {
		color: var(--muted);
		font-size: 12px;
		line-height: 16px;
	}
	.vacio,
	.pad {
		padding: 16px;
	}
	.btn {
		width: 100%;
	}
</style>
