<!-- Ventas (RV-05): por día, con el total del día; las anuladas se ven tachadas y no suman. La búsqueda
     va en la URL (sirve sin JavaScript). "+ Venta" abre Nueva venta (A11). -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';
	import NavPanel from '#lib/components/NavPanel.svelte';
	import { diaCR, fechaCorta, sumarDias } from '#lib/estado.ts';
	import { precio } from '#lib/precio.ts';
	import { NOMBRE_PAGO } from '#lib/ventas.ts';

	let { data } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const hoy = diaCR();
	const nombreDia = (dia: string) =>
		dia === hoy
			? `Hoy, ${fechaCorta(dia)}`
			: dia === sumarDias(hoy, -1)
				? `Ayer, ${fechaCorta(dia)}`
				: fechaCorta(dia);

	const aviso = $derived.by(() => {
		const a = page.url.searchParams.get('aviso');
		const total = Number(page.url.searchParams.get('total'));
		return a === 'guardada' ? `Se guardó la venta de ${precio(total)}.` : '';
	});

	let espera: ReturnType<typeof setTimeout>;
	function buscar(form: HTMLFormElement) {
		clearTimeout(espera);
		const q = String(new FormData(form).get('q') ?? '').trim();
		return goto(q ? `?q=${encodeURIComponent(q)}` : '?', { replace: true, reset: false });
	}
</script>

<svelte:head>
	<title>Ventas · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<h1 class="t1">Ventas</h1>
	</header>

	<form
		class="busca"
		role="search"
		onsubmit={(e) => {
			e.preventDefault();
			buscar(e.currentTarget);
		}}
	>
		<Icono nombre="buscar" tamano={18} />
		<label class="solo-lectores" for="q">Buscar por clienta o prenda</label>
		<input
			id="q"
			name="q"
			type="search"
			value={data.q}
			placeholder="Buscar por clienta o prenda"
			autocomplete="off"
			oninput={(e) => {
				const form = e.currentTarget.form!;
				clearTimeout(espera);
				espera = setTimeout(() => buscar(form), 250);
			}}
		/>
	</form>

	<p class="aviso small" role="status">{aviso}</p>

	{#if data.dias.length === 0}
		<div class="vacio">
			{#if data.q}
				<p class="t3">No hay ventas que coincidan con "{data.q}".</p>
			{:else}
				<p class="t2">Todavía no hay ventas</p>
				<p class="muted">Anote cada venta con el número de la etiqueta: toma unos segundos.</p>
				<a class="btn" href="{panel}/ventas/nueva">Anotar la primera venta</a>
			{/if}
		</div>
	{/if}

	{#each data.dias as d (d.fecha)}
		<section aria-labelledby="dia-{d.fecha}">
			<h2 id="dia-{d.fecha}" class="dia">
				<span class="eyebrow muted">{nombreDia(d.fecha)}</span>
				<span class="small num">{precio(d.total)}</span>
			</h2>
			<ul class="lista">
				{#each d.ventas as v (v.id)}
					<li>
						<a class="fila" href="{panel}/ventas/{v.id}">
							<span class="texto">
								<span class="small prenda" class:anulada={v.anulada}>{v.primera}</span>
								<span class="meta">
									{#if v.anulada}<span class="tag">Anulada</span>{/if}
									{[v.mas ? `y ${v.mas} más` : '', v.clienta ?? '', NOMBRE_PAGO[v.pago]]
										.filter(Boolean)
										.join(' · ')}
								</span>
							</span>
							<span class="small num total" class:anulada={v.anulada}>{precio(v.total)}</span>
						</a>
					</li>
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

	<!-- Sin ventas, el botón del mensaje es el único paso -->
	{#if data.dias.length || data.q}
		<a class="fab" href="{panel}/ventas/nueva"><Icono nombre="mas" tamano={18} />Venta</a>
	{/if}
	<NavPanel />
</main>

<style>
	main {
		/* barra de secciones (61 px) + botón flotante */
		padding-bottom: calc(140px + env(safe-area-inset-bottom));
	}
	.cabeza {
		padding: 16px 16px 0;
	}
	.busca {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 8px 16px 0;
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
	.busca input {
		flex: 1;
		min-width: 0;
		height: 46px;
		border: 0;
		outline: 0;
		background: transparent;
		color: var(--ink);
		font-size: 16px;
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
	.fila {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 60px;
		padding: 8px 16px;
		border-bottom: 1px solid var(--line);
		color: inherit;
		text-decoration: none;
	}
	.texto {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.prenda {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.meta {
		color: var(--muted);
		font-size: 12px;
		line-height: 16px;
	}
	.total {
		flex: none;
	}
	.anulada {
		text-decoration: line-through;
		color: var(--muted);
	}
	.vacio {
		display: grid;
		gap: 12px;
		justify-items: start;
		padding: 32px 16px;
	}
	.mas {
		margin: 16px;
	}
</style>
