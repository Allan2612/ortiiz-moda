<!-- Título, descripción y vista previa al compartir (RT-11): lo que muestra WhatsApp al pegar el link.
     Las imágenes van con dirección completa; sin foto, la imagen de la marca (static/og.png). -->
<script lang="ts">
	import { page } from '$app/state';

	let {
		titulo,
		descripcion,
		imagen,
		ruta
	}: {
		titulo: string;
		descripcion: string;
		/** Dirección completa de una foto; sin ella, la de la marca */
		imagen?: string | null;
		/** Ruta canónica, sin filtros ni ?de=; por defecto la de la página */
		ruta?: string;
	} = $props();

	const SITIO = 'Ortiiz Moda Studio';
	const completo = $derived(titulo === SITIO ? titulo : `${titulo} · ${SITIO}`);
	const url = $derived(`${page.url.origin}${ruta ?? page.url.pathname}`);
</script>

<svelte:head>
	<title>{completo}</title>
	<meta name="description" content={descripcion} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={SITIO} />
	<meta property="og:locale" content="es_CR" />
	<meta property="og:title" content={titulo} />
	<meta property="og:description" content={descripcion} />
	<meta property="og:url" content={url} />
	{#if imagen}
		<meta property="og:image" content={imagen} />
	{:else}
		<meta property="og:image" content="{page.url.origin}/og.png" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
	{/if}
	<meta property="og:image:alt" content={titulo} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
