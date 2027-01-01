<!-- Agenda (#262, #263, D-102). Arriba, buscar una cita por la referencia que la persona manda con el SINPE, y
     las que esperan el pago. Después, el calendario del mes: cada día con un punto por espacio (libre,
     solicitado en amarillo, reservado en verde). Al tocar un día se ven sus espacios y se abre otro. -->
<script lang="ts">
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';
	import PestanasTatuajes from '../PestanasTatuajes.svelte';
	import {
		diaLargo,
		hora,
		NOMBRE_ESTADO,
		nombreMes,
		momento,
		semanasDelMes,
		sumarMeses
	} from '#lib/agenda.ts';
	import { fechaCorta } from '#lib/estado.ts';
	import { precio } from '#lib/precio.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const hoy = $derived(data.ahora.slice(0, 10));
	const semanas = $derived(semanasDelMes(data.mes));
	const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
	const porDia = $derived(
		data.espacios.reduce(
			(m, x) => m.set(x.dia, [...(m.get(x.dia) ?? []), x]),
			new Map<string, typeof data.espacios>()
		)
	);
	const delDia = $derived(data.dia ? (porDia.get(data.dia) ?? []) : []);
	const v = $derived(form?.valores);
	const e = $derived(form?.errores ?? {});
	const AVISOS: Record<string, string> = {
		abierto: 'Se abrió el espacio.',
		cerrado: 'Se cerró el espacio.'
	};
	const aviso = $derived(AVISOS[page.url.searchParams.get('aviso') ?? ''] ?? '');

	function resumen(dia: string) {
		const es = porDia.get(dia) ?? [];
		if (!es.length) return diaLargo(dia);
		const cuenta = (estado: string | null) => es.filter((x) => x.estado === estado).length;
		const partes = [
			es.length === 1 ? '1 espacio' : `${es.length} espacios`,
			cuenta(null) && `${cuenta(null)} libre${cuenta(null) > 1 ? 's' : ''}`,
			cuenta('solicitada') &&
				`${cuenta('solicitada')} solicitada${cuenta('solicitada') > 1 ? 's' : ''}`,
			cuenta('reservada') &&
				`${cuenta('reservada')} reservada${cuenta('reservada') > 1 ? 's' : ''}`,
			cuenta('hecha') && `${cuenta('hecha')} hecha${cuenta('hecha') > 1 ? 's' : ''}`
		];
		return `${diaLargo(dia)}: ${partes.filter(Boolean).join(', ')}`;
	}
</script>

<svelte:head>
	<title>Agenda · Panel</title>
</svelte:head>

<main class="lado-base">
	<PestanasTatuajes />
	<header class="cabeza">
		<h1 class="t1">Agenda</h1>
		<a class="lnk small" href="{panel}/agenda/citas">Todas las citas</a>
	</header>

	<form class="busca" role="search" method="GET" action="{panel}/agenda/citas">
		<label class="solo-lectores" for="q">Buscar una cita</label>
		<Icono nombre="buscar" tamano={18} />
		<input
			id="q"
			name="q"
			type="search"
			enterkeyhint="search"
			autocomplete="off"
			placeholder="Ej.: C-4827 o Ana"
		/>
		<button class="btn sec buscar">Buscar</button>
	</form>

	{#if data.faltan.length}
		<p class="falta small">
			La página de pedir cita no muestra su {data.faltan.join(' ni su ')}:
			<a class="lnk" href="{panel}/ajustes">agréguelo en Ajustes</a>.
		</p>
	{/if}

	{#if data.porConfirmar.length}
		<section aria-labelledby="pendientes-titulo">
			<h2 id="pendientes-titulo" class="eyebrow titulo">
				Por confirmar · <span class="num">{data.porConfirmar.length}</span>
			</h2>
			<ul class="lista">
				{#each data.porConfirmar as c (c.id)}
					<li>
						<a class="fila" href="{panel}/agenda/citas/{c.id}">
							<span>
								<span class="tag solicitada">Solicitada</span>
								<span class="fuerte num">C-{c.referencia}</span>
								<span class="small">· {c.nombre}</span>
							</span>
							<span class="small num">
								{fechaCorta(c.dia)}, {hora(c.inicio)} · {precio(c.adelanto)}
							</span>
							<span class="small muted">Pedida {momento(c.creada)}</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if data.porMarcar.length}
		<section aria-labelledby="marcar-titulo">
			<h2 id="marcar-titulo" class="eyebrow titulo">
				Por marcar como hechas · <span class="num">{data.porMarcar.length}</span>
			</h2>
			<ul class="lista">
				{#each data.porMarcar as c (c.id)}
					<li>
						<a class="fila" href="{panel}/agenda/citas/{c.id}">
							<span>
								<span class="tag reservada">Reservada</span>
								<span class="fuerte num">C-{c.referencia}</span>
								<span class="small">· {c.nombre}</span>
							</span>
							<span class="small num">{fechaCorta(c.dia)}, {hora(c.inicio)}</span>
							<span class="small muted">Anote cuánto cobró</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<div class="mes-y-dia">
		<section class="calendario" aria-labelledby="mes-titulo">
			<div class="mes">
				<a
					class="icono"
					href="?mes={sumarMeses(data.mes, -1)}"
					aria-label="Mes anterior"
					data-sveltekit-replacestate
					data-sveltekit-noscroll
				>
					<Icono nombre="atras" />
				</a>
				<h2 id="mes-titulo" class="t3 nombre-mes">{nombreMes(data.mes)}</h2>
				<a
					class="icono"
					href="?mes={sumarMeses(data.mes, 1)}"
					aria-label="Mes siguiente"
					data-sveltekit-replacestate
					data-sveltekit-noscroll
				>
					<Icono nombre="siguiente" />
				</a>
			</div>
			<table>
				<thead>
					<tr>
						{#each DIAS as nombre (nombre)}
							<th scope="col" class="small muted">
								<abbr title={nombre}>{nombre === 'miércoles' ? 'X' : nombre[0].toUpperCase()}</abbr>
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each semanas as semana, s (s)}
						<tr>
							{#each semana as d, i (i)}
								<td>
									{#if d}
										<a
											class="dia"
											class:hoy={d === hoy}
											class:pasado={d < hoy}
											href="?dia={d}#dia-titulo"
											aria-label={resumen(d)}
											aria-current={d === data.dia ? 'date' : undefined}
											data-sveltekit-replacestate
										>
											<span class="num">{Number(d.slice(8))}</span>
											<span class="puntos" aria-hidden="true">
												{#each porDia.get(d) ?? [] as x (x.id)}
													<i class="punto {x.estado ?? 'libre'}"></i>
												{/each}
											</span>
										</a>
									{/if}
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
			<p class="leyenda small muted" aria-hidden="true">
				<span><i class="punto libre"></i>Libre</span>
				<span><i class="punto solicitada"></i>Solicitada</span>
				<span><i class="punto reservada"></i>Reservada</span>
				<span><i class="punto hecha"></i>Hecha</span>
			</p>
			{#if data.mesCobrado.citas}
				<p class="cobrado small">
					En {nombreMes(data.mes).replace(/ de \d+$/, '')}:
					{data.mesCobrado.citas === 1 ? '1 cita hecha' : `${data.mesCobrado.citas} citas hechas`} ·
					<strong class="num">{precio(data.mesCobrado.cobrado)}</strong> cobrados
				</p>
			{/if}
			{#if !data.espacios.length}
				<p class="small muted vacio">No hay espacios abiertos en este mes.</p>
			{/if}
		</section>

		{#if data.dia}
			<section class="del-dia" aria-labelledby="dia-titulo">
				<h2 id="dia-titulo" class="t3 primera">{diaLargo(data.dia)}</h2>
				<!-- Al abrir o cerrar se vuelve aquí (#dia-titulo): el aviso y los errores quedan a la vista -->
				<p class="aviso small" class:error={!!form?.error} role="status">{form?.error ?? aviso}</p>
				{#if delDia.length}
					<ul class="lista">
						{#each delDia as x (x.id)}
							<li class="espacio">
								<span class="horas">
									<span class="fuerte num">{hora(x.inicio)} a {hora(x.fin)}</span>
									<span class="small muted num">Adelanto {precio(x.adelanto)}</span>
								</span>
								{#if x.citaId && x.estado}
									<a class="small quien" href="{panel}/agenda/citas/{x.citaId}">
										<span class="tag {x.estado}">{NOMBRE_ESTADO[x.estado]}</span>
										<span><span class="num">C-{x.referencia}</span> · {x.nombre}</span>
									</a>
								{:else}
									<span class="tag">Libre</span>
									<form method="POST" action="?dia={data.dia}&/cerrar#dia-titulo">
										<input type="hidden" name="id" value={x.id} />
										<input type="hidden" name="dia" value={x.dia} />
										<button
											class="btn sec cerrar"
											aria-label="Cerrar el espacio de {hora(x.inicio)}"
										>
											Cerrar
										</button>
									</form>
								{/if}
							</li>
						{/each}
					</ul>
				{:else}
					<p class="small muted vacio">No hay espacios abiertos este día.</p>
				{/if}

				{#if data.dia >= hoy}
					<form class="abrir" method="POST" action="?dia={data.dia}&/abrir#dia-titulo" novalidate>
						<h3 class="fuerte">Abrir un espacio</h3>
						<input type="hidden" name="dia" value={data.dia} />
						{#if e.dia}<p class="error">{e.dia}</p>{/if}
						<div class="horas-campos">
							<div class="campo">
								<label for="inicio">Desde</label>
								<input
									id="inicio"
									name="inicio"
									type="time"
									class="entrada"
									required
									value={v?.inicio ?? ''}
									aria-invalid={!!e.inicio}
									aria-describedby={e.inicio ? 'inicio-error' : undefined}
								/>
								{#if e.inicio}<p id="inicio-error" class="error">{e.inicio}</p>{/if}
							</div>
							<div class="campo">
								<label for="fin">Hasta</label>
								<input
									id="fin"
									name="fin"
									type="time"
									class="entrada"
									required
									value={v?.fin ?? ''}
									aria-invalid={!!e.fin}
									aria-describedby={e.fin ? 'fin-error' : undefined}
								/>
								{#if e.fin}<p id="fin-error" class="error">{e.fin}</p>{/if}
							</div>
						</div>
						<div class="campo">
							<label for="adelanto">Adelanto para reservar (₡)</label>
							<input
								id="adelanto"
								name="adelanto"
								class="entrada num"
								inputmode="numeric"
								autocomplete="off"
								placeholder="Ej.: 20000"
								value={v?.adelanto ?? data.adelanto ?? ''}
								aria-invalid={!!e.adelanto}
								aria-describedby={e.adelanto ? 'adelanto-error' : undefined}
							/>
							{#if e.adelanto}<p id="adelanto-error" class="error">{e.adelanto}</p>{/if}
						</div>
						<button class="btn">Abrir espacio</button>
					</form>
				{:else}
					<p class="small muted vacio">Este día ya pasó.</p>
				{/if}
			</section>
		{:else}
			<p class="small muted vacio">Toque un día para ver sus espacios o abrir uno.</p>
		{/if}
	</div>
</main>

<style>
	main {
		/* barra de secciones (61 px) */
		padding-bottom: calc(96px + env(safe-area-inset-bottom));
	}
	.cabeza {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 16px 16px 0;
	}
	.cabeza .lnk {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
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
		min-height: 44px;
		padding: 0 12px;
	}
	.titulo {
		padding: 20px 16px 8px;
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
	.calendario {
		margin-top: 16px;
		padding: 0 8px;
	}
	.mes {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.nombre-mes::first-letter {
		text-transform: uppercase;
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}
	th {
		height: 28px;
		font-weight: 500;
	}
	abbr {
		text-decoration: none;
	}
	td {
		padding: 2px;
	}
	.dia {
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 4px;
		height: 52px;
		padding-top: 8px;
		border-radius: 2px;
	}
	.dia:hover {
		background: var(--soft);
	}
	.dia.pasado {
		color: var(--muted);
	}
	.dia.hoy .num {
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.dia[aria-current='date'] {
		background: var(--accent);
		color: var(--on-accent);
	}
	.puntos {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 3px;
		max-width: 36px;
	}
	.punto {
		display: inline-block;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--muted);
	}
	.punto.libre {
		background: transparent;
		border: 1.5px solid currentColor;
	}
	.punto.solicitada {
		background: var(--estado-pendiente-fondo);
		border: 1px solid var(--estado-pendiente);
	}
	.punto.reservada {
		background: var(--estado-ok);
	}
	.punto.hecha {
		background: var(--ink);
	}
	.cobrado {
		padding: 8px 8px 0;
	}
	.dia[aria-current='date'] .punto {
		outline: 1.5px solid var(--on-accent);
	}
	/* En el día elegido el fondo es el acento: la hecha (color de la letra) se perdía, sale relleno claro */
	.dia[aria-current='date'] .punto.hecha {
		background: var(--on-accent);
	}
	.leyenda {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		padding: 8px 8px 0;
	}
	.leyenda span {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.del-dia {
		margin-top: 16px;
	}
	.primera {
		padding: 8px 16px 12px;
	}
	.primera::first-letter {
		text-transform: uppercase;
	}
	.espacio {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 12px;
		min-height: 64px;
		padding: 8px 16px;
	}
	.horas {
		display: grid;
		gap: 2px;
	}
	.quien {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
	.espacio > .tag {
		margin-left: auto;
	}
	.cerrar {
		min-height: 44px;
		padding: 0 12px;
	}
	.vacio {
		padding: 12px 16px;
	}
	.abrir {
		display: grid;
		gap: 14px;
		margin: 16px;
		padding: 16px;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.horas-campos {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.falta {
		margin: 12px 16px 0;
		padding: 10px 12px;
		border: 1px solid var(--estado-pendiente);
		border-radius: 2px;
	}
	#dia-titulo {
		scroll-margin-top: 8px;
	}
	@media (min-width: 1024px) {
		/* Calendario y día lado a lado: el día elegido se ve sin bajar */
		.mes-y-dia {
			display: grid;
			grid-template-columns: minmax(0, 480px) minmax(0, 440px);
			gap: 0 24px;
			align-items: start;
		}
	}
</style>
