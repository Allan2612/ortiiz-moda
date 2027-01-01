<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Confirmar from '#lib/components/Confirmar.svelte';
	import NavPanel from '#lib/components/NavPanel.svelte';
	import { pregunta } from '#lib/confirmar.svelte.ts';
	import { fechaCorta } from '#lib/estado.ts';
	import { tamano } from '#lib/tamano.ts';

	let { data, children } = $props();

	// Una pregunta abierta no sigue en otra página (Atrás con ella abierta): se cancela. "Salir sin guardar"
	// se abre sobre una navegación cancelada, que no llega aquí.
	afterNavigate(() => pregunta.actual?.responder(false));

	// Que el teclado no tape el campo (#222): al escribir, si el campo queda debajo del teclado o de la barra
	// fija de abajo, se lleva al centro de lo que se ve. El navegador solo lo deja justo en el borde.
	onMount(() => {
		const vista = window.visualViewport;
		let campo: HTMLElement | null = null;
		const aLaVista = () => {
			if (!campo || document.activeElement !== campo) return;
			const barra = document.querySelector('[data-barra-fija]')?.getBoundingClientRect();
			const fondo = Math.min(
				(vista?.offsetTop ?? 0) + (vista?.height ?? innerHeight),
				barra?.height ? barra.top : Infinity
			);
			const r = campo.getBoundingClientRect();
			if (r.bottom > fondo - 8 || r.top < 64) {
				const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
				campo.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
			}
		};
		const alEnfocar = (e: FocusEvent) => {
			const t = e.target as HTMLElement;
			if (!t.matches?.('input:not([type=radio],[type=checkbox],[type=hidden]), textarea, select'))
				return;
			campo = t;
			// El teclado tarda en abrir; si achica la pantalla, también avisa con resize
			setTimeout(aLaVista, 300);
		};
		document.addEventListener('focusin', alEnfocar);
		vista?.addEventListener('resize', aLaVista);
		return () => {
			document.removeEventListener('focusin', alEnfocar);
			vista?.removeEventListener('resize', aLaVista);
		};
	});

	// Las secciones del celular: las únicas con la barra abajo, como antes (D-061)
	const SECCIONES = [
		'/ventas',
		'/ventas/historial',
		'/productos',
		'/catalogos',
		'/promos',
		'/tatuajes',
		'/agenda',
		'/agenda/citas',
		'/ajustes'
	];
	// Listas, resumen y la ficha de la prenda (fotos y datos lado a lado) llegan a 1040 px; lo demás
	// (formularios y listas que se ordenan arrastrando), a 640
	const LISTAS = [
		'/ventas',
		'/ventas/historial',
		'/productos',
		'/promos',
		'/productos/[numero]',
		'/agenda',
		'/agenda/citas'
	];
	// Angostas hasta 1439 px que desde 1440 se reparten en columnas o tarjetas (D-086): unas a todo el ancho
	// y los formularios de dos columnas a 1200. Los formularios cortos quedan en 720
	const ANCHAS = [
		'/ajustes',
		'/tatuajes',
		'/catalogos',
		'/catalogos/[id]',
		'/catalogos/[id]/agregar',
		'/productos/[numero]/existencias'
	];
	const MEDIANAS = ['/ajustes/tipos', '/ventas/nueva', '/promos/[id]'];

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
	class:ancha={menu && ANCHAS.includes(ruta)}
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

	{#if data.respaldo?.atrasado}
		<!-- #215: si el respaldo diario falla, se ve en todas las pantallas y no solo en el log -->
		<p class="espacio small" role="status">
			<span class="fuerte">
				{data.respaldo.ultimo
					? `No se respalda la información desde el ${fechaCorta(data.respaldo.ultimo)}.`
					: 'Todavía no se respalda la información.'}
			</span>
			Avísele a quien le instaló la tienda.
		</p>
	{/if}

	{@render children()}
</div>

<!-- Después del contenido: en el celular el orden con Tab sigue siendo el de antes -->
{#if menu}<NavPanel {abajo} />{/if}

<!-- La pregunta de confirmar() (borrar, salir sin guardar): una a la vez -->
{#if pregunta.actual}
	{#key pregunta.actual}
		<Confirmar {...pregunta.actual} onrespuesta={pregunta.actual.responder} />
	{/key}
{/if}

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
	/* Pantallas grandes (D-086): el contenido se centra y llega a 1680 px, como la tienda */
	@media (min-width: 1440px) {
		.columna {
			padding: 0 32px;
		}
		.columna > :global(*) {
			max-width: 1680px;
			margin-inline: auto;
		}
		.angosta > :global(*) {
			max-width: 720px;
		}
		.mediana > :global(*) {
			max-width: 1200px;
		}
		.ancha > :global(*) {
			max-width: 1680px;
		}
	}
	/* En un monitor de 2560 px todo crece 25 %, también el menú (NavPanel): la letra de 14 px queda chica a esa
	   distancia. Solo en pantalla: las etiquetas se imprimen a tamaño real */
	@media screen and (min-width: 2200px) {
		div {
			zoom: 1.25;
		}
		div > :global(main) {
			min-height: calc(100dvh / 1.25);
		}
	}
</style>
