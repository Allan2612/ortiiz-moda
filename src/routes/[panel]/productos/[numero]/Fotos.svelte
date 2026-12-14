<!-- Fotos de la prenda (RA-04, RIM-04): varias a la vez, progreso y reintento por foto, quitar.
     Cada foto lista va en un <input type="hidden" name="foto">: se guardan junto con el formulario.
     Ordenar y "Hacer principal" llegan con #39; por ahora la primera es la principal. -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import Icono from '#lib/components/Icono.svelte';
	import { subirFoto } from '#lib/imagen.ts';
	import { MAX_FOTOS, miniDe } from '#lib/producto.ts';

	type Foto = {
		id: number;
		clave?: string;
		vista: string;
		estado: 'lista' | 'subiendo' | 'fallo';
		progreso: number;
		archivo?: File;
		error?: string;
	};

	let {
		panel,
		inicial,
		error,
		pendientes = $bindable(0)
	}: { panel: string; inicial: string[]; error?: string; pendientes?: number } = $props();

	let siguiente = 0;
	// Solo se leen al crear el componente: después mandan las fotos que se suben y se quitan aquí
	// svelte-ignore state_referenced_locally
	let fotos = $state<Foto[]>(
		inicial.map((clave) => ({
			id: siguiente++,
			clave,
			vista: `${PUBLIC_IMG_URL}/${miniDe(clave)}`,
			estado: 'lista',
			progreso: 1
		}))
	);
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

	function agregar(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const archivos = [...(input.files ?? [])];
		input.value = '';
		const libres = MAX_FOTOS - fotos.length;
		aviso =
			archivos.length > libres
				? `Solo caben ${MAX_FOTOS} fotos: se ${libres === 1 ? 'agregó 1' : `agregaron ${libres}`}.`
				: '';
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

	function quitar(f: Foto) {
		if (f.archivo) URL.revokeObjectURL(f.vista);
		fotos = fotos.filter((x) => x !== f);
	}
</script>

<section class="grupo" aria-labelledby="fotos-titulo">
	<div class="titulo">
		<h2 id="fotos-titulo" class="t3">Fotos</h2>
		<span class="small muted num">{fotos.length} de {MAX_FOTOS}</span>
	</div>

	<ul class="fotos">
		{#each fotos as f, i (f.id)}
			<li class:ppal={i === 0}>
				{#if f.estado === 'lista'}<input type="hidden" name="foto" value={f.clave} />{/if}
				<img src={f.vista} alt="" />
				{#if i === 0}<span class="etiqueta">Principal</span>{/if}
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
				<button
					type="button"
					class="quitar"
					aria-label="Quitar la foto {i + 1}"
					onclick={() => quitar(f)}
				>
					<Icono nombre="cerrar" tamano={16} />
				</button>
			</li>
		{/each}
		{#if fotos.length < MAX_FOTOS}
			<li class="agregar">
				<label>
					<Icono nombre="mas" />
					Agregar fotos
					<input type="file" accept="image/*" multiple onchange={agregar} class="solo-lectores" />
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
	<p class="small muted">
		La primera es la principal. Se comprimen solas antes de subir.
		<noscript>Para subir fotos hace falta JavaScript.</noscript>
	</p>
</section>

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
	.quitar {
		position: absolute;
		right: 0;
		top: 0;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		color: var(--foto-texto);
	}
	/* El círculo oscuro es más chico que el área táctil */
	.quitar::before {
		content: '';
		position: absolute;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--scrim);
		z-index: -1;
	}
	.quitar {
		isolation: isolate;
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
</style>
