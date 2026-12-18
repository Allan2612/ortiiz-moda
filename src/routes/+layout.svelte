<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import PanelBolsa from './PanelBolsa.svelte';
	import { cargarBolsa } from '#lib/bolsa.svelte.ts';

	let { children } = $props();

	// El último link tocado: si lleva una foto con data-vuela, esa foto viaja a la página siguiente (#166)
	let tocado: HTMLAnchorElement | null = null;
	onMount(() => {
		cargarBolsa();
		const alTocar = (e: MouseEvent) => (tocado = (e.target as Element).closest?.('a') ?? null);
		addEventListener('click', alTocar, true);
		return () => removeEventListener('click', alTocar, true);
	});

	// Cambio de página suave (#146) con View Transitions; sin soporte o con "reducir movimiento", como siempre.
	// La foto tocada se llama "vuela" y el navegador la lleva hasta la .vuela-destino de la página nueva (#166).
	// En la misma página (filtros, "Ver más", buscar) no hay fundido: solo se desliza la marca de un
	// selector con data-desliza (Todos/Mujer/Hombre, chips), y la lista cambia de una.
	onNavigate((nav) => {
		const link = nav.type === 'link' ? tocado : null;
		tocado = null;
		if (!document.startViewTransition) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const raiz = document.documentElement;
		// Un selector con data-desliza no funde la página aunque cambie de dirección (pestañas de catálogos, #189)
		if (link?.closest('[data-desliza]')) raiz.dataset.vt = 'misma';
		else if (nav.from?.url.pathname === nav.to?.url.pathname) return;
		const foto = link?.querySelector<HTMLElement>('[data-vuela]');
		if (foto) {
			raiz.dataset.vt = 'vuela'; // la .vuela-destino de esta página se calla para que no haya dos
			foto.style.viewTransitionName = 'vuela';
		}
		return new Promise((listo) => {
			const t = document.startViewTransition(async () => {
				listo();
				await nav.complete;
				if (raiz.dataset.vt === 'vuela') delete raiz.dataset.vt;
				if (foto) foto.style.viewTransitionName = '';
			});
			const limpiar = () => delete raiz.dataset.vt;
			t.finished.then(limpiar, limpiar);
		});
	});
</script>

{@render children()}
{#if page.state.bolsa}<PanelBolsa data={page.state.bolsa} />{/if}
