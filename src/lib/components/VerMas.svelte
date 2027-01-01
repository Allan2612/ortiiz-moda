<!-- "Ver más" de las listas largas (#112, D-040): un link a ?ver=N con el conteo, igual en la tienda y el
     panel; sin JavaScript también funciona. Donde se marcan prendas (etiquetas, agregar a un catálogo) es un
     botón que manda ese formulario por GET a `accion`: lo marcado viaja en la URL y no se pierde (D-058). -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { POR_PAGINA } from '#lib/tienda.ts';

	let {
		mostradas,
		total,
		que = 'prendas',
		enlace,
		form,
		accion,
		alVer,
		fin,
		tanda = POR_PAGINA
	}: {
		mostradas: number;
		total: number;
		que?: string;
		/** El link a la tanda siguiente */
		enlace?: (ver: number) => string;
		/** O el id del formulario que se manda a `accion` */
		form?: string;
		accion?: string;
		/** O, si la lista entera ya está en la página, mostrar más sin pedir nada */
		alVer?: () => void;
		/** Lo que se lee cuando ya se ven todas */
		fin?: string;
		/** Cuántas trae cada "Ver más" */
		tanda?: number;
	} = $props();

	const ver = $derived(mostradas + tanda);

	// Con JavaScript, como el link: sin volver arriba ni sumar al historial
	function mandar(e: MouseEvent) {
		const boton = e.currentTarget as HTMLButtonElement;
		e.preventDefault();
		const datos = new URLSearchParams(new FormData(boton.form!, boton) as unknown as string[][]);
		goto(`${accion}?${datos}`, { replace: true, reset: false });
	}
</script>

{#if mostradas < total}
	<div class="mas">
		{#if form}
			<button
				class="btn sec"
				{form}
				formmethod="get"
				formaction={accion}
				name="ver"
				value={ver}
				onclick={mandar}
			>
				Ver más {que}
			</button>
		{:else if enlace}
			<a
				class="btn sec"
				href={enlace(ver)}
				data-sveltekit-reset="false"
				data-sveltekit-replacestate
			>
				Ver más {que}
			</a>
		{:else if alVer}
			<button type="button" class="btn sec" onclick={alVer}>Ver más {que}</button>
		{/if}
		<p class="small muted">Mostrando {mostradas} de {total}</p>
	</div>
{:else if fin}
	<p class="fin small muted">{fin}</p>
{/if}

<style>
	.mas {
		display: grid;
		gap: 8px;
		padding: 24px 16px 0;
		text-align: center;
	}
	.fin {
		padding: 32px 16px 0;
		text-align: center;
	}
	@media (min-width: 1024px) {
		.btn {
			width: 100%;
			max-width: 420px;
			margin-inline: auto;
		}
	}
</style>
