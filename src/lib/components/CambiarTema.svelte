<!-- Luna/sol del Inicio (D-013): cambia el modo a mano y lo recuerda en este navegador. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icono from './Icono.svelte';

	let oscuro = $state(false);
	onMount(() => (oscuro = document.documentElement.dataset.tema === 'oscuro'));

	function cambiar() {
		oscuro = !oscuro;
		const tema = oscuro ? 'oscuro' : 'claro';
		document.documentElement.dataset.tema = tema;
		try {
			localStorage.setItem('tema', tema);
		} catch {
			// Navegación privada sin almacenamiento: el cambio vale solo para esta visita
		}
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
