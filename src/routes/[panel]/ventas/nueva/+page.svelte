<!-- A11 · Nueva venta (RV-01 a RV-03). Se escribe el número de la etiqueta (o el nombre), se toca la prenda,
     la talla y "Agregar". El precio sale solo y se puede cambiar; las promos se ven como en la bolsa, con el
     mismo cálculo (lib/ventas.ts). Necesita JavaScript: la venta se arma en la pantalla. -->
<script lang="ts">
	import { avisarSinGuardar } from '#lib/sinGuardar.svelte.ts';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import BorrarBusqueda from '../../BorrarBusqueda.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { precio as formato } from '#lib/precio.ts';
	import { buscar } from '#lib/producto.ts';
	import { vigente } from '#lib/promos.ts';
	import { numeroDeReferencia } from '#lib/referencia.ts';
	import { POR_PAGINA } from '#lib/tienda.ts';
	import {
		CANTIDAD_VENTA_MAX,
		CLIENTA_MAX,
		cuentaVenta,
		leerColones,
		LINEAS_MAX,
		NOMBRE_PAGO,
		PAGOS
	} from '#lib/ventas.ts';

	let { data, form } = $props();

	// Aviso al salir sin guardar (#222)
	let formulario = $state<HTMLFormElement>();
	avisarSinGuardar(() => formulario);

	type Prenda = (typeof data.prendas)[number];
	type Linea = { prenda: Prenda; talla: string; cantidad: number; precio: number; agotar: boolean };

	const panel = $derived(`/${page.params.panel}`);

	let q = $state('');
	let elegida = $state<Prenda | null>(null);
	let talla = $state('');
	let cantidad = $state(1);
	let precio = $state('');
	let lineas = $state<Linea[]>([]);
	let descuento = $state('');
	let clienta = $state('');
	let pago = $state('sinpe');
	// svelte-ignore state_referenced_locally
	let fecha = $state(data.hoy);
	let enviando = $state(false);
	let error = $state('');
	let buscador = $state<HTMLInputElement>();

	// Primero la del número exacto; después las que coinciden, las más nuevas primero
	const coinciden = $derived.by(() => {
		if ((!q.trim() && !todas) || elegida) return [];
		const n = numeroDeReferencia(q);
		return [...buscar(data.prendas, q)].sort(
			(a, b) => Number(b.numero === n) - Number(a.numero === n)
		);
	});
	// Pocas, para que la venta quede cerca; las demás con "Ver más" (#212)
	const PRIMERAS = 8;
	let ver = $state(PRIMERAS);
	let todas = $state(false); // sin escribir nada, para cuando no se sabe el nombre
	const resultados = $derived(coinciden.slice(0, ver));

	const conTallas = $derived(!!elegida && Object.keys(elegida.tallas).length > 0);
	const precioElegido = $derived(leerColones(precio));
	// En modo cantidades no se puede vender más de lo que hay (contando lo ya agregado)
	const tope = $derived.by(() => {
		const n = elegida && talla ? elegida.tallas[talla] : null;
		if (data.modo !== 'cantidades' || n === null || n === undefined) return CANTIDAD_VENTA_MAX;
		const yaEnVenta = lineas
			.filter((l) => l.prenda.id === elegida!.id && l.talla === talla)
			.reduce((s, l) => s + l.cantidad, 0);
		return Math.max(n - yaEnVenta, 0);
	});
	const falta = $derived(conTallas && !talla);
	const listo = $derived(
		!!elegida && (!conTallas || !!talla) && precioElegido !== null && cantidad <= tope
	);

	const promos = $derived(data.promos.filter((p) => vigente(p, fecha)));
	const descuentoNumero = $derived(descuento.trim() ? leerColones(descuento) : 0);
	const cuenta = $derived(
		cuentaVenta(
			lineas.map((l) => ({
				numero: l.prenda.numero,
				catalogos: l.prenda.catalogos,
				cantidad: l.cantidad,
				precioLista: l.prenda.precio,
				precio: l.precio
			})),
			promos,
			descuentoNumero ?? 0
		)
	);
	const errorDescuento = $derived(
		descuentoNumero === null
			? 'Escriba solo el monto, en colones.'
			: descuentoNumero > cuenta.tope
				? 'Es más que el total.'
				: ''
	);

	/** Una talla sin unidades: en modo cantidades no se puede vender; en agotados se ve tachada. */
	const sinUnidades = (p: Prenda, t: string) => data.modo !== 'apagado' && p.tallas[t] === 0;
	const quedan = (p: Prenda) =>
		Object.entries(p.tallas)
			.filter(([, n]) => n !== null)
			.map(([t, n]) => `${t} ${n}`)
			.join(', ');

	function elegir(p: Prenda) {
		elegida = p;
		const tallas = Object.keys(p.tallas).filter(
			(t) => !(data.modo === 'cantidades' && p.tallas[t] === 0)
		);
		talla = tallas.length === 1 ? tallas[0] : '';
		cantidad = 1;
		precio = p.precio === null ? '' : String(p.precio);
	}

	async function agregar() {
		if (!elegida || !listo || lineas.length >= LINEAS_MAX) return;
		const nueva = { prenda: elegida, talla, cantidad, precio: precioElegido!, agotar: false };
		const igual = lineas.find(
			(l) => l.prenda.id === nueva.prenda.id && l.talla === nueva.talla && l.precio === nueva.precio
		);
		if (igual) igual.cantidad = Math.min(igual.cantidad + nueva.cantidad, CANTIDAD_VENTA_MAX);
		else lineas.push(nueva);
		elegida = null;
		q = '';
		error = '';
		await tick();
		buscador?.focus();
	}

	async function cambiarPrenda() {
		elegida = null;
		await tick();
		buscador?.focus();
	}

	const textoLinea = (l: Linea) =>
		`${l.prenda.nombre}${l.talla ? ` · ${l.talla}` : ''}${l.cantidad > 1 ? ` × ${l.cantidad}` : ''}`;
	const foto = (p: Prenda) => (p.mini && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${p.mini}` : null);
</script>

<svelte:head>
	<title>Nueva venta · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href="{panel}/ventas" aria-label="Volver a ventas sin guardar">
			<Icono nombre="cerrar" />
		</a>
		<h1 class="fuerte">Nueva venta</h1>
	</header>

	<noscript><p class="error general">Para anotar ventas hay que activar JavaScript.</p></noscript>

	<section class="grupo" aria-label="Buscar la prenda">
		{#if elegida}
			{@const p = elegida}
			<div class="elegida">
				<div class="prenda">
					{#if foto(p)}
						<img class="mini" src={foto(p)} alt="" />
					{:else}
						<span class="mini sin-foto" aria-hidden="true">O</span>
					{/if}
					<div class="texto">
						<p class="small"><span class="fuerte">{p.referencia}</span> · {p.nombre}</p>
						<p class="small muted">
							{p.precio === null ? 'Sin precio' : formato(p.precio)}{data.modo === 'cantidades' &&
							quedan(p)
								? ` · quedan ${quedan(p)}`
								: ''}
						</p>
					</div>
					<button type="button" class="lnk small cambiar" onclick={cambiarPrenda}>Cambiar</button>
				</div>

				{#if conTallas}
					<fieldset>
						<legend class="eyebrow muted">Talla</legend>
						<div class="tallas">
							{#each Object.keys(p.tallas) as t (t)}
								<label class="talla" class:tachada={sinUnidades(p, t)}>
									<input
										type="radio"
										value={t}
										bind:group={talla}
										onchange={() => (cantidad = 1)}
										disabled={data.modo === 'cantidades' && p.tallas[t] === 0}
									/>{t}
								</label>
							{/each}
						</div>
					</fieldset>
				{/if}

				<div class="dos">
					<div class="dato">
						<span class="eyebrow muted" id="cantidad-titulo">Cantidad</span>
						<div class="paso" role="group" aria-labelledby="cantidad-titulo">
							<button
								type="button"
								aria-label="Una menos"
								disabled={cantidad <= 1}
								onclick={() => cantidad--}
							>
								<Icono nombre="menos" tamano={16} />
							</button>
							<span class="num" aria-live="polite">{cantidad}</span>
							<button
								type="button"
								aria-label="Una más"
								disabled={cantidad >= tope}
								onclick={() => cantidad++}
							>
								<Icono nombre="mas" tamano={16} />
							</button>
						</div>
					</div>
					<div class="dato">
						<label class="eyebrow muted" for="precio">Precio</label>
						<div class="con-signo">
							<span aria-hidden="true">₡</span>
							<input
								id="precio"
								placeholder="3.500"
								class="entrada"
								inputmode="numeric"
								maxlength="10"
								autocomplete="off"
								bind:value={precio}
								aria-invalid={precio !== '' && precioElegido === null}
								onkeydown={(e) => {
									if (e.key === 'Enter') {
										e.preventDefault();
										agregar();
									}
								}}
							/>
						</div>
					</div>
				</div>
				{#if talla && tope === 0}
					<p class="small muted">No quedan más en talla {talla}.</p>
				{/if}
				<button
					type="button"
					class="btn sec"
					disabled={!listo}
					aria-describedby={falta ? 'falta-talla' : undefined}
					onclick={agregar}
				>
					<Icono nombre="mas" tamano={16} />Agregar a la venta
				</button>
				{#if falta}<p id="falta-talla" class="small muted">Elija la talla</p>{/if}
			</div>
		{:else}
			<div class="busca">
				<Icono nombre="buscar" tamano={18} />
				<label for="q" class="solo-lectores">Buscar la prenda por número, código o nombre</label>
				<!-- Lo primero que se hace en esta pantalla es escribir el número de la etiqueta -->
				<!-- svelte-ignore a11y_autofocus -->
				<input
					id="q"
					type="search"
					bind:this={buscador}
					bind:value={q}
					autofocus
					placeholder="Ej.: 130, MV-130 o vestido rojo"
					autocomplete="off"
					oninput={() => (ver = PRIMERAS)}
					onkeydown={(e) => {
						if (e.key === 'Enter') {
							e.preventDefault();
							if (q.trim() && resultados[0]) elegir(resultados[0]);
						}
					}}
				/>
				<BorrarBusqueda />
			</div>
			{#if !q.trim() && !todas}
				<button type="button" class="lnk small ver-todas" onclick={() => (todas = true)}>
					Ver todas las prendas
				</button>
			{:else}
				{#if resultados.length}
					<ul class="resultados" aria-label="Prendas que coinciden">
						{#each resultados as p (p.id)}
							<li>
								<button type="button" class="resultado" onclick={() => elegir(p)}>
									{#if foto(p)}
										<img class="mini" src={foto(p)} alt="" loading="lazy" />
									{:else}
										<span class="mini sin-foto" aria-hidden="true">O</span>
									{/if}
									<span class="texto">
										<span class="small">{p.nombre}</span>
										<span class="small muted num">
											{p.referencia} · {p.precio === null ? 'sin precio' : formato(p.precio)}
										</span>
									</span>
								</button>
							</li>
						{/each}
					</ul>
					<VerMas
						mostradas={resultados.length}
						total={coinciden.length}
						alVer={() => (ver += POR_PAGINA)}
					/>
				{:else}
					<p class="small">
						No hay prendas con "{q.trim()}".
						<button
							type="button"
							class="lnk"
							onclick={() => {
								q = '';
								buscador?.focus();
							}}
						>
							Borrar la búsqueda
						</button>
					</p>
				{/if}
			{/if}
		{/if}
	</section>

	<form
		bind:this={formulario}
		method="POST"
		novalidate
		use:enhance={({ cancel }) => {
			if (!lineas.length || errorDescuento) return cancel();
			enviando = true;
			return async ({ result, update }) => {
				if (result.type === 'failure') {
					error = String(result.data?.error ?? 'No se pudo guardar.');
					enviando = false;
					await tick();
					document.getElementById('error-venta')?.focus();
				} else await update();
			};
		}}
	>
		<section class="grupo ultimo" aria-labelledby="venta-titulo">
			<h2 id="venta-titulo" class="eyebrow muted">En esta venta</h2>
			{#if lineas.length === 0}
				<p class="small muted">Todavía no hay prendas. Busque la primera por número o nombre.</p>
			{:else}
				<ul class="lineas">
					{#each lineas as l, i (`${l.prenda.id}-${l.talla}-${l.precio}`)}
						<li class="linea">
							<input type="hidden" name="producto" value={l.prenda.id} />
							<input type="hidden" name="talla" value={l.talla} />
							<input type="hidden" name="cantidad" value={l.cantidad} />
							<input type="hidden" name="precio" value={l.precio} />
							<div class="fila-linea">
								<span class="small">
									<span class="fuerte">{l.prenda.referencia}</span>
									{textoLinea(l)}
									{#if l.precio !== l.prenda.precio}
										<span class="muted">(precio a mano)</span>
									{/if}
								</span>
								<span class="small num">{formato(l.cantidad * l.precio)}</span>
								<button
									type="button"
									class="quitar"
									aria-label="Quitar {l.prenda.referencia} de la venta"
									onclick={() => lineas.splice(i, 1)}
								>
									<Icono nombre="cerrar" tamano={18} />
								</button>
							</div>
							{#if data.modo === 'agotados' && l.talla && l.prenda.tallas[l.talla] !== 0}
								<label class="agotar small">
									<input type="checkbox" name="agotar" value={i} bind:checked={l.agotar} />
									Ya no quedan: marcar talla {l.talla} agotada
								</label>
							{/if}
						</li>
					{/each}
					{#each cuenta.descuentos as d (d.promo.id)}
						<li class="fila-linea promo-linea">
							<span class="small">{d.texto}</span>
							<span class="small num">−{formato(d.monto)}</span>
						</li>
					{/each}
				</ul>
			{/if}

			<div class="campo">
				<label for="descuento">Descuento (opcional)</label>
				<div class="con-signo">
					<span aria-hidden="true">₡</span>
					<input
						id="descuento"
						name="descuento"
						placeholder="0"
						class="entrada"
						inputmode="numeric"
						maxlength="10"
						autocomplete="off"
						bind:value={descuento}
						aria-invalid={!!errorDescuento}
						aria-describedby={errorDescuento ? 'descuento-error' : undefined}
					/>
				</div>
				{#if errorDescuento}<p id="descuento-error" class="error">{errorDescuento}</p>{/if}
			</div>

			<div class="campo">
				<label for="clienta">Clienta (opcional)</label>
				<input
					id="clienta"
					name="clienta"
					placeholder="Ej.: Ana"
					class="entrada"
					maxlength={CLIENTA_MAX}
					autocomplete="off"
					bind:value={clienta}
				/>
			</div>

			<fieldset>
				<legend class="eyebrow muted">Pago</legend>
				<div class="seg">
					{#each PAGOS as p (p)}
						<label>
							<input type="radio" name="pago" value={p} bind:group={pago} />{NOMBRE_PAGO[p]}
						</label>
					{/each}
				</div>
			</fieldset>

			<div class="campo">
				<label for="fecha">Fecha</label>
				<input
					id="fecha"
					name="fecha"
					type="date"
					class="entrada"
					max={data.hoy}
					required
					bind:value={fecha}
				/>
			</div>

			{#if error}<p id="error-venta" class="error" role="alert" tabindex="-1">{error}</p>{/if}
		</section>

		<BarraInferior panel>
			<button class="btn" disabled={enviando || !lineas.length || !!errorDescuento}>
				{enviando ? 'Guardando…' : `Guardar venta · ${formato(cuenta.total)}`}
			</button>
		</BarraInferior>
	</form>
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
	.general {
		margin: 16px 16px 0;
	}
	fieldset {
		border: 0;
		display: grid;
		gap: 8px;
	}
	.busca {
		display: flex;
		align-items: center;
		gap: 10px;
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
	.resultados {
		list-style: none;
		border-top: 1px solid var(--line);
	}
	.resultado {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 60px;
		padding: 6px 0;
		border: 0;
		border-bottom: 1px solid var(--line);
		background: none;
		color: inherit;
		text-align: left;
		font: inherit;
		cursor: pointer;
	}
	.mini {
		flex: none;
		width: 40px;
		height: 50px;
		object-fit: cover;
		background: var(--soft);
	}
	.sin-foto {
		display: grid;
		place-items: center;
		color: var(--muted);
	}
	.texto {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.elegida {
		display: grid;
		gap: 16px;
	}
	.prenda {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.cambiar {
		flex: none;
		min-height: 44px;
		border: 0;
		background: none;
		cursor: pointer;
	}
	.tallas {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.talla {
		display: grid;
		place-items: center;
		min-width: 48px;
		height: 44px;
		padding: 0 12px;
		border: 1px solid var(--line);
		border-radius: 2px;
		cursor: pointer;
	}
	.talla input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.talla:has(:checked) {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 600;
	}
	.talla:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.talla.tachada {
		color: var(--muted);
		text-decoration: line-through;
	}
	.talla:has(:disabled) {
		cursor: not-allowed;
	}
	.dos {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 16px;
		align-items: end;
	}
	.dato {
		display: grid;
		gap: 8px;
	}
	.paso {
		display: flex;
		align-items: center;
		height: 48px;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.paso button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 100%;
		border: 0;
		background: none;
		color: inherit;
		cursor: pointer;
	}
	.paso button:disabled {
		color: var(--muted);
		cursor: default;
	}
	.paso span {
		min-width: 28px;
		text-align: center;
	}
	.con-signo {
		position: relative;
	}
	.con-signo span {
		position: absolute;
		left: 14px;
		top: 50%;
		translate: 0 -50%;
		color: var(--muted);
	}
	.con-signo input {
		padding-left: 30px;
	}
	.lineas {
		list-style: none;
		border-top: 1px solid var(--line);
	}
	.linea {
		border-bottom: 1px solid var(--line);
	}
	.fila-linea {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
	}
	.fila-linea > .small:first-child {
		flex: 1;
		min-width: 0;
	}
	.quitar {
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
		margin-right: -12px;
		border: 0;
		background: none;
		color: var(--muted);
		cursor: pointer;
	}
	.promo-linea {
		padding-right: 32px;
		border-bottom: 1px solid var(--line);
		color: var(--estado-ok);
	}
	.agotar {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
	}
	.seg {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		border: 1px solid var(--muted);
		border-radius: 2px;
	}
	.seg label {
		display: grid;
		place-items: center;
		height: 46px;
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
	/* Desde 1440 px (#135): buscar a la izquierda y la venta a la derecha, a la vista al bajar */
	@media (min-width: 1440px) {
		main {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: 32px;
			align-items: start;
			align-content: start;
		}
		main > .cabeza {
			grid-column: 1 / -1;
		}
		main > form {
			position: sticky;
			top: 0;
		}
	}
	/* D-086: la venta en su recuadro, como un recibo */
	@media (min-width: 1440px) {
		main > .grupo {
			border-bottom: 0;
		}
		legend {
			margin-bottom: 8px;
		}
		main > form {
			margin-top: 16px;
			border: 1px solid var(--line);
			border-radius: 2px;
		}
	}
</style>
