<!-- Acción principal fija abajo, en la zona del pulgar (regla 3 de docs/diseno.md). -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	// panel: desde 1024 px deja de ser fija y va al final del formulario, a su ancho (D-061). La tienda no la pasa.
	let { children, panel = false }: { children: Snippet; panel?: boolean } = $props();
</script>

<div class="espacio" class:panel aria-hidden="true"></div>
<div class="barra" class:panel>{@render children()}</div>

<style>
	/* Reserva el alto de la barra para que no tape el final de la página */
	.espacio {
		height: calc(92px + env(safe-area-inset-bottom));
	}
	.barra {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 6;
		display: flex;
		gap: 8px;
		padding: 12px 16px calc(16px + env(safe-area-inset-bottom));
		background: var(--bg);
		border-top: 1px solid var(--line);
	}
	@media (min-width: 768px) {
		.barra {
			justify-content: center;
		}
		.barra > :global(*) {
			max-width: 420px;
		}
	}
	@media (min-width: 1024px) {
		.espacio.panel {
			display: none;
		}
		.barra.panel {
			position: static;
		}
	}
</style>
