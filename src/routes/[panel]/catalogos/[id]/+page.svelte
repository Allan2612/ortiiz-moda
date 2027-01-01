<!-- A5 · Catálogo, crear o editar (RA-07). La portada es siempre vertical 4:5 (#151): al elegirla se abre el
     editor de encuadre de las fotos de prendas y se hornea; abajo se ve como tarjeta, con el nombre encima (D-014). Al editar, abajo van sus prendas en su
     orden propio (RA-08): se ordenan arrastrando, con el teclado o con el menú de cada fila, y se guardan al
     instante, aparte del formulario. Se ven de a 24 con "Ver más": arrastrar ordena las que se ven y el menú
     mueve sobre todo el catálogo (D-058). -->
<script lang="ts">
	import { avisarSinGuardar } from '#lib/sinGuardar.svelte.ts';
	import ResumenErrores from '#lib/components/ResumenErrores.svelte';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { goto, refreshAll } from '$app/navigation';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import CampoBusqueda from '../../CampoBusqueda.svelte';
	import EstadoVacio from '#lib/components/EstadoVacio.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import Encuadre from '#lib/components/Encuadre.svelte';
	import { leerEncuadre, SIN_AJUSTE, type Ajuste } from '#lib/encuadre.ts';
	import { hornear, subirFoto, subirPar } from '#lib/imagen.ts';
	import { arrastrar, moverEn } from '#lib/ordenar.ts';
	import { precio } from '#lib/precio.ts';
	import { POR_PAGINA } from '#lib/tienda.ts';

	let { data, form } = $props();

	// Aviso al salir sin guardar (#222)
	let formDatos = $state<HTMLFormElement>();
	avisarSinGuardar(() => formDatos);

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
	// Encuadre de la portada (#151): JSON con el original, o vacío si se subió antes de encuadrar
	let encuadre = $state(inicial.encuadre);
	let vista = $state(''); // la portada recién horneada, local, hasta que se guarda
	// Editor abierto: el original (archivo recién elegido o el guardado) y el ajuste con que empieza
	let editor = $state<{ fuente: string; blob: Blob; inicial: Ajuste; nueva: boolean }>();
	let progreso = $state<number | null>(null);
	let falloPortada = $state('');
	let enviando = $state(false);
	let espera = $state('');

	const fondo = $derived(
		vista || (portada && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${portada}` : '')
	);
	const bloqueado = $derived(!data.nuevo && data.total > 0);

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
	const accion = (nombre: string) =>
		`?${ver ? `ver=${encodeURIComponent(ver)}&` : ''}${data.q ? `q=${encodeURIComponent(data.q)}&` : ''}/${nombre}`;
	// Sin volver arriba ni perder lo escrito en el formulario de arriba
	function buscar(q: string) {
		return goto(`${aqui}${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`, {
			replace: true,
			reset: false
		});
	}
	// "Se agregaron N" vale hasta el primer cambio en la página: ahí sale de la URL y deja de verse
	let cambio = $state(false);
	function olvidarAviso() {
		if (cambio) return;
		cambio = true;
		if (!page.url.searchParams.has('aviso')) return;
		const url = new URL(page.url.href);
		url.searchParams.delete('aviso');
		url.searchParams.delete('n');
		void goto(url, { replace: true, shallow: true });
	}
	const aviso = $derived.by(() => {
		const n = Number(page.url.searchParams.get('n'));
		return !cambio && page.url.searchParams.get('aviso') === 'agregadas'
			? `Se ${n === 1 ? 'agregó 1 prenda' : `agregaron ${n} prendas`} al final.`
			: '';
	});

	// tick: que los <input> del formulario ya tengan el orden nuevo antes de mandarlo
	const guardarOrden = async () => {
		await tick();
		formOrden?.requestSubmit();
	};

	function conTeclado(ev: KeyboardEvent, i: number) {
		const antes = ev.key === 'ArrowUp' || ev.key === 'ArrowLeft';
		const despues = ev.key === 'ArrowDown' || ev.key === 'ArrowRight';
		const j = antes ? i - 1 : despues ? i + 1 : -1;
		if (j < 0 || j >= lista.length) return;
		ev.preventDefault();
		moverEn(lista, i, j);
		lugar(j);
		guardarOrden();
	}
	const lugar = (j: number) =>
		(anuncio = `${lista[j].referencia} quedó en el lugar ${j + 1} de ${data.total}.`);
	// Al soltar se anuncia dónde quedó, una vez
	function conDedo(ev: PointerEvent, i: number) {
		if (!ul) return;
		let j = i;
		arrastrar(
			ev,
			ul,
			i,
			(de, a) => {
				moverEn(lista, de, a);
				j = a;
			},
			() => {
				lugar(j);
				guardarOrden();
			}
		);
	}

	// Si sale bien solo se recargan los datos: update() movería el foco al inicio.
	// El menú de la fila se cierra: la fila puede moverse a otro lugar de la lista.
	const sinMoverFoco = ({ formElement }: { formElement: HTMLFormElement }) => {
		olvidarAviso();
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
				// El aviso va después de recargar: antes anunciaba un lugar que la lista aún no mostraba
				await refreshAll();
				if (typeof result.data?.aviso === 'string') anuncio = result.data.aviso;
				// Al quitar, la fila desaparece con el foco: se pasa al título de la sección
				if (document.activeElement === document.body)
					document.getElementById('prendas-titulo')?.focus();
			} else await update({ reset: false });
		};
	};

	function abrir(blob: Blob, inicial: Ajuste, nueva: boolean) {
		editor = { fuente: URL.createObjectURL(blob), blob, inicial, nueva };
	}
	// Al cancelar el foco vuelve enseguida; con Listo, cuando la foto ya está (aplicar)
	async function cerrarEditor(enfocar = true) {
		if (editor) URL.revokeObjectURL(editor.fuente);
		editor = undefined;
		if (!enfocar) return;
		await terminar();
	}
	function elegir(ev: Event) {
		const input = ev.currentTarget as HTMLInputElement;
		const archivo = input.files?.[0];
		input.value = '';
		falloPortada = '';
		if (archivo) abrir(archivo, SIN_AJUSTE, true);
	}
	// Volver a encuadrar sale del original (o de la portada misma, si se subió antes de #151)
	async function ajustar() {
		falloPortada = '';
		const previo = leerEncuadre(encuadre);
		const r = await fetch(`${panel}/fotos/original?clave=${previo?.original ?? portada}`).catch(
			() => null
		);
		if (!r?.ok) return void (falloPortada = 'No se pudo abrir la foto original. Intente de nuevo.');
		abrir(await r.blob(), previo ?? SIN_AJUSTE, false);
	}
	/** Hornea la portada 4:5 y la sube; una foto nueva sube antes su original, para reencuadrarla después */
	async function aplicar(a: Ajuste, blob: Blob, nueva: boolean) {
		progreso = 0;
		falloPortada = '';
		try {
			const parte = nueva ? 0.5 : 0;
			const original = nueva
				? (await subirFoto(panel, blob, (p) => (progreso = p * parte))).url
				: (leerEncuadre(encuadre)?.original ?? portada);
			const listo = await hornear(blob, a);
			const r = await subirPar(
				panel,
				listo.foto,
				listo.mini,
				(p) => (progreso = parte + p * (1 - parte))
			);
			if (vista) URL.revokeObjectURL(vista);
			vista = URL.createObjectURL(listo.mini);
			portada = r.url;
			encuadre = JSON.stringify({ ...a, original });
		} catch (err) {
			falloPortada = err instanceof Error ? err.message : 'No se pudo preparar la portada';
		} finally {
			progreso = null;
			await terminar();
		}
	}
	let botonAjustar = $state<HTMLButtonElement>();
	// Al cerrar el editor o quitar la portada, el foco vuelve a Ajustar o al título (#142)
	async function terminar() {
		await tick();
		(botonAjustar ?? document.getElementById('portada-titulo'))?.focus();
	}

	const ayuda = (campo: keyof typeof e & string) => (e[campo] ? `${campo}-error` : undefined);
</script>

<svelte:head>
	<title>{data.nuevo ? 'Nuevo catálogo' : `Editar ${data.valores.nombre}`} · Panel</title>
</svelte:head>

<main class="lado-base" class:nuevo={data.nuevo}>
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
		bind:this={formDatos}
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
		<ResumenErrores errores={form?.errores} />
		{#if e.general}<p class="error general" role="alert">{e.general}</p>{/if}

		<section class="grupo" aria-labelledby="portada-titulo">
			<div class="titulo">
				<h2 id="portada-titulo" class="t3" tabindex="-1">Portada</h2>
				<span class="acciones-portada">
					{#if portada && progreso === null}
						<button type="button" class="lnk" bind:this={botonAjustar} onclick={ajustar}>
							Ajustar
						</button>
						<button
							type="button"
							class="lnk"
							onclick={() => {
								portada = '';
								encuadre = '';
								vista = '';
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
				Una foto de ambiente que cuente el catálogo, vertical y sin texto. Al elegirla se encuadra
				en 4:5, como se ve en la tienda. Sin portada, la tienda arma un collage con las prendas.
			</p>
			<input type="hidden" name="portada" value={portada} />
			<input type="hidden" name="encuadre" value={portada ? encuadre : ''} />

			<p class="eyebrow muted">Así se verá</p>
			<div class="prev" aria-hidden="true">
				<div class="cov" class:vacia={!fondo}>
					{#if fondo}<img src={fondo} alt="" />{/if}
					<div class="ov">
						<div class="nm">{nombre || 'Nombre'}</div>
						<div class="ct">{data.total ?? 0} {data.total === 1 ? 'prenda' : 'prendas'}</div>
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
			{#if editor}
				{@const ed = editor}
				<Encuadre
					fuente={ed.fuente}
					inicial={ed.inicial}
					donde="la portada del catálogo"
					oncerrar={cerrarEditor}
					onlisto={(a) => {
						// editor se vuelve undefined al cerrar: primero se toma lo que hace falta
						const { blob, nueva } = ed;
						void cerrarEditor(false);
						void aplicar(a, blob, nueva);
					}}
				/>
			{/if}
		</section>

		<section class="grupo" class:ultimo={data.nuevo}>
			<div class="campo">
				<label for="nombre">Nombre</label>
				<input
					id="nombre"
					name="nombre"
					placeholder="Ej.: Otoño / Invierno"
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
					placeholder="Ej.: Blusas y suéteres para los días fríos"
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
				{#if lista.length > 1 && !data.q}<span class="small muted">
						Arrastre ⠿ para ordenar
					</span>{/if}
			</div>
			<p class="aviso small" class:error={!!form?.error} role="status">
				{form?.error ?? (anuncio || form?.aviso || aviso)}
			</p>

			{#if data.total > POR_PAGINA}
				<form
					class="busca"
					role="search"
					action="{aqui}#prendas"
					onsubmit={(ev) => {
						ev.preventDefault();
						buscar(new FormData(ev.currentTarget).get('q') as string);
					}}
				>
					<label class="solo-lectores" for="q">Buscar en este catálogo</label>
					<CampoBusqueda
						valor={data.q}
						placeholder="Ej.: vestido rojo o MV-130"
						anuncio="{data.encontradas} {data.encontradas === 1 ? 'prenda' : 'prendas'}"
						onbuscar={(f) => buscar(new FormData(f).get('q') as string)}
					/>
				</form>
			{/if}
			{#if data.q && !lista.length}
				<p class="small">
					No hay prendas con "{data.q}" en este catálogo.
					<a class="lnk" href="{aqui}#prendas">Borrar la búsqueda</a>
				</p>
			{:else if lista.length === 0}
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
						<!-- Buscando, las filas no van seguidas: se mueven con el menú, no arrastrando -->
						{#if !data.q}
							<button
								type="button"
								class="asa"
								aria-label="Mover {p.nombre}, lugar {i +
									1} de {data.total}. Use las flechas arriba y abajo."
								onpointerdown={(ev) => conDedo(ev, i)}
								onkeydown={(ev) => conTeclado(ev, i)}
							>
								<Icono nombre="arrastrar" tamano={18} />
							</button>
						{/if}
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
								{#each [['arriba', 'Subir', p.lugar === 0], ['abajo', 'Bajar', p.lugar === data.total - 1], ['inicio', 'Al principio', p.lugar === 0], ['fin', 'Al final', p.lugar === data.total - 1]] as const as [paso, texto, borde] (paso)}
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
				total={data.encontradas}
				enlace={(n) =>
					`${aqui}?${data.q ? `q=${encodeURIComponent(data.q)}&` : ''}ver=${n}#prendas`}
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
				<a class="btn sec corto agregar" href="{aqui}/agregar">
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
	/* Con "Guardar cambios" fijo abajo (hasta 1023 px), el menú abierto de las últimas prendas cae debajo:
	   mientras hay uno abierto, la lista deja abajo el alto del menú (6 opciones de 44 px) y con todo el
	   scroll queda entero encima de la barra (#153) */
	@media (max-width: 1023px) {
		.prendas:has(.mas[open]) {
			padding-bottom: 280px;
		}
	}
	.busca {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 16px;
		padding: 0 14px;
		border: 1px solid var(--muted);
		border-radius: 2px;
		color: var(--muted);
	}
	.busca:focus-within {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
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
	/* Buscando no hay manija: la foto va al margen de la página. Las tarjetas no lo llevan */
	@media (max-width: 1439.98px) {
		.mini:first-child {
			margin-left: 16px;
		}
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
		white-space: nowrap; /* en dos renglones de 44 px el menú crecía */
	}
	.agregar {
		display: flex;
		width: auto;
		margin: 16px 16px 0;
	}
	/* Centrado, como "Ver más prendas" y "Guardar cambios" de abajo */
	@media (min-width: 768px) {
		.agregar {
			width: fit-content;
			margin-inline: auto;
		}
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
	/* "Quitar" mide menos de 44 px de ancho: el área táctil se completa (#154) */
	.acciones-portada > * {
		min-width: 44px;
		text-align: center;
	}
	label.lnk {
		cursor: pointer;
	}
	label.lnk:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	/* Crear, desde 1440 px (#135): la portada a la izquierda y los datos a la derecha */
	@media (min-width: 1440px) {
		main.nuevo {
			max-width: 1200px;
		}
		.nuevo .grupo {
			border-bottom: 0;
		}
		.nuevo #datos {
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
	/* Vista previa: la tarjeta 4:5 de la tienda (#151) */
	/* Del mismo tamaño que la tarjeta en un celular, con el mismo texto: lo que se ve es lo que sale */
	.cov {
		position: relative;
		width: 172px;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
		color: var(--foto-texto);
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
		left: 12px;
		right: 12px;
		bottom: 12px;
		z-index: 1;
	}
	.nm {
		font:
			600 24px/26px 'Cormorant Garamond',
			serif;
		text-wrap: balance;
	}
	.ct {
		font-size: 12px;
		line-height: 16px;
		opacity: 0.9;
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
	/* Editar, desde 1440 px (D-086): los datos y "Guardar" a la izquierda; a la derecha las prendas en
	   tarjetas, en el mismo orden en que se ven en la tienda */
	@media (min-width: 1440px) {
		main:not(.nuevo) {
			display: grid;
			grid-template-columns: 400px minmax(0, 1fr);
			grid-template-rows: repeat(3, auto) 1fr;
			column-gap: 32px;
			align-items: start;
		}
		main:not(.nuevo) > .cabeza {
			grid-column: 1 / -1;
		}
		main:not(.nuevo) > #datos {
			grid-area: 2 / 1;
		}
		main:not(.nuevo) > :global(.barra) {
			grid-area: 3 / 1;
		}
		main > .prendas {
			grid-area: 2 / 2 / -1 / 3;
		}

		.lista {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
			gap: 16px;
			margin-top: 16px;
			padding: 0 16px;
			border-top: 0;
		}
		.lista .fila {
			position: relative;
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			align-content: start;
			gap: 0;
			padding: 0;
			border: 1px solid var(--line);
			border-radius: 2px;
			background: var(--surface);
		}
		.lista .asa {
			position: absolute;
			top: 8px;
			left: 8px;
			z-index: 1;
			border-radius: 2px;
			background: var(--surface);
			color: var(--ink);
		}

		.lista .mini {
			grid-column: 1 / -1;
			width: 100%;
			height: auto;
			aspect-ratio: 4 / 5;
			border-radius: 0;
		}
		.lista .sin-foto {
			font-size: 48px;
		}
		.lista .texto {
			padding: 12px 0 12px 12px;
		}
		.lista .mas {
			align-self: center;
		}
		.agregar {
			max-width: 420px;
			margin-inline: auto;
		}
	}
</style>
