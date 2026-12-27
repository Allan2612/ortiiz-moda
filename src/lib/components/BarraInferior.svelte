<!-- Acción principal fija abajo, en la zona del pulgar (regla 3 de docs/diseno.md). -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	// panel: desde 1024 px deja de ser fija y va al final del formulario, a su ancho (D-061).
	// soloCelular: desde 1024 px no se dibuja; la página pone la acción junto al contenido (#135).
	let {
		children,
		panel = false,
		soloCelular = false
	}: { children: Snippet; panel?: boolean; soloCelular?: boolean } = $props();
</script>

<div class="espacio" class:panel class:solo-celular={soloCelular} aria-hidden="true"></div>
<div class="barra" class:panel class:solo-celular={soloCelular} data-barra-fija>
	{@render children()}
</div>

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
