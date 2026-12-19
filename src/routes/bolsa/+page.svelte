<!-- T7 · Bolsa (RT-07, RT-08, RT-10, RT-14, RP-03). Cambiar cantidad, quitar, ver el mensaje exacto y pedir
     por WhatsApp. Al abrirla se revisa contra la tienda: lo oculto o agotado se marca y no va en el pedido.
     Las promos se aplican solas, cada una en su línea, y el mensaje lleva el mismo total. -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import {
		actualizar,
		bolsa,
		cambiarCantidad,
		MAXIMO,
		quitar,
		revisar,
		vaciar,
		type Estado
	} from '#lib/bolsa.svelte.ts';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { dias } from '#lib/estado.ts';
	import { precio as formato } from '#lib/precio.ts';
	import { aplica, calcular, etiquetaPromo, rebajaDeLinea } from '#lib/promos.ts';
	import { numeroDeReferencia } from '#lib/referencia.ts';
	import { tick } from 'svelte';
	import type { PageData } from './$types';
	import { flip } from 'svelte/animate';
	import { MediaQuery } from 'svelte/reactivity';
	import { fade } from 'svelte/transition';
	import {
		CONSULTA_COMPUTADORA,
		enlaceWhatsapp,
		mensajePedido,
		subtotal,
		totalPedido
	} from '#lib/whatsapp.ts';

	// enPanel (#168): la misma bolsa dentro del panel lateral, sin barras de la página y en una columna
	let { data, enPanel = false }: { data: PageData; enPanel?: boolean } = $props();
	const computadora = new MediaQuery(CONSULTA_COMPUTADORA, false);

	let estado = $state<Estado | null>(null);
	let sinRevisar = $state(false);
	let revisada = false;
	let enviado = $state(false);

	// Una vez, cuando la bolsa ya se leyó del navegador
	$effect(() => {
		if (!bolsa.lista || revisada) return;
		revisada = true;
		const refs = [...new Set(bolsa.lineas.map((l) => l.ref))];
		if (!refs.length) return;
		fetch(`/bolsa/estado?refs=${encodeURIComponent(refs.join(','))}`)
			.then((r) => (r.ok ? (r.json() as Promise<Estado>) : Promise.reject()))
			.then((e) => {
				estado = e;
				// Guarda precios y nombres al día; si quedan menos de las pedidas, baja a las que hay
				actualizar(
					revisar(bolsa.lineas, e).map(({ linea, maximo }) =>
						maximo && linea.cantidad > maximo ? { ...linea, cantidad: maximo } : linea
					)
				);
			})
			// Sin conexión: se pide con lo guardado y la dueña confirma
			.catch(() => (sinRevisar = true));
	});

	const revisiones = $derived(
		estado
			? revisar(bolsa.lineas, estado)
			: bolsa.lineas.map((linea) => ({ linea, problema: null, maximo: MAXIMO }))
	);
	const pedido = $derived(revisiones.filter((r) => !r.problema).map((r) => r.linea));
	const prendas = $derived(pedido.reduce((n, l) => n + l.cantidad, 0));
	// El contador de la barra cuenta toda la bolsa: aquí se dice cuántas quedaron fuera
	const fuera = $derived(
		revisiones.filter((r) => r.problema).reduce((n, r) => n + r.linea.cantidad, 0)
	);
	// Promos (#45): hacen falta los catálogos de cada prenda, que llegan al revisar; sin revisar, a precio
	// de lista. Bolsa, botón y mensaje usan esta misma cuenta: el total es siempre el mismo.
	const prendasPromo = $derived(
		estado
			? pedido.map((l) => ({
					numero: numeroDeReferencia(l.ref) ?? 0,
					precio: l.precio,
					catalogos: estado![l.ref]?.catalogos ?? [],
					cantidad: l.cantidad
				}))
			: []
	);
	const cuenta = $derived(calcular(prendasPromo, data.promos));
	const total = $derived(totalPedido(pedido, cuenta.descuentos));
	const mensaje = $derived(mensajePedido(pedido, data.contacto.promo, cuenta.descuentos));
	// La etiqueta de la promo que usó cada línea; si sus unidades usaron dos, van las dos ("2×1 · −20 %")
	const promosDe = (i: number) =>
		cuenta.descuentos
			.filter((d) => d.unidades.includes(i))
			.map((d) => etiquetaPromo(d.promo))
			.join(' · ');
	const regalos = $derived(
		data.promos.filter((p) => p.tipo === 'regalo' && prendasPromo.some((x) => aplica(p, x)))
	);
	const plural = (n: number) => `${n} ${n === 1 ? 'prenda' : 'prendas'}`;

	// Al quitar, el botón con el foco desaparece: el foco va al título y se dice qué se quitó (#146)
	let quitada = $state('');
	// Las marcas de cantidad y total solo después de tocar algo, no al abrir la bolsa
	let tocada = $state(false);
	function cambiar(i: number, cantidad: number) {
		tocada = true;
		cambiarCantidad(i, cantidad);
	}
	// Quitar pide un segundo toque (#184): la × pasa a "¿Quitar?" en rojo, sin ventanas, y vuelve sola a los 3 s
	let porQuitar = $state('');
	let esperaQuitar: ReturnType<typeof setTimeout>;
	function tocarQuitar(i: number, clave: string, nombre: string) {
		clearTimeout(esperaQuitar);
		if (porQuitar !== clave) {
			porQuitar = clave;
			esperaQuitar = setTimeout(() => (porQuitar = ''), 3000);
			return;
		}
		porQuitar = '';
		quitarLinea(i, nombre);
	}
	async function quitarLinea(i: number, nombre: string) {
		tocada = true;
		quitar(i);
		quitada = `Se quitó ${nombre} de la bolsa.`;
		await tick();
		// El de la bolsa, o el de "Tu bolsa está vacía" si era la última
		document.querySelector<HTMLElement>('.bolsa h1')?.focus();
	}
	const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
	const salir = (n: Element) => fade(n, { duration: quieto() ? 0 : 160 });
	const mover = (n: Element, r: { from: DOMRect; to: DOMRect }) =>
		flip(n, r, { duration: quieto() ? 0 : 240 });
</script>

<svelte:head>
	{#if !enPanel}
		<title>Tu bolsa · Ortiiz Moda Studio</title>
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>

<svelte:element
	this={enPanel ? 'div' : 'main'}
	class="tienda lado-base bolsa"
	class:en-panel={enPanel}
>
	{#if !enPanel}
		<BarraSuperior atras="/" migas={[{ texto: 'Inicio', href: '/' }, { texto: 'Bolsa' }]} />
	{/if}
	<!-- Fuera de la lista: se anuncia también al quitar la última -->
	<p class="solo-lectores" role="status">{quitada}</p>

	<noscript>
		<p class="aviso">La bolsa necesita JavaScript activado para guardar las prendas.</p>
	</noscript>

	{#if !bolsa.lista}
		<!-- Mientras se lee la bolsa guardada: nada que salte de "vacía" a "llena" -->
		<div class="cargando" aria-busy="true"></div>
	{:else if !bolsa.lineas.length}
		<div class="vacio">
			<span class="circulo" aria-hidden="true"><Icono nombre="bolsa" tamano={32} /></span>
			<h1 class="t2" tabindex="-1">Tu bolsa está vacía</h1>
			<p class="muted">
				Elige una prenda y su talla, y aparece aquí lista para pedir por WhatsApp.
			</p>
			<a class="btn" href="/">Ver los catálogos</a>
		</div>
	{:else}
		<!-- En computadora (#135): prendas a la izquierda; resumen y botón a la derecha, fijos al bajar -->
		<div class="llena">
			<div class="izquierda">
				<div class="cabeza">
					<h1 class="t1" tabindex="-1">Tu bolsa</h1>
					<p class="small muted">
						{plural(prendas)}{fuera
							? ` · ${fuera} ${fuera === 1 ? 'no disponible' : 'no disponibles'}`
							: ''}
					</p>
				</div>
				{#if sinRevisar}
					<p class="aviso small error" role="status">
						No se pudo revisar si todo sigue disponible. Igual puedes pedir: la tienda te confirma
						por WhatsApp.
					</p>
				{/if}

				<ul class="lineas asoma">
					{#each revisiones as { linea: l, problema, maximo }, i (`${l.ref}|${l.talla}|${l.color}`)}
						{@const clave = `${l.ref}|${l.talla}|${l.color}`}
						{@const seguro = porQuitar === clave}
						<li class:problema out:salir animate:mover>
							<a class="miniatura" href="/p/{l.ref}" tabindex="-1" aria-hidden="true">
								{#if l.foto && PUBLIC_IMG_URL}
									<img src="{PUBLIC_IMG_URL}/{l.foto}" alt="" width="80" height="100" />
								{:else}
									<span class="monograma">O</span>
								{/if}
							</a>
							<div class="texto">
								<div class="fila1">
									<a href="/p/{l.ref}">{l.nombre}</a>
									<button
										type="button"
										class="quitar"
										class:seguro
										aria-label="{seguro ? 'Toca otra vez para quitar' : 'Quitar'} {l.nombre}{l.talla
											? ` talla ${l.talla}`
											: ''}"
										onclick={() => tocarQuitar(i, clave, l.nombre)}
										onblur={() => seguro && (porQuitar = '')}
									>
										{#if seguro}<span class="entra">¿Quitar?</span>{:else}<Icono
												nombre="cerrar"
												tamano={16}
											/>{/if}
									</button>
								</div>
								<span class="small muted">
									{[l.talla && `Talla ${l.talla}`, l.color, l.ref].filter(Boolean).join(' · ')}
								</span>
								{#if l.encargo && !problema}
									<span class="small muted">Por encargo · {dias(l.encargo)}</span>
								{/if}
								{#if problema}
									<p class="nota small" role="status">
										{problema === 'no-esta'
											? 'Ya no está disponible. No va en el pedido.'
											: problema === 'apartada'
												? 'Apartada. No va en el pedido.'
												: `Talla ${l.talla} agotada. No va en el pedido.`}
									</p>
								{:else}
									{@const lista = (l.precio ?? 0) * l.cantidad}
									{@const enPedido = pedido.indexOf(l)}
									{@const promo = promosDe(enPedido)}
									{@const ahorro = rebajaDeLinea(cuenta.descuentos, enPedido, l.precio ?? 0)}
									{#if maximo < MAXIMO && l.cantidad >= maximo}
										<span class="small muted">
											{maximo === 1 ? 'Queda 1' : `Quedan ${maximo}`}
										</span>
									{/if}
									<div class="pie">
										<div class="control">
											<button
												type="button"
												aria-label="Una menos de {l.nombre}{l.talla ? ` talla ${l.talla}` : ''}"
												disabled={l.cantidad <= 1}
												onclick={() => cambiar(i, l.cantidad - 1)}
											>
												<Icono nombre="menos" tamano={14} />
											</button>
											{#key l.cantidad}
												<span
													class="num"
													class:salta={tocada}
													aria-live="polite"
													aria-label="Cantidad {l.cantidad}"
												>
													{l.cantidad}
												</span>
											{/key}
											<button
												type="button"
												aria-label="Una más de {l.nombre}{l.talla ? ` talla ${l.talla}` : ''}"
												disabled={l.cantidad >= maximo}
												onclick={() => cambiar(i, l.cantidad + 1)}
											>
												<Icono nombre="mas" tamano={14} />
											</button>
										</div>
										<p class="precio num">
											{#if l.precio == null}
												<span class="small muted">Precio por confirmar</span>
											{:else}
												{#if promo}
													<span class="rebaja">
														{promo}
														{#if ahorro}<s>
																<span class="solo-lectores">Antes{' '}</span>{formato(lista)}
															</s>{/if}
													</span>
												{/if}
												{formato(lista - ahorro)}
											{/if}
										</p>
									</div>
								{/if}
							</div>
						</li>
					{/each}
				</ul>

				{#each regalos as r (r.id)}
					<p class="caja-promo small">
						<Icono nombre="regalo" tamano={18} />
						<span>Llevando {r.cantidad} prendas en el mes te regalamos {r.regalo}.</span>
					</p>
				{/each}

				{#if data.contacto.promo}
					<p class="caja-promo small">
						<Icono nombre="regalo" tamano={18} />
						<span><b>Promo:</b> {data.contacto.promo}</span>
					</p>
				{/if}
			</div>
			<aside class="derecha" aria-label="Resumen del pedido">
				{#if pedido.length}
					<div class="resumen">
						{#if cuenta.descuentos.length}
							<p class="fila">
								<span class="muted">Precio de lista</span>
								<span class="num">{formato(subtotal(pedido))}</span>
							</p>
							{#each cuenta.descuentos as d (d.promo.id)}
								<p class="fila descuento">
									<span>{d.texto}</span>
									<span class="num">−{formato(d.monto)}</span>
								</p>
							{/each}
						{/if}
						<p class="total" class:con-promo={cuenta.descuentos.length}>
							<span class="muted">{cuenta.descuentos.length ? 'Total' : 'Subtotal'}</span>
							{#key total}<span class="num" class:marca={tocada}>{formato(total)}</span>{/key}
						</p>
						{#if cuenta.total}<p class="small">Ahorras {formato(cuenta.total)}.</p>{/if}
						<p class="small muted">
							El envío y el pago (SINPE Móvil{data.contacto.sinpe
								? ` ${data.contacto.sinpe.slice(0, 4)} ${data.contacto.sinpe.slice(4)}`
								: ''}) se coordinan por WhatsApp.
						</p>
						<h2 class="t3">Así se enviará tu pedido</h2>
						<pre class="mensaje">{mensaje}</pre>
					</div>
				{/if}
				{#if !enPanel}<div class="en-resumen solo-compu">{@render accion()}</div>{/if}
			</aside>
		</div>

		{#if enPanel}
			<div class="accion-panel">{@render accion()}</div>
		{:else}
			<BarraInferior soloCelular>{@render accion()}</BarraInferior>
		{/if}
	{/if}
</svelte:element>

{#snippet accion()}
	<div class="accion">
		{#if enviado}
			<p class="small" role="status">
				¿Ya enviaste el mensaje?
				<button type="button" class="lnk" onclick={vaciar}>Vaciar la bolsa</button>
			</p>
		{/if}
		{#if !data.contacto.whatsapp}
			<p class="small muted">Los pedidos por WhatsApp todavía no están activos.</p>
		{:else if pedido.length}
			<a
				class="btn"
				href={enlaceWhatsapp(data.contacto.whatsapp, mensaje, computadora.current)}
				target="_blank"
				rel="noopener"
				onclick={() => (enviado = true)}
			>
				<Icono nombre="whatsapp" tamano={18} />
				<span>Pedir por WhatsApp<span class="total-boton">&nbsp;· {formato(total)}</span></span>
			</a>
		{:else}
			<p class="small muted">Nada de la bolsa se puede pedir ahora.</p>
		{/if}
	</div>
{/snippet}

<style>
	/* Al cambiar, la cantidad salta y el total se marca un momento (#146) */
	.salta {
		display: inline-block;
		animation: salto 300ms var(--curva);
	}
	.marca {
		border-radius: 2px;
		animation: destello 600ms ease-out;
	}
	.bolsa {
		--ancho: 720px;
	}
	@media (min-width: 1024px) {
		.bolsa:has(.llena) {
			--ancho: 1120px;
		}
		.llena {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 380px;
			column-gap: 48px;
			align-items: start;
		}
		.derecha {
			position: sticky;
			top: 68px;
			padding-bottom: 32px;
		}
		.en-resumen {
			padding: 16px 16px 0;
		}
	}
	/* En el panel (#168): una columna y el botón de WhatsApp fijo abajo del panel */
	.en-panel {
		padding: calc(12px + env(safe-area-inset-top)) 0 0;
	}
	@media (min-width: 1024px) {
		.en-panel .llena {
			display: block;
		}
		.en-panel .derecha {
			position: static;
		}
	}
	.accion-panel {
		position: sticky;
		bottom: 0;
		margin-top: 16px;
		padding: 12px 16px calc(16px + env(safe-area-inset-bottom));
		border-top: 1px solid var(--line);
		background: var(--bg);
	}
	.cargando {
		min-height: 60svh;
	}
	.cabeza {
		display: grid;
		gap: 4px;
		padding: 0 16px;
	}
	.aviso {
		margin: 12px 16px 0;
	}
	.lineas {
		margin-top: 12px;
		border-top: 1px solid var(--line);
		list-style: none;
	}
	.lineas li {
		display: flex;
		gap: 12px;
		padding: 14px 16px;
		border-bottom: 1px solid var(--line);
	}
	.miniatura {
		flex: none;
		display: grid;
		place-items: center;
		width: 80px;
		height: 100px;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
	}
	.miniatura img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.problema .miniatura {
		opacity: 0.5;
	}
	.monograma {
		font:
			600 32px/1 'Cormorant Garamond',
			serif;
		color: var(--accent);
	}
	.texto {
		display: flex;
		flex-direction: column;
		gap: 2px;
		flex: 1;
		min-width: 0;
	}
	.fila1 {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 8px;
	}
	/* 44 px para tocar sin mover lo de alrededor (#155) */
	.fila1 > a {
		font-size: 15px;
		line-height: 20px;
		font-weight: 600;
		margin: -11px 0;
		padding: 11px 0;
	}
	.quitar {
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
		margin: -12px -15px -12px 0;
		position: relative; /* encima de la línea de abajo, que si no le tapa 8 px del área táctil */
		z-index: 1;
		color: var(--muted);
	}
	/* Segundo toque: solo el texto en rojo, sin fondo ni ventana (#184) */
	.quitar.seguro {
		width: auto;
		padding: 0 15px;
		color: var(--estado-agotado);
		font:
			600 13px/1 'DM Sans',
			sans-serif;
		white-space: nowrap;
	}
	.nota {
		margin-top: 4px;
		color: var(--estado-agotado);
		font-weight: 600;
	}
	/* Abajo, al ras de la foto: la cantidad a la izquierda y lo que se paga a la derecha */
	.pie {
		display: flex;
		align-items: end;
		justify-content: space-between;
		gap: 12px;
		margin-top: auto;
		padding-top: 6px;
	}
	.precio {
		font-size: 15px;
		line-height: 17px;
		font-weight: 600;
		text-align: right;
	}
	.rebaja {
		display: block;
		color: var(--estado-ok);
		font-size: 12px;
		line-height: 15px;
	}
	.rebaja s {
		margin-left: 4px;
		color: var(--muted);
		font-weight: 400;
	}
	/* Un solo control, − 1 +, de 32 px de alto */
	.control {
		display: flex;
		align-items: center;
		flex: none;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
	}
	.control button {
		position: relative;
		display: grid;
		place-items: center;
		width: 34px;
		height: 30px;
		color: var(--ink);
		transition: background-color var(--rapido);
	}
	/* Se ve chico, pero se toca en 44 × 44 */
	.control button::after {
		content: '';
		position: absolute;
		inset: -7px -5px;
	}
	.control button:not(:disabled):active {
		background: var(--soft);
	}
	@media (hover: hover) {
		.control button:not(:disabled):hover {
			background: var(--soft);
		}
	}
	.control button:disabled {
		color: var(--muted);
		opacity: 0.45;
		cursor: not-allowed;
	}
	.control .num {
		min-width: 24px;
		font-size: 14px;
		line-height: 20px;
		text-align: center;
		font-weight: 600;
	}
	.caja-promo {
		display: flex;
		gap: 10px;
		margin: 16px 16px 0;
		padding: 12px 14px;
		border-radius: 2px;
		background: var(--soft);
		color: var(--ink);
	}
	.resumen {
		display: grid;
		gap: 6px;
		padding: 16px 16px 0;
	}
	.total,
	.fila {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.total {
		font-size: 18px;
		font-weight: 600;
	}
	.total.con-promo {
		margin-top: 4px;
		padding-top: 10px;
		border-top: 1px solid var(--line);
	}
	.descuento {
		color: var(--estado-ok);
	}
	.resumen h2 {
		margin-top: 18px;
	}
	.mensaje {
		padding: 12px 14px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font:
			400 13px/20px 'DM Sans',
			sans-serif;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.accion {
		display: grid;
		gap: 8px;
		width: 100%;
		text-align: center;
	}
	/* En pantallas de 320 px el total no cabe en el botón; ya está en el subtotal */
	@media (max-width: 359px) {
		.total-boton {
			display: none;
		}
	}
	.vacio {
		display: grid;
		justify-items: center;
		gap: 12px;
		padding: 48px 24px 0;
		text-align: center;
	}
	.vacio .btn {
		width: auto;
	}
	.circulo {
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		border-radius: 50%;
		background: var(--soft);
		color: var(--ink);
	}
</style>
