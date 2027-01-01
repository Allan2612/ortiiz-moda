<!-- Una venta (RV-04): qué se vendió, con qué promo y por cuánto. Anular pregunta antes (Confirmar); sin
     JavaScript la pregunta se ve abierta en la página (?anular). -->
<script lang="ts">
	import Toast from '#lib/components/Toast.svelte';
	import { page } from '$app/state';
	import Confirmar from '#lib/components/Confirmar.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { fechaCorta } from '#lib/estado.ts';
	import { precio } from '#lib/precio.ts';
	import { NOMBRE_PAGO } from '#lib/ventas.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const v = $derived(data.venta);
	const aqui = $derived(`${panel}/ventas/${v.id}`);
	const unidades = $derived(v.filas.reduce((s, f) => s + f.cantidad, 0));
	const aviso = $derived(
		page.url.searchParams.get('aviso') === 'anulada'
			? data.modo === 'cantidades'
				? 'Se anuló la venta y las prendas volvieron a las existencias.'
				: 'Se anuló la venta.'
			: ''
	);
</script>

<svelte:head>
	<title>Venta del {fechaCorta(v.fecha)} · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href="{panel}/ventas" aria-label="Volver a ventas"><Icono nombre="atras" /></a>
		<h1 class="fuerte">Venta del {fechaCorta(v.fecha)}</h1>
	</header>

	<Toast texto={form?.error ?? aviso} error={!!form?.error} />

	<!-- Como un recibo (D-086): un recuadro con lo vendido, el total y cómo se pagó -->
	<div class="recibo">
		{#if v.anulada}
			<p class="anulada small"><span class="tag">Anulada</span> No suma en las ventas.</p>
		{/if}

		<section aria-labelledby="prendas-titulo">
			<h2 id="prendas-titulo" class="eyebrow muted">
				{unidades}
				{unidades === 1 ? 'prenda' : 'prendas'}
			</h2>
			<ul class="lineas">
				{#each v.filas as f (f.id)}
					{@const lista = f.precioLista === null ? null : f.precioLista * f.cantidad}
					<li class="linea">
						<span class="small">
							<span class="fuerte">{f.referencia}</span>
							{f.nombre}{f.talla ? ` · ${f.talla}` : ''}{f.cantidad > 1 ? ` × ${f.cantidad}` : ''}
							{#if f.promo}<span class="promo-nombre">Promo: {f.promo}</span>{/if}
						</span>
						<span class="small num precio">
							{#if lista !== null && lista !== f.pagado}
								<s class="muted">{precio(lista)}</s>
							{/if}
							{precio(f.pagado)}
						</span>
					</li>
				{/each}
				{#if v.descuento}
					<li class="linea">
						<span class="small">Descuento</span>
						<span class="small num">−{precio(v.descuento)}</span>
					</li>
				{/if}
				<li class="linea total">
					<span class="fuerte">Total</span>
					<span class="fuerte num" class:tachado={v.anulada}>{precio(v.total)}</span>
				</li>
			</ul>
		</section>

		<dl class="datos small">
			<dt class="muted">Pago</dt>
			<dd>{NOMBRE_PAGO[v.pago]}</dd>
			{#if v.clienta}
				<dt class="muted">Clienta</dt>
				<dd>{v.clienta}</dd>
			{/if}
		</dl>
	</div>

	{#if !v.anulada}
		<div class="acciones">
			<a class="btn sec" href="?anular" data-sveltekit-replacestate data-sveltekit-reset="false">
				Anular venta
			</a>
		</div>
	{/if}

	{#if data.anular}
		<Confirmar
			titulo="¿Anular esta venta de {precio(v.total)}?"
			texto="Deja de sumar en las ventas{data.modo === 'cantidades'
				? ' y las prendas vuelven a las existencias'
				: ''}. Queda en el historial como anulada; no se puede deshacer."
			boton="Anular venta"
			accion="{aqui}?/anular"
			volver={aqui}
		/>
	{/if}
</main>

<style>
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
	.recibo {
		display: grid;
		gap: 16px;
		margin: 16px;
		padding: 16px;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.anulada {
		display: flex;
		align-items: center;
		gap: 8px;
		padding-bottom: 14px;
		border-bottom: 1px solid var(--line);
	}
	.anulada .tag {
		margin: 0;
	}
	.lineas {
		list-style: none;
		margin-top: 8px;
	}
	.linea {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 10px 0;
		border-bottom: 1px solid var(--line);
	}
	.linea.total {
		padding-bottom: 0;
		border-bottom: 0;
	}
	.total .num {
		font-size: 18px;
	}
	.promo-nombre {
		display: block;
		color: var(--estado-ok);
	}
	.precio {
		flex: none;
		display: grid;
		justify-items: end;
	}
	.tachado {
		text-decoration: line-through;
	}
	.datos {
		padding-top: 14px;
		border-top: 1px solid var(--line);
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 8px 16px;
	}
	.acciones {
		padding: 0 16px 32px;
		display: grid;
	}
</style>
