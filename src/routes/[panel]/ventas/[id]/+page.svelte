<!-- Una venta (RV-04): qué se vendió, con qué promo y por cuánto. Anular pregunta antes; sin JavaScript
     el diálogo se ve abierto en la página (?anular). -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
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

	let dialogo = $state<HTMLDialogElement>();
	$effect(() => {
		if (!dialogo || !data.anular) return;
		dialogo.removeAttribute('open');
		dialogo.showModal();
	});
</script>

<svelte:head>
	<title>Venta del {fechaCorta(v.fecha)} · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href="{panel}/ventas" aria-label="Volver a ventas"><Icono nombre="atras" /></a>
		<h1 class="fuerte">Venta del {fechaCorta(v.fecha)}</h1>
	</header>

	<p class="aviso small" class:error={!!form?.error} role="status">{form?.error ?? aviso}</p>

	{#if v.anulada}
		<p class="anulada-aviso small"><span class="tag">Anulada</span> No suma en las ventas.</p>
	{/if}

	<section class="grupo" aria-labelledby="prendas-titulo">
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

	<section class="grupo">
		<dl class="datos small">
			<dt class="muted">Pago</dt>
			<dd>{NOMBRE_PAGO[v.pago]}</dd>
			{#if v.clienta}
				<dt class="muted">Clienta</dt>
				<dd>{v.clienta}</dd>
			{/if}
		</dl>
	</section>

	{#if !v.anulada}
		<div class="acciones">
			<a class="btn sec" href="?anular" data-sveltekit-replacestate data-sveltekit-reset="false">
				Anular venta
			</a>
		</div>
	{/if}

	{#if data.anular}
		<dialog
			bind:this={dialogo}
			open
			aria-labelledby="anular-titulo"
			aria-describedby="anular-texto"
			onclose={() => goto(aqui, { replace: true, reset: false })}
		>
			<h2 id="anular-titulo" class="t3">¿Anular esta venta de {precio(v.total)}?</h2>
			<p id="anular-texto" class="small muted">
				Deja de sumar en las ventas{data.modo === 'cantidades'
					? ' y las prendas vuelven a las existencias'
					: ''}. Queda en el historial como anulada; no se puede deshacer.
			</p>
			<form method="POST" action="{aqui}?/anular">
				<button class="btn eliminar">Anular venta</button>
			</form>
			<!-- Empieza en Cancelar: lo seguro -->
			<!-- svelte-ignore a11y_autofocus -->
			<a
				autofocus
				class="btn sec"
				href={aqui}
				data-sveltekit-replacestate
				data-sveltekit-reset="false"
			>
				Cancelar
			</a>
		</dialog>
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
	.anulada-aviso {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0 16px;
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
		border-bottom: 0;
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
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 8px 16px;
	}
	.acciones {
		padding: 8px 16px 32px;
		display: grid;
	}
	dialog {
		inset: auto 0 0;
		width: 100%;
		max-width: 480px;
		margin: 0 auto;
		padding: 20px 16px calc(20px + env(safe-area-inset-bottom));
		border: 0;
		border-radius: 2px 2px 0 0;
		background: var(--surface);
		color: var(--ink);
		display: grid;
		gap: 8px;
	}
	dialog:not([open]) {
		display: none;
	}
	dialog:not(:modal) {
		position: fixed;
		z-index: 10;
		box-shadow: 0 0 0 100vmax var(--scrim);
	}
	dialog::backdrop {
		background: var(--scrim);
	}
	dialog p {
		margin-bottom: 8px;
	}
	.eliminar {
		background: var(--estado-agotado);
		color: var(--base-surface);
	}
</style>
