<!-- Toast (D-110): el aviso de que algo salió bien (✓) o no (!), flotando abajo sin mover la página. La región
     role="status" está siempre, para que el lector de pantalla lea cada aviso nuevo. Lo bueno se va solo a
     los 6 s (se queda mientras el mouse o el foco están encima); un error se queda hasta cerrarlo. Funciona
     sin JavaScript: se va con una animación de CSS; la × necesita JavaScript. -->
<script lang="ts">
	import Icono from './Icono.svelte';

	let { texto, error = false }: { texto: string; error?: boolean } = $props();

	// El texto que se cerró con la ×: uno nuevo vuelve a salir
	let cerrado = $state('');
</script>

<div class="toasts" role="status">
	{#if texto && cerrado !== texto}
		{#key texto}
			<div class="toast" class:error>
				<span class="icono" aria-hidden="true">
					<Icono nombre={error ? 'aviso' : 'check'} tamano={16} />
				</span>
				<p class="small">{texto}</p>
				<button
					type="button"
					class="cerrar"
					aria-label="Cerrar aviso"
					onclick={() => (cerrado = texto)}
				>
					<Icono nombre="cerrar" tamano={16} />
				</button>
			</div>
		{/key}
	{/if}
</div>

<style>
	/* Celular: abajo, sobre la barra de secciones o la de la acción principal. Computadora: abajo a la derecha */
	.toasts {
		position: fixed;
		left: 12px;
		right: 12px;
		bottom: calc(16px + env(safe-area-inset-bottom));
		z-index: 20;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}
	@media (width < 1024px) {
		:global(body:has(nav[data-abajo])) .toasts {
			bottom: calc(76px + env(safe-area-inset-bottom));
		}
		:global(body:has([data-barra-fija])) .toasts {
			bottom: calc(104px + env(safe-area-inset-bottom));
		}
	}
	@media (min-width: 1024px) {
		.toasts {
			left: auto;
			right: 24px;
			bottom: 24px;
			width: 400px;
		}
	}
	.toast {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		max-width: 440px;
		padding: 8px 4px 8px 12px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		color: var(--ink);
		box-shadow: 0 8px 24px var(--sombra);
		animation:
			toast-entra var(--medio) var(--curva-entrada) both,
			toast-sale 6s linear forwards;
	}
	.toast.error {
		animation: toast-entra var(--medio) var(--curva-entrada) both;
	}
	.toast:hover,
	.toast:focus-within {
		animation-play-state: paused;
	}
	.icono {
		flex: none;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--estado-ok) 16%, transparent);
		color: var(--estado-ok);
	}
	.error .icono {
		background: color-mix(in srgb, var(--estado-agotado) 14%, transparent);
		color: var(--estado-agotado);
	}
	p {
		flex: 1;
		margin: 0;
	}
	.cerrar {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		background: none;
		color: var(--muted);
		cursor: pointer;
	}
	.cerrar:hover {
		color: var(--ink);
	}
	@keyframes toast-entra {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	/* Sin movimiento: solo se desvanece al final y deja de tapar */
	@keyframes toast-sale {
		95% {
			opacity: 1;
		}
		to {
			opacity: 0;
			visibility: hidden;
		}
	}
	/* Con movimiento reducido no sube al entrar, pero igual se va a los 6 s (la regla global acortaría todo) */
	@media (prefers-reduced-motion: reduce) {
		.toast {
			animation-duration: 0.01ms, 6s !important;
		}
	}
</style>
