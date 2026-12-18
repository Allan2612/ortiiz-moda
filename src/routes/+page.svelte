<!-- T1 · Inicio (RT-01, RT-09, RT-12). Mujer, Hombre y "Ver todo" caben en la primera pantalla a 375 px:
     los bloques de lado se achican con la altura visible (svh). Sin enlaces al panel. -->
<script lang="ts">
	import Compartir from '#lib/components/Compartir.svelte';
	import { prendasEnBolsa } from '#lib/bolsa.svelte.ts';
	import { PUBLIC_IMG_URL } from '$app/env/public';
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
	const cuenta = (l: { catalogos: number; prendas: number }) =>
		l.prendas
			? `${l.catalogos ? `${plural(l.catalogos, 'catálogo', 'catálogos')} · ` : ''}${plural(l.prendas, 'prenda', 'prendas')}`
			: 'Muy pronto';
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
		<p class="eyebrow muted">Catálogo {data.anio}</p>
		<h2 class="display">Nueva colección</h2>
		<p class="muted">Elige por dónde empezar.</p>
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
					<span class="ct">{cuenta(d)}</span>
				</span>
				<span class="circ" aria-hidden="true"><Icono nombre="flecha" tamano={18} /></span>
			</a>
		{/each}

		<a class="tt" href="/todo">
			<span class="mos" aria-hidden="true">
				{#each data.todo.mosaico as m (m)}
					{#if !rotas[m]}<img
							src={img(m)}
							alt=""
							loading="lazy"
							onerror={() => (rotas[m] = true)}
						/>{/if}
				{:else}
					<span class="mos-vacio"><Icono nombre="percha" tamano={28} /></span>
				{/each}
			</span>
			<span class="tx">
				<span class="eyebrow muted">Todo junto</span>
				<span class="nm">Ver todo</span>
				<span class="small muted">
					{data.todo.prendas
						? `Mujer y Hombre · ${plural(data.todo.prendas, 'prenda', 'prendas')}`
						: 'Muy pronto'}
				</span>
			</span>
			<Icono nombre="flecha" />
		</a>
	</nav>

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
							referencia={p.ref}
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
	.circ :global(svg),
	.tt > :global(svg) {
		transition: transform var(--rapido) var(--curva);
	}
	/* Con mouse la foto se acerca y la flecha se corre 3 px (#164) */
	@media (hover: hover) and (pointer: fine) {
		.lt:hover img,
		.tt:hover .mos img {
			transform: scale(1.03);
		}
		.lt:hover .circ :global(svg),
		.tt:hover > :global(svg) {
			transform: translateX(3px);
		}
		.tt:hover {
			border-color: var(--muted);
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
	.circ {
		position: absolute;
		right: 14px;
		bottom: 14px;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--foto-texto) 22%, transparent);
		backdrop-filter: blur(6px);
	}
	.sin-foto .circ {
		background: none;
		box-shadow: inset 0 0 0 1px var(--line);
		backdrop-filter: none;
	}
	.tt {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 8px 12px 8px 8px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		transition: border-color var(--rapido);
	}
	.tt .tx {
		flex: 1;
		display: grid;
	}
	.tt .nm {
		font:
			600 26px/28px 'Cormorant Garamond',
			serif;
	}
	.mos {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 2px;
		flex: none;
		width: 84px;
		height: 84px;
		overflow: hidden;
		background: var(--soft);
	}
	.mos img {
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: cover;
		transition: transform var(--foto) var(--curva);
	}
	.mos-vacio {
		grid-column: span 2;
		display: grid;
		place-items: center;
		color: var(--ink);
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
		.circ {
			right: 20px;
			bottom: 20px;
			width: 44px;
			height: 44px;
		}
	}
</style>
