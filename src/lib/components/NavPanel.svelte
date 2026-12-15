<!-- Barra de secciones del panel (maqueta A4). -->
<script lang="ts">
	import { page } from '$app/state';
	import Icono from './Icono.svelte';

	const panel = $derived(`/${page.params.panel}`);
	const SECCIONES = [
		{ ruta: 'ventas', texto: 'Ventas', icono: 'grafico' },
		{ ruta: 'productos', texto: 'Productos', icono: 'percha' },
		{ ruta: 'catalogos', texto: 'Catálogos', icono: 'cuadros' },
		{ ruta: 'promos', texto: 'Promos', icono: 'regalo' },
		{ ruta: 'ajustes', texto: 'Ajustes', icono: 'ajustes' }
	] as const;
</script>

<nav aria-label="Secciones del panel">
	{#each SECCIONES as s (s.ruta)}
		{@const actual = page.url.pathname.startsWith(`${panel}/${s.ruta}`)}
		<a href="{panel}/{s.ruta}" aria-current={actual ? 'page' : undefined}>
			<Icono nombre={s.icono} />
			{s.texto}
		</a>
	{/each}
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
</style>
