<!-- Fotos de la prenda (RA-04, RIM-04 a RIM-06, A17): varias a la vez, progreso y reintento por foto.
     Al tocar una foto: hacer principal, moverla, encuadrar (A18), girar o quitar. También se ordenan
     arrastrando (#224): con el mouse al moverlo, en el celular dejando el dedo un momento.
     Con `galeria` (los tatuajes, #228) no hay principal y cada foto se puede ocultar de la tienda: las
     ocultas van en <input type="hidden" name="oculta">. Cada foto lista va en un
     <input type="hidden" name="foto">, y si está encuadrada su encuadre en "encuadre:<clave>": se
     guardan junto con el formulario. Encuadrar hornea una foto 4:5 nueva desde el original (#39).
     En computadora (EP3) también se pueden soltar varias fotos sobre la zona: siguen el mismo camino. -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import Icono from '#lib/components/Icono.svelte';
	import { leerEncuadre, normalizar, SIN_AJUSTE, type Ajuste } from '#lib/encuadre.ts';
	import { FOTO_INVALIDA, hornear, subirFoto, subirPar } from '#lib/imagen.ts';
	import { MAX_FOTOS, miniDe } from '#lib/producto.ts';
	import Encuadre from '#lib/components/Encuadre.svelte';
	import { arrastrar, moverEn } from '#lib/ordenar.ts';

	type Foto = {
		id: number;
		clave?: string;
		vista: string;
		estado: 'lista' | 'subiendo' | 'fallo';
		progreso: number;
		archivo?: File;
		error?: string;
		/** Solo en la galería: no sale en la tienda */
		oculta?: boolean;
		/** Si está encuadrada: la clave de la foto que se subió y cómo se encuadró */
		original?: string;
		ajuste?: Ajuste;
	};

	let {
		panel,
		inicial,
		encuadres = {},
		error,
		pendientes = $bindable(0),
		max = MAX_FOTOS,
		galeria = false,
		ocultas = []
	}: {
		panel: string;
		inicial: string[];
		encuadres?: Record<string, string>;
		error?: string;
		pendientes?: number;
		max?: number;
		galeria?: boolean;
		ocultas?: string[];
	} = $props();

	let siguiente = 0;
	const vistaDe = (clave: string) => `${PUBLIC_IMG_URL}/${miniDe(clave)}`;
	// Solo se leen al crear el componente: después mandan las fotos que se suben y se quitan aquí
	// svelte-ignore state_referenced_locally
	let fotos = $state<Foto[]>(
		inicial.map((clave) => {
			const e = encuadres[clave] ? leerEncuadre(encuadres[clave]) : null;
			return {
				id: siguiente++,
				clave,
				vista: vistaDe(clave),
				estado: 'lista',
				progreso: 1,
				oculta: ocultas.includes(clave),
				...(e && { original: e.original, ajuste: { x: e.x, y: e.y, zoom: e.zoom, giro: e.giro } })
			};
		})
	);
	const encuadreDe = (f: Foto) => JSON.stringify({ ...f.ajuste, original: f.original });
	let aviso = $state('');

	$effect(() => {
		pendientes = fotos.filter((f) => f.estado === 'subiendo').length;
	});

	async function subir(f: Foto) {
		f.estado = 'subiendo';
		f.progreso = 0;
		f.error = undefined;
		try {
			const r = await subirFoto(panel, f.archivo!, (p) => (f.progreso = p));
			f.clave = r.url;
			f.estado = 'lista';
		} catch (e) {
			f.estado = 'fallo';
			f.error = e instanceof Error ? e.message : 'No se pudo subir la foto';
		}
	}

	function elegir(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const archivos = [...(input.files ?? [])];
		input.value = '';
		agregar(archivos);
	}

	function agregar(archivos: File[], otro = '') {
		const libres = max - fotos.length;
		const lleno =
			archivos.length <= libres
				? ''
				: libres <= 0
					? `Solo caben ${max} fotos.`
					: `Solo caben ${max} fotos: se ${libres === 1 ? 'agregó 1' : `agregaron ${libres}`}.`;
		aviso = [lleno, otro].filter(Boolean).join(' ');
		for (const archivo of archivos.slice(0, Math.max(0, libres))) {
			fotos.push({
				id: siguiente++,
				vista: URL.createObjectURL(archivo),
				estado: 'subiendo',
				progreso: 0,
				archivo
			});
			subir(fotos[fotos.length - 1]);
		}
	}

	// Soltar fotos desde la computadora; lo que no es imagen se ignora con el aviso de foto inválida
	let encima = $state(false);
	const conArchivos = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
	function sobre(e: DragEvent) {
		if (!conArchivos(e)) return;
		e.preventDefault();
		encima = true;
	}
	function soltar(e: DragEvent) {
		if (!conArchivos(e)) return;
		e.preventDefault();
		encima = false;
		const todos = [...e.dataTransfer!.files];
		const imagenes = todos.filter((a) => a.type.startsWith('image/'));
		agregar(imagenes, imagenes.length < todos.length ? FOTO_INVALIDA : '');
	}

	function quitar(f: Foto) {
		if (f.vista.startsWith('blob:')) URL.revokeObjectURL(f.vista);
		fotos = fotos.filter((x) => x !== f);
	}

	// A17: opciones de la foto tocada
	let elegida = $state<Foto>();
	let opciones = $state<HTMLDialogElement>();
	function abrir(f: Foto) {
		elegida = f;
		opciones?.showModal();
	}
	function principal(f: Foto) {
		fotos = [f, ...fotos.filter((x) => x !== f)];
		opciones?.close();
	}

	// #224: el orden de las fotos es el de los <input name="foto">, el que se guarda y usa la tienda
	let lugar = $state('');
	const anunciar = (f: Foto) =>
		(lugar = `La foto quedó en el lugar ${fotos.indexOf(f) + 1} de ${fotos.length}.`);
	function mover(f: Foto, paso: -1 | 1) {
		const i = fotos.indexOf(f);
		moverEn(fotos, i, i + paso);
		anunciar(f);
	}

	// Arrastrar: con el mouse empieza al moverse; con el dedo, después de dejarlo quieto un momento (si se
	// mueve antes, es desplazar la página). El último lugar de la lista es "Agregar fotos": no cuenta.
	let lista = $state<HTMLUListElement>();
	let recienMovida = false;
	function alPresionar(e: PointerEvent, f: Foto) {
		if (!lista || e.button !== 0 || f.estado === 'subiendo') return;
		const x0 = e.clientX;
		const y0 = e.clientY;
		const empezar = () => {
			limpiar();
			// Ya arrastrando, el dedo no desplaza la página
			const quieto = (ev: TouchEvent) => ev.preventDefault();
			window.addEventListener('touchmove', quieto, { passive: false });
			const fin = () => {
				window.removeEventListener('touchmove', quieto);
				window.removeEventListener('pointerup', fin);
				window.removeEventListener('pointercancel', fin);
			};
			window.addEventListener('pointerup', fin);
			window.addEventListener('pointercancel', fin);
			arrastrar(
				e,
				lista!,
				fotos.indexOf(f),
				(de, a) => {
					const ultima = fotos.length - 1;
					moverEn(fotos, Math.min(de, ultima), Math.min(a, ultima));
				},
				() => {
					recienMovida = true;
					anunciar(f);
				}
			);
		};
		const antes = (ev: PointerEvent) => {
			if (ev.pointerId !== e.pointerId || Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
			if (e.pointerType === 'mouse') empezar();
			else limpiar();
		};
		const espera = e.pointerType === 'mouse' ? undefined : setTimeout(empezar, 350);
		const limpiar = () => {
			clearTimeout(espera);
			window.removeEventListener('pointermove', antes);
			window.removeEventListener('pointerup', limpiar);
			window.removeEventListener('pointercancel', limpiar);
		};
		window.addEventListener('pointermove', antes);
		window.addEventListener('pointerup', limpiar);
		window.addEventListener('pointercancel', limpiar);
	}

	// A18: el original se lee del archivo si se subió ahora, o del panel (mismo dominio, para el canvas)
	let editor = $state<{ foto: Foto; fuente: string; blob: Blob }>();
	async function original(f: Foto): Promise<Blob> {
		if (f.archivo) return f.archivo;
		const r = await fetch(`${panel}/fotos/original?clave=${f.original ?? f.clave}`);
		if (!r.ok) throw new Error('No se pudo abrir la foto original. Intente de nuevo.');
		return r.blob();
	}
	async function encuadrar(f: Foto) {
		opciones?.close();
		try {
			const blob = await original(f);
			editor = { foto: f, fuente: URL.createObjectURL(blob), blob };
		} catch (e) {
			aviso = e instanceof Error ? e.message : 'No se pudo abrir la foto';
		}
	}
	function cerrarEditor() {
		if (editor) URL.revokeObjectURL(editor.fuente);
		editor = undefined;
	}

	/** Hornea la foto 4:5 con el ajuste y la sube; sin ajuste vuelve al original (se ve igual). */
	async function aplicar(f: Foto, a: Ajuste, blob?: Blob) {
		const sinAjuste = a.giro === 0 && a.zoom === 1 && a.x === 0.5 && a.y === 0.5;
		if (sinAjuste) {
			if (!f.original) return;
			f.clave = f.original;
			f.vista = f.archivo ? URL.createObjectURL(f.archivo) : vistaDe(f.original);
			f.original = f.ajuste = undefined;
			return;
		}
		f.estado = 'subiendo';
		f.progreso = 0;
		try {
			const listo = await hornear(blob ?? (await original(f)), a);
			const r = await subirPar(panel, listo.foto, listo.mini, (p) => (f.progreso = p));
			f.original ??= f.clave;
			f.clave = r.url;
			f.ajuste = a;
			f.vista = URL.createObjectURL(listo.mini);
		} catch (e) {
			aviso = e instanceof Error ? e.message : 'No se pudo guardar el encuadre';
		} finally {
			f.estado = 'lista';
			f.progreso = 1;
		}
	}
	async function girar(f: Foto) {
		opciones?.close();
		const blob = await original(f).catch(() => undefined);
		if (!blob) return void (aviso = 'No se pudo abrir la foto original. Intente de nuevo.');
		const b = await createImageBitmap(blob);
		const a = f.ajuste ?? SIN_AJUSTE;
		const nuevo = normalizar(b.width, b.height, { ...a, giro: a.giro + 90 });
		b.close();
		// Girar 4 veces vuelve a como estaba
		await aplicar(f, nuevo.giro === 0 && !f.ajuste ? SIN_AJUSTE : nuevo, blob);
	}
</script>

<!-- Una foto soltada fuera de la zona abriría la imagen en la pestaña y se perdería lo escrito -->
<svelte:window
	ondragover={(e) => conArchivos(e) && e.preventDefault()}
	ondrop={(e) => conArchivos(e) && e.preventDefault()}
/>

<section
	class="grupo"
	class:encima
	class:galeria
	aria-labelledby="fotos-titulo"
	ondragover={sobre}
	ondragleave={(e) => {
		if (!e.currentTarget.contains(e.relatedTarget as Node | null)) encima = false;
	}}
	ondrop={soltar}
>
	<div class="titulo">
		<h2 id="fotos-titulo" class="t3">Fotos</h2>
		<span class="small muted num">
			{max === Infinity
				? `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}`
				: `${fotos.length} de ${max}`}
		</span>
	</div>

	<ul class="fotos" bind:this={lista}>
		{#each fotos as f, i (f.id)}
			<li class:ppal={i === 0 && !galeria}>
				{#if f.estado === 'lista'}
					<input type="hidden" name="foto" value={f.clave} />
					{#if f.oculta}<input type="hidden" name="oculta" value={f.clave} />{/if}
					{#if f.original}
						<input type="hidden" name="encuadre:{f.clave}" value={encuadreDe(f)} />
					{/if}
				{/if}
				<button
					type="button"
					class="tocar"
					disabled={f.estado === 'subiendo'}
					aria-label="Foto {i + 1}{i === 0 && !galeria ? ', principal' : ''}{f.oculta
						? ', oculta'
						: ''}: opciones"
					onpointerdown={(e) => alPresionar(e, f)}
					oncontextmenu={(e) => e.preventDefault()}
					onclick={() => {
						// Soltar después de arrastrar no abre las opciones
						if (recienMovida) recienMovida = false;
						else abrir(f);
					}}
				>
					<img src={f.vista} alt="" draggable="false" />
				</button>
				{#if f.oculta}<span class="etiqueta">Oculta</span>
				{:else if i === 0 && !galeria}<span class="etiqueta">Principal</span>{/if}
				{#if f.estado === 'subiendo'}
					<div class="sube" role="status">
						Subiendo… <span class="num">{Math.round(f.progreso * 100)}%</span>
						<div class="barra"><i style:width="{f.progreso * 100}%"></i></div>
					</div>
				{:else if f.estado === 'fallo'}
					<div class="fallo">
						<span role="alert">No subió</span>
						<button type="button" class="lnk" onclick={() => subir(f)}>Reintentar</button>
					</div>
				{/if}
			</li>
		{/each}
		{#if fotos.length < max}
			<li class="agregar">
				<label>
					<Icono nombre="mas" />
					<span class="cel">Agregar fotos</span>
					<span class="pc">Arrastre fotos aquí o elija varias</span>
					<input type="file" accept="image/*" multiple onchange={elegir} class="solo-lectores" />
				</label>
			</li>
		{/if}
	</ul>

	{#if error || aviso || fotos.some((f) => f.error)}
		<p class="error" role="alert">
			{error ?? aviso ?? ''}
			{fotos.find((f) => f.error)?.error ?? ''}
		</p>
	{/if}
	<p class="solo-lectores" aria-live="polite">{lugar}</p>
	<p class="small muted">
		Toque una foto para sus opciones, o arrástrela para cambiarla de lugar.
		{galeria ? 'La tienda las muestra en este orden.' : 'La primera es la principal.'}
		<noscript>Para subir fotos hace falta JavaScript.</noscript>
	</p>
</section>

<dialog bind:this={opciones} class="opciones" aria-labelledby="opciones-titulo">
	{#if elegida}
		{@const f = elegida}
		{@const i = fotos.indexOf(f)}
		<div class="cabeza">
			<img src={f.vista} alt="" />
			<h3 id="opciones-titulo" class="t3">Foto {i + 1}</h3>
		</div>
		{#if galeria}
			<button type="button" class="opcion" onclick={() => (f.oculta = !f.oculta)}>
				{f.oculta ? 'Mostrar en la tienda' : 'Ocultar en la tienda'}
			</button>
		{/if}
		{#if i > 0}
			{#if !galeria}
				<button type="button" class="opcion" onclick={() => principal(f)}>Hacer principal</button>
			{/if}
			<button type="button" class="opcion" onclick={() => mover(f, -1)}>
				Mover a la izquierda
			</button>
		{/if}
		{#if i < fotos.length - 1}
			<button type="button" class="opcion" onclick={() => mover(f, 1)}>Mover a la derecha</button>
		{/if}
		<p class="solo-lectores" aria-live="polite">{lugar}</p>
		{#if f.estado === 'lista'}
			<button type="button" class="opcion" onclick={() => encuadrar(f)}>Encuadrar y centrar</button>
			<button type="button" class="opcion" onclick={() => girar(f)}>Girar</button>
		{/if}
		<button
			type="button"
			class="opcion borrar"
			onclick={() => {
				quitar(f);
				opciones?.close();
			}}
		>
			Quitar foto
		</button>
		<button type="button" class="btn sec" onclick={() => opciones?.close()}>Cancelar</button>
	{/if}
</dialog>

{#if editor}
	{@const e = editor}
	<Encuadre
		fuente={e.fuente}
		inicial={e.foto.ajuste ?? SIN_AJUSTE}
		oncerrar={cerrarEditor}
		onlisto={(a) => {
			// e se vuelve undefined al cerrar: primero se toma lo que hace falta
			const { foto, blob } = e;
			cerrarEditor();
			aplicar(foto, a, blob);
		}}
	/>
{/if}

<style>
	.titulo {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.fotos {
		display: flex;
		gap: 8px;
		margin: 0 -16px;
		padding: 0 16px;
		overflow-x: auto;
		scrollbar-width: none;
		list-style: none;
	}
	.fotos li {
		position: relative;
		flex: none;
		width: 96px;
		height: 120px;
		border-radius: 2px;
		overflow: hidden;
		background: var(--soft);
	}
	.fotos .ppal {
		width: 120px;
		height: 150px;
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.tocar {
		display: block;
		width: 100%;
		height: 100%;
		/* Dejar el dedo encima arrastra la foto (#224): sin el menú de "guardar imagen" ni seleccionar */
		-webkit-touch-callout: none;
		user-select: none;
	}
	.tocar:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}
	.opciones {
		inset: auto 0 0;
		width: 100%;
		max-width: 480px;
		margin: 0 auto;
		padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
		border: 0;
		border-radius: 2px 2px 0 0;
		background: var(--surface);
		color: var(--ink);
	}
	.opciones[open] {
		display: grid;
		gap: 4px;
	}
	.opciones::backdrop {
		background: var(--scrim);
	}
	.opciones .cabeza {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-bottom: 4px;
	}
	.opciones .cabeza img {
		width: 48px;
		height: 60px;
		border-radius: 2px;
	}
	.opcion {
		min-height: 48px;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
	.borrar {
		border: 0;
		color: var(--estado-agotado);
	}
	.etiqueta {
		position: absolute;
		left: 6px;
		bottom: 6px;
		padding: 2px 6px;
		border-radius: 2px;
		background: var(--surface);
		color: var(--ink);
		font:
			600 11px/14px 'DM Sans',
			sans-serif;
	}
	.sube {
		position: absolute;
		inset: auto 0 0;
		padding: 6px;
		background: var(--scrim);
		color: var(--foto-texto);
		font:
			600 11px/14px 'DM Sans',
			sans-serif;
	}
	.barra {
		height: 3px;
		margin-top: 4px;
		background: color-mix(in srgb, var(--foto-texto) 30%, transparent);
	}
	.barra i {
		display: block;
		height: 100%;
		background: var(--foto-texto);
		transition: width 0.2s;
	}
	.fallo {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 2px;
		padding: 6px;
		background: color-mix(in srgb, var(--soft) 88%, transparent);
		color: var(--ink);
		font:
			600 12px/16px 'DM Sans',
			sans-serif;
		text-align: center;
	}
	.agregar label {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		height: 100%;
		border: 1.5px dashed var(--muted);
		border-radius: 2px;
		color: var(--muted);
		font:
			500 12px/16px 'DM Sans',
			sans-serif;
		text-align: center;
		cursor: pointer;
	}
	.agregar label:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}
	.agregar {
		background: transparent;
	}
	.pc {
		display: none;
	}
	.encima {
		outline: 2px dashed var(--focus);
		outline-offset: -2px;
		background: var(--soft);
	}
	/* EP3: cuadrícula de 3 en vez de la tira que se desliza */
	/* La galería (hasta 60) se ve entera en una cuadrícula, no en una fila que se desliza */
	.galeria .fotos {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		margin: 0;
		padding: 0;
		overflow: visible;
	}
	.galeria .fotos li {
		width: auto;
		height: auto;
		aspect-ratio: 4 / 5;
	}
	@media (min-width: 1024px) {
		.galeria .fotos {
			grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		}
	}
	@media (min-width: 1024px) {
		.fotos {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			margin: 0;
			padding: 0;
			overflow: visible;
		}
		.fotos li,
		.fotos .ppal {
			width: auto;
			height: auto;
			aspect-ratio: 4 / 5;
		}
		.agregar label {
			padding: 8px;
		}
		.cel {
			display: none;
		}
		.pc {
			display: inline;
		}
	}
</style>
