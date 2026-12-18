<!-- Pestañas de una prenda en el panel (A12): Datos y Ventas y existencias. -->
<script lang="ts">
	import { page } from '$app/state';

	let { numero, actual }: { numero: number; actual: 'datos' | 'existencias' } = $props();
	const ficha = $derived(`/${page.params.panel}/productos/${numero}`);
</script>

<nav class="pestanas" aria-label="Partes de la prenda">
	<a href={ficha} aria-current={actual === 'datos' ? 'page' : undefined}>Datos</a>
	<a href="{ficha}/existencias" aria-current={actual === 'existencias' ? 'page' : undefined}>
		Ventas y existencias
	</a>
</nav>

<style>
	.pestanas {
		display: flex;
		gap: 20px;
		padding: 0 16px;
		border-bottom: 1px solid var(--line);
	}
	a {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 44px; /* "Datos" medía 39 px de ancho (#154) */
		min-height: 44px;
		border-bottom: 2px solid transparent;
		color: var(--muted);
		font:
			500 14px/1 'DM Sans',
			sans-serif;
	}
	a[aria-current='page'] {
		border-color: var(--ink);
		color: var(--ink);
		font-weight: 600;
	}
</style>
