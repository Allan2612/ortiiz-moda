<!-- Estado vacío del panel (A7, #114): ícono en un círculo, título, una línea y una acción opcional (un
     enlace o botón como children). `compacto` va dentro de una sección o del marco de un gráfico. -->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import Icono from './Icono.svelte';

	let {
		icono,
		titulo,
		texto,
		compacto = false,
		children
	}: {
		icono: ComponentProps<typeof Icono>['nombre'];
		titulo: string;
		texto?: string;
		compacto?: boolean;
		children?: Snippet;
	} = $props();
</script>

<div class="vacio" class:compacto>
	<span class="circulo"><Icono nombre={icono} tamano={compacto ? 22 : 30} /></span>
	<p class={compacto ? 't3' : 't2'}>{titulo}</p>
	{#if texto}<p class="muted" class:small={compacto}>{texto}</p>{/if}
	{#if children}<div class="accion">{@render children()}</div>{/if}
</div>

<style>
	.vacio {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding: 56px 32px;
		text-align: center;
	}
	.vacio.compacto {
		gap: 4px;
		padding: 16px;
	}
	.circulo {
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		margin-bottom: 8px;
		border-radius: 50%;
		background: var(--soft);
		color: var(--accent);
	}
	.compacto .circulo {
		width: 48px;
		height: 48px;
		margin-bottom: 4px;
	}
	.muted {
		max-width: 36ch;
	}
	.accion {
		margin-top: 16px;
	}
	.compacto .accion {
		margin-top: 8px;
	}
	/* El botón no se estira a todo el ancho (en computadora mediría 1200 px) */
	.accion :global(.btn) {
		width: auto;
	}
</style>
