<!-- Número de prendas sobre el ícono de la bolsa (Inicio y BarraSuperior). Cuando se acaba de agregar algo, el
     número salta (#146), el ícono echa una onda y baja una burbuja con la miniatura y "Agregada" que se va sola
     (#168); al cambiar de página no, porque la marca de tiempo ya quedó atrás. Con movimiento reducido no hay
     onda ni burbuja: el botón con ✓ y "Agregada a la bolsa" de la prenda ya lo dicen. -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { bolsa } from '../bolsa.svelte.ts';
	import Icono from './Icono.svelte';

	let { n }: { n: number } = $props();
</script>

{#key bolsa.agregadaEn}
	{#if n}
		{@const recien = Date.now() - bolsa.agregadaEn < 1000}
		<span class="contador" class:salta={recien} aria-hidden="true">{n}</span>
		{#if recien}
			<span class="onda" aria-hidden="true"></span>
			<span class="burbuja" aria-hidden="true">
				{#if bolsa.fotoAgregada}
					<img src="{PUBLIC_IMG_URL}/{bolsa.fotoAgregada}" alt="" width="32" height="40" />
				{/if}
				<Icono nombre="check" tamano={16} />
				Agregada
			</span>
		{/if}
	{/if}
{/key}

<style>
	.contador {
		position: absolute;
		top: 6px;
		right: 5px;
		z-index: 1;
		min-width: 17px;
		height: 17px;
		padding: 0 4px;
		border-radius: 9px;
		background: var(--neon-rosa); /* el rosa del logo, en los mismos dos lados y modos (#180) */
		color: var(--on-neon);
		font:
			700 10px/17px 'DM Sans',
			sans-serif;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.salta {
		animation: salto 400ms var(--curva);
	}
	.onda,
	.burbuja {
		position: absolute;
		pointer-events: none;
		opacity: 0;
	}
	/* Un anillo que se abre desde el ícono dos veces, como al llegar algo */
	.onda {
		inset: 4px;
		border: 2px solid var(--neon-rosa);
		border-radius: 50%;
		animation: onda 700ms ease-out 2;
	}
	/* Baja desde la bolsa, se queda un momento y se va; la punta señala el ícono */
	.burbuja {
		top: calc(100% + 4px);
		right: 0;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 6px 12px 6px 6px;
		border-radius: 8px;
		background: var(--ink);
		color: var(--bg);
		font:
			600 13px/1 'DM Sans',
			sans-serif;
		white-space: nowrap;
		box-shadow: 0 8px 20px -8px var(--scrim);
		transform-origin: calc(100% - 22px) 0;
		animation: burbuja 2600ms var(--curva-entrada) forwards;
	}
	.burbuja::before {
		content: '';
		position: absolute;
		top: -4px;
		right: 18px;
		width: 8px;
		height: 8px;
		background: inherit;
		transform: rotate(45deg);
	}
	.burbuja :global(svg) {
		color: var(--neon-rosa);
	}
	.burbuja img {
		width: 32px;
		height: 40px;
		border-radius: 4px;
		object-fit: cover;
	}
	@keyframes onda {
		from {
			transform: scale(0.6);
			opacity: 0.8;
		}
		to {
			transform: scale(1.5);
			opacity: 0;
		}
	}
	@keyframes burbuja {
		0% {
			transform: translateY(-6px) scale(0.85);
			opacity: 0;
		}
		12%,
		85% {
			transform: none;
			opacity: 1;
		}
		100% {
			transform: translateY(-4px);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.onda,
		.burbuja {
			display: none;
		}
	}
</style>
