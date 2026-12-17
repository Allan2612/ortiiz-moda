<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { cargarBolsa } from '#lib/bolsa.svelte.ts';

	let { children } = $props();
	onMount(cargarBolsa);

	// Cambio de página suave (#146) con View Transitions; sin soporte o con "reducir movimiento", como siempre.
	// En la misma página (filtros, "Ver más", buscar) no hay fundido: solo cambia la lista.
	onNavigate((nav) => {
		if (!document.startViewTransition || nav.from?.url.pathname === nav.to?.url.pathname) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		return new Promise((listo) => {
			document.startViewTransition(async () => {
				listo();
				await nav.complete;
			});
		});
	});
</script>

{@render children()}
