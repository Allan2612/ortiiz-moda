<!-- T1 · Inicio (RT-01, RT-09, RT-12, #243). "Ver todo", Mujer, Hombre y Tatuajes caben en la primera pantalla:
     la portada se achica con la altura visible (svh). Sin enlaces al panel. -->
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
	import { miniDe } from '#lib/producto.ts';

	const enBolsa = $derived(prendasEnBolsa());
	let { data } = $props();

	const NOMBRE: Record<Lado, string> = { mujer: 'Mujer', hombre: 'Hombre' };
	const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;
	const cuenta = (n: number) => (n ? plural(n, 'prenda', 'prendas') : 'Muy pronto');
	const img = (clave: string) => `${PUBLIC_IMG_URL}/${clave}`;
	let rotas: Record<string, boolean> = $state({});
	const portada = $derived(data.portada && PUBLIC_IMG_URL && !rotas.portada ? data.portada : null);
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

	<!-- La portada (#243): la ropa manda. En el celular va arriba y las entradas debajo; en computadora, a la
	     izquierda con las entradas apiladas al lado. Todo cabe en la primera pantalla (RT-01). -->
	<div class="landing" class:con-tatuajes={data.tatuajes.length}>
		<!-- La foto la elige la dueña en Ajustes, 4:5 (D-097); sin ella, la portada va en oscuro sin foto -->
		<div class="portada noche" class:sin-foto={!portada}>
			{#if portada}
				<img
					src={img(portada)}
					srcset="{img(miniDe(portada))} 480w, {img(portada)} 1200w"
					sizes="(min-width: 1800px) 1030px, (min-width: 768px) 62vw, 100vw"
					width="1200"
					height="1500"
					alt=""
					fetchpriority="high"
					onerror={() => (rotas.portada = true)}
				/>
			{/if}
			<div class="titular asoma">
				<h2 class="display">Nueva colección</h2>
				<p>
					{data.todo.prendas ? 'Ropa de Mujer y Hombre. Pedidos por WhatsApp.' : 'Muy pronto'}
				</p>
				<a class="btn tt" href="/todo">
					Ver todo{data.todo.prendas ? ` · ${plural(data.todo.prendas, 'prenda', 'prendas')}` : ''}
					<Icono nombre="flecha" tamano={18} />
				</a>
			</div>
		</div>

		<div class="entradas">
			<nav class="lados asoma" aria-label="Elegir colección">
				{#each ['mujer', 'hombre'] as const as l (l)}
					{@const d = data[l]}
					{@const foto = d.foto && PUBLIC_IMG_URL && !rotas[l] ? d.foto : null}
					<a class="lt" class:sin-foto={!foto} href="/{l}">
						{#if foto}
							<img src={img(foto)} alt="" onerror={() => (rotas[l] = true)} />
						{/if}
						<span class="ov">
							<span class="nm">{NOMBRE[l]}</span>
							<span class="ct">{cuenta(d.prendas)}</span>
						</span>
					</a>
				{/each}
			</nav>
			{#if data.tatuajes.length}
				<!-- La otra mitad de la casa, a la vista desde el principio pero más chica que la ropa -->
				<a class="puerta noche tt" href="/tatuajes">
					<img src={img(data.tatuajes[0].urlMini)} alt="" width="480" height="600" />
					<span class="ov">
						<span class="nm">Tatuajes</span>
						<span class="ct">Trabajos del estudio</span>
					</span>
					<Icono nombre="flecha" />
				</a>
			{/if}
		</div>
	</div>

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

	{#if data.tatuajes.length || data.citas}
		<!-- El estudio (#229, #243): una franja siempre oscura, con las fotos pegadas como una hoja de diseños.
		     Sin fotos todavía, sale igual si se puede pedir cita -->
		<section
			class="estudio noche"
			class:sin-fotos={!data.tatuajes.length}
			aria-labelledby="tatuajes"
		>
			<div class="estudio-texto">
				<h2 id="tatuajes" class="display">Tatuajes</h2>
				{#if data.tatuajes.length}
					<p>En el estudio también tatuamos. Estos son algunos trabajos.</p>
					<a class="btn sec tt" href="/tatuajes">
						Ver los tatuajes
						<Icono nombre="flecha" tamano={18} />
					</a>
				{:else}
					<p>En el estudio también tatuamos. Elija un día y pida su cita.</p>
					<a class="btn sec tt" href="/tatuajes/cita">
						Pedir cita
						<Icono nombre="flecha" tamano={18} />
					</a>
				{/if}
			</div>
			{#if data.tatuajes.length}
				<ul class="hoja">
					{#each data.tatuajes as t, i (t.url)}
						<li>
							<a class="tatuaje" href="/tatuajes" aria-label="Tatuaje {i + 1}: ver la galería">
								<img src={img(t.urlMini)} alt="" width="480" height="600" loading="lazy" />
							</a>
						</li>
					{/each}
				</ul>
			{/if}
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
	/* Siempre oscuro, en claro y en oscuro: el botón y el texto van sobre la foto o sobre la franja del estudio */
	.noche {
		--bg: var(--hombre-bg);
		--ink: var(--hombre-ink);
		--muted: var(--hombre-muted);
		--accent: var(--hombre-ink);
		--on-accent: var(--hombre-bg);
		--focus: var(--hombre-ink);
		background: var(--bg);
		color: var(--ink);
	}
	.landing {
		--lado: clamp(120px, 22svh, 180px);
		--puerta: 0px;
	}
	.landing.con-tatuajes {
		--puerta: 76px; /* 64 de alto y 12 de aire */
	}
	/* Lo que no cabe se lo quita la foto: así las entradas siempre se ven sin bajar (RT-01) */
	.portada {
		position: relative;
		height: clamp(230px, calc(100svh - 84px - var(--lado) - var(--puerta)), 520px);
		overflow: hidden;
	}
	.portada > img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 60%;
	}
	.portada::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, var(--scrim) 25%, transparent 65%);
		pointer-events: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.portada > img {
			animation: acerca 700ms var(--curva-entrada) both;
		}
	}
	@keyframes acerca {
		from {
			transform: scale(1.05);
		}
	}
	.titular {
		position: absolute;
		inset: auto 16px 16px;
		z-index: 1;
		color: var(--foto-texto);
	}
	.titular p {
		margin: 4px 0 14px;
		text-wrap: balance;
	}
	.entradas {
		display: grid;
		gap: 12px;
		padding: 12px 16px 0;
	}
	.lados {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	/* Tatuajes en la primera pantalla: una fila baja con su primera foto y el rosa del logo en la flecha */
	.puerta {
		display: flex;
		align-items: center;
		gap: 14px;
		height: 64px;
		padding-right: 16px;
		overflow: hidden;
		border-radius: 2px;
	}
	.puerta img {
		width: 64px;
		height: 100%;
		object-fit: cover;
	}
	.puerta .ov {
		display: grid;
		flex: 1;
	}
	.puerta .nm {
		font:
			600 26px/28px 'Cormorant Garamond',
			serif;
	}
	.puerta .ct {
		color: var(--muted);
		font-size: 12px;
		line-height: 16px;
	}
	.puerta :global(svg) {
		color: var(--neon-rosa);
	}
	.buscar {
		padding: 12px 16px 0;
	}
	.lt {
		position: relative;
		display: block;
		height: var(--lado);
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
			600 32px/34px 'Cormorant Garamond',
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
	/* El fondo llega a los dos bordes de la pantalla sin ensanchar la página: es sombra, recortada a lo alto */
	.estudio {
		display: grid;
		gap: 24px;
		margin-top: 48px;
		padding: 40px 0 0;
		box-shadow: 0 0 0 100vmax var(--bg);
		clip-path: inset(0 -100vmax);
	}
	/* En oscuro la página ya es casi negra: un paso más clara para que se noten la franja y la entrada */
	:global([data-tema='oscuro']) :is(.estudio, .puerta) {
		--bg: var(--hombre-surface);
	}
	.estudio-texto {
		padding: 0 16px;
	}
	/* Sin la hoja de fotos debajo, el botón no queda pegado al borde de la franja */
	.estudio.sin-fotos {
		padding-bottom: 40px;
	}
	.estudio-texto p {
		max-width: 34ch;
		margin: 8px 0 20px;
		color: var(--muted);
	}
	.estudio :global(.btn svg) {
		color: var(--neon-rosa);
	}
	.hoja {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 2px;
		list-style: none;
	}
	/* Si son impares, la primera va grande y no queda un hueco */
	.hoja li:first-child:nth-last-child(odd) {
		grid-column: span 2;
	}
	.tatuaje {
		display: block;
		overflow: hidden;
	}
	.tatuaje:focus-visible {
		outline-offset: -4px;
	}
	.tatuaje img {
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		transition: transform var(--foto) var(--curva);
	}
	li:first-child:nth-last-child(odd) > .tatuaje img {
		aspect-ratio: 1;
	}
	@media (hover: hover) and (pointer: fine) {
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
	/* Desde 768 px: la portada a la izquierda y las entradas apiladas al lado, a la misma altura */
	@media (min-width: 768px) {
		.landing {
			display: grid;
			grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
			grid-template-rows: minmax(0, 1fr);
			gap: 16px;
			height: clamp(480px, calc(100svh - 84px), 620px);
			margin: 8px 16px 0;
		}
		.portada {
			height: 100%;
			border-radius: 2px;
		}
		.titular {
			inset: auto 32px 32px;
		}
		.titular .btn {
			width: fit-content;
			padding: 0 24px;
		}
		.titular .display {
			font-size: clamp(44px, 6vw, 88px);
			line-height: 1;
		}
		.entradas {
			grid-template-rows: minmax(0, 1fr);
			grid-auto-rows: 104px;
			gap: 16px;
			padding: 0;
		}
		.lados {
			grid-template-columns: 1fr;
			grid-template-rows: repeat(2, minmax(0, 1fr));
			gap: 16px;
		}
		.lt {
			height: 100%;
		}
		.puerta {
			gap: 20px;
			height: 100%;
			padding-right: 24px;
		}
		.puerta img {
			width: 104px;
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
		.estudio {
			grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
			align-items: center;
			gap: 40px;
			margin-top: 64px;
			padding: 0;
		}
		.estudio.sin-fotos {
			padding: 48px 0;
		}
		.estudio .display {
			font-size: clamp(44px, 5vw, 72px);
			line-height: 1;
		}
		.estudio .btn {
			width: fit-content;
			padding: 0 24px;
		}
		.hoja {
			display: flex;
			justify-content: flex-end;
			padding-right: 16px;
		}
		.hoja li {
			flex: 1;
			max-width: 400px;
		}
		li:first-child:nth-last-child(odd) > .tatuaje img {
			aspect-ratio: 4 / 5;
		}
	}
	@media (min-width: 1024px) {
		.landing {
			height: clamp(480px, calc(100svh - 84px), 860px);
		}
		.lt .nm {
			font-size: 44px;
			line-height: 46px;
		}
		.lt .ov {
			left: 24px;
			bottom: 20px;
		}
		.lt .ct,
		.puerta .ct {
			font-size: 14px;
			line-height: 20px;
		}
		.puerta .nm {
			font-size: 32px;
			line-height: 34px;
		}
	}
</style>
