<!-- Barra de ubicación (RT-06): atrás, logo (lleva a Inicio), migas, menú en computadora, tema y bolsa con
     contador (#145: el logo y el tema en todas las páginas de la tienda, no solo en Inicio). -->
<script lang="ts">
	import { prendasEnBolsa } from '../bolsa.svelte.ts';
	import CambiarTema from './CambiarTema.svelte';
	import Icono from './Icono.svelte';
	import ContadorBolsa from './ContadorBolsa.svelte';
	import MenuTienda from './MenuTienda.svelte';
	import { abrirBolsa } from '../panelBolsa.ts';

	type Miga = { texto: string; href?: string };
	let {
		atras,
		migas,
		enBolsa,
		hrefBolsa = '/bolsa'
	}: { atras?: string; migas: Miga[]; enBolsa?: number; hrefBolsa?: string } = $props();
	// Sin el dato a mano (componentes de muestra), lo que haya en la bolsa del navegador
	const n = $derived(enBolsa ?? prendasEnBolsa());
</script>

<header class="barra">
	{#if atras}
		<a class="icono" href={atras} aria-label="Volver"><Icono nombre="atras" /></a>
	{:else}
		<span class="icono" aria-hidden="true"></span>
	{/if}

	<a class="marca" href="/" aria-label="Ortiiz Moda Studio, inicio">
		<img
			src="/logo-128.webp"
			srcset="/logo-128.webp 128w, /logo-256.webp 256w"
			sizes="32px"
			width="32"
			height="32"
			alt=""
		/>
		<span class="nombre solo-compu" aria-hidden="true">Ortiiz</span>
	</a>

	<nav aria-label="Dónde está">
		<ol>
			{#each migas as miga, i (i)}
				<li>
					{#if i === migas.length - 1 && miga.href}
						<!-- En una prenda la miga termina en su catálogo, que sigue siendo un link -->
						<a href={miga.href}><b>{miga.texto}</b></a>
					{:else if i === migas.length - 1}
						<b aria-current="page">{miga.texto}</b>
					{:else if miga.href}
						<a href={miga.href}>{miga.texto}</a>
					{:else}
						{miga.texto}
					{/if}
				</li>
			{/each}
		</ol>
	</nav>

	<MenuTienda />
	<CambiarTema />

	<a
		class="icono"
		href={hrefBolsa}
		data-bolsa
		onclick={abrirBolsa}
		aria-label={n ? `Bolsa, ${n} ${n === 1 ? 'prenda' : 'prendas'}` : 'Bolsa'}
	>
		<Icono nombre="bolsa" />
		<ContadorBolsa {n} />
	</a>
</header>

<style>
	.barra {
		position: sticky;
		top: 0;
		z-index: 5;
		display: flex;
		align-items: center;
		gap: 2px;
		height: var(--alto-barra);
		padding: 0 6px;
		padding-top: env(safe-area-inset-top);
		box-sizing: content-box;
		background: var(--bg);
	}
	/* Al bajar la página aparece una línea fina bajo la barra (#164): se ve dónde termina sobre el contenido */
	@supports (animation-timeline: scroll()) {
		.barra {
			animation: linea linear both;
			animation-timeline: scroll();
			animation-range: 0 48px;
		}
	}
	@keyframes linea {
		from {
			box-shadow: 0 1px 0 transparent;
		}
		to {
			box-shadow: 0 1px 0 var(--line);
		}
	}
	.icono {
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
	}
	nav {
		flex: 1;
		min-width: 0;
	}
	.marca {
		display: flex;
		flex: none;
		align-items: center;
		gap: 8px;
		min-width: 44px;
		height: 44px;
		justify-content: center;
		margin-right: 4px;
	}
	.nombre {
		font:
			600 22px/22px 'Cormorant Garamond',
			serif;
	}
	@media (min-width: 1024px) {
		.barra {
			gap: 16px;
		}
	}
	ol {
		display: flex;
		align-items: center;
		list-style: none;
		font-size: 13px;
		color: var(--muted);
		white-space: nowrap;
		overflow: hidden;
	}
	/* Flex para que el "›" y el link queden en la misma línea; los "…" los pone cada link o <b> */
	li {
		display: flex;
		align-items: center;
		min-width: 0;
		overflow: hidden;
	}
	/* La miga actual nunca se corta antes que las anteriores */
	li:last-child {
		flex: none;
		max-width: 100%;
	}
	li + li::before {
		content: '›';
		margin: 0 4px;
	}
	/* El link ya trae aire a los lados */
	li:has(a) + li::before {
		margin-left: 0;
	}
	li a {
		/* Área táctil de 44 px de alto y al menos 44 de ancho ("Inicio" mide 32). Sin márgenes negativos:
		   el overflow del li (para los "…") recortaría lo que sobresale y no se podría tocar */
		display: block;
		min-width: 44px;
		/* Un nombre más largo que 44 px ("Tatuajes") no queda pegado al "›" */
		padding-inline: 4px;
		line-height: 44px;
		text-align: center;
		overflow: hidden;
		text-overflow: ellipsis;
		transition: color var(--rapido);
	}
	li a:hover {
		color: var(--ink);
	}
	b {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--ink);
		font-weight: 600;
	}
</style>
