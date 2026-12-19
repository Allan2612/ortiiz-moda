<!-- RT-14: página no disponible sin errores técnicos. Sirve a toda la app; el panel no dice nada de más. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';

	const noEsta = $derived(page.status === 404);
	// Sin internet, cambiar de página falla en el navegador (#155). En el servidor onLine no existe.
	const sinRed = $derived(!noEsta && globalThis.navigator?.onLine === false);
	// El panel habla de usted y la tienda de tú
	const enPanel = $derived(page.route.id?.startsWith('/[panel]'));
	const reintentar = () => goto(page.url.href, { replace: true });
	// El 404 genérico (y el del panel) viene en inglés: solo se muestran los mensajes propios
	const mensaje = $derived(
		page.error?.message && page.error.message !== 'Not Found'
			? page.error.message
			: 'Esta página no está'
	);
</script>

<svelte:window ononline={() => sinRed && reintentar()} />
<svelte:head>
	<title>{noEsta ? 'No está' : sinRed ? 'Sin conexión' : 'Algo falló'} · Ortiiz Moda Studio</title>
</svelte:head>

<main class="tienda lado-base">
	<span class="circulo" aria-hidden="true"><Icono nombre="percha" tamano={32} /></span>
	<h1 class="t2">{noEsta ? mensaje : sinRed ? 'Sin conexión' : 'Algo falló'}</h1>
	<p class="muted">
		{noEsta
			? 'Puede que ya no esté disponible o que el link venga incompleto.'
			: sinRed
				? enPanel
					? 'Revise su internet. La página carga sola cuando vuelva.'
					: 'Revisa tu internet. La página carga sola cuando vuelva, y tu bolsa sigue guardada.'
				: `${enPanel ? 'Intente' : 'Intenta'} de nuevo en un momento.`}
	</p>
	{#if sinRed}
		<button class="btn" type="button" onclick={reintentar}>Intentar de nuevo</button>
	{:else}
		<a class="btn" href="/">Ver los catálogos</a>
	{/if}
</main>

<style>
	main {
		display: grid;
		align-content: center;
		justify-items: center;
		gap: 12px;
		padding: 24px;
		text-align: center;
	}
	.btn {
		width: auto;
	}
	.circulo {
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		border-radius: 50%;
		background: var(--soft);
		color: var(--ink);
	}
</style>
