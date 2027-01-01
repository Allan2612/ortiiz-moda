<!-- Secciones del panel: barra abajo en el celular (maqueta A4) y, desde 1024 px, menú lateral de 232 px con
     la marca, y abajo "Ver la tienda" y "Cerrar sesión" (maquetas EP1 a EP3). Va una sola vez, en el layout
     del panel (D-061). -->
<script lang="ts">
	import { page } from '$app/state';
	import Icono from './Icono.svelte';
	import { CERRAR_SESION, preguntarAntes } from '#lib/confirmar.svelte.ts';

	// abajo: si en el celular se ve la barra (solo en las secciones, no en las pantallas de editar)
	let { abajo }: { abajo: boolean } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const SECCIONES = [
		{ ruta: 'ventas', texto: 'Ventas', icono: 'grafico' },
		{ ruta: 'productos', texto: 'Productos', icono: 'percha' },
		{ ruta: 'catalogos', texto: 'Catálogos', icono: 'cuadros' },
		{ ruta: 'promos', texto: 'Promos', icono: 'regalo' },
		// La agenda y la galería son una sola sección con pestañas (D-102): 7 no caben abajo en el celular
		{ ruta: 'agenda', texto: 'Tatuajes', icono: 'calendario', otra: 'tatuajes' },
		{ ruta: 'ajustes', texto: 'Ajustes', icono: 'ajustes' }
	] as const;
</script>

<nav aria-label="Secciones del panel" class:abajo data-abajo={abajo || undefined}>
	<p class="marca">
		<span class="logo">Ortiiz</span>
		<span class="logo-sub">Panel</span>
	</p>
	{#each SECCIONES as s (s.ruta)}
		{@const actual = [s.ruta, 'otra' in s ? s.otra : null].some(
			(r) => r && page.url.pathname.startsWith(`${panel}/${r}`)
		)}
		{@const citas = s.ruta === 'agenda' ? (page.data.citas ?? 0) : 0}
		<a
			href="{panel}/{s.ruta}"
			aria-current={actual ? 'page' : undefined}
			aria-label={citas ? `${s.texto}, ${citas} por confirmar` : undefined}
		>
			<span class="ico">
				<Icono nombre={s.icono} />
				<!-- Citas que esperan la confirmación del pago, hasta que la dueña las confirme o las cancele -->
				{#if citas}<span class="globo num" aria-hidden="true">{citas}</span>{/if}
			</span>
			{s.texto}
		</a>
	{/each}
	<!-- Solo en el menú lateral; en el celular siguen en las cabezas y en Ajustes -->
	<div class="pie">
		<a href="/" target="_blank" rel="noopener"><Icono nombre="tienda" />Ver la tienda</a>
		<form method="POST" action="{panel}?/salir">
			<button use:preguntarAntes={CERRAR_SESION}><Icono nombre="salir" />Cerrar sesión</button>
		</form>
	</div>
</nav>

<style>
	nav {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 6;
		display: flex;
		padding: 4px 0 calc(4px + env(safe-area-inset-bottom));
		background: var(--surface);
		border-top: 1px solid var(--line);
	}
	.marca,
	.pie {
		display: none;
	}
	a {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 52px;
		color: var(--muted);
		font:
			500 11px/14px 'DM Sans',
			sans-serif;
	}
	a[aria-current='page'] {
		color: var(--ink);
		font-weight: 600;
	}
	.ico {
		position: relative;
		display: inline-grid;
	}
	.globo {
		position: absolute;
		top: -6px;
		left: calc(100% - 6px);
		min-width: 18px;
		height: 18px;
		padding: 0 5px;
		border: 1px solid var(--estado-pendiente);
		border-radius: 9px;
		background: var(--estado-pendiente-fondo);
		color: var(--ink);
		font:
			600 11px/16px 'DM Sans',
			sans-serif;
		text-align: center;
	}
	@media (width < 1024px) {
		nav:not(.abajo) {
			display: none;
		}
	}
	@media (min-width: 1024px) {
		nav {
			top: 0;
			right: auto;
			width: 232px;
			flex-direction: column;
			gap: 2px;
			padding: 22px 14px;
			border-top: 0;
			border-right: 1px solid var(--line);
		}
		.marca {
			display: grid;
			padding: 0 10px 22px;
		}
		.logo {
			font:
				600 24px/26px 'Cormorant Garamond',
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
		.pie {
			display: grid;
			gap: 2px;
			margin-top: auto;
			padding-top: 14px;
			border-top: 1px solid var(--line);
		}
		a,
		button {
			flex: none;
			display: flex;
			align-items: center;
			width: 100%;
			color: var(--muted);
			flex-direction: row;
			justify-content: flex-start;
			gap: 12px;
			min-height: 44px;
			padding: 0 12px;
			border-radius: 2px;
			font-size: 14px;
			line-height: 20px;
		}
		button {
			font:
				500 14px/20px 'DM Sans',
				sans-serif;
			cursor: pointer;
		}
		a :global(svg),
		button :global(svg) {
			width: 18px;
			height: 18px;
		}
		a[aria-current='page'] {
			background: var(--soft);
		}
		/* En el menú lateral el número va al final de la fila, no encima del ícono */
		.ico {
			display: contents;
		}
		.globo {
			position: static;
			order: 1;
			margin-left: auto;
		}
	}
	/* Crece con el contenido (D-086) */
	@media screen and (min-width: 2200px) {
		nav {
			zoom: 1.25;
		}
	}
</style>
