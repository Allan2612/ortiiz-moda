<!-- Campo de los buscadores del panel que buscan mientras se escribe por la URL (Productos, un catálogo,
     Historial). Va dentro del <form role="search"> de cada página, después de su <label>.
     #221: lo que vuelve del servidor no pisa lo que se sigue escribiendo (antes se borraban letras con la red
     lenta), y mientras busca la lupa gira y el lector oye "Buscando…" y después el resultado. -->
<script lang="ts">
	import { navigating, page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';
	import BorrarBusqueda from './BorrarBusqueda.svelte';

	let {
		valor,
		placeholder,
		anuncio,
		onbuscar
	}: {
		valor: string;
		placeholder: string;
		/** Lo que oye el lector al terminar de buscar, por ejemplo "12 prendas". */
		anuncio: string;
		onbuscar: (form: HTMLFormElement) => unknown;
	} = $props();

	let campo = $state<HTMLInputElement>();
	let busco = $state(false);
	let espera: ReturnType<typeof setTimeout>;

	// defaultValue no cambia lo que ya se escribió. La URL manda solo con el campo sin foco (por ejemplo,
	// "Borrar la búsqueda" o volver atrás)
	$effect(() => {
		const v = valor;
		if (campo && document.activeElement !== campo) campo.value = v;
	});

	// Al salir de la página, la búsqueda pendiente no la trae de vuelta
	$effect(() => () => clearTimeout(espera));

	// Solo la búsqueda de esta página (cambia la URL de aquí, no se va a otra)
	const buscando = $derived(navigating.to?.url.pathname === page.url.pathname);
</script>

<span class="lupa" aria-hidden="true">
	{#if buscando}<span class="aro"></span>{:else}<Icono nombre="buscar" tamano={18} />{/if}
</span>
<input
	bind:this={campo}
	id="q"
	name="q"
	type="search"
	defaultValue={valor}
	{placeholder}
	autocomplete="off"
	oninput={(e) => {
		const form = e.currentTarget.form!;
		clearTimeout(espera);
		espera = setTimeout(() => {
			busco = true;
			onbuscar(form);
		}, 250);
	}}
/>
<BorrarBusqueda />
<p class="solo-lectores" aria-live="polite">{buscando ? 'Buscando…' : busco ? anuncio : ''}</p>

<style>
	.lupa {
		display: grid;
		place-items: center;
		flex: none;
		width: 18px;
		height: 18px;
	}
	.aro {
		width: 16px;
		height: 16px;
		border: 2px solid var(--line);
		border-top-color: var(--ink);
		border-radius: 50%;
		animation: girar 0.7s linear infinite;
	}
	@keyframes girar {
		to {
			transform: rotate(1turn);
		}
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
	/* Sin movimiento: el aro queda quieto, pero sigue diciendo que busca */
	@media (prefers-reduced-motion: reduce) {
		.aro {
			animation: none;
		}
	}
</style>
