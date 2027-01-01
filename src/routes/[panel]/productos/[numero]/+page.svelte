<!-- A3 · Producto, crear o editar (RA-04). Una columna, guardar fijo abajo. Sin JavaScript funciona
     todo menos subir fotos: los catálogos del otro lado se esconden con CSS, no con código.
     EP3 (≥ 1024 px): fotos a la izquierda y datos a la derecha; "Guardar" en la cabeza, que no se mueve. -->
<script lang="ts">
	import { avisarSinGuardar } from '#lib/sinGuardar.svelte.ts';
	import ResumenErrores from '#lib/components/ResumenErrores.svelte';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import PestanasProducto from '#lib/components/PestanasProducto.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import {
		DIAS_APARTADO,
		DIAS_ENCARGO,
		diaCR,
		fechaCorta,
		sumarDias,
		vencido
	} from '#lib/estado.ts';
	import { TALLAS } from '#lib/producto.ts';
	import { referencia } from '#lib/referencia.ts';
	import Fotos from './Fotos.svelte';

	let { data, form } = $props();

	// Aviso al salir sin guardar (#222)
	let formulario = $state<HTMLFormElement>();
	avisarSinGuardar(() => formulario);

	const panel = $derived(`/${page.params.panel}`);
	const lista = $derived(`${panel}/productos`);
	// Si el servidor devolvió errores, se muestra lo que se había escrito
	const v = $derived(form?.valores ?? data.valores);
	const e = $derived(form?.errores ?? {});

	// Para la referencia en vivo; se inician con lo guardado
	// svelte-ignore state_referenced_locally
	let lado = $state(data.valores.lado);
	// svelte-ignore state_referenced_locally
	let tipo = $state(data.valores.tipo);
	// svelte-ignore state_referenced_locally
	let numero = $state(data.valores.numero);

	const ref = $derived.by(() => {
		try {
			return referencia(lado, tipo, Number(numero));
		} catch {
			return '';
		}
	});

	// Tallas elegidas, para pedir la cantidad de cada una (inventario, #19)
	// svelte-ignore state_referenced_locally
	const inicial = form?.valores ?? data.valores;
	let elegidas = $state([...inicial.tallas]);
	let otras = $state(inicial.tallasOtras);
	const tallasForm = $derived([
		...new Set([
			...TALLAS.filter((t) => elegidas.includes(t)),
			...otras
				.split(',')
				.map((t) => t.trim())
				.filter(Boolean)
		])
	]);
	/** Modo agotados: lo que había antes, para no borrarlo al quitar "Agotada" (RI-01) */
	const previa = (t: string) => {
		const n = Number(v.existencias?.[t]);
		return n > 0 ? String(n) : '';
	};

	// Solo se marca (y recibe el foco) la cantidad que está mal; el servidor da un solo mensaje
	const cantidadValida = (n = '') => /^\d{0,3}$/.test(n.trim());

	let pendientes = $state(0);
	let enviando = $state(false);
	let espera = $state('');

	const ayuda = (campo: keyof typeof e & string) => (e[campo] ? `${campo}-error` : undefined);

	// Estado (#38): los campos de cada estado se muestran con CSS según el elegido; llevan ya el valor
	// por defecto (15 días, "3 a 5") para que al elegir el estado no haya que escribir nada
	const hoy = diaCR();
	const hasta = $derived(v.apartadoHasta || sumarDias(hoy, DIAS_APARTADO));
</script>

<svelte:head>
	<title>{data.nuevo ? 'Nuevo producto' : `Editar ${data.valores.nombre}`} · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href={lista} aria-label="Volver a productos sin guardar">
			<Icono nombre="cerrar" />
		</a>
		<h1 class="fuerte">{data.nuevo ? 'Nuevo producto' : 'Editar producto'}</h1>
		<!-- Solo desde 1024 px, cuando la barra de abajo se oculta: el mismo botón del formulario -->
		{#if !data.nuevo}<p class="prenda muted">{data.valores.nombre}</p>{/if}
		<div class="arriba">
			{#if espera}<p class="error" role="alert">{espera}</p>{/if}
			<button class="btn peq" form="producto" disabled={enviando}>
				{enviando ? 'Guardando…' : data.nuevo ? 'Crear producto' : 'Guardar cambios'}
			</button>
		</div>
	</header>
	{#if !data.nuevo}
		<PestanasProducto numero={Number(data.valores.numero)} actual="datos" />
	{/if}

	<form
		bind:this={formulario}
		id="producto"
		method="POST"
		novalidate
		use:enhance={({ cancel }) => {
			if (pendientes) {
				espera = 'Espere a que terminen de subir las fotos.';
				cancel();
				return;
			}
			espera = '';
			enviando = true;
			return async ({ update }) => {
				await update({ reset: false });
				enviando = false;
				await tick();
				// El tipo son radios (no llevan aria-invalid): se enfoca el primero
				document.querySelector<HTMLElement>('[aria-invalid="true"], .invalido input')?.focus();
			};
		}}
	>
		<ResumenErrores errores={form?.errores} />
		{#if e.general}<p class="error general" role="alert">{e.general}</p>{/if}

		<Fotos {panel} inicial={v.fotos} encuadres={v.encuadres} error={e.fotos} bind:pendientes />

		<div class="datos">
			<section class="grupo">
				<div class="campo">
					<label for="nombre">Nombre</label>
					<input
						id="nombre"
						name="nombre"
						placeholder="Ej.: Blusa negra de rayas"
						class="entrada"
						value={v.nombre}
						maxlength="120"
						autocomplete="off"
						aria-invalid={!!e.nombre}
						aria-describedby={ayuda('nombre')}
					/>
					{#if e.nombre}<p id="nombre-error" class="error">{e.nombre}</p>{/if}
				</div>

				<fieldset class="campo">
					<legend>Lado</legend>
					<div class="seg">
						<label><input type="radio" name="lado" value="mujer" bind:group={lado} />Mujer</label>
						<label><input type="radio" name="lado" value="hombre" bind:group={lado} />Hombre</label>
					</div>
				</fieldset>

				<!-- A19: radios con estilo, como Lado; sin JavaScript y con teclado -->
				<fieldset class="campo" aria-describedby={ayuda('tipo')}>
					<legend>Tipo de prenda</legend>
					<div class="tipos" class:invalido={!!e.tipo}>
						{#each data.tipos as t (t.letra)}
							<label>
								<input type="radio" name="tipo" value={t.letra} bind:group={tipo} />{t.letra}
								<small>{t.corto}</small>
							</label>
						{/each}
					</div>
					{#if e.tipo}<p id="tipo-error" class="error">{e.tipo}</p>{/if}
				</fieldset>

				<div id="numero-ref" class="refbox" aria-live="polite">
					<p class="small">Referencia</p>
					{#if ref}
						<p class="ref num">{ref}</p>
						{#if data.nuevo && numero === data.valores.numero}
							<p class="small">Siguiente número libre</p>
						{/if}
					{:else}
						<p class="fuerte">Elija el tipo para verla</p>
					{/if}
				</div>

				<div class="dos">
					<div class="campo">
						{#if data.nuevo}
							<label for="numero">Número</label>
							<input
								id="numero"
								name="numero"
								placeholder="Ej.: 162"
								class="entrada num"
								inputmode="numeric"
								bind:value={numero}
								aria-invalid={!!e.numero}
								aria-describedby={e.numero ? 'numero-error' : 'numero-ref'}
							/>
						{:else}
							<span class="etiqueta" id="numero-etiqueta">Número</span>
							<p class="entrada fija num" aria-labelledby="numero-etiqueta">{numero}</p>
						{/if}
						{#if e.numero}<p id="numero-error" class="error">{e.numero}</p>{/if}
					</div>
					<div class="campo">
						<label for="precio">Precio</label>
						<div class="con-signo">
							<span aria-hidden="true">₡</span>
							<input
								id="precio"
								name="precio"
								class="entrada num"
								inputmode="numeric"
								value={v.precio}
								placeholder="3.500"
								aria-invalid={!!e.precio}
								aria-describedby={ayuda('precio')}
							/>
						</div>
						{#if e.precio}<p id="precio-error" class="error">{e.precio}</p>{/if}
					</div>
				</div>
				{#if !data.nuevo}<p class="small muted">
						El número no cambia. Si cambia el lado o el tipo, cambia la letra de la referencia.
					</p>{/if}

				<div class="dos">
					<div class="campo">
						<label for="tela">Tela <span class="muted">(opcional)</span></label>
						<input
							id="tela"
							name="tela"
							placeholder="Ej.: Algodón"
							class="entrada"
							value={v.tela}
							maxlength="60"
							aria-invalid={!!e.tela}
						/>
						{#if e.tela}<p class="error">{e.tela}</p>{/if}
					</div>
					<div class="campo">
						<label for="colores">Color <span class="muted">(opcional)</span></label>
						<input
							id="colores"
							name="colores"
							placeholder="Ej.: Negro y blanco"
							class="entrada"
							value={v.colores}
							maxlength="60"
							aria-invalid={!!e.colores}
						/>
						{#if e.colores}<p class="error">{e.colores}</p>{/if}
					</div>
				</div>

				<div class="campo">
					<label for="descripcion">Detalles <span class="muted">(opcional)</span></label>
					<textarea
						id="descripcion"
						name="descripcion"
						placeholder="Ej.: Manga larga, con botones al frente"
						class="entrada"
						rows="3"
						maxlength="1000"
						aria-invalid={!!e.descripcion}
						aria-describedby={ayuda('descripcion')}>{v.descripcion}</textarea
					>
					{#if e.descripcion}<p id="descripcion-error" class="error">{e.descripcion}</p>{/if}
				</div>
			</section>

			<section class="grupo">
				<fieldset>
					<legend class="t3">Tallas</legend>
					<div class="tallas">
						{#each TALLAS as t (t)}
							<label class:ancha={t.length > 3}>
								<input type="checkbox" name="talla" value={t} bind:group={elegidas} />{t}
							</label>
						{/each}
					</div>
				</fieldset>
				<div class="campo">
					<label for="tallasOtras">
						Otras tallas <span class="muted">(separadas por coma)</span>
					</label>
					<input
						id="tallasOtras"
						name="tallasOtras"
						class="entrada"
						bind:value={otras}
						placeholder="Ej.: 28, 30, 32"
						aria-invalid={!!e.tallasOtras}
						aria-describedby={ayuda('tallasOtras')}
					/>
					{#if e.tallasOtras}<p id="tallasOtras-error" class="error">{e.tallasOtras}</p>{/if}
				</div>

				{#if data.modo === 'apagado'}
					<p class="small muted">Con el inventario apagado no se piden cantidades.</p>
				{:else}
					<div
						class="campo"
						role="group"
						aria-labelledby="existencias-titulo"
						aria-describedby="existencias-ayuda{e.existencias ? ' existencias-error' : ''}"
					>
						<input type="hidden" name="inventario" value="1" />
						<p id="existencias-titulo" class="etiqueta">
							{data.modo === 'cantidades' ? 'Cantidad por talla' : 'Tallas agotadas'}
						</p>
						{#if tallasForm.length === 0}
							<p class="small muted">Elija las tallas primero.</p>
						{:else if data.modo === 'cantidades'}
							<div class="existencias">
								{#each tallasForm as t (t)}
									<label>
										<span>{t}</span>
										<input
											class="entrada"
											name="existencia:{t}"
											inputmode="numeric"
											maxlength="3"
											placeholder="—"
											value={v.existencias?.[t] ?? ''}
											aria-label="Cantidad en talla {t}"
											aria-invalid={!!e.existencias && !cantidadValida(v.existencias?.[t])}
										/>
									</label>
								{/each}
							</div>
						{:else}
							<div class="tallas agotadas">
								{#each tallasForm as t (t)}
									<label class:ancha={t.length > 3}>
										<input
											type="checkbox"
											name="agotada"
											value={t}
											checked={v.agotadas.includes(t)}
											aria-label="Talla {t} agotada"
										/>{t}
									</label>
									<input type="hidden" name="existencia:{t}" value={previa(t)} />
								{/each}
							</div>
						{/if}
						<p id="existencias-ayuda" class="small muted">
							{data.modo === 'cantidades'
								? 'Vacía: disponible, sin contar. En 0 se ve agotada en la tienda.'
								: 'Las marcadas se ven tachadas en la tienda y no se pueden pedir.'}
						</p>
						{#if e.existencias}<p id="existencias-error" class="error">{e.existencias}</p>{/if}
					</div>
				{/if}
			</section>

			<section class="grupo estado">
				<fieldset class="campo">
					<legend class="t3">Estado</legend>
					<div class="seg tres">
						{#each [['disponible', 'Disponible'], ['apartado', 'Apartada'], ['encargo', 'Por encargo']] as [valor, nombre] (valor)}
							<label>
								<input
									type="radio"
									name="estado"
									value={valor}
									checked={v.estado === valor}
								/>{nombre}
							</label>
						{/each}
					</div>
				</fieldset>
				<div class="si-apartado">
					<div class="campo">
						<label for="apartadoHasta">Hasta</label>
						<input
							id="apartadoHasta"
							name="apartadoHasta"
							type="date"
							class="entrada"
							value={hasta}
							aria-invalid={!!e.apartadoHasta}
							aria-describedby={e.apartadoHasta ? 'apartadoHasta-error' : 'apartadoHasta-ayuda'}
						/>
						{#if e.apartadoHasta}
							<p id="apartadoHasta-error" class="error">{e.apartadoHasta}</p>
						{:else if vencido(v.apartadoHasta, hoy)}
							<p id="apartadoHasta-ayuda" class="small vencio">
								Venció el {fechaCorta(v.apartadoHasta)}. No se libera sola: pásela a Disponible si
								ya no la quieren.
							</p>
						{:else}
							<p id="apartadoHasta-ayuda" class="small muted">
								{DIAS_APARTADO} días si no cambia la fecha
							</p>
						{/if}
					</div>
					<div class="campo">
						<label for="apartadoPara">Para (opcional)</label>
						<input
							id="apartadoPara"
							name="apartadoPara"
							placeholder="Ej.: Ana"
							class="entrada"
							maxlength="60"
							autocomplete="off"
							value={v.apartadoPara}
							aria-invalid={!!e.apartadoPara}
							aria-describedby={ayuda('apartadoPara')}
						/>
						{#if e.apartadoPara}<p id="apartadoPara-error" class="error">{e.apartadoPara}</p>{/if}
					</div>
					<p class="small muted ancho">
						En la tienda se ve "Apartada" y no se puede agregar a la bolsa.
					</p>
				</div>
				<div class="si-encargo campo">
					<label for="encargoDias">Se entrega en (días)</label>
					<input
						id="encargoDias"
						name="encargoDias"
						placeholder="Ej.: {DIAS_ENCARGO}"
						class="entrada"
						maxlength="20"
						autocomplete="off"
						value={v.encargoDias || DIAS_ENCARGO}
						aria-invalid={!!e.encargoDias}
						aria-describedby={e.encargoDias ? 'encargoDias-error' : 'encargoDias-ayuda'}
					/>
					{#if e.encargoDias}
						<p id="encargoDias-error" class="error">{e.encargoDias}</p>
					{:else}
						<p id="encargoDias-ayuda" class="small muted">
							En la tienda y en el mensaje de WhatsApp: "Por encargo · 3 a 5 días".
						</p>
					{/if}
				</div>
			</section>

			<section class="grupo">
				<fieldset>
					<legend class="t3">Catálogos</legend>
					<p class="small muted">Puede estar en varios. "Todo" es automático.</p>
					<div class="chips">
						{#each data.catalogos as c (c.id)}
							<label class="chip" data-lado={c.lado}>
								<input
									type="checkbox"
									name="catalogo"
									value={c.id}
									checked={v.catalogos.includes(c.id)}
								/><Icono nombre="check" tamano={16} />{c.nombre}
							</label>
						{/each}
					</div>
				</fieldset>
			</section>

			<section class="grupo ultimo">
				<label class="opcion">
					<span>
						<span class="t3">Visible en la tienda</span>
						<span class="small muted">Apagado: nadie la ve, pero no se borra</span>
					</span>
					<input
						type="checkbox"
						role="switch"
						name="visible"
						class="interruptor"
						checked={v.visible}
					/>
				</label>
				{#if !data.nuevo}
					<a
						class="btn sec corto eliminar"
						href="{lista}?q={data.valores.numero}&borrar={data.valores.numero}"
					>
						Eliminar producto
					</a>
				{/if}
			</section>
		</div>

		<BarraInferior panel>
			<div class="acciones">
				{#if espera}<p class="error" role="alert">{espera}</p>{/if}
				<button class="btn" disabled={enviando}>
					{enviando ? 'Guardando…' : data.nuevo ? 'Crear producto' : 'Guardar cambios'}
				</button>
			</div>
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
	legend {
		margin-bottom: 8px;
		font-weight: 600;
	}
	legend.t3 {
		margin-bottom: 4px;
	}
	.general {
		margin: 16px 16px 0;
	}
	.dos {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.fija {
		display: flex;
		align-items: center;
		background: var(--soft);
		border-color: var(--line);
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
	/* Lado: dos botones juntos */
	.seg {
		display: grid;
		grid-template-columns: 1fr 1fr;
		border: 1px solid var(--muted);
		border-radius: 2px;
	}
	.seg.tres {
		grid-template-columns: repeat(3, 1fr);
	}
	/* Cada estado muestra solo sus campos (sin JavaScript también) */
	.si-apartado,
	.si-encargo {
		display: none;
	}
	.estado:has([value='apartado']:checked) .si-apartado {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 12px;
	}
	.estado:has([value='encargo']:checked) .si-encargo {
		display: flex;
	}
	.si-apartado .ancho {
		grid-column: 1 / -1;
	}
	.vencio {
		color: var(--estado-agotado);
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
	/* Tipo: letra grande y nombre corto, 4 por fila (A19) */
	.tipos {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 6px;
	}
	.tipos label {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 56px;
		padding: 6px 2px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font:
			700 18px/22px 'DM Sans',
			sans-serif;
		text-align: center;
		cursor: pointer;
	}
	.tipos small {
		max-width: 100%;
		font:
			500 11px/14px 'DM Sans',
			sans-serif;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.tipos label:has(:checked) {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}
	.tipos label:has(:checked) small {
		color: inherit;
	}
	.tipos.invalido label {
		border-color: var(--estado-agotado);
	}
	/* Referencia grande (A19): ink sobre soft, nunca muted (regla 11) */
	.refbox {
		padding: 14px 16px;
		border-radius: 2px;
		background: var(--soft);
		color: var(--ink);
	}
	.ref {
		font:
			700 34px/38px 'DM Sans',
			sans-serif;
		letter-spacing: 0.02em;
	}
	.seg label:has(:focus-visible),
	.tipos label:has(:focus-visible),
	.tallas label:has(:focus-visible),
	.chip:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.seg input,
	.tipos input,
	.tallas input,
	.chip input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.tallas {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.tallas label {
		display: grid;
		place-items: center;
		min-width: 48px;
		height: 48px;
		padding: 0 6px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font:
			500 14px/1 'DM Sans',
			sans-serif;
		cursor: pointer;
	}
	.tallas .ancha {
		padding: 0 14px;
	}
	/* Agotada: tachada y con borde punteado, se distingue sin depender del color */
	.tallas.agotadas label:has(:checked) {
		background: var(--surface);
		border: 1px dashed var(--estado-agotado);
		color: var(--estado-agotado);
		text-decoration: line-through;
	}
	.existencias {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
		gap: 8px;
	}
	.existencias label {
		display: grid;
		gap: 4px;
		font:
			500 14px/1 'DM Sans',
			sans-serif;
	}
	.existencias .entrada {
		text-align: center;
	}
	.tallas label:has(:checked),
	.chip:has(:checked) {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 12px;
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
	.chip:has(:checked) :global(svg) {
		display: block;
	}
	/* Solo los catálogos del lado elegido; sin JavaScript también */
	form:has(input[name='lado'][value='mujer']:checked) .chip[data-lado='hombre'],
	form:has(input[name='lado'][value='hombre']:checked) .chip[data-lado='mujer'] {
		display: none;
	}
	.opcion {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 44px;
		cursor: pointer;
	}
	.opcion > span {
		display: grid;
	}
	.eliminar {
		color: var(--estado-agotado);
		box-shadow: inset 0 0 0 1px var(--estado-agotado);
	}
	.acciones {
		display: grid;
		gap: 8px;
		width: 100%;
	}
	.acciones .btn {
		width: 100%;
	}
	.prenda,
	.arriba {
		display: none;
	}
	@media (min-width: 1024px) {
		.cabeza {
			position: sticky;
			top: 0;
			z-index: 5;
			gap: 12px;
			height: 64px;
			background: var(--bg);
		}
		.prenda {
			display: block;
			flex: 1;
			min-width: 0;
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}
		.arriba {
			display: flex;
			align-items: center;
			gap: 12px;
			margin-left: auto;
		}
		.arriba .error {
			margin: 0;
		}
		form {
			display: grid;
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			column-gap: 24px;
			align-items: start;
		}
		.general {
			grid-column: 1 / -1;
		}
		/* Las fotos (Fotos.svelte) se quedan a la vista bajo la cabeza mientras se llenan los datos */
		form > :global(section) {
			position: sticky;
			top: 64px;
		}
		/* Un solo "Guardar" a la vista: el de la cabeza */
		form > :global(.barra) {
			display: none;
		}
	}
	@media (min-width: 1440px) {
		form > :global(section) {
			border-bottom: 0;
		}
		.cabeza {
			padding-right: 16px;
		}
	}
	/* D-086: tres columnas: fotos, datos de la prenda, y tallas, estado y catálogos */
	@media (min-width: 1800px) {
		form {
			grid-template-columns: minmax(0, 4fr) minmax(0, 9fr);
		}
		.datos {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			grid-template-rows: repeat(3, auto) 1fr;
			column-gap: 24px;
			align-items: start;
		}
		.datos > section {
			grid-column: 2;
		}
		.datos > section:first-child {
			grid-area: 1 / 1 / -1 / 2;
			border-bottom: 0;
		}
	}
</style>
