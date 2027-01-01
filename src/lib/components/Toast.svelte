<!-- Toast (D-110): el aviso de que algo salió bien (✓, verde) o no (!, rojo), flotando abajo sin mover la página. La región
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
					<Icono nombre={error ? 'aviso' : 'check'} tamano={18} />
				</span>
				<p>{texto}</p>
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
	/* Teñido del color del estado, con el ícono relleno: se entiende de un vistazo si salió bien o no */
	.toast {
		--tono: var(--estado-ok);
		position: relative;
		overflow: hidden;
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		max-width: 440px;
		padding: 12px 4px 12px 14px;
		border: 1px solid color-mix(in srgb, var(--tono) 50%, transparent);
		border-radius: 2px;
		background: color-mix(in srgb, var(--tono) 14%, var(--surface));
		color: var(--ink);
		font-weight: 600;
		line-height: 1.35;
		box-shadow:
			0 2px 6px var(--sombra),
			0 14px 32px var(--sombra);
		animation:
			toast-entra var(--medio) var(--curva-entrada) both,
			toast-sale 6s linear forwards;
	}
	.toast.error {
		--tono: var(--estado-agotado);
		animation: toast-entra var(--medio) var(--curva-entrada) both;
	}
	/* El tiempo que le queda, como una barra abajo que se acorta; un error no se va solo */
	.toast:not(.error)::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 3px;
		background: var(--tono);
		transform-origin: left;
		animation: toast-tiempo 6s linear forwards;
	}
	.toast:hover,
	.toast:focus-within,
	.toast:hover::after,
	.toast:focus-within::after {
		animation-play-state: paused;
	}
	.icono {
		flex: none;
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background: var(--tono);
		color: var(--surface);
		animation: toast-icono 420ms var(--curva-entrada) 120ms both;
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
	.cerrar :global(svg) {
		transition: transform var(--rapido) var(--curva);
	}
	.cerrar:hover :global(svg) {
		transform: rotate(90deg);
	}
	@keyframes toast-entra {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	/* El ícono aparece con un pequeño rebote, justo después de la tarjeta */
	@keyframes toast-icono {
		from {
			transform: scale(0.4);
		}
		60% {
			transform: scale(1.12);
		}
	}
	@keyframes toast-tiempo {
		to {
			transform: scaleX(0);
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
