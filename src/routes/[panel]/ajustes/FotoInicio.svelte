<!-- Foto de Inicio (#151): la de un lado (2:1) o la portada (4:5, D-097). Se elige, se encuadra con el mismo
     editor de las prendas, se hornea y se guarda al instante (aparte del formulario de Ajustes). Se sube también
     el original, para reencuadrar. -->
<script lang="ts">
	import { confirmar } from '#lib/confirmar.svelte.ts';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import Encuadre from '#lib/components/Encuadre.svelte';
	import {
		SIN_AJUSTE,
		VISTA,
		VISTA_LADO,
		VISTA_LADO_MINI,
		VISTA_MINI,
		type Ajuste,
		type Encuadre as DatosEncuadre
	} from '#lib/encuadre.ts';
	import { hornear, subirFoto, subirPar } from '#lib/imagen.ts';
	import { miniDe } from '#lib/producto.ts';

	let {
		lado,
		foto,
		error = ''
	}: {
		lado: 'portada' | 'mujer' | 'hombre';
		foto: { url: string; encuadre: DatosEncuadre } | null;
		error?: string;
	} = $props();

	const NOMBRE = { portada: 'Portada', mujer: 'Mujer', hombre: 'Hombre' };
	// La portada es vertical como la foto grande de Inicio; los lados, apaisados como sus entradas
	const portada = $derived(lado === 'portada');
	const vistas = $derived<[typeof VISTA, typeof VISTA]>(
		portada ? [VISTA, VISTA_MINI] : [VISTA_LADO, VISTA_LADO_MINI]
	);
	const panel = $derived(`/${page.params.panel}`);

	let valor = $state(''); // lo que se manda: la foto nueva en JSON, o vacío para quitarla
	let formulario = $state<HTMLFormElement>();
	let editor = $state<{ fuente: string; blob: Blob; inicial: Ajuste; nueva: boolean }>();
	let progreso = $state<number | null>(null);
	let fallo = $state('');
	let vista = $state(''); // la horneada, local, hasta que llega la recarga
	let botonAjustar = $state<HTMLButtonElement>();

	const fondo = $derived(
		vista || (foto && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${miniDe(foto.url)}` : '')
	);
	const ocupado = $derived(progreso !== null);

	function abrir(blob: Blob, inicial: Ajuste, nueva: boolean) {
		editor = { fuente: URL.createObjectURL(blob), blob, inicial, nueva };
	}
	// El foco vuelve a Ajustar (o al nombre del lado): al cancelar, enseguida; con Listo, ya guardada
	async function enfocar() {
		await tick();
		(botonAjustar ?? document.getElementById(`foto-${lado}`))?.focus();
	}
	function cerrarEditor(volver = true) {
		if (editor) URL.revokeObjectURL(editor.fuente);
		editor = undefined;
		if (volver) void enfocar();
	}
	function elegir(ev: Event) {
		const input = ev.currentTarget as HTMLInputElement;
		const archivo = input.files?.[0];
		input.value = '';
		fallo = '';
		if (archivo) abrir(archivo, SIN_AJUSTE, true);
	}
	async function ajustar() {
		if (!foto) return;
		fallo = '';
		const r = await fetch(`${panel}/fotos/original?clave=${foto.encuadre.original}`).catch(
			() => null
		);
		if (!r?.ok) return void (fallo = 'No se pudo abrir la foto original. Intente de nuevo.');
		abrir(await r.blob(), foto.encuadre, false);
	}
	async function guardar(nuevo: string) {
		valor = nuevo;
		await tick();
		formulario?.requestSubmit();
	}
	async function aplicar(a: Ajuste, blob: Blob, nueva: boolean) {
		progreso = 0;
		fallo = '';
		try {
			const parte = nueva ? 0.5 : 0;
			const original = nueva
				? (await subirFoto(panel, blob, (p) => (progreso = p * parte))).url
				: foto!.encuadre.original;
			const listo = await hornear(blob, a, vistas);
			const r = await subirPar(
				panel,
				listo.foto,
				listo.mini,
				(p) => (progreso = parte + p * (1 - parte))
			);
			if (vista) URL.revokeObjectURL(vista);
			vista = URL.createObjectURL(listo.mini);
			const { x, y, zoom, giro } = a;
			await guardar(JSON.stringify({ url: r.url, encuadre: { x, y, zoom, giro, original } }));
		} catch (err) {
			fallo = err instanceof Error ? err.message : 'No se pudo preparar la foto';
			void enfocar();
		} finally {
			progreso = null;
		}
	}
</script>

<div class="lado">
	<div class="titulo">
		<h3 id="foto-{lado}" class="fuerte" tabindex="-1">{NOMBRE[lado]}</h3>
		<span class="acciones">
			{#if foto && !ocupado}
				<button type="button" class="lnk" bind:this={botonAjustar} onclick={ajustar}>
					Ajustar
				</button>
				<button
					type="button"
					class="lnk"
					onclick={async () => {
						const si = await confirmar({
							titulo:
								lado === 'portada' ? '¿Quitar la portada?' : `¿Quitar la foto de ${NOMBRE[lado]}?`,
							texto: 'Inicio se queda sin esta foto hasta que elija otra.',
							boton: 'Quitar foto'
						});
						if (!si) return;
						vista = '';
						void guardar('');
					}}
				>
					Quitar
				</button>
			{/if}
			<label class="lnk">
				{foto ? 'Cambiar' : 'Elegir foto'}
				<span class="solo-lectores">de {NOMBRE[lado]}</span>
				<input
					type="file"
					accept="image/*"
					class="solo-lectores"
					disabled={ocupado}
					onchange={elegir}
				/>
			</label>
		</span>
	</div>

	<div class="muestra" class:vacia={!fondo} class:vertical={portada} aria-hidden="true">
		{#if fondo}<img src={fondo} alt="" />{/if}
		<span class="nm">{NOMBRE[lado]}</span>
		{#if !fondo}<span class="small muted sin">Sin foto propia</span>{/if}
	</div>

	{#if progreso !== null}
		<p class="small" role="status">
			Subiendo foto… <span class="num">{Math.round(progreso * 100)}%</span>
		</p>
	{/if}
	{#if fallo || error}<p class="error" role="alert">{fallo || error}</p>{/if}

	<form
		bind:this={formulario}
		method="POST"
		action="?/foto"
		hidden
		use:enhance={() =>
			async ({ update }) => {
				await update({ reset: false });
				vista = '';
				await enfocar();
			}}
	>
		<input type="hidden" name="lado" value={lado} />
		<input type="hidden" name="foto" value={valor} />
	</form>

	{#if editor}
		{@const ed = editor}
		<Encuadre
			fuente={ed.fuente}
			inicial={ed.inicial}
			proporcion={portada ? 1.25 : 0.5}
			donde="Inicio, {NOMBRE[lado]}"
			oncerrar={cerrarEditor}
			onlisto={(a) => {
				// editor se vuelve undefined al cerrar: primero se toma lo que hace falta
				const { blob, nueva } = ed;
				cerrarEditor(false);
				void aplicar(a, blob, nueva);
			}}
		/>
	{/if}
</div>

<style>
	.lado {
		display: grid;
		gap: 8px;
	}
	.titulo {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.acciones {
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
	/* Como la tarjeta del lado en Inicio en un celular: 2:1, con el nombre encima */
	.muestra {
		position: relative;
		max-width: 420px;
		aspect-ratio: 2 / 1;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
		color: var(--foto-texto);
	}
	.muestra.vertical {
		max-width: 240px;
		aspect-ratio: 4 / 5;
	}
	.muestra img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.muestra::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, var(--scrim), transparent 60%);
	}
	.muestra.vacia {
		box-shadow: inset 0 0 0 1px var(--line);
		color: var(--ink);
	}
	.muestra.vacia::after {
		display: none;
	}
	.nm {
		position: absolute;
		left: 16px;
		bottom: 14px;
		z-index: 1;
		font:
			600 36px/38px 'Cormorant Garamond',
			serif;
	}
	.sin {
		position: absolute;
		top: 12px;
		left: 16px;
	}
</style>
