<!-- Tarjeta de producto (RT-03): foto 4:5, referencia, nombre y precio. Promo (RP-03): la etiqueta sobre la
     foto y, con rebaja, el precio de lista tachado. Apartada: atenuada como agotada; por encargo: los días
     de entrega (RT-15). -->
<script lang="ts">
	import { precio as formato } from '#lib/precio.ts';
	import { ANCHO_TARJETA, juego } from '#lib/producto.ts';

	let {
		href,
		nombre,
		referencia,
		precio,
		rebaja = null,
		promo = '',
		foto,
		agotado = false,
		apartada = false,
		encargo = '',
		cargar = 'lazy'
	}: {
		href: string;
		nombre: string;
		referencia?: string;
		precio?: number | null;
		/** Precio con rebaja: se muestra este y el de lista tachado */
		rebaja?: number | null;
		/** "3×2", "2 × ₡11.000", "−22 %" */
		promo?: string;
		/** URL de la miniatura (600 px) */
		foto?: string;
		agotado?: boolean;
		apartada?: boolean;
		/** "Por encargo · 3 a 5 días" */
		encargo?: string;
		/** Las de la primera pantalla cargan ya; el resto, al acercarse */
		cargar?: 'lazy' | 'eager';
	} = $props();

	let rota = $state(false);

	// La foto aparece suave cuando termina de cargar (#146). Si ya estaba (caché, o cargó antes de hidratar)
	// no se toca: nunca queda escondida.
	function suave(img: HTMLImageElement) {
		if (img.complete) return;
		img.classList.add('esperando');
		const listo = () => img.classList.remove('esperando');
		img.addEventListener('load', listo, { once: true });
		img.addEventListener('error', listo, { once: true });
	}
</script>

<a class="tarjeta" class:agotado={agotado || apartada} {href}>
	<div class="foto" data-vuela>
		{#if foto && !rota}
			<!-- alt vacío: el nombre ya está en el texto del enlace -->
			<img
				src={foto}
				srcset={juego(foto)}
				sizes={ANCHO_TARJETA}
				alt=""
				width="600"
				height="750"
				loading={cargar}
				use:suave
				onerror={() => (rota = true)}
			/>
		{:else}
			<!-- Sin foto o si no carga: monograma, nunca un ícono roto (RT-14) -->
			<div class="sin-foto">
				<span class="monograma" aria-hidden="true">O</span>
				<span class="small">Foto pendiente</span>
			</div>
		{/if}
		{#if apartada}<span class="estado">Apartada</span>{:else if agotado}<span
				class="estado agotado"
			>
				Agotado
			</span>{:else if promo}<span class="promo">{promo}</span>{/if}
	</div>
	{#if referencia}<p class="ref">{referencia}</p>{/if}
	{#if encargo}<p class="encargo">{encargo}</p>{/if}
	<p class="nombre">{nombre}</p>
	{#if precio != null}
		<p class="precio">
			<span>{formato(rebaja ?? precio)}</span>
			{#if rebaja != null}<s class="antes">
					<span class="solo-lectores">Antes</span>
					{formato(precio)}
				</s>{/if}
		</p>
	{/if}
</a>

<style>
	.tarjeta {
		display: block;
	}
	.foto {
		position: relative;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition:
			opacity var(--medio),
			transform var(--medio) var(--curva);
	}
	img:global(.esperando) {
		opacity: 0;
	}
	/* Al tocar, la tarjeta se hunde; con mouse, la foto se acerca un poco (#146) */
	.foto {
		transition:
			transform var(--rapido) var(--curva),
			box-shadow var(--rapido);
	}
	.tarjeta:active .foto {
		transform: scale(0.98);
	}
	/* Con mouse la foto sube 2 px con una sombra suave y se acerca dentro de su marco (#166) */
	@media (hover: hover) and (pointer: fine) {
		.tarjeta:hover .foto {
			transform: translateY(-2px);
			box-shadow: 0 12px 24px -12px var(--scrim);
		}
		.tarjeta:hover img {
			transform: scale(1.03);
		}
	}
	.agotado img {
		opacity: 0.5;
	}
	.sin-foto {
		display: grid;
		place-content: center;
		gap: 4px;
		height: 100%;
		text-align: center;
		color: var(--ink);
	}
	.monograma {
		font:
			italic 500 44px/1 'Cormorant Garamond',
			serif;
		color: var(--accent);
	}
	/* No "aviso": esa clase global es la de los avisos del panel (borde verde y margen) */
	.estado {
		position: absolute;
		left: 8px;
		top: 8px;
		padding: 2px 7px;
		border-radius: 2px;
		background: var(--surface);
		color: var(--ink);
		font:
			600 11px/16px 'DM Sans',
			sans-serif;
	}
	.estado.agotado {
		color: var(--estado-agotado);
	}
	.promo {
		position: absolute;
		left: 8px;
		top: 8px;
		padding: 2px 7px;
		border-radius: 2px;
		background: var(--accent);
		color: var(--on-accent);
		font:
			700 11px/16px 'DM Sans',
			sans-serif;
	}
	.antes {
		color: var(--muted);
		font-weight: 400;
	}
	.ref {
		margin-top: 8px;
		color: var(--muted);
		font:
			500 11px/14px 'DM Sans',
			sans-serif;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.encargo {
		margin-top: 2px;
		color: var(--ink);
		font:
			500 12px/16px 'DM Sans',
			sans-serif;
	}
	.nombre {
		margin-top: 8px;
		font-size: 14px;
		line-height: 19px;
	}
	.ref + .nombre {
		margin-top: 2px;
	}
	.precio {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 8px;
		margin-top: 2px;
		font:
			600 14px/20px 'DM Sans',
			sans-serif;
		font-variant-numeric: tabular-nums;
	}
	.agotado .precio {
		color: var(--muted);
		font-weight: 500;
	}
</style>
