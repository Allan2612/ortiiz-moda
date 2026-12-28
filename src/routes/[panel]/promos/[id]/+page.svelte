<!-- A15 · Promo, crear o editar (RP-01, RP-02, RP-04). Los campos de cada tipo y del alcance se muestran
     con CSS según lo elegido, así que todo funciona sin JavaScript. La vista previa usa el mismo cálculo que
     la bolsa (lib/promos.ts): con JavaScript cambia al escribir; sin él, al guardar.
     Una promo nueva va por pasos en la misma pantalla (#210, D-088): "Siguiente" revisa lo abierto y abre el
     paso de abajo. Al editar, o sin JavaScript, están todos abiertos.
     #223: primero a qué aplica y después de cuánto, con los precios de esas prendas; el nombre se propone
     solo y las fechas quedan aparte, así una promo común es Tipo → A qué aplica → De cuánto → Crear. -->
<script lang="ts">
	import { avisarSinGuardar } from '#lib/sinGuardar.svelte.ts';
	import ResumenErrores from '#lib/components/ResumenErrores.svelte';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import ElegirPrendas from '../../ElegirPrendas.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import TarjetaProducto from '#lib/components/TarjetaProducto.svelte';
	import { precio as formato } from '#lib/precio.ts';
	import {
		calcular,
		numerosDe,
		promoEnTienda,
		textoDescuento,
		validarPromo,
		type ErroresPromo,
		type Promo
	} from '#lib/promos.ts';

	let { data, form } = $props();

	// Aviso al salir sin guardar (#222)
	let formulario = $state<HTMLFormElement>();
	avisarSinGuardar(() => formulario);

	const panel = $derived(`/${page.params.panel}`);
	// Los que encuentra "Siguiente" antes de mandar nada; al final manda el servidor
	let alAvanzar = $state<ErroresPromo>({});
	const e: ErroresPromo = $derived({ ...form?.errores, ...alAvanzar });
	const ayuda = (campo: keyof ErroresPromo) => (e[campo] ? `${campo}-error` : undefined);

	// Los campos viven en estado propio para la vista previa. Sin JavaScript, tras un error vuelven del
	// servidor (form.valores).
	// svelte-ignore state_referenced_locally
	const inicial = form?.valores ?? data.valores;
	let v = $state({ ...inicial, prendas: [...inicial.prendas], catalogos: [...inicial.catalogos] });
	let conJs = $state(false);
	let enviando = $state(false);
	$effect(() => {
		conJs = true;
	});

	// Las prendas ya elegidas arriba; después, las más nuevas. El orden queda fijo al marcar.
	// svelte-ignore state_referenced_locally
	const prendas = [...data.prendas].sort(
		(a, b) => Number(inicial.prendas.includes(b.id)) - Number(inicial.prendas.includes(a.id))
	);

	// Las elegidas en el orden de la lista, para verlas bajo "A qué aplica" (D-099)
	let eligiendo = $state(false);
	const ELEGIDAS_A_LA_VISTA = 6;
	let todasALaVista = $state(false);
	const elegidasLista = $derived(prendas.filter((p) => v.prendas.includes(p.id)));

	const PASOS: { boton: string; campos: (keyof ErroresPromo)[] }[] = [
		{ boton: 'tipo', campos: [] },
		{ boton: 'a qué aplica', campos: ['prendas', 'catalogos'] },
		{
			boton: 'de cuánto',
			campos: [
				'rebajaPrecio',
				'rebajaPorcentaje',
				'nxmLleva',
				'nxmPaga',
				'comboLleva',
				'comboPrecio',
				'regaloCantidad',
				'regaloTexto'
			]
		}
	];
	// svelte-ignore state_referenced_locally
	let paso = $state(data.nueva && !form ? 1 : PASOS.length);
	const porPasos = $derived(conJs && paso < PASOS.length);
	const abierto = (n: number) => !conJs || n <= paso;
	const hecho = (n: number) => conJs && data.nueva && !form && n < paso;

	const irAlError = () =>
		document.querySelector<HTMLElement>('[aria-invalid="true"], p.error[tabindex]')?.focus();

	async function avanzar() {
		// También los pasos de arriba: pudo volver a cambiar el tipo
		const todos = validarPromo(v);
		const aqui = PASOS.slice(0, paso)
			.flatMap((p) => p.campos)
			.filter((c) => todos[c]);
		alAvanzar = Object.fromEntries(aqui.map((c) => [c, todos[c]]));
		if (!aqui.length) paso++;
		await tick();
		if (aqui.length) return irAlError();
		const titulo = document.getElementById(`paso-${paso}`);
		titulo?.focus({ preventScroll: true });
		const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
		titulo?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' });
	}

	const TIPOS = [
		{ valor: 'rebaja', nombre: 'Rebaja', ayuda: 'Precio nuevo o %', ejemplo: '20 % en blusas' },
		{ valor: 'nxm', nombre: 'Lleva y paga', ayuda: '3×2, 2×1…', ejemplo: '3×2 en blusas' },
		{
			valor: 'combo',
			nombre: 'Combo',
			ayuda: '2 por ₡11.000',
			ejemplo: '2 camisetas por ₡11.000'
		},
		{ valor: 'regalo', nombre: 'Regalo', ayuda: 'Solo un aviso', ejemplo: 'Tatuaje de regalo' }
	] as const;
	const ALCANCES = [
		{ valor: 'prendas', nombre: 'Prendas' },
		{ valor: 'catalogos', nombre: 'Catálogos' },
		{ valor: 'todo', nombre: 'Todo' }
	] as const;
	const LADOS = [
		{ lado: 'mujer', nombre: 'Mujer' },
		{ lado: 'hombre', nombre: 'Hombre' }
	] as const;

	// ── Vista previa: el mismo cálculo de la bolsa, nunca otra fórmula ──
	const promo: Promo = $derived({
		id: 0,
		nombre: v.nombre,
		tipo: v.tipo,
		activa: true,
		desde: null,
		hasta: null,
		alcance: 'todo',
		prendas: [],
		catalogos: [],
		...numerosDe(v)
	});
	// Solo con números que se podrían guardar: el resto del formulario no cambia la vista previa
	const completa = $derived(
		Object.keys(validarPromo({ ...v, nombre: 'x', alcance: 'todo', desde: '', hasta: '' }))
			.length === 0
	);
	// Las prendas con precio que tocaría (#223: los números se piden ya sabiendo cuáles son)
	const tocadas = $derived(
		data.prendas.filter(
			(p) =>
				p.precio !== null &&
				(v.alcance === 'todo' ||
					(v.alcance === 'prendas'
						? v.prendas.includes(p.id)
						: p.catalogos.some((c) => v.catalogos.includes(c))))
		)
	);
	const sinPrecio = $derived(v.alcance === 'prendas' ? v.prendas.length - tocadas.length : 0);
	const precios = $derived(tocadas.map((p) => p.precio!));
	// La vista previa usa la prenda de precio más repetido entre esas; sin ninguna, no inventa montos
	const ejemplo = $derived.by(() => {
		const veces = new Map<number, number>();
		for (const p of precios) veces.set(p, (veces.get(p) ?? 0) + 1);
		let precio: number | null = null;
		let mas = 0;
		for (const [p, n] of veces) if (n > mas) [precio, mas] = [p, n];
		return precio === null ? null : { precio, prenda: tocadas.find((p) => p.precio === precio)! };
	});
	// Rebaja: cada precio de lista con el nuevo, con el mismo cálculo de la tienda
	const conRebaja = $derived(
		completa && v.tipo === 'rebaja'
			? tocadas.map((p) => ({ p, nuevo: promoEnTienda(p, [promo]).rebaja }))
			: []
	);
	const noBajan = $derived(conRebaja.filter((r) => r.nuevo === null).length);

	// El nombre se propone solo mientras no lo cambie (#223)
	const donde = $derived.by(() => {
		if (v.alcance === 'todo') return 'toda la tienda';
		if (v.alcance === 'prendas')
			return v.prendas.length === 1
				? (data.prendas.find((p) => p.id === v.prendas[0])?.nombre ?? '1 prenda')
				: `${v.prendas.length} prendas`;
		const nombres = data.catalogos.filter((c) => v.catalogos.includes(c.id)).map((c) => c.nombre);
		return nombres.length > 2 ? `${nombres.length} catálogos` : nombres.join(' y ');
	});
	const sugerido = $derived(
		!completa || !donde
			? ''
			: v.tipo === 'regalo'
				? `${v.regaloTexto.trim() || 'Regalo'} con ${promo.cantidad} prendas`
				: `${textoDescuento(promo)} en ${donde}`
	);
	let propuesto = '';
	$effect(() => {
		const nuevo = sugerido;
		if (nuevo && (!v.nombre.trim() || v.nombre === propuesto)) v.nombre = nuevo;
		propuesto = nuevo;
	});
	const unidades = $derived(v.tipo === 'rebaja' ? 1 : (promo.cantidad ?? 0));
	const bolsa = $derived(
		completa && ejemplo && v.tipo !== 'regalo'
			? calcular(
					[{ numero: 0, precio: ejemplo.precio, catalogos: [], cantidad: unidades }],
					[promo]
				).descuentos[0]
			: undefined
	);
	// La tarjeta como en la tienda (promoEnTienda): con rebaja, el precio nuevo y el de lista tachado
	const tienda = $derived.by(() => {
		if (!ejemplo) return { rebaja: null, promo: '' };
		const t = promoEnTienda({ numero: 0, precio: ejemplo.precio, catalogos: [] }, [promo]);
		return { rebaja: t.rebaja, promo: t.etiqueta };
	});
	const regaladas = $derived((promo.cantidad ?? 0) - (promo.paga ?? 0));
	const foto = $derived(
		ejemplo?.prenda.mini && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${ejemplo.prenda.mini}` : undefined
	);
</script>

<svelte:head>
	<title>{data.nueva ? 'Nueva promo' : `Editar ${data.valores.nombre}`} · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href="{panel}/promos" aria-label="Volver a promos sin guardar">
			<Icono nombre="cerrar" />
		</a>
		<h1 class="fuerte">{data.nueva ? 'Nueva promo' : 'Editar promo'}</h1>
	</header>

	{#snippet titulo(n: number, texto: string)}
		<h2 id="paso-{n}" class="t3 paso-titulo" tabindex="-1">
			<span class="num marca" class:hecho={hecho(n)} aria-hidden="true">
				{#if hecho(n)}<Icono nombre="check" tamano={16} />{:else}{n}{/if}
			</span>
			{texto}
		</h2>
	{/snippet}

	<form
		bind:this={formulario}
		method="POST"
		novalidate
		use:enhance={({ cancel }) => {
			if (porPasos) {
				cancel();
				avanzar();
				return;
			}
			alAvanzar = {};
			enviando = true;
			return async ({ update }) => {
				await update({ reset: false });
				enviando = false;
				await tick();
				irAlError();
			};
		}}
	>
		<ResumenErrores errores={form?.errores} />
		{#if e.general}<p class="error general" role="alert">{e.general}</p>{/if}

		<section class="grupo paso" class:espera={!abierto(1)} aria-labelledby="paso-1">
			{@render titulo(1, '¿Qué promo es?')}
			{#if abierto(1)}
				<fieldset aria-labelledby="paso-1">
					<div class="tipos">
						{#each TIPOS as t (t.valor)}
							<label class="tipo">
								<input type="radio" name="tipo" value={t.valor} bind:group={v.tipo} />
								<span>
									<span class="fuerte">{t.nombre}</span>
									<span class="small muted">{t.ayuda}</span>
								</span>
							</label>
						{/each}
					</div>
				</fieldset>
			{/if}
		</section>

		<section class="grupo paso" class:espera={!abierto(2)} aria-labelledby="paso-2">
			{@render titulo(2, '¿A qué aplica?')}
			{#if abierto(2)}
				<fieldset aria-labelledby="paso-2">
					<div class="seg">
						{#each ALCANCES as a (a.valor)}
							<label>
								<input
									type="radio"
									name="alcance"
									value={a.valor}
									bind:group={v.alcance}
								/>{a.nombre}
							</label>
						{/each}
					</div>
				</fieldset>

				<div class="si-prendas">
					{#if conJs}
						<!-- Con JavaScript se eligen en la ventana (D-099); aquí, solo las elegidas -->
						<!-- En el orden de la lista: quitar y volver a poner una no cuenta como cambio sin guardar -->
						{#each elegidasLista as p (p.id)}<input
								type="hidden"
								name="prenda"
								value={p.id}
							/>{/each}
						<p class="small muted elegidas" id="prendas-cuantas">
							{v.prendas.length === 0
								? 'Todavía no ha elegido ninguna.'
								: v.prendas.length === 1
									? '1 elegida'
									: `${v.prendas.length} elegidas`}
						</p>
						{#if elegidasLista.length}
							<ul class="prendas" aria-labelledby="prendas-cuantas">
								{#each todasALaVista ? elegidasLista : elegidasLista.slice(0, ELEGIDAS_A_LA_VISTA) as p (p.id)}
									<li class="prenda">
										{#if p.mini && PUBLIC_IMG_URL}
											<img class="mini" src="{PUBLIC_IMG_URL}/{p.mini}" alt="" loading="lazy" />
										{:else}
											<span class="mini sin-foto" aria-hidden="true">O</span>
										{/if}
										<span class="texto">
											<span class="nombre">{p.nombre}</span>
											<span class="meta num">
												{p.referencia} · {p.precio === null ? 'sin precio' : formato(p.precio)}
											</span>
										</span>
										<button
											type="button"
											class="quitar"
											aria-label="Quitar {p.referencia} de la promo"
											onclick={() => (v.prendas = v.prendas.filter((x) => x !== p.id))}
										>
											<Icono nombre="cerrar" tamano={18} />
										</button>
									</li>
								{/each}
							</ul>
							{#if elegidasLista.length > ELEGIDAS_A_LA_VISTA}
								<button
									type="button"
									class="lnk small"
									onclick={() => (todasALaVista = !todasALaVista)}
								>
									{todasALaVista ? 'Ver menos' : `Ver las ${elegidasLista.length} elegidas`}
								</button>
							{/if}
						{/if}
						<button
							type="button"
							class="btn sec elegir"
							aria-describedby={ayuda('prendas')}
							onclick={() => (eligiendo = true)}
						>
							<Icono nombre="mas" tamano={16} />{v.prendas.length
								? 'Agregar o quitar prendas'
								: 'Elegir prendas'}
						</button>
						{#if eligiendo}
							<ElegirPrendas
								{prendas}
								titulo="Prendas de la promo"
								varias
								bind:elegidas={v.prendas}
								oncerrar={() => (eligiendo = false)}
							/>
						{/if}
					{:else}
						<fieldset aria-describedby={ayuda('prendas')}>
							<legend class="small muted elegidas">Elija una o varias</legend>
							<ul class="prendas">
								{#each prendas as p (p.id)}
									<li>
										<label class="prenda">
											<input type="checkbox" name="prenda" value={p.id} bind:group={v.prendas} />
											{#if p.mini && PUBLIC_IMG_URL}
												<img class="mini" src="{PUBLIC_IMG_URL}/{p.mini}" alt="" loading="lazy" />
											{:else}
												<span class="mini sin-foto" aria-hidden="true">O</span>
											{/if}
											<span class="texto">
												<span class="nombre">{p.nombre}</span>
												<span class="meta num">
													{p.referencia} · {p.precio === null ? 'sin precio' : formato(p.precio)}
												</span>
											</span>
										</label>
									</li>
								{/each}
							</ul>
						</fieldset>
					{/if}
					{#if e.prendas}<p id="prendas-error" class="error" tabindex="-1">{e.prendas}</p>{/if}
				</div>

				<fieldset class="si-catalogos" aria-describedby={ayuda('catalogos')}>
					<legend class="solo-lectores">Catálogos</legend>
					{#each LADOS as l (l.lado)}
						{@const delLado = data.catalogos.filter((c) => c.lado === l.lado)}
						{#if delLado.length}
							<p class="eyebrow muted">{l.nombre}</p>
							<div class="chips">
								{#each delLado as c (c.id)}
									<label class="chip">
										<input type="checkbox" name="catalogo" value={c.id} bind:group={v.catalogos} />
										<Icono nombre="check" tamano={16} />{c.nombre}
									</label>
								{/each}
							</div>
						{/if}
					{/each}
					{#if e.catalogos}<p id="catalogos-error" class="error" tabindex="-1">
							{e.catalogos}
						</p>{/if}
				</fieldset>
			{/if}
		</section>

		<section class="grupo paso" class:espera={!abierto(3)} aria-labelledby="paso-3">
			{@render titulo(3, '¿De cuánto?')}
			{#if abierto(3)}
				<!-- Los precios de verdad de lo elegido (#223) -->
				{#if precios.length}
					<p class="small precios">
						{precios.length === 1 ? '1 prenda' : `${precios.length} prendas`}
						{#if Math.min(...precios) === Math.max(...precios)}
							de <span class="num">{formato(precios[0])}</span>
						{:else}
							de <span class="num">{formato(Math.min(...precios))}</span> a
							<span class="num">{formato(Math.max(...precios))}</span>
						{/if}
						{#if sinPrecio}<span class="muted">
								· {sinPrecio === 1
									? '1 sin precio no cuenta'
									: `${sinPrecio} sin precio no cuentan`}
							</span>{/if}
					</p>
				{:else if conJs}
					<p class="small muted precios">Ninguna de esas prendas tiene precio todavía.</p>
				{/if}
				<div class="si-rebaja dos">
					<div class="campo">
						<label for="rebajaPrecio">Precio nuevo</label>
						<div class="con-signo">
							<span aria-hidden="true">₡</span>
							<input
								id="rebajaPrecio"
								name="rebajaPrecio"
								placeholder="2.800"
								class="entrada"
								inputmode="numeric"
								maxlength="12"
								autocomplete="off"
								bind:value={v.rebajaPrecio}
								aria-invalid={!!e.rebajaPrecio}
								aria-describedby={e.rebajaPrecio ? 'rebajaPrecio-error' : 'rebaja-ayuda'}
							/>
						</div>
						{#if e.rebajaPrecio}<p id="rebajaPrecio-error" class="error">{e.rebajaPrecio}</p>{/if}
					</div>
					<div class="campo">
						<label for="rebajaPorcentaje">o porcentaje</label>
						<div class="con-signo despues">
							<input
								id="rebajaPorcentaje"
								name="rebajaPorcentaje"
								placeholder="20"
								class="entrada"
								inputmode="numeric"
								maxlength="4"
								autocomplete="off"
								bind:value={v.rebajaPorcentaje}
								aria-invalid={!!e.rebajaPorcentaje}
								aria-describedby={e.rebajaPorcentaje ? 'rebajaPorcentaje-error' : 'rebaja-ayuda'}
							/>
							<span aria-hidden="true">%</span>
						</div>
						{#if e.rebajaPorcentaje}
							<p id="rebajaPorcentaje-error" class="error">{e.rebajaPorcentaje}</p>
						{/if}
					</div>
					<p id="rebaja-ayuda" class="small muted ancho">Escriba uno de los dos, no ambos.</p>
					{#if conRebaja.length}
						<ul class="ancho rebajas small" aria-label="Cómo quedan los precios">
							{#each conRebaja.filter((r) => r.nuevo !== null).slice(0, 4) as r (r.p.id)}
								<li>
									<span class="nombre">{r.p.nombre}</span>
									<span class="num">
										<s class="muted">{formato(r.p.precio!)}</s>
										{formato(r.nuevo!)}
									</span>
								</li>
							{/each}
						</ul>
						{#if conRebaja.length - noBajan > 4}
							<p class="small muted ancho">y {conRebaja.length - noBajan - 4} más.</p>
						{/if}
						{#if noBajan}
							<p class="small ancho aviso-precio">
								{noBajan === 1
									? '1 prenda ya cuesta eso o menos: no baja.'
									: `${noBajan} prendas ya cuestan eso o menos: no bajan.`}
							</p>
						{/if}
					{/if}
				</div>

				<div class="si-nxm dos">
					<div class="campo">
						<label for="nxmLleva">Lleva</label>
						<input
							id="nxmLleva"
							name="nxmLleva"
							placeholder="3"
							class="entrada"
							inputmode="numeric"
							maxlength="2"
							autocomplete="off"
							bind:value={v.nxmLleva}
							aria-invalid={!!e.nxmLleva}
							aria-describedby={e.nxmLleva ? 'nxmLleva-error' : 'nxm-ayuda'}
						/>
						{#if e.nxmLleva}<p id="nxmLleva-error" class="error">{e.nxmLleva}</p>{/if}
					</div>
					<div class="campo">
						<label for="nxmPaga">Paga</label>
						<input
							id="nxmPaga"
							name="nxmPaga"
							placeholder="2"
							class="entrada"
							inputmode="numeric"
							maxlength="2"
							autocomplete="off"
							bind:value={v.nxmPaga}
							aria-invalid={!!e.nxmPaga}
							aria-describedby={e.nxmPaga ? 'nxmPaga-error' : 'nxm-ayuda'}
						/>
						{#if e.nxmPaga}<p id="nxmPaga-error" class="error">{e.nxmPaga}</p>{/if}
					</div>
					<p id="nxm-ayuda" class="small muted ancho">
						{#if completa && v.tipo === 'nxm'}
							Se {regaladas === 1 ? 'regala la más barata' : `regalan las ${regaladas} más baratas`} de
							cada {promo.cantidad}.
						{:else}
							Paga menos de las que lleva: se regalan las más baratas.
						{/if}
					</p>
				</div>

				<div class="si-combo dos">
					<div class="campo">
						<label for="comboLleva">Prendas</label>
						<input
							id="comboLleva"
							name="comboLleva"
							placeholder="2"
							class="entrada"
							inputmode="numeric"
							maxlength="2"
							autocomplete="off"
							bind:value={v.comboLleva}
							aria-invalid={!!e.comboLleva}
							aria-describedby={e.comboLleva ? 'comboLleva-error' : 'combo-ayuda'}
						/>
						{#if e.comboLleva}<p id="comboLleva-error" class="error">{e.comboLleva}</p>{/if}
					</div>
					<div class="campo">
						<label for="comboPrecio">Por</label>
						<div class="con-signo">
							<span aria-hidden="true">₡</span>
							<input
								id="comboPrecio"
								name="comboPrecio"
								placeholder="11.000"
								class="entrada"
								inputmode="numeric"
								maxlength="12"
								autocomplete="off"
								bind:value={v.comboPrecio}
								aria-invalid={!!e.comboPrecio}
								aria-describedby={e.comboPrecio ? 'comboPrecio-error' : 'combo-ayuda'}
							/>
						</div>
						{#if e.comboPrecio}<p id="comboPrecio-error" class="error">{e.comboPrecio}</p>{/if}
					</div>
					<p id="combo-ayuda" class="small muted ancho">
						Cada grupo cuesta eso, si sus prendas suman más.
					</p>
				</div>

				<div class="si-regalo dos">
					<div class="campo">
						<label for="regaloCantidad">Con cuántas prendas</label>
						<input
							id="regaloCantidad"
							name="regaloCantidad"
							placeholder="4"
							class="entrada"
							inputmode="numeric"
							maxlength="2"
							autocomplete="off"
							bind:value={v.regaloCantidad}
							aria-invalid={!!e.regaloCantidad}
							aria-describedby={e.regaloCantidad ? 'regaloCantidad-error' : 'regalo-ayuda'}
						/>
						{#if e.regaloCantidad}
							<p id="regaloCantidad-error" class="error">{e.regaloCantidad}</p>
						{/if}
					</div>
					<div class="campo">
						<label for="regaloTexto">Se regala</label>
						<input
							id="regaloTexto"
							name="regaloTexto"
							class="entrada"
							maxlength="60"
							autocomplete="off"
							placeholder="Ej.: un tatuaje"
							bind:value={v.regaloTexto}
							aria-invalid={!!e.regaloTexto}
							aria-describedby={e.regaloTexto ? 'regaloTexto-error' : 'regalo-ayuda'}
						/>
						{#if e.regaloTexto}<p id="regaloTexto-error" class="error">{e.regaloTexto}</p>{/if}
					</div>
					<p id="regalo-ayuda" class="small muted ancho">
						Es solo un aviso: no descuenta nada en la bolsa.
					</p>
				</div>
			{/if}
		</section>

		<section class="grupo" class:luego={porPasos} aria-labelledby="nombre-titulo">
			<h2 id="nombre-titulo" class="t3">Póngale nombre</h2>
			<div class="campo">
				<label for="nombre">Nombre</label>
				<input
					id="nombre"
					name="nombre"
					class="entrada"
					bind:value={v.nombre}
					maxlength="60"
					autocomplete="off"
					placeholder="Ej.: {TIPOS.find((t) => t.valor === v.tipo)?.ejemplo}"
					aria-invalid={!!e.nombre}
					aria-describedby={e.nombre ? 'nombre-error' : 'nombre-ayuda'}
				/>
				{#if e.nombre}<p id="nombre-error" class="error">{e.nombre}</p>{/if}
				{#if conJs}<p id="nombre-ayuda" class="small muted">
						Se propone solo; cámbielo si quiere.
					</p>{/if}
			</div>
			<details
				class="mas"
				open={!!(inicial.desde || inicial.hasta || e.desde || e.hasta) || undefined}
			>
				<summary>
					<Icono nombre="abajo" tamano={16} />Fechas <span class="muted">(opcional)</span>
				</summary>
				<div class="dos fechas">
					<div class="campo">
						<label for="desde">Desde</label>
						<input
							id="desde"
							name="desde"
							type="date"
							class="entrada"
							bind:value={v.desde}
							aria-invalid={!!e.desde}
							aria-describedby={e.desde ? 'desde-error' : 'fechas-ayuda'}
						/>
						{#if e.desde}<p id="desde-error" class="error">{e.desde}</p>{/if}
					</div>
					<div class="campo">
						<label for="hasta">Hasta</label>
						<input
							id="hasta"
							name="hasta"
							type="date"
							class="entrada"
							bind:value={v.hasta}
							aria-invalid={!!e.hasta}
							aria-describedby={e.hasta ? 'hasta-error' : 'fechas-ayuda'}
						/>
						{#if e.hasta}<p id="hasta-error" class="error">{e.hasta}</p>{/if}
					</div>
					<p id="fechas-ayuda" class="small muted ancho">
						Opcionales. Sin "Desde" empieza ya; sin "Hasta" sigue hasta que la apague. Al pasar la
						fecha deja de valer sola.
					</p>
				</div>
			</details>
		</section>

		<section class="grupo ultimo" class:luego={porPasos} aria-labelledby="vista-titulo">
			<h2 id="vista-titulo" class="eyebrow muted">Así se verá</h2>
			{#if completa && ejemplo}
				<div class="vista">
					<!-- La tarjeta de la tienda, de muestra: no se puede tocar ni la lee el lector de pantalla -->
					<div class="muestra" inert>
						<TarjetaProducto
							href="/"
							nombre={ejemplo.prenda.nombre}
							precio={ejemplo.precio}
							{...tienda}
							{foto}
						/>
					</div>
					<p class="caja small">
						{#if v.tipo === 'regalo'}
							En la tarjeta no se ve. Es un aviso en la bolsa: no descuenta nada.
						{:else}
							En la bolsa, con {unidades}
							{unidades === 1 ? 'prenda' : 'prendas'} de
							<span class="num">{formato(ejemplo.precio)}</span>:
							{#if bolsa}
								<strong class="num">{bolsa.texto} −{formato(bolsa.monto)}</strong>
							{:else}
								no descuenta nada.
							{/if}
						{/if}
					</p>
				</div>
			{:else if completa}
				<p class="small muted">Elija prendas con precio para ver cómo queda.</p>
			{:else}
				<p class="small muted">Complete los números del tipo para ver cómo queda.</p>
			{/if}
		</section>

		<BarraInferior panel>
			<button class="btn" disabled={enviando}>
				{#if porPasos}
					Siguiente: {PASOS[paso].boton}
				{:else}
					{enviando ? 'Guardando…' : data.nueva ? 'Crear promo' : 'Guardar cambios'}
				{/if}
			</button>
		</BarraInferior>
	</form>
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
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	fieldset {
		border: 0;
	}

	/* Pasos (D-088): el número, y los que faltan solo con su título para saber qué sigue */
	.paso-titulo {
		display: flex;
		align-items: center;
		gap: 10px;
		scroll-margin-top: 16px;
		outline: 0; /* recibe el foco al abrirse, no es un control */
	}
	.marca {
		display: grid;
		place-items: center;
		flex: none;
		width: 28px;
		height: 28px;
		border: 1px solid var(--accent);
		border-radius: 50%;
		font-size: 14px;
	}
	.marca.hecho {
		background: var(--accent);
		color: var(--on-accent);
	}
	.espera {
		padding-block: 14px;
		border-bottom-width: 1px;
		color: var(--muted);
	}
	.espera .marca {
		border-color: var(--line);
	}
	.paso > :global(:not(h2)) {
		animation: entrar var(--medio) var(--curva);
	}
	.luego {
		display: none;
	}
	/* #223: los precios de lo elegido arriba de los números */
	.precios {
		margin-bottom: 12px;
	}
	.rebajas li {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 6px 0;
		border-bottom: 1px solid var(--line);
	}
	.rebajas .nombre {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.rebajas .num {
		flex: none;
	}
	.aviso-precio {
		color: var(--estado-agotado);
	}
	/* Las fechas, aparte: casi nunca hacen falta */
	.mas {
		margin-top: 12px;
	}
	.mas summary {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		font-weight: 600;
		cursor: pointer;
	}
	.mas summary {
		list-style: none;
		color: var(--ink);
	}
	.mas summary::-webkit-details-marker {
		display: none;
	}
	.mas summary :global(svg) {
		transition: transform var(--rapido);
	}
	.mas[open] summary :global(svg) {
		transform: rotate(180deg);
	}
	.mas[open] summary {
		margin-bottom: 8px;
	}
	.general {
		margin: 16px 16px 0;
	}
	.dos {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 12px;
	}
	/* A 320 px la fecha no cabe en media pantalla */
	@media (max-width: 359px) {
		.fechas {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.ancho {
		grid-column: 1 / -1;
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
	.con-signo.despues span {
		left: auto;
		right: 14px;
	}
	.con-signo.despues input {
		padding: 0 30px 0 14px;
	}

	/* Tipo: cuatro tarjetas con su radio (maqueta A15) */
	.tipos {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 8px;
	}
	.tipo {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		min-height: 64px;
		padding: 12px 10px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		cursor: pointer;
	}
	.tipo:has(:checked) {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.tipo input {
		flex: none;
		width: 20px;
		height: 20px;
		margin: 1px 0 0;
		accent-color: var(--accent);
	}
	.tipo > span {
		display: grid;
	}

	/* Cada tipo y cada alcance muestran solo sus campos (sin JavaScript también) */
	.si-rebaja,
	.si-nxm,
	.si-combo,
	.si-regalo,
	.si-prendas,
	.si-catalogos {
		display: none;
	}
	form:has([name='tipo'][value='rebaja']:checked) .si-rebaja,
	form:has([name='tipo'][value='nxm']:checked) .si-nxm,
	form:has([name='tipo'][value='combo']:checked) .si-combo,
	form:has([name='tipo'][value='regalo']:checked) .si-regalo,
	form:has([name='alcance'][value='prendas']:checked) .si-prendas,
	form:has([name='alcance'][value='catalogos']:checked) .si-catalogos {
		display: grid;
	}
	.si-prendas,
	.si-catalogos {
		grid-template-columns: minmax(0, 1fr);
		gap: 8px;
	}

	/* Alcance: tres botones juntos, como Lado en el producto */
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
	.seg label:has(:focus-visible),
	.chip:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.seg input,
	.chip input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	/* Prendas: las elegidas y el botón que abre la ventana (D-099); sin JavaScript, la lista con casillas */
	.elegidas {
		margin-bottom: 4px;
	}
	.prendas {
		list-style: none;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.prenda {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 60px;
		padding: 6px 12px;
		border-bottom: 1px solid var(--line);
		cursor: pointer;
	}
	label.prenda:hover {
		background: color-mix(in srgb, var(--ink) 8%, var(--surface));
	}
	.quitar {
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
		margin-right: -10px;
		border: 0;
		background: none;
		color: var(--muted);
		cursor: pointer;
	}
	.quitar:hover {
		color: var(--estado-agotado);
	}
	.elegir {
		margin-top: 8px;
	}
	.prenda:has(:checked) {
		background: var(--soft);
	}
	.prenda input {
		flex: none;
		width: 22px;
		height: 22px;
		accent-color: var(--accent);
	}
	.mini {
		flex: none;
		width: 38px;
		height: 48px;
		border-radius: 2px;
		object-fit: cover;
		background: var(--soft);
	}
	.sin-foto {
		display: grid;
		place-items: center;
		color: var(--ink);
		font:
			italic 500 20px/1 'Cormorant Garamond',
			serif;
	}
	.texto {
		flex: 1;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		font-size: 14px;
		line-height: 19px;
	}
	.nombre {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.meta {
		color: var(--muted);
		font-size: 12px;
		line-height: 16px;
	}
	.prenda:has(:checked) .meta {
		color: var(--ink); /* ink sobre soft (regla 11) */
	}

	/* Catálogos: chips por lado (como en el producto) */
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 8px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 44px;
		padding: 0 14px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font-size: 14px;
		cursor: pointer;
	}
	.chip :global(svg) {
		display: none;
	}
	.chip:has(:checked) {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}
	.chip:has(:checked) :global(svg) {
		display: block;
	}

	/* Vista previa: la tarjeta y la línea de la bolsa (maqueta A15) */
	.vista {
		display: flex;
		align-items: flex-start;
		gap: 12px;
	}
	.muestra {
		flex: none;
		width: 120px;
	}
	.caja {
		flex: 1;
		padding: 14px 16px;
		border-radius: 2px;
		background: var(--soft);
		color: var(--ink); /* ink sobre soft (regla 11) */
	}
	.caja strong {
		display: block;
		margin-top: 4px;
	}
	.btn {
		width: 100%;
	}
	/* La lista de prendas es larga: "Siguiente" sigue a la vista, como en Agregar a un catálogo */
	@media (min-width: 1024px) {
		form > :global(.barra.panel) {
			position: sticky;
			bottom: 0;
		}
	}
	/* Desde 1440 px (#135): los datos a la izquierda y la vista previa a la derecha, a la vista al bajar */
	@media (min-width: 1440px) {
		form {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: 32px;
			align-items: start;
			align-content: start;
		}
		form > * {
			grid-column: 1;
		}
		form > .ultimo {
			display: grid;
			grid-column: 2;
			grid-row: 1 / span 6;
			position: sticky;
			top: 0;
		}
	}
	@media (min-width: 1440px) {
		.muestra {
			width: 220px;
		}
	}
</style>
