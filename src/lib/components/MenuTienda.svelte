<!-- Menú de la tienda en computadora (#135, docs/diseno.md Escritorio): Mujer, Hombre, Todo y el buscador
     por nombre o número, que lleva a Todo. En el celular no se dibuja: ahí se busca desde Todo. -->
<script lang="ts">
	import { page } from '$app/state';
	import BuscarTienda from './BuscarTienda.svelte';

	const enTodo = $derived(page.url.pathname === '/todo');
	const buscado = $derived(enTodo ? (page.url.searchParams.get('q') ?? '') : '');
	// Tatuajes (#229) solo si hay fotos visibles: sin ellas, el link llevaría a una página vacía
	const LINKS = $derived([
		{ href: '/mujer', texto: 'Mujer' },
		{ href: '/hombre', texto: 'Hombre' },
		{ href: '/todo', texto: 'Todo' },
		...(page.data.contacto?.tatuajes ? [{ href: '/tatuajes', texto: 'Tatuajes' }] : [])
	]);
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
		position: relative;
		padding: 0 10px;
		line-height: 44px;
		font-weight: 500;
		font-size: 14px;
	}
	/* Con el mouse la línea se dibuja de izquierda a derecha (#164); la página actual la tiene de 2 px */
	.links a::after {
		content: '';
		position: absolute;
		left: 10px;
		right: 10px;
		bottom: 8px;
		height: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: right;
		transition: transform var(--rapido) var(--curva);
	}
	.links a:hover::after {
		transform: scaleX(1);
		transform-origin: left;
	}
	.links a[aria-current='page']::after {
		height: 2px;
		transform: none;
	}
	.buscar {
		width: 300px;
	}
</style>
