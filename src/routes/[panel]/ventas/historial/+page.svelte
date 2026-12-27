<!-- Historial de ventas (RV-05): por día, con el total del día; las anuladas se ven tachadas y no suman.
     La búsqueda va en la URL (sirve sin JavaScript). -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import EstadoVacio from '#lib/components/EstadoVacio.svelte';
	import FilaVenta from '#lib/components/FilaVenta.svelte';
	import CampoBusqueda from '../../CampoBusqueda.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { nombreDia } from '#lib/estado.ts';
	import { precio } from '#lib/precio.ts';

	let { data } = $props();

	const panel = $derived(`/${page.params.panel}`);

	const vendidas = $derived(data.dias.reduce((n, d) => n + d.ventas.length, 0));
	function buscar(form: HTMLFormElement) {
		const q = String(new FormData(form).get('q') ?? '').trim();
		return goto(q ? `?q=${encodeURIComponent(q)}` : '?', { replace: true, reset: false });
	}
</script>

<svelte:head>
	<title>Historial de ventas · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href="{panel}/ventas" aria-label="Volver al resumen">
			<Icono nombre="atras" />
		</a>
		<h1 class="fuerte">Historial de ventas</h1>
	</header>

	<form
		class="busca"
		role="search"
		onsubmit={(e) => {
			e.preventDefault();
			buscar(e.currentTarget);
		}}
	>
		<label class="solo-lectores" for="q">Buscar por clienta o prenda</label>
		<CampoBusqueda
			valor={data.q}
			placeholder="Ej.: Ana o vestido rojo"
			anuncio={vendidas === 1 ? '1 venta' : `${vendidas} ventas${data.hayMas ? ' o más' : ''}`}
			onbuscar={buscar}
		/>
	</form>

	{#if data.dias.length === 0 && data.q}
		<p class="vacio small">
			No hay ventas con "{data.q}".
			<a class="lnk" href="{panel}/ventas/historial">Borrar la búsqueda</a>
		</p>
	{:else if data.dias.length === 0}
		<EstadoVacio
			icono="grafico"
			titulo="Todavía no hay ventas"
			texto="Anote cada venta con el número de la etiqueta: toma unos segundos y aquí verá qué se vende."
		>
			<a class="btn" href="{panel}/ventas/nueva">Anotar la primera venta</a>
		</EstadoVacio>
	{/if}

	{#each data.dias as d (d.fecha)}
		<section aria-labelledby="dia-{d.fecha}">
			<h2 id="dia-{d.fecha}" class="dia">
				<span class="eyebrow muted">{nombreDia(d.fecha)}</span>
				<span class="small num">{precio(d.total)}</span>
			</h2>
			<ul class="lista">
				{#each d.ventas as v (v.id)}
					<li><FilaVenta href="{panel}/ventas/{v.id}" venta={v} /></li>
				{/each}
			</ul>
		</section>
	{/each}

	{#if data.hayMas}
		<a
			class="btn sec mas"
			href="?{new URLSearchParams({
				...(data.q ? { q: data.q } : {}),
				mas: String(data.cuantas + data.paso)
			})}"
			data-sveltekit-replacestate
			data-sveltekit-reset="false"
		>
			Ver más ventas
		</a>
	{/if}

	<a class="fab" href="{panel}/ventas/nueva"><Icono nombre="mas" tamano={18} />Venta</a>
</main>

<style>
	main {
		/* barra de secciones (61 px) + botón flotante */
		padding-bottom: calc(140px + env(safe-area-inset-bottom));
	}
	.cabeza {
		display: flex;
		align-items: center;
		gap: 4px;
		height: 52px;
		padding: 0 8px;
		border-bottom: 1px solid var(--line);
	}
	.cabeza h1 {
		font-size: 16px;
		line-height: 20px;
	}
	/* Esta cabeza es una línea con borde: el botón de crear (app.css) va encima de su extremo derecho */
	@media (min-width: 1024px) {
		main > .cabeza {
			grid-column: 1 / -1;
		}
		.fab {
			align-self: center;
		}
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.busca {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 12px 16px 0;
		padding: 0 14px;
		border: 1px solid var(--muted);
		border-radius: 2px;
		background: var(--surface);
		color: var(--muted);
	}
	.busca:focus-within {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.dia {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding: 20px 16px 8px;
		font: inherit;
	}
	.lista {
		list-style: none;
		border-top: 1px solid var(--line);
	}
	/* Desde 768 px, en dos columnas (D-061); la fila llena su celda para que las líneas coincidan */
	@media (min-width: 768px) {
		.lista {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.lista li {
			display: grid;
		}
		.lista li:nth-child(odd) {
			border-right: 1px solid var(--line);
		}
	}
	.vacio {
		padding: 16px;
	}
	.mas {
		margin: 16px;
	}
	/* D-086: un día por columna, para que un día con una sola venta no deje media pantalla vacía */
	@media (min-width: 1440px) {
		main:has(> .fab) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 24px;
		}
		main:has(> .fab) > section {
			grid-column: auto;
		}
		main:has(> .fab) > .fab {
			grid-column: -2 / -1;
			justify-self: end;
		}
		.lista {
			grid-template-columns: minmax(0, 1fr);
		}
		.lista li:nth-child(odd) {
			border-right: 0;
		}
		.mas {
			justify-self: center;
			width: 420px;
		}
	}
	@media (min-width: 1800px) {
		main:has(> .fab) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
