<script lang="ts">
	import { page } from '$app/state';
	import { tamano } from '#lib/tamano.ts';

	let { data, children } = $props();

	// En Ajustes se ve el detalle; en las demás pantallas, solo el aviso desde el 80 % (#64)
	const espacio = $derived(
		data.espacio?.estado !== 'bien' && !page.route.id?.endsWith('/ajustes') ? data.espacio : null
	);
</script>

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
	<!-- base/bg claro y oscuro (docs/diseno.md): el meta no acepta variables CSS -->
	<meta name="theme-color" media="(prefers-color-scheme: light)" content="#F7F3EE" />
	<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#121011" />
	<link rel="apple-touch-icon" href="/icono-180.png" />
	<!-- Instalable (RA-10): use-credentials para que el manifest viaje con la cookie de sesión -->
	{#if data.conSesion}
		<link
			rel="manifest"
			href="/{page.params.panel}/manifest.webmanifest"
			crossorigin="use-credentials"
		/>
	{/if}
</svelte:head>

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

<style>
	.espacio {
		margin: 0;
		padding: 12px 16px;
		border-left: 3px solid var(--estado-agotado);
		background: var(--surface);
		color: var(--ink);
	}
</style>
