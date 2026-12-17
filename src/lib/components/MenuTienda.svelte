<!-- Menú de la tienda en computadora (#135, docs/diseno.md Escritorio): Mujer, Hombre, Todo y el buscador
     por nombre o número, que lleva a Todo. En el celular no se dibuja: ahí se busca desde Todo. -->
<script lang="ts">
	import { page } from '$app/state';
	import BuscarTienda from './BuscarTienda.svelte';

	const enTodo = $derived(page.url.pathname === '/todo');
	const buscado = $derived(enTodo ? (page.url.searchParams.get('q') ?? '') : '');
	const LINKS = [
		{ href: '/mujer', texto: 'Mujer' },
		{ href: '/hombre', texto: 'Hombre' },
		{ href: '/todo', texto: 'Todo' }
	];
</script>

<div class="menu-tienda solo-compu">
	<nav class="links" aria-label="Tienda">
		{#each LINKS as l (l.href)}
			<a href={l.href} aria-current={page.url.pathname === l.href && !buscado ? 'page' : undefined}>
				{l.texto}
			</a>
		{/each}
	</nav>
	<div class="buscar">
		<BuscarTienda
			id="buscar-tienda"
			valor={buscado}
			lado={enTodo ? page.url.searchParams.get('lado') : null}
		/>
	</div>
</div>

<style>
	.menu-tienda {
		display: flex;
		align-items: center;
		gap: 24px;
		margin-left: auto;
	}
	.links {
		display: flex;
		gap: 4px;
	}
	.links a {
		padding: 0 10px;
		line-height: 44px;
		font-weight: 500;
		font-size: 14px;
	}
	.links a[aria-current='page'] {
		text-decoration: underline;
		text-underline-offset: 6px;
	}
	.buscar {
		width: 300px;
	}
</style>
