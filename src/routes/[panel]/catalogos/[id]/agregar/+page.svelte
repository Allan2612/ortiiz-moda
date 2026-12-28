<!-- Agregar prendas a un catálogo (RA-08). Se marcan varias y entran al final, en el orden de esta
     lista (las más nuevas primero). Se ven de a 24 (#112). Es un solo formulario: Buscar y "Ver más" lo
     mandan por GET con lo marcado (producto=…), así no se pierde, también sin JavaScript (D-058); Agregar lo
     manda por POST. Con JavaScript, la búsqueda va mientras se escribe. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import BorrarBusqueda from '../../../BorrarBusqueda.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { precio } from '#lib/precio.ts';

	let { data, form } = $props();

	const volver = $derived(`/${page.params.panel}/catalogos/${page.params.id}`);
	// svelte-ignore state_referenced_locally
	let q = $state(data.q);
	// svelte-ignore state_referenced_locally
	let elegidas = $state([...data.marcadas]);
	// Las marcadas que no están en la lista de ahora (otra búsqueda) van ocultas
	const fuera = $derived(elegidas.filter((id) => !data.prendas.some((p) => p.id === id)));

	let formulario = $state<HTMLFormElement>();
	let espera: ReturnType<typeof setTimeout>;
	// Con lo marcado y sin "ver": vuelve a la primera tanda
	function buscar() {
		clearTimeout(espera);
		const datos = new URLSearchParams(new FormData(formulario) as unknown as string[][]);
		if (!q.trim()) datos.delete('q');
		return goto(`?${datos}`, { replace: true, reset: false });
	}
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

	<form id="agregar" method="POST" bind:this={formulario}>
		<div class="busca" role="search">
			<Icono nombre="buscar" tamano={18} />
			<label for="q" class="solo-lectores">Buscar por nombre o referencia</label>
			<input
				id="q"
				name="q"
				type="search"
				bind:value={q}
				placeholder="Ej.: vestido rojo o MV-130"
				autocomplete="off"
				oninput={() => {
					clearTimeout(espera);
					espera = setTimeout(buscar, 250);
				}}
			/>
			<BorrarBusqueda />
			<!-- El primer botón del formulario: Enter en la búsqueda busca, no agrega -->
			<button
				class="lnk"
				formmethod="get"
				onclick={(e) => {
					e.preventDefault();
					buscar();
				}}
			>
				Buscar
			</button>
		</div>

		{#if form?.error}<p class="error pad" role="alert">{form.error}</p>{/if}
		{#if data.hay === 0}
			<p class="vacio muted">
				Todas las prendas de {data.lado === 'mujer' ? 'Mujer' : 'Hombre'} ya están en este catálogo.
			</p>
		{:else if data.total === 0}
			<!-- Borrar la búsqueda conserva lo marcado: aquí no hay casillas a la vista, todo va en la URL -->
			<p class="vacio small">
				No hay prendas con "{data.q}".
				<a
					class="lnk"
					href="?{elegidas.map((id) => `producto=${id}`).join('&')}"
					onclick={() => (q = '')}
				>
					Borrar la búsqueda
				</a>
			</p>
		{/if}
		<ul class="lista">
			{#each data.prendas as p (p.id)}
				<li>
					<label class="fila">
						<!-- Sin bind:group: rehace la lista solo con las casillas que se ven y perdería las otras -->
						<input
							type="checkbox"
							name="producto"
							value={p.id}
							checked={elegidas.includes(p.id)}
							onchange={(e) =>
								(elegidas = e.currentTarget.checked
									? [...elegidas, p.id]
									: elegidas.filter((id) => id !== p.id))}
						/>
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
		{#each fuera as id (id)}<input type="hidden" name="producto" value={id} />{/each}
		<VerMas
			mostradas={data.prendas.length}
			total={data.total}
			form="agregar"
			accion={page.url.pathname}
		/>
	</form>

	<BarraInferior panel>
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
	/* Debajo de 360 px el nombre del catálogo baja de renglón en vez de cortarse (#154) */
	@media (max-width: 359px) {
		.cabeza {
			height: auto;
			min-height: 52px;
		}
		.cabeza h1 {
			white-space: normal;
		}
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
	/* Sobre cuál está el mouse (D-099) */
	.fila:hover {
		background: color-mix(in srgb, var(--ink) 8%, var(--surface));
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
	/* D-086: en columnas, con "Agregar" a la vista al bajar */
	@media (min-width: 1440px) {
		.lista {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
			column-gap: 16px;
		}
		main > :global(.barra) {
			position: sticky;
			bottom: 0;
		}
	}
</style>
