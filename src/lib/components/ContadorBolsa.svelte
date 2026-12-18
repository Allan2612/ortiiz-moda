<!-- Número de prendas sobre el ícono de la bolsa (Inicio y BarraSuperior). Salta cuando se acaba de agregar
     algo (#146); al cambiar de página no, porque la marca de tiempo ya quedó atrás. -->
<script lang="ts">
	import { bolsa } from '../bolsa.svelte.ts';

	let { n }: { n: number } = $props();
</script>

{#key bolsa.agregadaEn}
	{#if n}<span
			class="contador"
			class:salta={Date.now() - bolsa.agregadaEn < 1000}
			aria-hidden="true"
		>
			{n}
		</span>{/if}
{/key}

<style>
	.contador {
		position: absolute;
		top: 6px;
		right: 5px;
		min-width: 17px;
		height: 17px;
		padding: 0 4px;
		border-radius: 9px;
		background: var(--accent);
		color: var(--on-accent);
		font:
			700 10px/17px 'DM Sans',
			sans-serif;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.salta {
		animation: salto 400ms var(--curva);
	}
	/* Salta cuando la foto llega a la bolsa (absorber, #168), no al tocar el botón */
	@media (prefers-reduced-motion: no-preference) {
		.salta {
			animation-delay: 630ms;
		}
	}
</style>
