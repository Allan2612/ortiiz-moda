<!-- T3 · Catálogo (RT-03, RT-06, RT-10, RT-14). Portada con nombre, cantidad y tallas; pestañas fijas con
     los otros catálogos del lado; cuadrícula de 2 columnas, de a 24 con "Ver más" (#112); al final, otros
     catálogos (nunca un callejón). -->
<script lang="ts">
	import Compartir from '#lib/components/Compartir.svelte';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { afterNavigate } from '$app/navigation';
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import BuscarTienda from '#lib/components/BuscarTienda.svelte';
	import FilaCatalogos from '#lib/components/FilaCatalogos.svelte';
	import PieTienda from '#lib/components/PieTienda.svelte';
	import TarjetaProducto from '#lib/components/TarjetaProducto.svelte';
	import VerMas from '#lib/components/VerMas.svelte';

	let { data } = $props();

	const NOMBRE = { mujer: 'Mujer', hombre: 'Hombre' } as const;
	const c = $derived(data.catalogo);
	const n = $derived(c.total);
	const cuenta = $derived(
		`${n} ${n === 1 ? 'prenda' : 'prendas'}${c.tallas ? ` · ${c.tallas}` : ''}`
	);
	const otros = $derived(data.otros.filter((o) => o.slug !== c.slug));
	let portadaRota = $state(false);
	const conPortada = $derived(!!c.portada && !!PUBLIC_IMG_URL && !portadaRota);

	// La pestaña del catálogo abierto, a la vista aunque esté al final de la fila. Solo se mueve la fila:
	// con scrollIntoView también se movía la página (#189)
	function aLaVista(nodo: HTMLElement) {
		const fila = nodo.parentElement!;
		fila.scrollLeft = nodo.offsetLeft - (fila.clientWidth - nodo.offsetWidth) / 2;
	}

	// Al cambiar de pestaña la fila se queda donde estaba; si iba pegada arriba, la lista nueva empieza
	// justo debajo. Así solo se desliza la raya de la pestaña y no la fila entera (#189)
	let pestanas = $state<HTMLElement>();
	let barraCuenta = $state<HTMLElement>();
	let antes: number | null = null;
	afterNavigate(() => {
		if (antes === null || !pestanas || !barraCuenta) return;
		const alto = pestanas.getBoundingClientRect().height;
		scrollBy(0, barraCuenta.getBoundingClientRect().top - alto - antes);
		antes = null;
	});
</script>

<Compartir
	titulo="{c.nombre} · {NOMBRE[data.lado]}"
	descripcion={c.descripcion ||
		`Catálogo ${c.nombre} de ${NOMBRE[data.lado]}: ${cuenta}. Pedidos por WhatsApp.`}
	imagen={PUBLIC_IMG_URL && (c.portada || c.fotoPrenda)
		? `${PUBLIC_IMG_URL}/${c.portada || c.fotoPrenda}`
		: null}
/>

<main class="tienda lado-base">
	<BarraSuperior
		atras="/{data.lado}"
		migas={[{ texto: NOMBRE[data.lado], href: `/${data.lado}` }, { texto: c.nombre }]}
	/>

	<header class="portada" class:con-foto={conPortada}>
		{#if conPortada}
			<img
				class="vuela-destino"
				src="{PUBLIC_IMG_URL}/{c.portada}"
				alt=""
				fetchpriority="high"
				onerror={() => (portadaRota = true)}
			/>
		{/if}
		<div class="ov asoma">
			<h1 class="ttl">{c.nombre}</h1>
			<p class="small">{cuenta}</p>
		</div>
	</header>

	{#if c.descripcion}<p class="descripcion muted">{c.descripcion}</p>{/if}

	<div class="buscar solo-celular">
		<BuscarTienda id="buscar-lado" lado={data.lado} />
	</div>

	{#if data.otros.length > 1}
		<!-- data-desliza: sin fundido, solo la raya viaja (+layout.svelte) -->
		<nav
			class="pestanas"
			aria-label="Catálogos de {NOMBRE[data.lado]}"
			data-desliza
			data-sveltekit-noscroll
			bind:this={pestanas}
		>
			{#each data.otros as o (o.slug)}
				{#if o.slug === c.slug}
					<a href="/{o.lado}/{o.slug}" class="on" aria-current="page" use:aLaVista>
						{o.nombre}<span class="raya" aria-hidden="true"></span>
					</a>
				{:else}
					<a
						href="/{o.lado}/{o.slug}"
						onclick={() => (antes = pestanas!.getBoundingClientRect().top)}
					>
						{o.nombre}
					</a>
				{/if}
			{/each}
		</nav>
	{/if}

	<!-- Con pestañas, al menos una pantalla de alto: así la fila puede quedar pegada arriba también en un
	     catálogo corto, y al cambiar de pestaña no baja (#189) -->
	<div class:bajo-pestanas={data.otros.length > 1}>
		<p class="barra-cuenta small muted" bind:this={barraCuenta}>
			{n}
			{n === 1 ? 'prenda' : 'prendas'}
		</p>

		<ul class="grilla">
			{#each c.prendas as p, i (p.ref)}
				<li>
					<TarjetaProducto
						href="/p/{p.ref}?de={c.slug}"
						nombre={p.nombre}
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
			mostradas={c.prendas.length}
			total={n}
			enlace={(ver) => `/${data.lado}/${c.slug}?ver=${ver}`}
			fin="{n === 1 ? 'Viste la única prenda' : `Viste las ${n} prendas`} de {c.nombre}"
		/>

		<section aria-labelledby="explorar">
			<div class="sh">
				<h2 id="explorar" class="t2">Sigue explorando</h2>
				<a class="lnk" href="/todo?lado={data.lado}">Todo {NOMBRE[data.lado]}</a>
			</div>
			{#if otros.length}
				<FilaCatalogos catalogos={otros} />
			{/if}
		</section>
	</div>

	<PieTienda contacto={data.contacto} />
</main>

<style>
	.portada {
		display: grid;
		padding: 8px 16px 0;
	}
	/* La portada es vertical 4:5 (#151): en el celular, a lo ancho con el título encima */
	.portada.con-foto {
		position: relative;
		aspect-ratio: 4 / 5;
		max-height: 560px;
		padding: 0;
		overflow: hidden;
		color: var(--foto-texto);
	}
	.portada img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.con-foto::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, var(--scrim), transparent 55%);
	}
	.con-foto .ov {
		position: absolute;
		left: 16px;
		right: 16px;
		bottom: 20px;
		z-index: 1;
	}
	.con-foto .small {
		opacity: 0.9;
	}
	.ov {
		display: grid;
		gap: 4px;
	}
	.portada:not(.con-foto) .small {
		color: var(--muted);
	}
	.ttl {
		font:
			600 44px/46px 'Cormorant Garamond',
			serif;
		text-wrap: balance;
	}
	/* Desde 768 px, franja compacta: la foto vertical chica (nítida) y el título pegado a ella, para que
	   no quede un hueco en medio y las prendas se vean sin bajar */
	@media (min-width: 768px) {
		.portada.con-foto {
			grid-template-columns: 192px minmax(0, 1fr);
			align-items: center;
			gap: 40px;
			aspect-ratio: auto;
			max-height: none;
			margin: 24px 16px 0;
			border-radius: 2px;
			background: var(--soft);
			color: var(--ink);
		}
		.portada.con-foto img {
			position: static;
			height: auto;
			aspect-ratio: 4 / 5;
		}
		.con-foto::after {
			display: none;
		}
		.con-foto .ov {
			position: static;
			padding-right: 24px;
		}
		.con-foto .small {
			opacity: 1;
		}
		.ttl {
			font-size: 64px;
			line-height: 66px;
		}
	}
	.buscar,
	.descripcion {
		padding: 16px 16px 0;
	}
	/* Fijas bajo la barra de ubicación (52 px + zona segura) */
	.pestanas {
		position: sticky;
		top: calc(var(--alto-barra) + env(safe-area-inset-top));
		z-index: 4;
		display: flex;
		gap: 4px;
		margin-top: 16px;
		padding: 0 12px;
		overflow-x: auto;
		border-bottom: 1px solid var(--line);
		background: var(--bg);
		scrollbar-width: none;
	}
	.pestanas::-webkit-scrollbar {
		display: none;
	}
	.pestanas a {
		position: relative;
		flex: none;
		padding: 12px 8px;
		border-bottom: 2px solid transparent;
		color: var(--muted);
		font:
			500 14px/20px 'DM Sans',
			sans-serif;
		white-space: nowrap;
		transition:
			color var(--rapido),
			border-color var(--rapido);
	}
	.pestanas a:hover {
		border-bottom-color: var(--line);
		color: var(--ink);
	}
	.pestanas a.on {
		color: var(--ink);
		font-weight: 600;
	}
	/* Solo la raya se desliza a la pestaña nueva (#166); el texto no viaja con ella (#189) */
	.raya {
		position: absolute;
		left: 0;
		right: 0;
		bottom: -2px;
		height: 2px;
		background: var(--accent);
		view-transition-name: pestana;
	}
	/* Lo que queda bajo la barra de ubicación y las pestañas (47 px) */
	.bajo-pestanas {
		min-height: calc(100svh - var(--alto-barra) - env(safe-area-inset-top) - 47px);
	}
	.barra-cuenta {
		padding: 14px 16px 12px;
	}
	.grilla {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 24px 12px;
		padding: 0 16px;
		list-style: none;
	}
	.sh {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		padding: 20px 16px 12px;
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
