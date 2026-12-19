<!-- A15 · Promo, crear o editar (RP-01, RP-02, RP-04). Los campos de cada tipo y del alcance se muestran
     con CSS según lo elegido, así que todo funciona sin JavaScript. La vista previa usa el mismo cálculo que
     la bolsa (lib/promos.ts): con JavaScript cambia al escribir; sin él, al guardar. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import BorrarBusqueda from '../../BorrarBusqueda.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import TarjetaProducto from '#lib/components/TarjetaProducto.svelte';
	import { precio as formato } from '#lib/precio.ts';
	import { coincide } from '#lib/producto.ts';
	import {
		calcular,
		numerosDe,
		promoEnTienda,
		validarPromo,
		type ErroresPromo,
		type Promo
	} from '#lib/promos.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const e: ErroresPromo = $derived(form?.errores ?? {});
	const ayuda = (campo: keyof ErroresPromo) => (e[campo] ? `${campo}-error` : undefined);

	// Los campos viven en estado propio para la vista previa. Sin JavaScript, tras un error vuelven del
	// servidor (form.valores).
	// svelte-ignore state_referenced_locally
	const inicial = form?.valores ?? data.valores;
	let v = $state({ ...inicial, prendas: [...inicial.prendas], catalogos: [...inicial.catalogos] });
	let q = $state('');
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

	const TIPOS = [
		{ valor: 'rebaja', nombre: 'Rebaja', ayuda: 'Precio nuevo o %' },
		{ valor: 'nxm', nombre: 'Lleva y paga', ayuda: '3×2, 2×1…' },
		{ valor: 'combo', nombre: 'Combo', ayuda: '2 por ₡11.000' },
		{ valor: 'regalo', nombre: 'Regalo', ayuda: 'Solo un aviso' }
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
	// El precio más repetido entre las prendas que tocaría (₡3.500 si todavía no hay ninguna)
	const ejemplo = $derived.by(() => {
		const tocadas = data.prendas.filter(
			(p) =>
				p.precio !== null &&
				(v.alcance === 'todo' ||
					(v.alcance === 'prendas'
						? v.prendas.includes(p.id)
						: p.catalogos.some((c) => v.catalogos.includes(c))))
		);
		const veces = new Map<number, number>();
		for (const p of tocadas) veces.set(p.precio!, (veces.get(p.precio!) ?? 0) + 1);
		let precio = 3500;
		let mas = 0;
		for (const [p, n] of veces) if (n > mas) [precio, mas] = [p, n];
		return { precio, prenda: tocadas.find((p) => p.precio === precio) };
	});
	const unidades = $derived(v.tipo === 'rebaja' ? 1 : (promo.cantidad ?? 0));
	const bolsa = $derived(
		completa && v.tipo !== 'regalo'
			? calcular(
					[{ numero: 0, precio: ejemplo.precio, catalogos: [], cantidad: unidades }],
					[promo]
				).descuentos[0]
			: undefined
	);
	// La tarjeta como en la tienda (promoEnTienda): con rebaja, el precio nuevo y el de lista tachado
	const tienda = $derived.by(() => {
		const t = promoEnTienda({ numero: 0, precio: ejemplo.precio, catalogos: [] }, [promo]);
		return { rebaja: t.rebaja, promo: t.etiqueta };
	});
	const regaladas = $derived((promo.cantidad ?? 0) - (promo.paga ?? 0));
	const foto = $derived(
		ejemplo.prenda?.mini && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${ejemplo.prenda.mini}` : undefined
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

	<form
		method="POST"
		novalidate
		use:enhance={() => {
			enviando = true;
			return async ({ update }) => {
				await update({ reset: false });
				enviando = false;
				await tick();
				document.querySelector<HTMLElement>('[aria-invalid="true"], p.error[tabindex]')?.focus();
			};
		}}
	>
		{#if e.general}<p class="error general" role="alert">{e.general}</p>{/if}

		<section class="grupo">
			<div class="campo">
				<label for="nombre">Nombre</label>
				<input
					id="nombre"
					name="nombre"
					class="entrada"
					bind:value={v.nombre}
					maxlength="60"
					autocomplete="off"
					placeholder="3×2 en blusas"
					aria-invalid={!!e.nombre}
					aria-describedby={ayuda('nombre')}
				/>
				{#if e.nombre}<p id="nombre-error" class="error">{e.nombre}</p>{/if}
			</div>
		</section>

		<section class="grupo">
			<fieldset>
				<legend class="t3">Tipo</legend>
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

			<div class="si-rebaja dos">
				<div class="campo">
					<label for="rebajaPrecio">Precio nuevo</label>
					<div class="con-signo">
						<span aria-hidden="true">₡</span>
						<input
							id="rebajaPrecio"
							name="rebajaPrecio"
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
			</div>

			<div class="si-nxm dos">
				<div class="campo">
					<label for="nxmLleva">Lleva</label>
					<input
						id="nxmLleva"
						name="nxmLleva"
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
						placeholder="un tatuaje"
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
		</section>

		<section class="grupo">
			<fieldset>
				<legend class="t3">¿A qué aplica?</legend>
				<div class="seg">
					{#each ALCANCES as a (a.valor)}
						<label>
							<input type="radio" name="alcance" value={a.valor} bind:group={v.alcance} />{a.nombre}
						</label>
					{/each}
				</div>
			</fieldset>

			<div class="si-prendas">
				{#if conJs}
					<div class="busca">
						<Icono nombre="buscar" tamano={18} />
						<label for="q" class="solo-lectores">Buscar prendas por nombre o referencia</label>
						<input
							id="q"
							type="search"
							bind:value={q}
							placeholder="Nombre o referencia"
							autocomplete="off"
							onkeydown={(ev) => ev.key === 'Enter' && ev.preventDefault()}
						/>
						<BorrarBusqueda />
					</div>
				{/if}
				<fieldset aria-describedby={ayuda('prendas')}>
					<legend class="small muted elegidas">
						{v.prendas.length === 0
							? 'Elija una o varias'
							: v.prendas.length === 1
								? '1 elegida'
								: `${v.prendas.length} elegidas`}
					</legend>
					<ul class="prendas">
						{#each prendas as p (p.id)}
							<!-- Las que no coinciden se esconden, no se quitan: así no se pierde lo ya marcado -->
							<li hidden={!coincide(p, q)}>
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
				{#if e.catalogos}<p id="catalogos-error" class="error" tabindex="-1">{e.catalogos}</p>{/if}
			</fieldset>

			<div class="dos">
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
		</section>

		<section class="grupo ultimo" aria-labelledby="vista-titulo">
			<h2 id="vista-titulo" class="eyebrow muted">Así se verá</h2>
			{#if completa}
				<div class="vista">
					<!-- La tarjeta de la tienda, de muestra: no se puede tocar ni la lee el lector de pantalla -->
					<div class="muestra" inert>
						<TarjetaProducto
							href="/"
							nombre={ejemplo.prenda?.nombre ?? 'Prenda de ejemplo'}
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
			{:else}
				<p class="small muted">Complete los números del tipo para ver cómo queda.</p>
			{/if}
		</section>

		<BarraInferior panel>
			<button class="btn" disabled={enviando}>
				{enviando ? 'Guardando…' : data.nueva ? 'Crear promo' : 'Guardar cambios'}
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
	legend.t3 {
		margin-bottom: 12px;
	}
	.general {
		margin: 16px 16px 0;
	}
	.dos {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 12px;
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

	/* Prendas: buscador y lista con casillas (como Agregar a un catálogo) */
	.busca {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 14px;
		border: 1px solid var(--muted);
		border-radius: 2px;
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
		background: none;
		color: var(--ink);
		font: inherit;
	}
	.elegidas {
		margin-bottom: 4px;
	}
	.prendas {
		max-height: 420px;
		overflow-y: auto;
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
		form > .general {
			grid-column: 1 / -1;
		}
		form > .ultimo {
			grid-column: 2;
			grid-row: 2 / span 3;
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
