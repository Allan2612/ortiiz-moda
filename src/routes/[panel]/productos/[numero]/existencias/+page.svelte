<!-- A12 · Ventas y existencias (RV-07) y A13 · Movimiento de inventario (RI-07, RI-08, #41). Lo vendido se
     ve en cualquier modo; existencias y movimientos, con el inventario en cantidades. El − / + y la hoja anotan
     un movimiento cada vez, así las existencias siempre cuadran con el historial. La hoja se abre con
     ?mov=ingreso|ajuste|devolucion: funciona igual sin JavaScript. -->
<script lang="ts">
	import Toast from '#lib/components/Toast.svelte';
	import ResumenErrores from '#lib/components/ResumenErrores.svelte';
	import { onMount, tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';
	import PestanasProducto from '#lib/components/PestanasProducto.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { diaCR, diaDeFecha, fechaCorta, nombreDia } from '#lib/estado.ts';
	import { NOMBRE_MOTIVO, RAZONES_AJUSTE } from '#lib/inventario.ts';
	import { precio } from '#lib/precio.ts';

	let { data, form } = $props();

	const aqui = $derived(page.url.pathname);
	const lista = $derived(`/${page.params.panel}/productos`);
	const tallas = $derived(Object.keys(data.tallas));
	const aviso = $derived(page.url.searchParams.get('aviso') ?? '');
	const hoy = diaCR();

	const MOTIVOS = [
		['ingreso', 'Llegó'],
		['ajuste', 'Ajuste'],
		['devolucion', 'Devolución']
	] as const;

	// Con un error vuelve abierta y con lo que se había escrito
	const v = $derived(form?.valores);
	const e = $derived<Record<string, string>>(form?.errores ?? {});
	const mov = $derived(v?.motivo ?? page.url.searchParams.get('mov'));
	const inicial = $derived({
		motivo: MOTIVOS.some(([m]) => m === mov) ? mov : 'ingreso',
		talla: v?.talla ?? (tallas.length === 1 ? tallas[0] : ''),
		cantidad: v?.cantidad ?? '1',
		razon: v?.razon ?? ''
	});

	// "Guardar · L pasa de 3 a 7": se calcula al escribir, solo con JavaScript
	let montado = $state(false);
	onMount(() => (montado = true));
	let vista = $state('');
	let hoja = $state<HTMLFormElement>();
	let cantidad = $state<HTMLInputElement>();
	function calcular() {
		if (!hoja) return;
		const fd = new FormData(hoja);
		const talla = String(fd.get('talla') ?? '');
		const n = Number(fd.get('cantidad'));
		if (!Object.hasOwn(data.tallas, talla) || !Number.isInteger(n) || n < 1) return (vista = '');
		const quita = fd.get('motivo') === 'ajuste' && fd.get('sentido') !== 'sumar';
		const antes = data.tallas[talla];
		const despues = (antes ?? 0) + (quita ? -n : n);
		vista =
			antes === null ? `${talla} queda en ${despues}` : `${talla} pasa de ${antes} a ${despues}`;
	}
	function paso(d: 1 | -1) {
		if (!cantidad) return;
		if (d === 1) cantidad.stepUp();
		else cantidad.stepDown();
		calcular();
	}

	let dialogo = $state<HTMLDialogElement>();
	$effect(() => {
		if (!dialogo || !mov || dialogo.matches(':modal')) return;
		// Sin JavaScript se ve abierta (atributo open); con JavaScript pasa a modal
		dialogo.removeAttribute('open');
		dialogo.showModal();
		calcular();
		tick().then(() =>
			dialogo?.querySelector<HTMLElement>('[aria-invalid="true"], :checked')?.focus()
		);
	});
	const cerrar = () => goto(aqui, { replace: true, reset: false });

	const cuanto = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);
	const cuando = (fecha: string) => {
		const dia = diaDeFecha(fecha);
		return dia === hoy ? 'hoy' : fechaCorta(dia);
	};
</script>

<svelte:head>
	<title>Ventas y existencias de {data.nombre} · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href={lista} aria-label="Volver a productos">
			<Icono nombre="atras" />
		</a>
		<div>
			<p class="eyebrow muted num">{data.referencia}</p>
			<h1 class="fuerte">{data.nombre}</h1>
		</div>
	</header>
	<PestanasProducto numero={data.numero} actual="existencias" />

	<Toast texto={aviso} />

	<section class="grupo" aria-labelledby="vendido-titulo">
		<h2 id="vendido-titulo" class="solo-lectores">Lo vendido</h2>
		<div class="cifras">
			<div class="cifra">
				<p class="small muted">Vendidas</p>
				<p class="valor num">{data.ventas.unidades}</p>
			</div>
			<div class="cifra">
				<p class="small muted">Ingresos</p>
				<p class="valor num">{precio(data.ventas.ingresos)}</p>
			</div>
			<div class="cifra">
				<p class="small muted">Última</p>
				{#if data.ventas.ultima}
					<p class="valor corto">{nombreDia(data.ventas.ultima).split(',')[0]}</p>
				{:else}
					<p class="small fuerte">Todavía no se vende</p>
				{/if}
			</div>
		</div>
	</section>

	{#if data.modo !== 'cantidades'}
		<p class="nota small muted">
			Para contar existencias por talla y ver sus movimientos, elija "Cantidades" en Ajustes →
			Inventario.
		</p>
	{:else}
		<section class="grupo" aria-labelledby="existencias-titulo">
			<h2 id="existencias-titulo" class="t3">Existencias</h2>
			{#if tallas.length === 0}
				<p class="small muted">Esta prenda no tiene tallas. Se agregan en Datos.</p>
			{:else}
				<ul class="existencias">
					{#each Object.entries(data.tallas) as [t, n] (t)}
						<li>
							<span class="talla">
								{t}
								{#if n === 0}<span class="tag agotada">Agotada</span>{/if}
							</span>
							<form method="POST" action="?/paso" use:enhance>
								<input type="hidden" name="talla" value={t} />
								<button
									class="paso"
									name="paso"
									value="-1"
									disabled={!n}
									aria-label="Una menos en {t}"
								>
									<Icono nombre="menos" tamano={16} />
								</button>
								<span class="num cuenta" aria-label="{n ?? 'sin contar'} en {t}">{n ?? '—'}</span>
								<button class="paso" name="paso" value="1" aria-label="Una más en {t}">
									<Icono nombre="mas" tamano={16} />
								</button>
							</form>
						</li>
					{/each}
				</ul>
				<div class="acciones">
					<a class="btn peq" href="?mov=ingreso" data-sveltekit-reset="false">Llegó mercadería</a>
					<a class="btn sec peq" href="?mov=ajuste" data-sveltekit-reset="false">Ajuste</a>
				</div>
				<p class="small muted">— es sin contar: en la tienda se ve disponible.</p>
			{/if}
		</section>

		<section class="grupo ultimo" aria-labelledby="movimientos-titulo">
			<h2 id="movimientos-titulo" class="t3">Movimientos</h2>
			{#if data.movimientos.length === 0}
				<p class="small muted">Todavía no hay movimientos.</p>
			{:else}
				<ul class="movimientos">
					{#each data.movimientos as m (m.id)}
						<li>
							<span class="small muted fecha">{cuando(m.fecha)}</span>
							<span class="small">
								{[NOMBRE_MOTIVO[m.motivo], m.clienta, m.nota].filter(Boolean).join(' · ')}
							</span>
							<b class="small num" class:mas={m.cantidad > 0} class:menos={m.cantidad < 0}>
								{`${cuanto(m.cantidad)} ${m.talla}`}
							</b>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
		<!-- Fuera de la sección: alineado con la lista, como en las otras listas -->
		<VerMas
			mostradas={data.movimientos.length}
			total={data.totalMovimientos}
			que="movimientos"
			enlace={(ver) => `${aqui}?ver=${ver}`}
		/>
	{/if}

	{#if mov && tallas.length && data.modo === 'cantidades'}
		<dialog bind:this={dialogo} open aria-labelledby="hoja-titulo" onclose={cerrar}>
			<div class="hoja-cabeza">
				<h2 id="hoja-titulo" class="t3">Movimiento de inventario</h2>
				<a class="icono" href={aqui} aria-label="Cerrar sin guardar" data-sveltekit-replacestate>
					<Icono nombre="cerrar" />
				</a>
			</div>
			<form
				bind:this={hoja}
				method="POST"
				action="?/mover"
				novalidate
				oninput={calcular}
				use:enhance={() =>
					({ update }) =>
						update({ reset: false })}
			>
				<ResumenErrores errores={form?.errores} />
				<fieldset class="seg tres">
					<legend class="solo-lectores">Motivo</legend>
					{#each MOTIVOS as [m, nombre] (m)}
						<label>
							<input
								class="solo-lectores"
								type="radio"
								name="motivo"
								value={m}
								checked={inicial.motivo === m}
							/>{nombre}
						</label>
					{/each}
				</fieldset>

				<div class="si-ajuste">
					<fieldset class="seg">
						<legend class="solo-lectores">Quitar o sumar</legend>
						<label>
							<input class="solo-lectores" type="radio" name="sentido" value="quitar" checked />
							Quitar
						</label>
						<label>
							<input class="solo-lectores" type="radio" name="sentido" value="sumar" />Sumar
						</label>
					</fieldset>
					<fieldset class="chips">
						<legend class="eyebrow muted">Por qué</legend>
						{#each RAZONES_AJUSTE as r (r)}
							<label class="chip">
								<input
									class="solo-lectores"
									type="radio"
									name="razon"
									value={r}
									checked={inicial.razon === r}
								/>{r}
							</label>
						{/each}
					</fieldset>
				</div>

				<fieldset class="campo" aria-describedby={e.talla ? 'talla-error' : undefined}>
					<legend class="eyebrow muted">Talla</legend>
					<div class="tallas">
						{#each tallas as t (t)}
							<label>
								<input
									class="solo-lectores"
									type="radio"
									name="talla"
									value={t}
									checked={inicial.talla === t}
								/>{t}
							</label>
						{/each}
					</div>
					{#if e.talla}<p id="talla-error" class="error">{e.talla}</p>{/if}
				</fieldset>

				<div class="campo">
					<label class="eyebrow muted" for="cantidad">Cantidad</label>
					<div class="cantidad">
						{#if montado}
							<button type="button" class="paso" onclick={() => paso(-1)} aria-label="Una menos">
								<Icono nombre="menos" tamano={16} />
							</button>
						{/if}
						<input
							bind:this={cantidad}
							id="cantidad"
							name="cantidad"
							placeholder="1"
							class="entrada num"
							type="number"
							inputmode="numeric"
							min="1"
							max="999"
							value={inicial.cantidad}
							aria-invalid={!!e.cantidad}
							aria-describedby={e.cantidad ? 'cantidad-error' : undefined}
						/>
						{#if montado}
							<button type="button" class="paso" onclick={() => paso(1)} aria-label="Una más">
								<Icono nombre="mas" tamano={16} />
							</button>
						{/if}
					</div>
					{#if e.cantidad}<p id="cantidad-error" class="error">{e.cantidad}</p>{/if}
				</div>

				<div class="campo">
					<label class="etiqueta" for="nota">Nota <span class="muted">(opcional)</span></label>
					<input
						id="nota"
						name="nota"
						class="entrada"
						maxlength="80"
						placeholder="Ej.: pedido de diciembre"
						value={v?.nota ?? ''}
						aria-invalid={!!e.nota}
						aria-describedby={e.nota ? 'nota-error' : undefined}
					/>
					{#if e.nota}<p id="nota-error" class="error">{e.nota}</p>{/if}
				</div>

				<button class="btn">Guardar{montado && vista ? ` · ${vista}` : ''}</button>
			</form>
		</dialog>
	{/if}
</main>

<style>
	.cabeza {
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 60px;
		padding: 4px 8px;
	}
	.cabeza h1 {
		font-size: 16px;
		line-height: 20px;
	}
	.cifras {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	.cifra {
		display: grid;
		gap: 2px;
		padding: 10px 12px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
	}
	.valor {
		font-size: 20px;
		line-height: 26px;
		font-weight: 700;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.valor.corto {
		font-size: 16px;
	}
	.nota {
		padding: 20px 16px;
	}
	.icono {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.grupo {
		display: grid;
		gap: 12px;
	}
	.existencias,
	.movimientos {
		list-style: none;
	}
	.existencias li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 56px;
		border-bottom: 1px solid var(--line);
	}
	.talla {
		display: flex;
		align-items: center;
		gap: 8px;
		font-weight: 600;
	}
	.agotada {
		color: var(--estado-agotado);
	}
	.existencias form,
	.cantidad {
		display: flex;
		align-items: center;
	}
	.cuenta {
		min-width: 44px;
		text-align: center;
	}
	.paso {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.paso:disabled {
		opacity: 0.4;
	}
	.acciones {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.movimientos li {
		display: grid;
		grid-template-columns: 52px minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 8px;
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
	}
	.mas {
		color: var(--estado-ok);
	}
	.menos {
		color: var(--estado-agotado);
	}

	dialog {
		inset: auto 0 0;
		width: 100%;
		max-width: 480px;
		max-height: 92dvh;
		margin: 0 auto;
		padding: 12px 16px calc(20px + env(safe-area-inset-bottom));
		overflow-y: auto;
		border: 0;
		border-radius: 2px 2px 0 0;
		background: var(--surface);
		color: var(--ink);
	}
	dialog:not(:modal) {
		position: fixed;
		z-index: 10;
		box-shadow: 0 0 0 100vmax var(--scrim);
	}
	dialog::backdrop {
		background: var(--scrim);
	}
	.hoja-cabeza {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-right: -12px;
	}
	dialog form {
		display: grid;
		gap: 16px;
	}
	fieldset {
		min-width: 0;
		border: 0;
	}
	.seg {
		display: grid;
		grid-template-columns: 1fr 1fr;
		border: 1px solid var(--muted);
		border-radius: 2px;
	}
	.seg.tres {
		grid-template-columns: repeat(3, 1fr);
	}
	.seg label {
		display: grid;
		place-items: center;
		height: 44px;
		cursor: pointer;
	}
	.seg label:has(:checked),
	.tallas label:has(:checked),
	.chip:has(:checked) {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
		font-weight: 600;
	}
	.seg label:has(:focus-visible),
	.tallas label:has(:focus-visible),
	.chip:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	/* El ajuste pide quitar o sumar y por qué (sin JavaScript también) */
	.si-ajuste {
		display: none;
	}
	form:has([value='ajuste']:checked) .si-ajuste {
		display: grid;
		gap: 12px;
	}
	.chips,
	.tallas {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chips legend,
	.campo legend {
		margin-bottom: 8px;
	}
	.chips legend {
		width: 100%;
	}
	.chip,
	.tallas label {
		display: grid;
		place-items: center;
		min-width: 48px;
		height: 44px;
		padding: 0 12px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		cursor: pointer;
	}
	.cantidad .entrada {
		width: 80px;
		margin: 0 8px;
		text-align: center;
	}
	/* D-086: existencias y movimientos lado a lado */
	@media (min-width: 1440px) {
		main {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: 32px;
			align-items: start;
			align-content: start;
		}
		main > :global(*) {
			grid-column: 1 / -1;
		}
		main > [aria-labelledby='existencias-titulo'] {
			grid-column: 1;
			border-bottom: 0;
		}
		main > [aria-labelledby='movimientos-titulo'],
		main > [aria-labelledby='movimientos-titulo'] ~ :global(*) {
			grid-column: 2;
		}
	}
</style>
