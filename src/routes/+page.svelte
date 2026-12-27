<!-- T1 · Inicio (RT-01, RT-09, RT-12). Mujer, Hombre y "Ver todo" caben en la primera pantalla a 375 px:
     los bloques de lado se achican con la altura visible (svh). Sin enlaces al panel. -->
<script lang="ts">
	import Compartir from '#lib/components/Compartir.svelte';
	import { prendasEnBolsa } from '#lib/bolsa.svelte.ts';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import BuscarTienda from '#lib/components/BuscarTienda.svelte';
	import CambiarTema from '#lib/components/CambiarTema.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { abrirBolsa } from '#lib/panelBolsa.ts';
	import ContadorBolsa from '#lib/components/ContadorBolsa.svelte';
	import MenuTienda from '#lib/components/MenuTienda.svelte';
	import PieTienda from '#lib/components/PieTienda.svelte';
	import FilaCatalogos from '#lib/components/FilaCatalogos.svelte';
	import TarjetaProducto from '#lib/components/TarjetaProducto.svelte';
	import type { Lado } from '#lib/referencia.ts';

	const enBolsa = $derived(prendasEnBolsa());
	let { data } = $props();

	const NOMBRE: Record<Lado, string> = { mujer: 'Mujer', hombre: 'Hombre' };
	const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;
	const cuenta = (n: number) => (n ? plural(n, 'prenda', 'prendas') : 'Muy pronto');
	const img = (clave: string) => `${PUBLIC_IMG_URL}/${clave}`;
	let rotas: Record<string, boolean> = $state({});
</script>

<Compartir
	titulo="Ortiiz Moda Studio"
	descripcion="Catálogo de ropa de Mujer y Hombre en Costa Rica. Pedidos por WhatsApp y pago por SINPE Móvil."
/>

<main class="tienda lado-base">
	<header class="hd">
		<h1 class="marca">
			<img
				class="sello"
				src="/logo-128.webp"
				srcset="/logo-128.webp 128w, /logo-256.webp 256w"
				sizes="48px"
				width="48"
				height="48"
				alt=""
			/>
			<span class="logo">Ortiiz</span>
			<span class="logo-sub">Moda Studio</span>
		</h1>
		<MenuTienda />
		<CambiarTema />
		<a
			class="icono"
			href="/bolsa"
			data-bolsa
			onclick={abrirBolsa}
			aria-label={enBolsa ? `Bolsa, ${enBolsa} ${enBolsa === 1 ? 'prenda' : 'prendas'}` : 'Bolsa'}
		>
			<Icono nombre="bolsa" />
			<ContadorBolsa n={enBolsa} />
		</a>
	</header>

	<div class="intro asoma">
		<h2 class="display">Nueva colección</h2>
		<p class="muted">
			{data.todo.prendas
				? `${plural(data.todo.prendas, 'prenda', 'prendas')} de Mujer y Hombre. Pedidos por WhatsApp.`
				: 'Muy pronto'}
		</p>
	</div>

	<nav class="lados asoma" aria-label="Elegir colección">
		{#each ['mujer', 'hombre'] as const as l, i (l)}
			{@const d = data[l]}
			{@const foto = d.foto && PUBLIC_IMG_URL && !rotas[l] ? d.foto : null}
			<a class="lt" class:sin-foto={!foto} href="/{l}">
				{#if foto}
					<!-- La primera es lo más grande de la primera pantalla: carga ya -->
					<img
						src={img(foto)}
						alt=""
						loading={i === 0 ? 'eager' : 'lazy'}
						fetchpriority={i === 0 ? 'high' : 'auto'}
						onerror={() => (rotas[l] = true)}
					/>
				{/if}
				<span class="ov">
					<span class="nm">{NOMBRE[l]}</span>
					<span class="ct">{cuenta(d.prendas)}</span>
				</span>
			</a>
		{/each}

		<!-- Un botón de la casa y no otra tarjeta (#180) -->
		<a class="btn tt" href="/todo">
			Ver todo{data.todo.prendas ? ` · ${plural(data.todo.prendas, 'prenda', 'prendas')}` : ''}
			<Icono nombre="flecha" tamano={18} />
		</a>
	</nav>

	<div class="buscar solo-celular">
		<BuscarTienda id="buscar-inicio" />
	</div>

	{#if data.nuevas.length}
		<!-- Ropa a la vista desde el Inicio (#176): en celular se desliza, en computadora 4 por fila -->
		<section aria-labelledby="nuevo">
			<div class="sh">
				<h2 id="nuevo" class="t2">Lo nuevo</h2>
				<a class="lnk" href="/todo">Ver más</a>
			</div>
			<ul class="nuevas">
				{#each data.nuevas as p (p.ref)}
					<li>
						<TarjetaProducto
							href="/p/{p.ref}"
							nombre={p.nombre}
							precio={p.precio}
							rebaja={p.rebaja}
							promo={p.promo}
							foto={p.foto && PUBLIC_IMG_URL ? img(p.foto) : undefined}
							agotado={p.agotado}
							apartada={p.apartada}
							encargo={p.encargo}
						/>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if data.catalogos.length}
		<section aria-labelledby="catalogos">
			<div class="sh">
				<h2 id="catalogos" class="t2">Catálogos</h2>
				<a class="lnk" href="/{data.catalogos[0].lado}">Ver todos</a>
			</div>
			<FilaCatalogos catalogos={data.catalogos} conLado />
		</section>
	{/if}

	{#if data.tatuajes.length}
		<!-- #229: el estudio también tatúa; una muestra de la galería -->
		<section aria-labelledby="tatuajes">
			<div class="sh">
				<h2 id="tatuajes" class="t2">Tatuajes</h2>
				<a class="lnk" href="/tatuajes">Ver todos</a>
			</div>
			<ul class="nuevas">
				{#each data.tatuajes as t, i (t.url)}
					<li>
						<a class="tatuaje" href="/tatuajes" aria-label="Tatuaje {i + 1}: ver la galería">
							<img src={img(t.urlMini)} alt="" width="480" height="600" loading="lazy" />
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<PieTienda contacto={data.contacto} />
</main>

<style>
	.hd {
		display: flex;
		align-items: center;
		padding: 6px 6px 6px 16px;
		padding-top: calc(6px + env(safe-area-inset-top));
	}
	@media (min-width: 1024px) {
		.hd {
			gap: 16px;
		}
	}
	/* El logo de neón a la izquierda; el nombre en serif a su lado, legible a cualquier tamaño */
	.marca {
		flex: 1;
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		column-gap: 10px;
	}
	.sello {
		grid-row: span 2;
	}
	.logo,
	.logo-sub {
		grid-column: 2;
	}
	.logo {
		font:
			600 28px/28px 'Cormorant Garamond',
			serif;
	}
	.logo-sub {
		color: var(--muted);
		font:
			500 10px/14px 'DM Sans',
			sans-serif;
		letter-spacing: 0.34em;
		text-transform: uppercase;
	}
	.icono {
		position: relative;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.intro {
		display: grid;
		gap: 4px;
		padding: 12px 16px 0;
	}
	.lados {
		display: grid;
		gap: 12px;
		padding: 16px 16px 0;
	}
	.buscar {
		padding: 12px 16px 0;
	}
	/* Lo que no cabe se lo quitan los bloques: así Mujer, Hombre y Todo siempre se ven sin bajar (RT-01) */
	.lt {
		position: relative;
		display: block;
		height: clamp(104px, calc((100svh - 330px) / 2), 184px);
		overflow: hidden;
		border-radius: 2px;
		background: var(--bg);
		color: var(--foto-texto);
	}
	.lt img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 30%;
		transition: transform var(--foto) var(--curva);
	}
	.tt :global(svg) {
		transition: transform var(--rapido) var(--curva);
	}
	/* Con mouse la foto se acerca y la flecha de "Ver todo" se corre 3 px (#164) */
	@media (hover: hover) and (pointer: fine) {
		.lt:hover img {
			transform: scale(1.03);
		}
		.tt:hover :global(svg) {
			transform: translateX(3px);
		}
	}
	.lt::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, var(--scrim), transparent 60%);
		pointer-events: none;
	}
	.lt .ov {
		position: absolute;
		left: 16px;
		bottom: 14px;
		z-index: 1;
		display: grid;
	}
	.lt .nm {
		font:
			600 36px/38px 'Cormorant Garamond',
			serif;
	}
	.lt .ct {
		font-size: 12px;
		line-height: 16px;
		opacity: 0.9;
	}
	/* Sin foto: soft y el texto en ink, sin degradado (los dos lados iguales, D-070) */
	.lt.sin-foto {
		box-shadow: inset 0 0 0 1px var(--line);
		background: var(--soft);
		color: var(--ink);
	}
	.lt.sin-foto::after {
		display: none;
	}
	.lt.sin-foto .ct {
		opacity: 1;
	}
	.sh {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		padding: 32px 16px 12px;
	}
	.nuevas {
		display: flex;
		gap: 12px;
		padding: 0 16px;
		overflow-x: auto;
		list-style: none;
		scroll-snap-type: x mandatory;
		scroll-padding: 0 16px;
		scrollbar-width: none;
	}
	.tatuaje {
		display: block;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
	}
	.tatuaje img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		transition: transform var(--medio) var(--curva);
	}
	@media (hover: hover) {
		.tatuaje:hover img {
			transform: scale(1.03);
		}
	}
	.nuevas::-webkit-scrollbar {
		display: none;
	}
	.nuevas li {
		flex: none;
		width: 150px;
		scroll-snap-align: start;
	}
	/* Mujer y Hombre lado a lado, "Todo" debajo a lo ancho */
	@media (min-width: 768px) {
		.lados {
			grid-template-columns: 1fr 1fr;
		}
		.lt {
			height: 240px;
		}
		.tt {
			grid-column: span 2;
		}
		.nuevas {
			display: grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 24px 16px;
			overflow: visible;
		}
		.nuevas li {
			width: auto;
		}
	}
	/* Computadora: Mujer y Hombre altos, como fotos y no como franjas (#176); "Todo" sigue en la primera pantalla */
	@media (min-width: 1024px) {
		.lt {
			height: clamp(300px, calc(100svh - 340px), 560px);
		}
		.lt .nm {
			font-size: 48px;
			line-height: 50px;
		}
		.lt .ov {
			left: 24px;
			bottom: 20px;
		}
		.lt .ct {
			font-size: 14px;
			line-height: 20px;
		}
	}
</style>
