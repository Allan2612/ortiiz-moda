<!-- A5 · Catálogo, crear o editar (RA-07). Al elegir la portada se ve al instante cómo queda en
     tarjeta (4:5) y en destacado (4:3), con el nombre encima (D-014). Las prendas del catálogo llegan con #17. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { subirFoto } from '#lib/imagen.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const v = $derived(form?.valores ?? data.valores);
	const e = $derived(form?.errores ?? {});

	// svelte-ignore state_referenced_locally
	let nombre = $state(data.valores.nombre);
	// svelte-ignore state_referenced_locally
	let lado = $state(data.valores.lado);
	// svelte-ignore state_referenced_locally
	let portada = $state(data.valores.portada);
	let vista = $state(''); // mientras sube, la foto local
	let progreso = $state<number | null>(null);
	let falloPortada = $state('');
	let enviando = $state(false);
	let espera = $state('');

	const fondo = $derived(
		vista || (portada && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${portada}` : '')
	);
	const bloqueado = $derived(!data.nuevo && data.prendas > 0);

	async function elegir(ev: Event) {
		const input = ev.currentTarget as HTMLInputElement;
		const archivo = input.files?.[0];
		input.value = '';
		if (!archivo) return;
		if (vista) URL.revokeObjectURL(vista);
		vista = URL.createObjectURL(archivo);
		falloPortada = '';
		progreso = 0;
		try {
			portada = (await subirFoto(panel, archivo, (p) => (progreso = p))).url;
		} catch (err) {
			falloPortada = err instanceof Error ? err.message : 'No se pudo subir la portada';
			URL.revokeObjectURL(vista);
			vista = '';
		} finally {
			progreso = null;
		}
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
		method="POST"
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
				<h2 id="portada-titulo" class="t3">Portada</h2>
				<span class="acciones-portada">
					{#if portada && progreso === null}
						<button type="button" class="lnk" onclick={() => ((portada = ''), (vista = ''))}>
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

			<p class="eyebrow muted">Así se verá</p>
			<div class="prev" aria-hidden="true">
				<div class="cov" class:vacia={!fondo}>
					{#if fondo}<img src={fondo} alt="" />{/if}
					<div class="ov"><div class="nm">{nombre || 'Nombre'}</div></div>
				</div>
				<div class="cov ancha" class:vacia={!fondo}>
					{#if fondo}<img src={fondo} alt="" />{/if}
					<div class="ov">
						<div class="eyebrow">{lado === 'mujer' ? 'Mujer' : 'Hombre'}</div>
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

		<section class="grupo ultimo">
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
						Tiene <span class="num">{data.prendas}</span>
						{data.prendas === 1 ? 'prenda' : 'prendas'} de este lado, así que no se puede cambiar.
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
					aria-describedby={ayuda('descripcion')}>{v.descripcion}</textarea
				>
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
					checked={v.visible}
				/>
			</label>
		</section>

		<BarraInferior>
			<div class="acciones">
				{#if espera}<p class="error" role="alert">{espera}</p>{/if}
				<button class="btn" disabled={enviando}>
					{enviando ? 'Guardando…' : data.nuevo ? 'Crear catálogo' : 'Guardar cambios'}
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
	/* Vista previa: tarjeta 4:5 y destacado 4:3, como en la tienda */
	.prev {
		display: flex;
		gap: 12px;
		align-items: flex-end;
	}
	.cov {
		position: relative;
		width: 120px;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
		color: var(--foto-texto);
	}
	.cov.ancha {
		width: 190px;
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
