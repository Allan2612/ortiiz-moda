<!-- A10 · Resumen de ventas (RV-06, RV-08), el inicio del panel. Cada cifra se compara con el mismo tramo
     del periodo anterior. El gráfico es de una sola serie, sin leyenda: al tocar una barra (o con el teclado)
     arriba dice el día y el monto; cada barra lo dice también al lector de pantalla. -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import EstadoVacio from '#lib/components/EstadoVacio.svelte';
	import FilaVenta from '#lib/components/FilaVenta.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { fechaCorta, nombreDia } from '#lib/estado.ts';
	import { precio } from '#lib/precio.ts';
	import { NOMBRE_PAGO } from '#lib/ventas.ts';

	let { data } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const r = $derived(data.rango);
	const aviso = $derived(
		page.url.searchParams.get('aviso') === 'guardada'
			? `Se guardó la venta de ${precio(Number(page.url.searchParams.get('total')))}.`
			: ''
	);
	const periodos = $derived([
		{ valor: 'semana', nombre: 'Semana' },
		{ valor: 'mes', nombre: data.periodo === 'mes' ? r.nombre : 'Mes' },
		{ valor: 'ano', nombre: data.periodo === 'ano' ? r.nombre : 'Año' }
	]);
	const cuentas = $derived(
		(
			[
				['visibles', 'Visibles'],
				['ocultos', 'Ocultas'],
				['apartadas', 'Apartadas'],
				['encargo', 'Por encargo'],
				['agotadas', 'Agotadas']
			] as const
		)
			.filter(([f]) => f !== 'agotadas' || data.inventario.tallasAgotadas !== null)
			.map(([filtro, nombre]) => ({ filtro, nombre }))
	);
	const porciento = (parte: number, total: number) =>
		total ? Math.round((parte / total) * 100) : 0;

	// Ventas por día (o por mes en el año)
	const etiqueta = (clave: string) =>
		data.rango.porMes
			? new Date(`${clave}-15T12:00:00Z`)
					.toLocaleDateString('es-CR', { month: 'short', timeZone: 'UTC' })
					.replace('.', '')
			: fechaCorta(clave);
	// Periodo sin ventas (hay en otros): el marco del gráfico lo dice y lleva a la última (#114)
	const sinVentas = $derived(
		data.periodo === 'semana'
			? 'Sin ventas esta semana'
			: `Sin ventas en ${data.periodo === 'mes' ? r.nombre.toLowerCase() : r.nombre}`
	);
	const ultima = $derived(
		data.ultimaVenta &&
			new Date(`${data.ultimaVenta}T12:00:00Z`).toLocaleDateString('es-CR', {
				day: 'numeric',
				month: 'long',
				year: data.ultimaVenta.slice(0, 4) === data.rango.hasta.slice(0, 4) ? undefined : 'numeric',
				timeZone: 'UTC'
			})
	);
	const max = $derived(Math.max(...data.barras.map((b) => b.total)));
	const mayor = $derived(data.barras.find((b) => b.total === max));
	let elegida = $state<number | null>(null);
	const barra = $derived(elegida === null ? null : data.barras[elegida]);

	const lado = $derived(data.lados.mujer + data.lados.hombre);
	const pagado = $derived(data.pagos.reduce((s, p) => s + p.total, 0));
	const maxCatalogo = $derived(data.catalogos[0]?.total ?? 0);
	const maxTop = $derived(data.top[0]?.unidades ?? 0);
</script>

<svelte:head>
	<title>Ventas · Panel</title>
</svelte:head>

{#snippet cambio(n: number | null)}
	{#if n !== null}
		<p class="delta" class:baja={n < 0}>
			<span aria-hidden="true">{n < 0 ? '▼' : '▲'}</span>
			<span class="solo-lectores">{n < 0 ? 'Baja' : 'Sube'}</span>
			{Math.abs(n)}&nbsp;% vs {r.antes}
		</p>
	{/if}
{/snippet}

{#snippet inventarioBloque()}
	<!-- #226: lo que hay. Cada cuenta lleva a Productos con ese filtro (las mismas cuentas que allá) -->
	<section class="bloque" aria-labelledby="inventario-titulo">
		<h2 id="inventario-titulo" class="t3">Inventario</h2>
		<ul class="cuentas">
			{#each cuentas as c (c.filtro)}
				<li>
					<a class="cifra" href="{panel}/productos?filtro={c.filtro}">
						<span class="xs muted">{c.nombre}</span>
						<span class="valor num">{data.inventario.cuentas[c.filtro]}</span>
						{#if c.filtro === 'agotadas' && data.inventario.tallasAgotadas}
							<span class="xs muted">
								{data.inventario.tallasAgotadas}
								{data.inventario.tallasAgotadas === 1 ? 'talla en 0' : 'tallas en 0'}
							</span>
						{/if}
					</a>
				</li>
			{/each}
			{#if data.inventario.unidades !== null}
				<li class="cifra">
					<span class="xs muted">En existencia</span>
					<span class="valor num">{data.inventario.unidades}</span>
					<span class="xs muted">unidades</span>
				</li>
				<li class="cifra">
					<span class="xs muted">Valor</span>
					<span class="valor num">{precio(data.inventario.valor ?? 0)}</span>
					<span class="xs muted">a precio de lista</span>
				</li>
			{/if}
		</ul>
	</section>
{/snippet}

<main class="lado-base">
	<header class="cabeza">
		<h1 class="t1">Ventas</h1>
		{#if data.ultimas.length}
			<a class="icono" href="{panel}/ventas/historial" aria-label="Historial de ventas">
				<Icono nombre="calendario" />
			</a>
		{/if}
	</header>

	<p class="aviso small" role="status">{aviso}</p>

	{#if data.ultimas.length === 0}
		<EstadoVacio
			icono="grafico"
			titulo="Todavía no hay ventas"
			texto="Anote cada venta con el número de la etiqueta: toma unos segundos y aquí verá qué se vende."
		>
			<a class="btn" href="{panel}/ventas/nueva">Anotar la primera venta</a>
		</EstadoVacio>
		<!-- Sin ventas también se ve lo que hay: la dueña puede no anotar ventas -->
		{#if data.inventario.cuentas.todos}{@render inventarioBloque()}{/if}
	{:else}
		<nav class="seg" aria-label="Periodo">
			{#each periodos as p (p.valor)}
				<a
					href="?periodo={p.valor}"
					aria-current={data.periodo === p.valor ? 'page' : undefined}
					data-sveltekit-replacestate
					data-sveltekit-reset="false"
				>
					{p.nombre}
				</a>
			{/each}
		</nav>

		<div class="cifras">
			<div class="cifra">
				<p class="xs muted">Vendido</p>
				<p class="valor num">{precio(data.ahora.total)}</p>
				{@render cambio(data.cambio.total)}
			</div>
			<div class="cifra">
				<p class="xs muted">Prendas</p>
				<p class="valor num">{data.ahora.prendas}</p>
				<p class="xs muted">
					{#if data.ahora.ventas}
						en {data.ahora.ventas}
						{data.ahora.ventas === 1 ? 'venta' : 'ventas'}
					{:else}
						sin ventas
					{/if}
				</p>
			</div>
			<div class="cifra">
				<p class="xs muted">Venta promedio</p>
				<p class="valor num">{data.ahora.ventas ? precio(data.ahora.promedio) : '—'}</p>
				{@render cambio(data.cambio.promedio)}
			</div>
			<div class="cifra">
				<p class="xs muted">Por lado</p>
				{#if lado}
					<div class="partes" aria-hidden="true">
						{#if data.lados.mujer}<i style="flex: {data.lados.mujer}"></i>{/if}
						{#if data.lados.hombre}<i style="flex: {data.lados.hombre}"></i>{/if}
					</div>
					<p class="xs muted">
						Mujer {porciento(data.lados.mujer, lado)}&nbsp;% · Hombre {porciento(
							data.lados.hombre,
							lado
						)}&nbsp;%
					</p>
				{:else}
					<p class="valor">—</p>
				{/if}
			</div>
		</div>

		<section class="bloque dias" aria-labelledby="dias-titulo">
			<div class="titulo">
				<h2 id="dias-titulo" class="t3">{r.porMes ? 'Ventas por mes' : 'Ventas por día'}</h2>
				<p class="xs muted num" aria-live="polite">
					{#if barra}
						{etiqueta(barra.clave)} · {precio(barra.total)}
					{:else if max > 0 && mayor}
						máx. {precio(max)} · {etiqueta(mayor.clave)}
					{/if}
				</p>
			</div>
			{#if data.ahora.ventas === 0}
				<div class="marco">
					<EstadoVacio
						compacto
						icono="grafico"
						titulo={sinVentas}
						texto={ultima ? `La última fue el ${ultima}.` : undefined}
					>
						{#if data.hacia === 'historial'}
							<a class="lnk" href="{panel}/ventas/historial">Ver el historial</a>
						{:else if data.hacia}
							<a
								class="lnk"
								href="?periodo={data.hacia}"
								data-sveltekit-replacestate
								data-sveltekit-reset="false"
							>
								{data.hacia === 'mes' ? 'Ver el mes' : 'Ver el año'}
							</a>
						{/if}
					</EstadoVacio>
				</div>
			{:else}
				<ul class="barras" onmouseleave={() => (elegida = null)}>
					{#each data.barras as b, i (b.clave)}
						<li>
							<button
								type="button"
								class="barra"
								class:cero={b.total === 0}
								class:elegida={elegida === i}
								style="--alto: {max ? (b.total / max) * 100 : 0}%"
								aria-label="{etiqueta(b.clave)}: {precio(b.total)}"
								onmouseenter={() => (elegida = i)}
								onfocus={() => (elegida = i)}
								onblur={() => (elegida = null)}
								onclick={() => (elegida = i)}
							></button>
						</li>
					{/each}
				</ul>
			{/if}
			<div class="eje xs muted" aria-hidden="true">
				<span>{etiqueta(data.barras[0].clave)}</span>
				<span>{etiqueta(data.barras.at(-1)!.clave)}</span>
			</div>
		</section>

		{#if data.top.length}
			<section class="bloque mas-vendido" aria-labelledby="top-titulo">
				<h2 id="top-titulo" class="t3">Lo más vendido</h2>
				<ol class="top">
					{#each data.top as t (t.referencia)}
						<li>
							{#if t.mini && PUBLIC_IMG_URL}
								<img class="mini" src="{PUBLIC_IMG_URL}/{t.mini}" alt="" loading="lazy" />
							{:else}
								<span class="mini sin-foto" aria-hidden="true">O</span>
							{/if}
							<div class="tx">
								<p class="small nombre"><span class="fuerte">{t.referencia}</span> {t.nombre}</p>
								<div class="pista" aria-hidden="true">
									<i style="width: {(t.unidades / maxTop) * 100}%"></i>
								</div>
							</div>
							<span class="small num">
								{t.unidades}<span class="solo-lectores">
									{t.unidades === 1 ? 'vendida' : 'vendidas'}
								</span>
							</span>
						</li>
					{/each}
				</ol>
			</section>
		{/if}

		{#if data.regalo?.clientas.length}
			{@const g = data.regalo}
			<section class="caja small" aria-labelledby="regalo-titulo">
				<h2 id="regalo-titulo" class="fuerte regalo">
					<Icono nombre="regalo" tamano={18} />Cerca de {g.regalo} de regalo
				</h2>
				<p>
					{g.clientas
						.map((c) =>
							c.lleva >= g.meta
								? `${c.nombre} ya llegó a ${c.lleva}`
								: `${c.nombre} lleva ${c.lleva} de ${g.meta}`
						)
						.join(' · ')}
				</p>
				<p class="xs muted">Prendas de la promo en ventas con nombre, este mes.</p>
			</section>
		{/if}

		{#if data.catalogos.length}
			<section class="bloque" aria-labelledby="catalogos-titulo">
				<h2 id="catalogos-titulo" class="t3">Por catálogo</h2>
				<ul class="top">
					{#each data.catalogos.slice(0, 6) as c (c.id)}
						<li>
							<div class="tx">
								<p class="small nombre">{c.nombre}</p>
								<div class="pista" aria-hidden="true">
									<i style="width: {(c.total / maxCatalogo) * 100}%"></i>
								</div>
							</div>
							<span class="small num">{precio(c.total)}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if pagado}
			<section class="bloque" aria-labelledby="pago-titulo">
				<h2 id="pago-titulo" class="t3">Pago</h2>
				<ul class="top">
					{#each data.pagos as p (p.pago)}
						<li>
							<div class="tx">
								<p class="small nombre">{NOMBRE_PAGO[p.pago]}</p>
								<div class="pista" aria-hidden="true">
									<i style="width: {(p.total / data.pagos[0].total) * 100}%"></i>
								</div>
							</div>
							<span class="small num">{porciento(p.total, pagado)}&nbsp;%</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if data.porAcabarse?.length}
			<section class="bloque" aria-labelledby="acabarse-titulo">
				<h2 id="acabarse-titulo" class="t3">Tallas por acabarse</h2>
				<ul class="acabarse">
					{#each data.porAcabarse as t (`${t.numero}-${t.talla}`)}
						<li>
							<a class="small" href="{panel}/productos/{t.numero}/existencias">
								<span class="nombre">{t.nombre} · {t.talla}</span>
								<span class="muted">{t.quedan === 1 ? 'queda 1' : `quedan ${t.quedan}`}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{@render inventarioBloque()}

		<section class="ultimas" aria-labelledby="ultimas-titulo">
			<div class="titulo">
				<h2 id="ultimas-titulo" class="t3">Últimas ventas</h2>
				<a class="lnk small" href="{panel}/ventas/historial">Ver todas</a>
			</div>
			<ul class="lista">
				{#each data.ultimas as v (v.id)}
					<li>
						<FilaVenta href="{panel}/ventas/{v.id}" venta={v} dia={nombreDia(v.fecha)} />
					</li>
				{/each}
			</ul>
		</section>

		<a class="fab" href="{panel}/ventas/nueva" aria-label="Nueva venta">
			<Icono nombre="mas" tamano={18} /><span>Venta</span>
		</a>
	{/if}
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
		padding: 16px 8px 0 16px;
	}
	.cabeza h1 {
		flex: 1;
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.seg {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		margin: 12px 16px 0;
		border: 1px solid var(--muted);
		border-radius: 2px;
	}
	.seg a {
		display: grid;
		place-items: center;
		height: 44px;
		color: inherit;
		text-decoration: none;
	}
	.seg a[aria-current] {
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 600;
	}
	.cifras {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 8px;
		padding: 16px 16px 0;
	}
	.cifra {
		display: grid;
		align-content: start;
		gap: 2px;
		padding: 10px 12px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
	}
	.cuentas {
		list-style: none;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 8px;
	}
	a.cifra {
		color: inherit;
		text-decoration: none;
	}
	@media (hover: hover) {
		a.cifra:hover {
			border-color: var(--muted);
		}
	}
	.valor {
		font-size: 20px;
		line-height: 26px;
		font-weight: 700;
		white-space: nowrap;
	}
	.delta {
		font-size: 12px;
		line-height: 16px;
		font-weight: 500;
		color: var(--estado-ok);
	}
	.delta.baja {
		color: var(--estado-agotado);
	}
	.xs {
		font-size: 12px;
		line-height: 16px;
	}
	.partes {
		display: flex;
		gap: 2px;
		height: 8px;
		margin: 6px 0 4px;
	}
	.partes i {
		background: var(--muted);
	}
	.partes i:first-child {
		background: var(--accent);
		border-radius: 4px 0 0 4px;
	}
	.partes i:last-child {
		border-radius: 0 4px 4px 0;
	}
	.partes i:only-child {
		border-radius: 4px;
	}
	.bloque {
		display: grid;
		gap: 12px;
		padding: 24px 16px 0;
	}
	.titulo {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
	}
	.barras {
		list-style: none;
		display: flex;
		align-items: flex-end;
		height: 120px;
		border-bottom: 1px solid var(--line);
	}
	.barras li {
		flex: 1;
		height: 100%;
		display: flex;
		align-items: flex-end;
	}
	.marco {
		display: grid;
		place-items: center;
		min-height: 120px;
		border-bottom: 1px solid var(--line);
	}
	/* Se toca toda la columna, también en un día de ₡0 (#154); lo que se ve es la barra de abajo */
	.barra {
		position: relative;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}
	.barra::before {
		content: '';
		position: absolute;
		inset: auto 1px 0;
		height: var(--alto);
		min-height: 2px;
		border-radius: 4px 4px 0 0;
		background: var(--accent);
	}
	.barra.cero::before {
		background: var(--line);
	}
	.barra.elegida::before {
		opacity: 0.7;
	}
	.barra:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.eje {
		display: flex;
		justify-content: space-between;
		margin-top: -6px;
	}
	.top {
		list-style: none;
		display: grid;
		grid-template-columns: minmax(0, 1fr); /* un nombre largo se corta, no ensancha la columna */
	}
	.top li {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 4px 0;
	}
	.mini {
		flex: none;
		width: 36px;
		height: 45px;
		object-fit: cover;
		border-radius: 2px;
		background: var(--soft);
	}
	.sin-foto {
		display: grid;
		place-items: center;
		color: var(--muted);
	}
	.tx {
		flex: 1;
		min-width: 0;
	}
	.nombre {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.pista {
		height: 6px;
		margin-top: 6px;
		border-radius: 3px;
		background: var(--soft);
	}
	.pista i {
		display: block;
		height: 100%;
		border-radius: 3px;
		background: var(--accent);
	}
	.caja {
		display: grid;
		gap: 4px;
		margin: 24px 16px 0;
		padding: 14px 16px;
		border-radius: 2px;
		background: var(--soft);
	}
	.regalo {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: inherit;
	}
	.acabarse {
		list-style: none;
		border-top: 1px solid var(--line);
	}
	.acabarse a {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		min-height: 44px;
		align-items: center;
		border-bottom: 1px solid var(--line);
		color: inherit;
		text-decoration: none;
	}
	.ultimas {
		padding-top: 24px;
	}
	.ultimas .titulo {
		padding: 0 16px 8px;
	}
	.lista {
		list-style: none;
		border-top: 1px solid var(--line);
	}

	/* Hasta 1023 px "+ Venta" flota: es un círculo de 52 px y el gráfico le deja libre su franja a la
	   derecha, así la barra de hoy nunca queda debajo, ni en un celular bajo ni con el aviso (#153) */
	@media (max-width: 1023px) {
		main > .fab {
			width: 52px;
			padding: 0;
			justify-content: center;
		}
		main > .fab span {
			display: none;
		}
		/* Solo las barras y su eje: sin ventas, el aviso va centrado a todo el ancho */
		section.dias :is(.barras, .barras + .eje) {
			margin-right: calc(52px + 8px);
		}
	}

	/* EP1 (≥ 1024 px): el resumen sin deslizar. Solo cambia la cuadrícula; el orden del DOM (y de lectura en el
	   celular) sigue igual. Las filas 1 a 5 van fijas; regalo, catálogo, pago y tallas se acomodan solas en
	   lo que quede libre y debajo. */
	@media (min-width: 1024px) {
		main:has(> .fab) {
			grid-template-columns: repeat(12, minmax(0, 1fr));
		}
		main:has(> .fab) > .cabeza {
			grid-area: 1 / 1 / 2 / 6;
		}
		main:has(> .fab) > .seg {
			grid-area: 1 / 6 / 2 / 11;
			align-self: end;
			margin: 0 0 0 16px;
		}
		main:has(> .fab) > .fab {
			grid-area: 1 / 11 / 2 / 13;
			justify-self: end;
		}
		.aviso {
			grid-row: 2;
		}
		.cifras {
			grid-row: 3;
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.bloque,
		.caja {
			grid-column: span 6;
		}
		.caja {
			align-self: start;
		}
		/* Junto a un bloque más alto (Inventario), el contenido queda arriba */
		.bloque {
			align-content: start;
		}
		section.dias {
			grid-area: 4 / 1 / 5 / -1;
		}
		.barras,
		.marco {
			height: 180px;
		}
		/* Sin ventas en el periodo no hay "Lo más vendido": lo libre a su lado lo toman las cajas de abajo */
		.ultimas {
			grid-area: 5 / 1 / 6 / 8;
		}
		section.mas-vendido {
			grid-area: 5 / 8 / 6 / -1;
			align-content: start;
		}
	}
	/* Sin ventas el bloque Inventario va solo, a lo ancho: las cuentas en una fila */
	@media (min-width: 1024px) {
		main:not(:has(> .fab)) .cuentas {
			grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
		}
	}
	@media (min-width: 1280px) {
		.bloque,
		.caja {
			grid-column: span 3;
		}
	}
	/* D-086: a la izquierda el gráfico y las listas; a la derecha, una columna con catálogo, pago y tallas. La
	   última fila toma el alto que sobra, para que las cajas no se separen */
	@media (min-width: 1440px) {
		main:has(> .fab) {
			grid-template-rows: repeat(8, auto) 1fr;
			column-gap: 16px;
		}
		.bloque,
		.caja {
			grid-column: 10 / -1;
			align-content: start;
		}
		section.dias {
			grid-column: 1 / 10;
		}
		.barras,
		.marco {
			height: 260px;
		}
		.ultimas {
			grid-area: 5 / 1 / 10 / 6;
		}
		section.mas-vendido {
			grid-area: 5 / 6 / 10 / 10;
		}
		main:not(:has(> .mas-vendido)) > .ultimas {
			grid-column: 1 / 10;
		}
		.valor {
			font-size: 26px;
			line-height: 32px;
		}
		.cifra {
			padding: 14px 16px;
		}
	}
</style>
