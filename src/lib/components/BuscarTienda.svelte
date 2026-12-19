<!-- Buscador de la tienda (#135, #142): lleva a Todo con ?q= y, si hay, el lado; funciona sin JavaScript.
     Como el de Productos del panel, con la lupa como botón visible. -->
<script lang="ts">
	import Icono from './Icono.svelte';

	let {
		id,
		valor = '',
		lado = null
	}: { id: string; valor?: string; lado?: string | null } = $props();
</script>

<form class="busca" role="search" action="/todo" method="GET">
	{#if lado}<input type="hidden" name="lado" value={lado} />{/if}
	<label class="solo-lectores" for={id}>Buscar prendas</label>
	<input
		{id}
		type="search"
		name="q"
		value={valor}
		maxlength="60"
		placeholder="Buscar: vestido rojo, 130…"
		autocomplete="off"
	/>
	<button class="icono" aria-label="Buscar"><Icono nombre="buscar" tamano={18} /></button>
</form>

<style>
	.busca {
		display: flex;
		align-items: center;
		padding-left: 14px;
		border: 1px solid var(--muted);
		border-radius: 2px;
		background: var(--surface);
		transition: border-color var(--rapido);
	}
	/* Responde al mouse (#164): el borde pasa a tinta y la lupa da un paso */
	@media (hover: hover) and (pointer: fine) {
		.busca:hover {
			border-color: var(--ink);
		}
		.busca:hover .icono {
			transform: scale(1.1);
		}
	}
	.busca:focus-within {
		border-color: var(--ink);
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	input {
		flex: 1;
		min-width: 0;
		height: 46px;
		border: 0;
		outline: 0;
		background: transparent;
		color: var(--ink);
		font-size: 16px; /* 16 px: iOS no hace zoom al escribir */
	}
	input::placeholder {
		color: var(--muted);
	}
	.icono {
		display: grid;
		place-items: center;
		flex: none;
		width: 46px;
		height: 46px;
		color: var(--ink);
	}
	/* En la barra de computadora (64 px) mide 44 y le queda aire arriba y abajo para el contorno de foco */
	@media (min-width: 1024px) {
		input,
		.icono {
			height: 42px;
		}
		.icono {
			width: 42px;
		}
	}
</style>
