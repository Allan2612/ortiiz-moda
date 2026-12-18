<!-- Portada de catálogo en la tienda (RT-02, RT-14, D-014): la imagen del catálogo; si no tiene, un
     collage de sus prendas; si tampoco hay fotos (o no cargan), una portada tipográfica. Nunca una imagen rota. -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { ANCHO_TARJETA, juego, miniDe } from '#lib/producto.ts';

	let {
		href,
		nombre,
		prendas,
		portada,
		collage = [],
		eyebrow,
		cargar = 'lazy'
	}: {
		href: string;
		nombre: string;
		prendas: number;
		portada: string | null;
		collage?: string[];
		eyebrow?: string;
		cargar?: 'lazy' | 'eager';
	} = $props();

	let rota = $state(false);
	const url = (clave: string) => `${PUBLIC_IMG_URL}/${clave}`;
	const conFoto = $derived(!rota && !!PUBLIC_IMG_URL && (!!portada || collage.length > 0));
</script>

<a class="cov" class:tipo={!conFoto} {href}>
	{#if conFoto && portada}
		<!-- alt vacío: el nombre del catálogo ya está en el enlace -->
		<img
			data-vuela
			src={url(miniDe(portada))}
			srcset={juego(url(portada))}
			sizes={ANCHO_TARJETA}
			alt=""
			loading={cargar}
			onerror={() => (rota = true)}
		/>
	{:else if conFoto}
		<div class="collage" data-n={collage.length} data-vuela>
			{#each collage as c (c)}
				<img src={url(c)} alt="" loading={cargar} onerror={() => (rota = true)} />
			{/each}
		</div>
	{/if}
	<div class="ov">
		{#if eyebrow}<p class="sobre">{eyebrow}</p>{/if}
		{#if !conFoto}<span class="regla" aria-hidden="true"></span>{/if}
		<p class="nm">{nombre}</p>
		<p class="ct">{prendas} {prendas === 1 ? 'prenda' : 'prendas'}</p>
	</div>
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
		transition:
			transform var(--rapido) var(--curva),
			box-shadow var(--rapido);
	}
	.cov:active {
		transform: scale(0.98);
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
		transition: transform var(--foto) var(--curva);
	}
	/* Con mouse la foto se acerca dentro de su marco (#164) */
	@media (hover: hover) and (pointer: fine) {
		.cov:hover {
			transform: translateY(-2px);
			box-shadow: 0 12px 24px -12px var(--scrim);
		}
		.cov:hover img {
			transform: scale(1.03);
		}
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
	.sobre,
	.ct {
		opacity: 0.9;
	}
	.sobre {
		font-size: 12px;
		line-height: 16px;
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
	.tipo .sobre,
	.tipo .ct {
		opacity: 1;
	}
	.regla {
		display: block;
		width: 32px;
		height: 1px;
		margin: 10px auto;
		background: var(--accent);
	}
</style>
