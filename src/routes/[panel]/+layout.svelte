<script lang="ts">
	import { page } from '$app/state';
	import NavPanel from '#lib/components/NavPanel.svelte';
	import { tamano } from '#lib/tamano.ts';

	let { data, children } = $props();

	// Las secciones del celular: las únicas con la barra abajo, como antes (D-061)
	const SECCIONES = [
		'/ventas',
		'/ventas/historial',
		'/productos',
		'/catalogos',
		'/promos',
		'/ajustes'
	];
	// Listas, resumen y la ficha de la prenda (fotos y datos lado a lado) llegan a 1040 px; lo demás
	// (formularios y listas que se ordenan arrastrando), a 640
	const LISTAS = ['/ventas', '/ventas/historial', '/productos', '/promos', '/productos/[numero]'];
	// Formularios largos que desde 1440 px van en dos columnas (#135); los cortos siguen en 640
	const MEDIANAS = ['/ajustes', '/catalogos', '/catalogos/[id]', '/ventas/nueva', '/promos/[id]'];

	const ruta = $derived(page.route.id?.slice('/[panel]'.length) ?? '');
	// Sin menú: la entrada y la hoja de etiquetas, que se imprime
	const menu = $derived(ruta !== '/entrar' && ruta !== '/productos/etiquetas');
	// Al marcar etiquetas, la barra de imprimir ocupa el lugar de la de secciones
	const abajo = $derived(
		SECCIONES.includes(ruta) && !(ruta === '/productos' && page.url.searchParams.has('marcar'))
	);

	// En Ajustes se ve el detalle; en las demás pantallas, solo el aviso desde el 80 % (#64)
	const espacio = $derived(
		data.espacio?.estado !== 'bien' && !page.route.id?.endsWith('/ajustes') ? data.espacio : null
	);
</script>

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
	<!-- Instalable (RA-10): en Android con el manifest; en iPhone, "Agregar a inicio" usa estos dos -->
	<link rel="manifest" href="/{page.params.panel}/manifest.webmanifest" />
	<link rel="apple-touch-icon" href="/icono-180.png" />
	<meta name="apple-mobile-web-app-title" content="Ortiiz" />
</svelte:head>

<!-- Desde 1024 px el contenido va a la derecha del menú, con el aviso del espacio en su columna -->
<div
	class:columna={menu}
	class:angosta={menu && !LISTAS.includes(ruta)}
	class:mediana={menu && MEDIANAS.includes(ruta)}
>
	{#if espacio}
		<p class="espacio small" role="status">
			{#if espacio.estado === 'lleno'}
				<span class="fuerte">Se llenó el espacio gratis para fotos.</span> No se pueden subir más hasta
				borrar algunas.
			{:else}
				<span class="fuerte">
					Las fotos usan el {Math.round(espacio.fraccion * 100)} % del espacio gratis.
				</span>
				Quedan {tamano(espacio.quedan)}.
			{/if}
			<a class="lnk" href="/{page.params.panel}/ajustes#espacio">Ver espacio</a>
		</p>
	{/if}

	{@render children()}
</div>

<!-- Después del contenido: en el celular el orden con Tab sigue siendo el de antes -->
{#if menu}<NavPanel {abajo} />{/if}

<style>
	.espacio {
		margin: 0;
		padding: 12px 16px;
		border-left: 3px solid var(--estado-agotado);
		background: var(--surface);
		color: var(--ink);
	}
	@media (min-width: 1024px) {
		.columna {
			margin-left: 232px;
			padding: 0 24px;
		}
		/* Alineado a la izquierda, junto al menú: el título no salta al pasar de una lista a un formulario */
		.columna > :global(*) {
			max-width: 1040px;
		}
		.angosta > :global(*) {
			max-width: 640px;
		}
		/* Sin barra abajo ni botón flotante: fuera el relleno que cada página les reservaba */
		.columna > :global(main) {
			padding-bottom: 32px;
		}
	}
	/* Pantallas grandes (#135): listas hasta 1320 px y formularios largos hasta 1040, en dos columnas */
	@media (min-width: 1440px) {
		.columna {
			padding: 0 32px;
		}
		.columna > :global(*) {
			max-width: 1320px;
		}
		.angosta > :global(*) {
			max-width: 640px;
		}
		.mediana > :global(*) {
			max-width: 1040px;
		}
	}
</style>
