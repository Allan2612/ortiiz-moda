<!-- Todas las citas (#262): las más recientes (por día de la cita) primero. Se busca por la referencia que la
     persona manda con el SINPE ("C-4827" o "4827"), por nombre o WhatsApp, y se filtra por estado. -->
<script lang="ts">
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { hora, NOMBRE_ESTADO } from '#lib/agenda.ts';
	import { fechaCorta } from '#lib/estado.ts';
	import { precio } from '#lib/precio.ts';

	let { data } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const FILTROS = [
		[null, 'Todas'],
		['solicitada', 'Solicitadas'],
		['reservada', 'Reservadas'],
		['hecha', 'Hechas'],
		['descartada', 'Descartadas'],
		['cancelada', 'Canceladas']
	] as const;

	function enlace(cambio: { estado?: string | null; ver?: number }) {
		const q = new URLSearchParams();
		if (data.q) q.set('q', data.q);
		const estado = 'estado' in cambio ? cambio.estado : data.estado;
		if (estado) q.set('estado', estado);
		if (cambio.ver) q.set('ver', String(cambio.ver));
		return `?${q}`;
	}
</script>

<svelte:head>
	<title>Citas · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href="{panel}/agenda" aria-label="Volver a la agenda">
			<Icono nombre="atras" />
		</a>
		<h1 class="fuerte">Citas</h1>
	</header>

	<form class="busca" role="search" method="GET">
		<label class="solo-lectores" for="q">Buscar una cita</label>
		<Icono nombre="buscar" tamano={18} />
		<input
			id="q"
			name="q"
			type="search"
			enterkeyhint="search"
			autocomplete="off"
			placeholder="Ej.: C-4827 o Ana"
			value={data.q}
		/>
		{#if data.estado}<input type="hidden" name="estado" value={data.estado} />{/if}
		<button class="btn sec buscar">Buscar</button>
	</form>

	<nav class="chips" aria-label="Filtrar por estado">
		{#each FILTROS as [estado, nombre] (nombre)}
			<a
				class="chip"
				href={enlace({ estado })}
				aria-current={data.estado === estado ? 'page' : undefined}
				data-sveltekit-replacestate
				data-sveltekit-reset="false"
			>
				{nombre}
			</a>
		{/each}
	</nav>

	<p class="small muted cuenta" role="status">
		{data.total === 1 ? '1 cita' : `${data.total} citas`}{data.q ? ` con "${data.q}"` : ''}
	</p>

	{#if data.citas.length}
		<ul class="lista">
			{#each data.citas as c (c.id)}
				<li>
					<a class="fila" href="{panel}/agenda/citas/{c.id}">
						<span>
							<span class="tag {c.estado}">{NOMBRE_ESTADO[c.estado]}</span>
							<span class="fuerte num">C-{c.referencia}</span>
							<span class="small">· {c.nombre}</span>
						</span>
						<span class="small muted num">
							{fechaCorta(c.dia)}, {hora(c.inicio)} · {precio(c.adelanto)}
						</span>
					</a>
				</li>
			{/each}
		</ul>
		<VerMas
			mostradas={data.citas.length}
			total={data.total}
			que="citas"
			enlace={(ver) => enlace({ ver })}
		/>
	{:else if data.q || data.estado}
		<p class="small vacio">
			No hay citas así. <a class="lnk" href="{panel}/agenda/citas">Ver todas</a>
		</p>
	{:else}
		<p class="small muted vacio">
			Todavía no hay citas. Abra espacios en la <a class="lnk" href="{panel}/agenda">agenda</a> y la gente
			los pide desde la página de tatuajes.
		</p>
	{/if}
</main>

<style>
	main {
		padding-bottom: calc(96px + env(safe-area-inset-bottom));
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
		padding: 0 4px 0 14px;
		border: 1px solid var(--muted);
		border-radius: 2px;
		background: var(--surface);
		color: var(--muted);
	}
	.busca:focus-within {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.busca input {
		flex: 1;
		min-width: 0;
		min-height: 48px;
		border: 0;
		background: none;
		color: var(--ink);
		font-size: 16px;
		outline: none;
	}
	.buscar {
		flex: none;
		width: auto;
		min-height: 40px;
		padding: 0 12px;
	}
	.chips {
		display: flex;
		gap: 8px;
		margin-top: 12px;
		padding: 0 16px;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		flex: none;
		height: 44px;
		padding: 0 14px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font-size: 13px;
		white-space: nowrap;
	}
	.chip[aria-current='page'] {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}
	.cuenta {
		padding: 12px 16px 8px;
	}
	.lista {
		list-style: none;
		border-top: 1px solid var(--line);
	}
	.lista > li {
		border-bottom: 1px solid var(--line);
	}
	.fila {
		display: grid;
		gap: 4px;
		padding: 12px 16px;
	}
	.fila:hover {
		background: var(--soft);
	}
	.vacio {
		padding: 16px;
	}
</style>
