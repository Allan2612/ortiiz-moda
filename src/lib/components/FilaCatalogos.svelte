<!-- Carrusel de portadas de catálogo (Inicio y "Sigue explorando"): se desliza de lado y se detiene en cada una. -->
<script lang="ts">
	import type { Foco } from '#lib/foco.ts';
	import type { Lado } from '#lib/referencia.ts';
	import PortadaCatalogo from './PortadaCatalogo.svelte';

	type Catalogo = {
		lado: Lado;
		slug: string;
		nombre: string;
		prendas: number;
		portada: string | null;
		foco: Foco | null;
		collage: string[];
	};
	let { catalogos, conLado = false }: { catalogos: Catalogo[]; conLado?: boolean } = $props();
	const NOMBRE: Record<Lado, string> = { mujer: 'Mujer', hombre: 'Hombre' };
</script>

<ul class="fila">
	{#each catalogos as c (`${c.lado}/${c.slug}`)}
		<li>
			<PortadaCatalogo
				href="/{c.lado}/{c.slug}"
				nombre={c.nombre}
				prendas={c.prendas}
				portada={c.portada}
				foco={c.foco}
				collage={c.collage}
				eyebrow={conLado ? NOMBRE[c.lado] : undefined}
			/>
		</li>
	{/each}
</ul>

<style>
	.fila {
		display: flex;
		gap: 12px;
		/* 4 px arriba y abajo para que el contorno del foco (2 + 2) no quede recortado */
		margin: -4px 0;
		padding: 4px 16px;
		overflow-x: auto;
		list-style: none;
		scroll-snap-type: x mandatory;
		scroll-padding: 0 16px;
		scrollbar-width: none;
	}
	.fila::-webkit-scrollbar {
		display: none;
	}
	li {
		flex: none;
		width: 150px;
		scroll-snap-align: start;
	}
	/* En computadora caben 6 a 8 a lo ancho, del tamaño de una tarjeta de prenda (#135) */
	@media (min-width: 1024px) {
		.fila {
			gap: 16px;
		}
		li {
			width: calc((100% - 5 * 16px) / 6);
			min-width: 180px;
		}
	}
</style>
