<!-- A16 · Imprimir etiquetas (RA-14). Un GET: las cantidades viajan en la URL y, sin JavaScript,
     "Actualizar" la vuelve a pedir; con JavaScript, lo escrito se ve al momento (D-074). La hoja se mide en cm: al imprimir sale solo la hoja, a tamaño real. Con reverso
     (#105), después de cada hoja va otra con el logo detrás de cada etiqueta, para imprimir a doble cara. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import {
		campo,
		etiquetas,
		hojas,
		leerPedido,
		MAX_ETIQUETAS,
		MAX_PRENDAS,
		reverso
	} from '#lib/etiquetas.ts';
	import { precio } from '#lib/precio.ts';

	let { data } = $props();

	const lista = $derived(`/${page.params.panel}/productos`);
	const cuantas = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

	// Sin JavaScript no hay botón (no haría nada): se usa "Imprimir" del navegador
	let conJs = $state(false);
	onMount(() => (conJs = true));

	// Lo escrito, leído como lo lee el servidor (0 a 99 por talla; lo que no vale deja lo de antes). Arranca
	// con lo de `data` y la vista previa, el resumen y "Imprimir" salen de aquí: imprime lo que se ve (#153)
	let escrito = $derived({ escritas: new Map<string, number>(), conReverso: data.conReverso });
	const prendas = $derived(
		data.prendas.map((p) => ({
			...p,
			lineas: p.lineas.map((l) => ({
				...l,
				cantidad: escrito.escritas.get(campo(p.numero, l.talla)) ?? l.cantidad
			}))
		}))
	);
	const pedido = $derived(etiquetas(prendas));
	const lasHojas = $derived(hojas(pedido.lista));
	function leer(form: HTMLFormElement) {
		const datos = new URLSearchParams(new FormData(form) as unknown as string[][]);
		escrito = { escritas: leerPedido(datos).escritas, conReverso: datos.get('reverso') !== 'no' };
		replaceState(`?${datos}`, {}); // al recargar sigue lo escrito
	}
</script>

<svelte:head>
	<title>Imprimir etiquetas · Panel</title>
</svelte:head>

<main class="lado-base">
	<div class="pantalla">
		<header class="cabeza">
			<a class="icono" href={lista} aria-label="Volver a productos">
				<Icono nombre="atras" />
			</a>
			<p class="fuerte">Etiquetas</p>
		</header>

		<div class="titulo">
			<h1 class="t2">Imprimir etiquetas</h1>
			<p class="small muted num">
				{cuantas(data.prendas.length, 'prenda', 'prendas')} · {cuantas(
					pedido.lista.length,
					'etiqueta',
					'etiquetas'
				)} · {cuantas(lasHojas.length, 'hoja', 'hojas')}
			</p>
		</div>

		{#if data.sobranPrendas || pedido.sobran}
			<p class="limite small" role="status">
				{data.sobranPrendas ? `Se tomaron las primeras ${MAX_PRENDAS} prendas marcadas. ` : ''}
				{pedido.sobran
					? `Se imprimen como mucho ${MAX_ETIQUETAS} etiquetas (${MAX_ETIQUETAS / 12} hojas) por vez.`
					: ''}
			</p>
		{/if}

		{#if !data.prendas.length}
			<div class="vacio">
				<p class="t3">No hay prendas marcadas.</p>
				<a class="lnk" href="{lista}?marcar=1">Marcar prendas en Productos</a>
			</div>
		{:else}
			<form method="GET" oninput={(e) => leer(e.currentTarget)}>
				<ul class="prendas">
					{#each data.prendas as p (p.numero)}
						<li>
							<input type="hidden" name="n" value={p.numero} />
							{#if p.mini && PUBLIC_IMG_URL}
								<img src="{PUBLIC_IMG_URL}/{p.mini}" alt="" width="52" height="65" loading="lazy" />
							{:else}
								<span class="sin-foto" aria-hidden="true">O</span>
							{/if}
							<fieldset>
								<legend class="t3"><span class="num">{p.referencia}</span> · {p.nombre}</legend>
								<div class="tallas">
									{#each p.lineas as l (l.talla)}
										{@const id = campo(p.numero, l.talla)}
										<label class="talla" for={id}>
											<span>{l.talla ?? 'Etiquetas'}</span>
											<input
												{id}
												name={id}
												placeholder="0"
												class="entrada num"
												type="number"
												inputmode="numeric"
												min="0"
												max="99"
												value={l.cantidad}
											/>
										</label>
									{/each}
								</div>
							</fieldset>
						</li>
					{/each}
				</ul>
				<fieldset class="reverso">
					<legend class="t3">Atrás de cada etiqueta</legend>
					<div class="seg">
						<label>
							<input type="radio" name="reverso" value="logo" checked={data.conReverso} />Logo
						</label>
						<label>
							<input type="radio" name="reverso" value="no" checked={!data.conReverso} />Nada
						</label>
					</div>
					{#if escrito.conReverso}
						<p class="small muted">
							Imprima a doble cara, volteando por el borde largo. Pruebe primero con una hoja.
						</p>
					{/if}
				</fieldset>
				{#if !conJs}
					<div class="actualizar">
						<button class="btn sec peq">Actualizar</button>
					</div>
				{/if}
			</form>

			<p class="eyebrow muted vista-titulo">Vista previa</p>
		{/if}
	</div>

	<!-- Lo único que se imprime -->
	<div class="vista">
		{#each lasHojas as hoja, i (i)}
			<div class="hoja">
				{#each hoja as e, j (j)}
					<div class="etq">
						<p class="marca">Ortiiz · Moda Studio</p>
						<p class="ref num">{e.referencia}</p>
						<p class="nombre">{e.nombre}</p>
						<p class="pie">
							<!-- La talla en grande: es lo primero que busca la clienta en el colgador (#218) -->
							<span class="letra" class:larga={(e.talla ?? '').length > 3}>
								{#if e.talla}<small>Talla</small>{e.talla}{/if}
							</span>
							<b class="num">{e.precio == null ? '' : precio(e.precio)}</b>
						</p>
					</div>
				{/each}
			</div>
			{#if escrito.conReverso}
				<div class="hoja atras">
					{#each reverso(hoja.length) as logo, k (k)}
						<div class="logo">
							{#if logo}<img src="/logo.webp" alt="" />{/if}
						</div>
					{/each}
				</div>
			{/if}
		{/each}
	</div>

	{#if pedido.lista.length}
		<div class="pantalla">
			<BarraInferior>
				<div class="imprimir">
					{#if conJs}
						<button class="btn" onclick={() => window.print()}>
							Imprimir {cuantas(pedido.lista.length, 'etiqueta', 'etiquetas')}
						</button>
					{:else}
						<p class="small fuerte">Use "Imprimir" del navegador.</p>
					{/if}
					<p class="small muted">Imprima a tamaño real (100 %), sin "Ajustar a la página".</p>
				</div>
			</BarraInferior>
		</div>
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
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.titulo {
		padding: 16px 16px 0;
	}
	.titulo p {
		margin-top: 4px;
	}
	.limite {
		margin: 12px 16px 0;
		padding: 12px 14px;
		border-left: 3px solid var(--estado-agotado);
		background: var(--surface);
	}
	.vacio {
		display: grid;
		gap: 12px;
		justify-items: start;
		padding: 32px 16px;
	}
	.prendas {
		list-style: none;
		margin-top: 12px;
		border-top: 1px solid var(--line);
	}
	.prendas li {
		display: flex;
		gap: 12px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--line);
	}
	.prendas img,
	.sin-foto {
		flex: none;
		width: 52px;
		height: 65px;
		border-radius: 2px;
		object-fit: cover;
		background: var(--soft);
	}
	.sin-foto {
		display: grid;
		place-items: center;
		color: var(--muted);
		font:
			italic 500 24px/1 'Cormorant Garamond',
			serif;
	}
	fieldset {
		flex: 1;
		min-width: 0;
		border: 0;
	}
	legend {
		padding: 0;
	}
	.tallas {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 8px;
	}
	.talla {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 14px;
		font-weight: 500;
	}
	.talla input {
		width: 64px;
		padding: 0 8px;
		text-align: center;
	}
	.actualizar {
		display: flex;
		justify-content: flex-end;
		padding: 12px 16px 0;
	}
	.vista-titulo {
		padding: 24px 16px 8px;
	}
	.imprimir {
		display: grid;
		gap: 6px;
		width: 100%;
		text-align: center;
	}

	/* La hoja carta (21,59 × 27,94 cm) con 16 etiquetas de 4 × 6 cm (4 × 4), centradas. En pantalla
	   --cm escala la hoja al ancho disponible; al imprimir vale 1cm: tamaño real. Es papel: negro sobre
	   blanco en claro y en oscuro. */
	.vista {
		container-type: inline-size;
		display: grid;
		gap: 12px;
		/* abajo: la barra de imprimir es más alta que el espacio que reserva BarraInferior */
		padding: 0 16px 40px;
		--cm: calc(100cqi / 21.59);
		--pt: calc(var(--cm) * 0.03528);
	}
	.hoja {
		display: grid;
		grid-template-columns: repeat(4, calc(var(--cm) * 4));
		grid-template-rows: repeat(4, calc(var(--cm) * 6));
		place-content: center;
		width: calc(var(--cm) * 21.59);
		height: calc(var(--cm) * 27.94);
		background: var(--p-blanco);
		color: var(--p-carbon-850);
		box-shadow: 0 0 0 1px var(--line);
	}
	.etq {
		display: flex;
		flex-direction: column;
		padding: calc(var(--cm) * 0.4);
		/* Línea de corte */
		border: 1px dashed var(--p-taupe-300);
		overflow: hidden;
	}
	.marca {
		font:
			600 calc(var(--pt) * 6.5) / 1.2 'DM Sans',
			sans-serif;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		text-align: center;
	}
	/* Grande: se lee a un metro */
	.ref {
		margin: auto 0;
		font:
			700 calc(var(--pt) * 22) / 1.1 'DM Sans',
			sans-serif;
		letter-spacing: 0.01em;
		text-align: center;
		white-space: nowrap;
	}
	.nombre {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
		/* Siempre el alto de dos líneas: así el código queda a la misma altura en todas (#218) */
		min-height: calc(var(--pt) * 8.5 * 1.25 * 2);
		font:
			400 calc(var(--pt) * 8.5) / 1.25 'DM Sans',
			sans-serif;
	}
	.pie {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: calc(var(--cm) * 0.2);
		margin-top: calc(var(--cm) * 0.25);
		/* El alto de "Talla" + la letra, aunque sea "Única" o no haya talla: el código no se mueve */
		min-height: calc(var(--pt) * (6 * 1.3 + 20));
	}
	.letra {
		display: grid;
		font:
			700 calc(var(--pt) * 20) / 1 'DM Sans',
			sans-serif;
	}
	/* "Única" no cabe junto al precio a 20 pt */
	.letra.larga {
		font-size: calc(var(--pt) * 13);
	}
	.letra small {
		font:
			600 calc(var(--pt) * 6) / 1.3 'DM Sans',
			sans-serif;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.pie b {
		font:
			700 calc(var(--pt) * 12) / 1 'DM Sans',
			sans-serif;
	}

	/* Reverso: el logo al centro de cada etiqueta, sin línea de corte (al imprimir nunca calza al milímetro) */
	.logo {
		display: grid;
		place-items: center;
	}
	.logo img {
		width: calc(var(--cm) * 3.4);
		height: calc(var(--cm) * 3.4);
	}
	.reverso {
		display: grid;
		gap: 8px;
		margin: 20px 16px 0;
		padding: 0;
		border: 0;
	}
	.seg {
		display: grid;
		grid-template-columns: 1fr 1fr;
		border: 1px solid var(--muted);
		border-radius: 2px;
	}
	.seg label {
		display: grid;
		place-items: center;
		height: 44px;
		cursor: pointer;
	}
	.seg label:has(:checked) {
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 600;
	}
	.seg label:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.seg input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	@media print {
		@page {
			size: letter;
			/* Sin margen el navegador no agrega encabezado ni pie; la hoja ya deja el suyo */
			margin: 0;
		}
		.pantalla,
		:global(.espacio) {
			display: none;
		}
		main {
			min-height: 0;
			background: none;
		}
		.vista {
			display: block;
			padding: 0;
			container-type: normal;
			--cm: 1cm;
		}
		.hoja {
			/* Un poco menos que la hoja para que no se corra a una página en blanco */
			height: 27.8cm;
			box-shadow: none;
			break-after: page;
		}
		.hoja:last-child {
			break-after: auto;
		}
	}
	/* D-086: en computadora, las cantidades a la izquierda y la hoja a la derecha, que no se estira */
	@media screen and (min-width: 1024px) {
		main {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 720px);
			column-gap: 32px;
			align-items: start;
			align-content: start;
			padding-inline: max(24px, (100% - 1440px) / 2);
		}
		.vista {
			padding-top: 24px;
		}
		.vista-titulo {
			display: none;
		}
	}
</style>
