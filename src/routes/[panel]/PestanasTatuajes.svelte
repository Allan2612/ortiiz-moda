<!-- Tatuajes en el panel (D-102): la agenda y la galería comparten la sección de la barra (así caben 6 en
     el celular) y se pasa de una a otra con estas pestañas. Lo elegido se marca con fondo y letra fuerte. -->
<script lang="ts">
	import { page } from '$app/state';

	const panel = $derived(`/${page.params.panel}`);
	const PESTANAS = [
		{ ruta: 'agenda', texto: 'Agenda' },
		{ ruta: 'tatuajes', texto: 'Galería' }
	] as const;
</script>

<nav class="pestanas" aria-label="Tatuajes">
	{#each PESTANAS as p (p.ruta)}
		<a
			href="{panel}/{p.ruta}"
			aria-current={page.url.pathname === `${panel}/${p.ruta}` ? 'page' : undefined}
		>
			{p.texto}
		</a>
	{/each}
</nav>

<style>
	.pestanas {
		display: flex;
		gap: 4px;
		margin: 12px 16px 0;
		padding: 4px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
	}
	a {
		flex: 1;
		display: grid;
		place-items: center;
		min-height: 44px;
		border-radius: 2px;
		color: var(--muted);
		font-size: 14px;
		font-weight: 500;
	}
	a:hover {
		color: var(--ink);
	}
	a[aria-current='page'] {
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 600;
	}
	@media (min-width: 1024px) {
		.pestanas {
			max-width: 360px;
		}
	}
</style>
