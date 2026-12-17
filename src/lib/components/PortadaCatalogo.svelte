<!-- Portada de catálogo en la tienda (RT-02, RT-14, D-014): la imagen del catálogo; si no tiene, un
     collage de sus prendas; si tampoco hay fotos (o no cargan), una portada tipográfica. Nunca una imagen rota. -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { posicion, type Foco } from '#lib/foco.ts';
	import { miniDe } from '#lib/producto.ts';
	import Icono from './Icono.svelte';

	let {
		href,
		nombre,
		prendas,
		portada,
		foco = null,
		collage = [],
		eyebrow,
		grande = false,
		cargar = 'lazy'
	}: {
		href: string;
		nombre: string;
		prendas: number;
		portada: string | null;
		foco?: Foco | null;
		collage?: string[];
		eyebrow?: string;
		grande?: boolean;
		cargar?: 'lazy' | 'eager';
	} = $props();

	let rota = $state(false);
	const url = (clave: string) => `${PUBLIC_IMG_URL}/${clave}`;
	const conFoto = $derived(!rota && !!PUBLIC_IMG_URL && (!!portada || collage.length > 0));
</script>

<a class="cov" class:grande class:tipo={!conFoto} {href}>
	{#if conFoto && portada}
		<!-- alt vacío: el nombre del catálogo ya está en el enlace -->
		<img
			src={url(grande ? portada : miniDe(portada))}
			alt=""
			loading={cargar}
			style:object-position={posicion(foco)}
			onerror={() => (rota = true)}
		/>
	{:else if conFoto}
		<div class="collage" data-n={collage.length}>
			{#each collage as c (c)}
				<img src={url(c)} alt="" loading={cargar} onerror={() => (rota = true)} />
			{/each}
		</div>
	{/if}
	<div class="ov">
		{#if eyebrow}<p class="eyebrow">{eyebrow}</p>{/if}
		{#if !conFoto}<span class="regla" aria-hidden="true"></span>{/if}
		<p class="nm">{nombre}</p>
		<p class="ct">{prendas} {prendas === 1 ? 'prenda' : 'prendas'}</p>
	</div>
	{#if grande}<span class="circ" aria-hidden="true">
			<Icono nombre="flecha" tamano={18} />
		</span>{/if}
</a>

<style>
	.cov {
		position: relative;
		display: block;
		overflow: hidden;
		aspect-ratio: 4 / 5;
		border-radius: 2px;
		background: var(--soft);
		color: var(--foto-texto);
	}
	.cov::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, var(--scrim), transparent 60%);
		pointer-events: none;
	}
	.cov > img,
	.collage {
		width: 100%;
		height: 100%;
	}
	img {
		display: block;
		object-fit: cover;
	}
	.collage {
		display: grid;
		grid-template-columns: 2fr 1fr;
		grid-template-rows: 1fr 1fr;
		gap: 2px;
	}
	.collage img {
		width: 100%;
		height: 100%;
		min-height: 0;
	}
	.collage[data-n='3'] img:first-child {
		grid-row: span 2;
	}
	.collage[data-n='1'] img,
	.collage[data-n='2'] img {
		grid-row: span 2;
	}
	.collage[data-n='1'] img {
		grid-column: span 2;
	}
	.ov {
		position: absolute;
		left: 12px;
		right: 12px;
		bottom: 12px;
		z-index: 1;
	}
	.eyebrow,
	.ct {
		opacity: 0.9;
	}
	.nm {
		margin-top: 2px;
		font:
			600 24px/26px 'Cormorant Garamond',
			serif;
		text-wrap: balance;
	}
	.ct {
		font-size: 12px;
		line-height: 16px;
	}
	.grande {
		aspect-ratio: 4 / 3;
		grid-column: span 2;
	}
	.grande .nm {
		font-size: 38px;
		line-height: 40px;
	}
	.grande .ov {
		left: 16px;
		right: 64px;
		bottom: 16px;
	}
	.circ {
		position: absolute;
		right: 14px;
		bottom: 14px;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--foto-texto) 22%, transparent);
		backdrop-filter: blur(6px);
	}
	/* Tipográfica: ink sobre soft (regla 11), sin degradado */
	.tipo {
		display: grid;
		place-items: center;
		border: 1px solid var(--line);
		color: var(--ink);
		text-align: center;
	}
	.tipo::after {
		display: none;
	}
	.tipo .ov {
		position: static;
		padding: 12px;
	}
	.tipo .eyebrow,
	.tipo .ct {
		opacity: 1;
	}
	.tipo .circ {
		background: none;
		box-shadow: inset 0 0 0 1px var(--line);
		backdrop-filter: none;
	}
	.regla {
		display: block;
		width: 32px;
		height: 1px;
		margin: 10px auto;
		background: var(--accent);
	}
</style>
