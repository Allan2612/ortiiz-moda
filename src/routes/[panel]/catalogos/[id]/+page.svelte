<!-- A5 · Catálogo, crear o editar (RA-07). Al elegir la portada se ve al instante cómo queda en
     tarjeta (4:5) y en destacado (4:3), con el nombre encima (D-014). Al editar, abajo van sus prendas en su
     orden propio (RA-08): se ordenan arrastrando, con el teclado o con el menú de cada fila, y se guardan al
     instante, aparte del formulario. Se ven de a 24 con "Ver más": arrastrar ordena las que se ven y el menú
     mueve sobre todo el catálogo (D-058). -->
<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import EstadoVacio from '#lib/components/EstadoVacio.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { leerFoco, moverFoco, posicion, textoFoco, type Foco } from '#lib/foco.ts';
	import { subirFoto } from '#lib/imagen.ts';
	import { arrastrar, moverEn } from '#lib/ordenar.ts';
	import { precio } from '#lib/precio.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const e = $derived(form?.errores ?? {});

	// Los campos viven en estado propio: guardar el orden de las prendas recarga los datos y no debe
	// pisar lo que se está escribiendo. Sin JavaScript, tras un error vuelven del servidor (form.valores).
	// svelte-ignore state_referenced_locally
	const inicial = form?.valores ?? data.valores;
	let nombre = $state(inicial.nombre);
	let lado = $state(inicial.lado);
	let descripcion = $state(inicial.descripcion);
	let visible = $state(inicial.visible);
	let portada = $state(inicial.portada);
	// Qué parte de la portada se ve en cada forma (#134); null es el centro
	let foco = $state<Foco | null>(leerFoco(inicial.foco));
	let ajustando = $state(false);
	let vista = $state(''); // mientras sube, la foto local
	let progreso = $state<number | null>(null);
	let falloPortada = $state('');
	let enviando = $state(false);
	let espera = $state('');

	const fondo = $derived(
		vista || (portada && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${portada}` : '')
	);
	const bloqueado = $derived(!data.nuevo && data.prendas.length > 0);

	// Prendas: copia local para reordenar al instante; se vuelve a tomar del servidor cuando cambia
	// svelte-ignore state_referenced_locally
	let lista = $state([...data.prendas]);
	$effect.pre(() => {
		lista = [...data.prendas];
	});
	let anuncio = $state('');
	let ul = $state<HTMLElement>();
	let formOrden = $state<HTMLFormElement>();
	const aqui = $derived(`${panel}/catalogos/${page.params.id}`);
	// Sin JavaScript, las acciones vuelven con las mismas prendas a la vista
	const ver = $derived(page.url.searchParams.get('ver'));
	const accion = (nombre: string) => `?${ver ? `ver=${encodeURIComponent(ver)}&` : ''}/${nombre}`;
	const aviso = $derived.by(() => {
		const n = Number(page.url.searchParams.get('n'));
		return page.url.searchParams.get('aviso') === 'agregadas'
			? `Se ${n === 1 ? 'agregó 1 prenda' : `agregaron ${n} prendas`} al final.`
			: '';
	});

	// tick: que los <input> del formulario ya tengan el orden nuevo antes de mandarlo
	const guardarOrden = async () => {
		await tick();
		formOrden?.requestSubmit();
	};

	function conTeclado(ev: KeyboardEvent, i: number) {
		const j = ev.key === 'ArrowUp' ? i - 1 : ev.key === 'ArrowDown' ? i + 1 : -1;
		if (j < 0 || j >= lista.length) return;
		ev.preventDefault();
		moverEn(lista, i, j);
		anuncio = `${lista[j].nombre}: lugar ${j + 1} de ${data.total}`;
		guardarOrden();
	}

	// Si sale bien solo se recargan los datos: update() movería el foco al inicio.
	// El menú de la fila se cierra: la fila puede moverse a otro lugar de la lista.
	const sinMoverFoco = ({ formElement }: { formElement: HTMLFormElement }) => {
		const menu = formElement.closest('details');
		menu?.removeAttribute('open');
		menu?.querySelector('summary')?.focus();
		return async ({
			result,
			update
		}: {
			result: { type: string; data?: Record<string, unknown> };
			update: (o?: object) => Promise<void>;
		}) => {
			if (result.type === 'success') {
				if (typeof result.data?.aviso === 'string') anuncio = result.data.aviso;
				await refreshAll();
				// Al quitar, la fila desaparece con el foco: se pasa al título de la sección
				if (document.activeElement === document.body)
					document.getElementById('prendas-titulo')?.focus();
			} else await update({ reset: false });
		};
	};

	async function elegir(ev: Event) {
		const input = ev.currentTarget as HTMLInputElement;
		const archivo = input.files?.[0];
		input.value = '';
		if (!archivo) return;
		if (vista) URL.revokeObjectURL(vista);
		vista = URL.createObjectURL(archivo);
		const focoAntes = foco;
		foco = null; // otra foto, otro punto
		falloPortada = '';
		progreso = 0;
		try {
			portada = (await subirFoto(panel, archivo, (p) => (progreso = p))).url;
		} catch (err) {
			falloPortada = err instanceof Error ? err.message : 'No se pudo subir la portada';
			URL.revokeObjectURL(vista);
			vista = '';
			foco = focoAntes; // sigue la portada de antes, con su punto (#142)
		} finally {
			progreso = null;
		}
	}

	// Tocar o arrastrar sobre la foto entera marca el punto
	function marcar(ev: PointerEvent) {
		if (ev.type === 'pointermove' && !ev.buttons) return;
		const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
		foco = moverFoco(
			{ x: 0, y: 0 },
			(ev.clientX - r.left) / r.width,
			(ev.clientY - r.top) / r.height
		);
	}
	const pct = (n: number) => Math.round(n * 100);
	// Teclado, lector de pantalla y deslizar con el dedo: dos barras nativas, una por eje (#142)
	const EJES = [
		{ eje: 'x', nombre: 'Horizontal', texto: 'desde la izquierda' },
		{ eje: 'y', nombre: 'Vertical', texto: 'desde arriba' }
	] as const;
	function mover(eje: 'x' | 'y', valor: number) {
		foco = { ...(foco ?? { x: 0.5, y: 0.5 }), [eje]: valor / 100 };
	}
	let botonAjustar = $state<HTMLButtonElement>();
	// Al cerrar o quitar desaparece el botón con el foco: vuelve a Ajustar o al título (#142)
	async function terminar() {
		ajustando = false;
		await tick();
		(botonAjustar ?? document.getElementById('portada-titulo'))?.focus();
	}

	const ayuda = (campo: keyof typeof e & string) => (e[campo] ? `${campo}-error` : undefined);
</script>

<svelte:head>
	<title>{data.nuevo ? 'Nuevo catálogo' : `Editar ${data.valores.nombre}`} · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a
			class="icono"
			href="{panel}/catalogos?lado={data.valores.lado}"
			aria-label="Volver a catálogos sin guardar"
		>
			<Icono nombre="cerrar" />
		</a>
		<h1 class="fuerte">{data.nuevo ? 'Nuevo catálogo' : 'Editar catálogo'}</h1>
	</header>

	<form
		id="datos"
		method="POST"
		action="?/guardar"
		novalidate
		use:enhance={({ cancel }) => {
			if (progreso !== null) {
				espera = 'Espere a que termine de subir la portada.';
				cancel();
				return;
			}
			espera = '';
			enviando = true;
			return async ({ update }) => {
				await update({ reset: false });
				enviando = false;
				await tick();
				document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			};
		}}
	>
		{#if e.general}<p class="error general" role="alert">{e.general}</p>{/if}

		<section class="grupo" aria-labelledby="portada-titulo">
			<div class="titulo">
				<h2 id="portada-titulo" class="t3" tabindex="-1">Portada</h2>
				<span class="acciones-portada">
					{#if portada && progreso === null}
						<button
							type="button"
							class="lnk"
							aria-expanded={ajustando}
							aria-controls="ajustar"
							bind:this={botonAjustar}
							onclick={() => (ajustando = !ajustando)}
						>
							Ajustar
						</button>
						<button
							type="button"
							class="lnk"
							onclick={() => {
								portada = '';
								vista = '';
								foco = null;
								void terminar();
							}}
						>
							Quitar
						</button>
					{/if}
					<label class="lnk">
						{portada ? 'Cambiar' : 'Elegir foto'}
						<input type="file" accept="image/*" class="solo-lectores" onchange={elegir} />
					</label>
				</span>
			</div>
			<p class="small muted">
				Una foto de ambiente que cuente el catálogo, vertical y sin texto. Sin portada, la tienda
				arma un collage con las prendas.
			</p>
			<input type="hidden" name="portada" value={portada} />
			<input type="hidden" name="foco" value={portada ? textoFoco(foco) : ''} />

			{#if ajustando && fondo}
				<div id="ajustar" class="ajustar">
					<p class="small muted">
						Toque o arrastre sobre lo que siempre tiene que verse, o use las barras. Las vistas de
						abajo cambian al instante.
					</p>
					<!-- Solo para el puntero: las barras de abajo hacen lo mismo con teclado y lector -->
					<div
						class="lienzo"
						aria-hidden="true"
						onpointerdown={(ev) => {
							(ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
							marcar(ev);
						}}
						onpointermove={marcar}
					>
						<img src={fondo} alt="" draggable="false" />
						<span
							class="punto"
							style:left="{(foco?.x ?? 0.5) * 100}%"
							style:top="{(foco?.y ?? 0.5) * 100}%"
							aria-hidden="true"
						></span>
					</div>
					<div class="ejes">
						{#each EJES as e (e.eje)}
							{@const v = pct(foco?.[e.eje] ?? 0.5)}
							<label class="campo">
								<span class="small">{e.nombre}</span>
								<input
									type="range"
									min="0"
									max="100"
									value={v}
									aria-valuetext="{v} % {e.texto}"
									oninput={(ev) => mover(e.eje, Number(ev.currentTarget.value))}
								/>
							</label>
						{/each}
					</div>
					<div class="acciones-ajuste">
						<button type="button" class="lnk" onclick={() => (foco = null)}>Centrar</button>
						<button type="button" class="lnk" onclick={terminar}>Listo</button>
					</div>
				</div>
			{/if}

			<p class="eyebrow muted">Así se verá</p>
			<div class="prev" aria-hidden="true">
				<div class="cov" class:vacia={!fondo}>
					{#if fondo}<img src={fondo} alt="" style:object-position={posicion(foco)} />{/if}
					<div class="ov"><div class="nm">{nombre || 'Nombre'}</div></div>
				</div>
				<div class="cov ancha" class:vacia={!fondo}>
					{#if fondo}<img src={fondo} alt="" style:object-position={posicion(foco)} />{/if}
					<div class="ov">
						<div class="eyebrow">{lado === 'mujer' ? 'Mujer' : 'Hombre'}</div>
						<div class="nm">{nombre || 'Nombre'}</div>
					</div>
				</div>
				<!-- La cabeza del catálogo en computadora: ancha y baja (#134) -->
				<div class="cov cabeza" class:vacia={!fondo}>
					{#if fondo}<img src={fondo} alt="" style:object-position={posicion(foco)} />{/if}
					<div class="ov">
						<div class="eyebrow">Catálogo · {lado === 'mujer' ? 'Mujer' : 'Hombre'}</div>
						<div class="nm">{nombre || 'Nombre'}</div>
					</div>
				</div>
			</div>
			{#if progreso !== null}
				<p class="small" role="status">
					Subiendo portada… <span class="num">{Math.round(progreso * 100)}%</span>
				</p>
			{/if}
			{#if falloPortada || e.portada}<p class="error" role="alert">
					{falloPortada || e.portada}
				</p>{/if}
			<noscript><p class="small muted">Para subir la portada hace falta JavaScript.</p></noscript>
		</section>

		<section class="grupo" class:ultimo={data.nuevo}>
			<div class="campo">
				<label for="nombre">Nombre</label>
				<input
					id="nombre"
					name="nombre"
					class="entrada"
					bind:value={nombre}
					maxlength="60"
					autocomplete="off"
					aria-invalid={!!e.nombre}
					aria-describedby={ayuda('nombre')}
				/>
				{#if e.nombre}<p id="nombre-error" class="error">{e.nombre}</p>{/if}
			</div>

			<fieldset class="campo" aria-describedby={bloqueado ? 'lado-nota' : ayuda('lado')}>
				<legend>Lado</legend>
				{#if bloqueado}
					<input type="hidden" name="lado" value={lado} />
					<p class="entrada fija">{lado === 'mujer' ? 'Mujer' : 'Hombre'}</p>
					<p id="lado-nota" class="small muted">
						Tiene <span class="num">{data.total}</span>
						{data.total === 1 ? 'prenda' : 'prendas'} de este lado, así que no se puede cambiar.
					</p>
				{:else}
					<div class="seg">
						<label><input type="radio" name="lado" value="mujer" bind:group={lado} />Mujer</label>
						<label><input type="radio" name="lado" value="hombre" bind:group={lado} />Hombre</label>
					</div>
				{/if}
				{#if e.lado}<p id="lado-error" class="error">{e.lado}</p>{/if}
			</fieldset>

			<div class="campo">
				<label for="descripcion">Descripción <span class="muted">(opcional)</span></label>
				<textarea
					id="descripcion"
					name="descripcion"
					class="entrada"
					rows="3"
					maxlength="300"
					aria-invalid={!!e.descripcion}
					aria-describedby={ayuda('descripcion')}
					bind:value={descripcion}></textarea>
				{#if e.descripcion}<p id="descripcion-error" class="error">{e.descripcion}</p>{/if}
			</div>

			<label class="opcion">
				<span>
					<span class="t3">Visible en la tienda</span>
					<span class="small muted">Apagado: no sale en la tienda, pero no se borra</span>
				</span>
				<input
					type="checkbox"
					role="switch"
					name="visible"
					class="interruptor"
					bind:checked={visible}
				/>
			</label>
		</section>
	</form>

	{#if !data.nuevo}
		<section class="grupo ultimo prendas" id="prendas" aria-labelledby="prendas-titulo">
			<div class="titulo">
				<h2 id="prendas-titulo" class="t3" tabindex="-1">
					Prendas · <span class="num">{data.total}</span>
				</h2>
				{#if lista.length > 1}<span class="small muted">Arrastre ⠿ para ordenar</span>{/if}
			</div>
			<p class="aviso small" class:error={!!form?.error} role="status">
				{form?.error ?? (anuncio || form?.aviso || aviso)}
			</p>

			{#if lista.length === 0}
				<EstadoVacio
					compacto
					icono="percha"
					titulo="Todavía no tiene prendas"
					texto="En la tienda no se muestra vacío."
				>
					<a class="btn sec" href="{aqui}/agregar">
						<Icono nombre="mas" tamano={18} />Agregar prendas
					</a>
				</EstadoVacio>
			{/if}
			<ul class="lista" bind:this={ul}>
				{#each lista as p, i (p.id)}
					<li class="fila" class:oculta={!p.visible}>
						<button
							type="button"
							class="asa"
							aria-label="Mover {p.nombre}, lugar {i +
								1} de {data.total}. Use las flechas arriba y abajo."
							onpointerdown={(ev) =>
								ul && arrastrar(ev, ul, i, (de, a) => moverEn(lista, de, a), guardarOrden)}
							onkeydown={(ev) => conTeclado(ev, i)}
						>
							<Icono nombre="arrastrar" tamano={18} />
						</button>
						{#if p.mini && PUBLIC_IMG_URL}
							<img class="mini" src="{PUBLIC_IMG_URL}/{p.mini}" alt="" loading="lazy" />
						{:else}
							<span class="mini sin-foto" aria-hidden="true">O</span>
						{/if}
						<span class="texto">
							<span class="t3 nombre">{p.nombre}</span>
							<span class="meta">
								{#if !p.visible}<span class="tag">Oculto</span>{/if}<span class="num">
									{p.referencia}{p.precio === null ? '' : ` · ${precio(p.precio)}`}
								</span>
							</span>
						</span>
						<details class="mas">
							<summary aria-label="Más opciones para {p.nombre}">
								<Icono nombre="abajo" tamano={18} />
							</summary>
							<div class="menu">
								{#each [['arriba', 'Subir', i === 0], ['abajo', 'Bajar', i === data.total - 1], ['inicio', 'Al principio', i === 0], ['fin', 'Al final', i === data.total - 1]] as const as [paso, texto, borde] (paso)}
									<form method="POST" action={accion('mover')} use:enhance={sinMoverFoco}>
										<input type="hidden" name="producto" value={p.id} />
										<input type="hidden" name="paso" value={paso} />
										<button disabled={borde}>{texto}</button>
									</form>
								{/each}
								<a href="{panel}/productos/{p.numero}">Editar prenda</a>
								<form method="POST" action={accion('quitar')} use:enhance={sinMoverFoco}>
									<input type="hidden" name="producto" value={p.id} />
									<button class="peligro">Quitar del catálogo</button>
								</form>
							</div>
						</details>
					</li>
				{/each}
			</ul>
			<VerMas
				mostradas={lista.length}
				total={data.total}
				enlace={(n) => `${aqui}?ver=${n}#prendas`}
			/>

			<form
				method="POST"
				action={accion('ordenar')}
				bind:this={formOrden}
				use:enhance={sinMoverFoco}
				hidden
			>
				{#each lista as p (p.id)}<input type="hidden" name="producto" value={p.id} />{/each}
			</form>

			{#if lista.length}
				<a class="btn sec agregar" href="{aqui}/agregar">
					<Icono nombre="mas" tamano={18} />Agregar prendas
				</a>
			{/if}
		</section>
	{/if}

	<BarraInferior panel>
		<div class="acciones">
			{#if espera}<p class="error" role="alert">{espera}</p>{/if}
			<button class="btn" form="datos" disabled={enviando}>
				{enviando ? 'Guardando…' : data.nuevo ? 'Crear catálogo' : 'Guardar cambios'}
			</button>
		</div>
	</BarraInferior>
</main>

<style>
	.prendas {
		padding-left: 0;
		padding-right: 0;
	}
	.prendas .titulo,
	.prendas > p {
		padding: 0 16px;
	}
	.prendas .aviso:not(:empty) {
		margin: 8px 16px 0;
	}
	.lista {
		list-style: none;
		margin-top: 8px;
		border-top: 1px solid var(--line);
	}
	.fila {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 4px 8px 0;
		border-bottom: 1px solid var(--line);
	}
	.asa {
		display: grid;
		place-items: center;
		flex: none;
		width: 44px;
		height: 44px;
		color: var(--muted);
		touch-action: none;
		cursor: grab;
	}
	.fila .mini {
		flex: none;
		width: 44px;
		height: 55px;
		border-radius: 2px;
		object-fit: cover;
		background: var(--soft);
	}
	.sin-foto {
		display: grid;
		place-items: center;
		color: var(--muted);
		font:
			italic 500 22px/1 'Cormorant Garamond',
			serif;
	}
	.oculta .mini {
		opacity: 0.4;
	}
	.texto {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		flex: 1;
		min-width: 0;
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
	.peligro {
		color: var(--estado-agotado);
		border-top: 1px solid var(--line);
	}
	.agregar {
		display: flex;
		width: auto;
		margin: 16px 16px 0;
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
	.titulo {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.acciones-portada {
		display: flex;
		gap: 16px;
	}
	label.lnk {
		cursor: pointer;
	}
	label.lnk:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	/* Desde 1440 px (#135): la portada a la izquierda y los datos a la derecha */
	@media (min-width: 1440px) {
		#datos {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: 32px;
			align-items: start;
			align-content: start;
		}
		#datos > .general {
			grid-column: 1 / -1;
		}
	}
	/* Vista previa: tarjeta 4:5 y destacado 4:3, como en la tienda */
	.prev {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		align-items: flex-end;
	}
	.cov.cabeza {
		flex: 1 1 100%;
		max-width: 322px;
		aspect-ratio: 12 / 5;
	}
	/* En la cabeza real el texto ocupa poco de una foto de 1200 px */
	.cabeza .nm {
		font-size: 16px;
		line-height: 18px;
	}
	.cabeza .eyebrow {
		font-size: 9px;
	}
	/* Punto de interés (#134): la foto entera, sin recortar, y el punto encima */
	.ajustar {
		display: grid;
		gap: 8px;
		margin: 12px 0 16px;
	}
	.lienzo {
		position: relative;
		width: fit-content;
		max-width: 100%;
		cursor: crosshair;
		touch-action: none;
		user-select: none;
	}
	.lienzo img {
		display: block;
		max-width: 100%;
		max-height: 360px;
	}
	.punto {
		position: absolute;
		width: 28px;
		height: 28px;
		margin: -14px 0 0 -14px;
		border: 2px solid var(--foto-texto);
		border-radius: 50%;
		box-shadow:
			0 0 0 2px var(--scrim),
			inset 0 0 0 2px var(--scrim);
		pointer-events: none;
	}
	.acciones-ajuste {
		display: flex;
		gap: 16px;
	}
	.ejes {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
		max-width: 420px;
	}
	.ejes input {
		width: 100%;
		min-height: 44px;
		accent-color: var(--accent);
	}
	/* Se encogen juntas si no caben (320 px), sin perder la proporción: las bases suman justo la fila, así
	   el salto de línea (para la cabeza) nunca las separa */
	.cov {
		position: relative;
		flex: 0 1 calc((100% - 12px) * 120 / 310);
		max-width: 120px;
		min-width: 0;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
		color: var(--foto-texto);
	}
	.cov.ancha {
		flex-basis: calc((100% - 12px) * 190 / 310);
		max-width: 190px;
		aspect-ratio: 4 / 3;
	}
	.cov img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.cov::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, var(--scrim), transparent 60%);
	}
	.cov.vacia {
		color: var(--ink);
	}
	.cov.vacia::after {
		display: none;
	}
	.ov {
		position: absolute;
		left: 10px;
		right: 10px;
		bottom: 10px;
		z-index: 1;
	}
	.ov .eyebrow {
		font-size: 11px;
	}
	.nm {
		overflow: hidden;
		font:
			600 20px/22px 'Cormorant Garamond',
			serif;
		text-overflow: ellipsis;
	}
	.fija {
		display: flex;
		align-items: center;
		background: var(--soft);
		border-color: var(--line);
	}
	fieldset {
		border: 0;
	}
	legend {
		margin-bottom: 6px;
		font-weight: 500;
		font-size: 14px;
	}
	textarea.entrada {
		min-height: 88px;
		resize: vertical;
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
	.acciones {
		display: grid;
		gap: 8px;
		width: 100%;
	}
	.acciones .btn {
		width: 100%;
	}
</style>
