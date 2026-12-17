<!-- T5 · Todo (RT-04, RT-10, RT-14). Mujer y Hombre juntos o por separado, de lo más nuevo a lo más viejo;
     con un lado elegido, también por catálogo. Todo va en la URL y funciona sin JavaScript. -->
<script lang="ts">
	import Compartir from '#lib/components/Compartir.svelte';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import PieTienda from '#lib/components/PieTienda.svelte';
	import TarjetaProducto from '#lib/components/TarjetaProducto.svelte';
	import VerMas from '#lib/components/VerMas.svelte';

	let { data } = $props();

	const NOMBRE = { mujer: 'Mujer', hombre: 'Hombre' } as const;
	const plural = (n: number) => `${n} ${n === 1 ? 'prenda' : 'prendas'}`;
	const de = $derived(data.lado ? NOMBRE[data.lado] : 'Mujer y Hombre juntos');

	function enlace(cambio: { lado?: string | null; catalogo?: string | null; ver?: number }) {
		const q = new URLSearchParams();
		const lado = 'lado' in cambio ? cambio.lado : data.lado;
		if (lado) q.set('lado', lado);
		const catalogo = 'catalogo' in cambio ? cambio.catalogo : data.catalogo;
		if (lado && catalogo) q.set('catalogo', catalogo);
		if (data.q) q.set('q', data.q);
		if (cambio.ver) q.set('ver', String(cambio.ver));
		const s = q.toString();
		return s ? `/todo?${s}` : '/todo';
	}
</script>

<Compartir
	titulo="Todo{data.lado ? ` ${NOMBRE[data.lado]}` : ''}"
	descripcion="Todas las prendas de Ortiiz Moda Studio: {de}. Pedidos por WhatsApp."
	ruta={data.lado ? `/todo?lado=${data.lado}` : '/todo'}
/>

<main class="tienda {data.lado ? `lado-${data.lado}` : 'lado-base'}">
	<BarraSuperior atras="/" migas={[{ texto: 'Inicio', href: '/' }, { texto: 'Todo' }]} />

	<div class="cabeza">
		<h1 class="t1">{data.q ? 'Buscar' : 'Todo'}</h1>
		<p class="small muted">
			{#if data.q}«{data.q}» ·
			{/if}{de} · {plural(data.total)}
		</p>
		<!-- En computadora el buscador va en el menú de arriba (#135) -->
		<form class="buscar solo-celular" role="search" action="/todo" method="GET">
			{#if data.lado}<input type="hidden" name="lado" value={data.lado} />{/if}
			<label class="solo-lectores" for="buscar-todo">Buscar prendas</label>
			<input
				id="buscar-todo"
				class="entrada"
				type="search"
				name="q"
				value={data.q}
				maxlength="60"
				placeholder="Buscar por nombre o número"
				autocomplete="off"
			/>
		</form>
	</div>

	<div class="filtros">
		<nav class="seg" aria-label="Colección">
			{#each [null, 'mujer', 'hombre'] as const as l (l)}
				<a
					href={enlace({ lado: l, catalogo: null })}
					class:on={l === data.lado}
					aria-current={l === data.lado ? 'page' : undefined}
					data-sveltekit-reset="false"
				>
					{l ? NOMBRE[l] : 'Todos'}
				</a>
			{/each}
		</nav>
		{#if data.catalogos.length > 1}
			<nav class="chips" aria-label="Catálogos de {de}">
				<a
					href={enlace({ catalogo: null })}
					class:on={!data.catalogo}
					aria-current={!data.catalogo ? 'page' : undefined}
					data-sveltekit-reset="false"
				>
					Todos los catálogos
				</a>
				{#each data.catalogos as c (c.slug)}
					<a
						href={enlace({ catalogo: c.slug })}
						class:on={c.slug === data.catalogo}
						aria-current={c.slug === data.catalogo ? 'page' : undefined}
						data-sveltekit-reset="false"
					>
						{c.nombre}
					</a>
				{/each}
			</nav>
		{/if}
		<p class="cuenta small muted">{plural(data.total)} · Lo más nuevo</p>
	</div>

	{#if data.prendas.length}
		<ul class="grilla">
			{#each data.prendas as p, i (p.ref)}
				<li>
					<TarjetaProducto
						href="/p/{p.ref}?de=todo"
						nombre={p.nombre}
						referencia={data.lado ? p.ref : `${NOMBRE[p.lado]} · ${p.ref}`}
						precio={p.precio}
						rebaja={p.rebaja}
						promo={p.promo}
						foto={p.foto && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${p.foto}` : undefined}
						agotado={p.agotado}
						apartada={p.apartada}
						encargo={p.encargo}
						cargar={i < 4 ? 'eager' : 'lazy'}
					/>
				</li>
			{/each}
		</ul>
		<VerMas
			mostradas={data.prendas.length}
			total={data.total}
			enlace={(ver) => enlace({ ver })}
			fin="Viste las {plural(data.total)}"
		/>
	{:else}
		<div class="vacio">
			<span class="circulo" aria-hidden="true"><Icono nombre="percha" tamano={32} /></span>
			{#if data.q}
				<h2 class="t2">No encontramos «{data.q}»</h2>
				<p class="muted">Pruebe con otra palabra o con el número de la etiqueta.</p>
				<a class="btn" href={data.lado ? `/todo?lado=${data.lado}` : '/todo'}>Ver todo</a>
			{:else}
				<h2 class="t2">Muy pronto</h2>
				<p class="muted">Todavía no hay prendas{data.lado ? ` de ${NOMBRE[data.lado]}` : ''}.</p>
				<a class="btn" href="/">Volver al inicio</a>
			{/if}
		</div>
	{/if}

	<PieTienda contacto={data.contacto} />
</main>

<style>
	.cabeza {
		display: grid;
		gap: 4px;
		padding: 0 16px;
	}
	.buscar {
		margin-top: 10px;
	}
	/* Fijos bajo la barra de ubicación al bajar */
	.filtros {
		position: sticky;
		top: calc(52px + env(safe-area-inset-top));
		z-index: 4;
		padding-top: 14px;
		border-bottom: 1px solid var(--line);
		background: var(--bg);
	}
	.seg {
		display: flex;
		margin: 0 16px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
	}
	@media (min-width: 768px) {
		.seg {
			max-width: 420px;
		}
	}
	.seg a {
		flex: 1;
		padding: 12px; /* 44 px de alto */
		color: var(--muted);
		font:
			500 14px/20px 'DM Sans',
			sans-serif;
		text-align: center;
	}
	.seg a.on {
		background: var(--accent);
		color: var(--on-accent);
	}
	.chips {
		display: flex;
		gap: 8px;
		margin-top: 12px;
		padding: 0 16px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.chips::-webkit-scrollbar {
		display: none;
	}
	.chips a {
		flex: none;
		padding: 12px 14px; /* 44 px de alto */
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--surface);
		font:
			500 13px/18px 'DM Sans',
			sans-serif;
		white-space: nowrap;
	}
	.chips a.on {
		border-color: var(--ink);
		background: var(--ink);
		color: var(--bg);
	}
	.cuenta {
		padding: 12px 16px;
	}
	.grilla {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 24px 12px;
		padding: 16px 16px 0;
		list-style: none;
	}
	.vacio {
		display: grid;
		justify-items: center;
		gap: 12px;
		padding: 48px 24px 0;
		text-align: center;
	}
	.vacio .btn {
		width: auto;
	}
	.circulo {
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		border-radius: 50%;
		background: var(--soft);
		color: var(--ink);
	}
	@media (min-width: 768px) {
		.grilla {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 32px 16px;
		}
	}
	@media (min-width: 1024px) {
		.grilla {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	@media (min-width: 1800px) {
		.grilla {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
</style>
