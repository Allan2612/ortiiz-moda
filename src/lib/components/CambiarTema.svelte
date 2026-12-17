<!-- Luna/sol de la tienda (D-013, #145): en Inicio y en la barra de todas las páginas. Cambia el modo a mano
     y lo recuerda en este navegador. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icono from './Icono.svelte';

	let oscuro = $state(false);
	onMount(() => (oscuro = document.documentElement.dataset.tema === 'oscuro'));

	function aplicar() {
		oscuro = !oscuro;
		const tema = oscuro ? 'oscuro' : 'claro';
		document.documentElement.dataset.tema = tema;
		try {
			localStorage.setItem('tema', tema);
		} catch {
			// Navegación privada sin almacenamiento: el cambio vale solo para esta visita
		}
	}
	// Con View Transitions el cambio es un fundido y no un salto de colores (#146)
	function cambiar() {
		const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (document.startViewTransition && !quieto) document.startViewTransition(aplicar);
		else aplicar();
	}
</script>

<button
	type="button"
	class="icono"
	onclick={cambiar}
	aria-label={oscuro ? 'Usar modo claro' : 'Usar modo oscuro'}
>
	<Icono nombre={oscuro ? 'sol' : 'luna'} />
</button>

<style>
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
</style>
