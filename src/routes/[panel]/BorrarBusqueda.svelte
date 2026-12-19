<!-- × para borrar los buscadores del panel (#154). Va justo después del <input type="search">: reemplaza la
     del navegador, que es azul y no usa los tokens, y solo se ve con algo escrito. Borra como si se escribiera
     (evento input), así bind:value y la búsqueda mientras se escribe se enteran solas; el foco vuelve al campo.
     Solo con JavaScript (#170): sin él queda la × del navegador, que borra sola. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icono from '#lib/components/Icono.svelte';

	let montado = $state(false);
	onMount(() => (montado = true));

	function borrar(e: MouseEvent & { currentTarget: HTMLButtonElement }) {
		const campo = e.currentTarget.previousElementSibling as HTMLInputElement;
		campo.value = '';
		campo.dispatchEvent(new Event('input', { bubbles: true }));
		campo.focus();
	}
</script>

{#if montado}
	<button type="button" class="borrar" aria-label="Borrar la búsqueda" onclick={borrar}>
		<Icono nombre="cerrar" tamano={18} />
	</button>
{/if}

<style>
	/* Solo en el campo que tiene esta × al lado: los demás buscadores no cambian */
	:global(input[type='search']):has(+ .borrar)::-webkit-search-cancel-button {
		-webkit-appearance: none;
		appearance: none;
	}
	/* Todos los buscadores tienen placeholder: si se ve, el campo está vacío */
	:global(input:placeholder-shown) + .borrar {
		display: none;
	}
	.borrar {
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 0;
		border-radius: 2px;
		background: none;
		color: var(--muted);
		cursor: pointer;
	}
	.borrar:hover {
		color: var(--ink);
	}
	.borrar:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: -4px;
	}
</style>
