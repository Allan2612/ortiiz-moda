<!-- Tatuajes (#229, D-094): la galería del estudio, y "Pedir cita" si la dueña abrió espacios (#264). Al tocar una foto se ve grande encima y se pasa a la
     siguiente deslizando: una tira con scroll-snap del navegador, sin código de gestos. Sin JavaScript cada
     foto es un link a la grande. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import Compartir from '#lib/components/Compartir.svelte';
	import EstadoVacio from '#lib/components/EstadoVacio.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import PieTienda from '#lib/components/PieTienda.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { POR_PAGINA } from '#lib/tienda.ts';

	let { data } = $props();

	const img = (clave: string) => `${PUBLIC_IMG_URL}/${clave}`;
	// Una foto de tatuaje solo existe si se subió a R2: no hace falta mirar si hay PUBLIC_IMG_URL
	const fotos = $derived(data.tatuajes);

	let visor = $state<HTMLDialogElement>();
	let tira = $state<HTMLDivElement>();
	let actual = $state(0);
	const suave = () =>
		matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

	async function abrir(i: number) {
		actual = i;
		visor?.showModal();
		await tick();
		tira?.scrollTo({ left: i * tira.clientWidth, behavior: 'instant' });
	}
	// Cerca de la última foto cargada, trae la tanda siguiente (como "Ver más"): se sigue deslizando sin cortar
	let cargando = false;
	async function cargarMas() {
		if (cargando || fotos.length >= data.total) return;
		cargando = true;
		// Como el link de "Ver más": sin volver arriba, sin sumar al historial y sin perder el visor abierto
		await goto(`?ver=${fotos.length + POR_PAGINA}`, { replace: true, reset: false });
		cargando = false;
	}
	const alDeslizar = () => {
		if (!tira) return;
		actual = Math.round(tira.scrollLeft / tira.clientWidth);
		if (actual >= fotos.length - 2) void cargarMas();
	};
	async function ir(paso: -1 | 1) {
		if (paso === 1 && actual === fotos.length - 1) {
			await cargarMas();
			await tick();
		}
		tira?.scrollTo({ left: (actual + paso) * tira.clientWidth, behavior: suave() });
	}
</script>

<Compartir
	titulo="Tatuajes"
	descripcion="Tatuajes del estudio de Ortiiz Moda Studio, en fotos."
	imagen={fotos[0] ? img(fotos[0].url) : null}
/>

<main class="tienda lado-base">
	<BarraSuperior atras="/" migas={[{ texto: 'Inicio', href: '/' }, { texto: 'Tatuajes' }]} />

	<div class="cabeza asoma">
		<h1 class="t1">Tatuajes</h1>
		{#if fotos.length}
			<p class="small muted">
				{data.total === 1 ? '1 foto' : `${data.total} fotos`} de trabajos del estudio.
			</p>
		{/if}
		{#if data.libres}
			<a class="btn sec corto pedir" href="/tatuajes/cita">
				<Icono nombre="calendario" tamano={18} />Pedir cita
			</a>
		{/if}
	</div>

	{#if fotos.length}
		<ul class="galeria">
			{#each fotos as f, i (f.url)}
				<li>
					<a
						href={img(f.url)}
						aria-label="Ver grande el tatuaje {i + 1} de {data.total}"
						onclick={(e) => {
							e.preventDefault();
							abrir(i);
						}}
					>
						<img
							src={img(f.urlMini)}
							alt=""
							width="480"
							height="600"
							loading={i < 4 ? 'eager' : 'lazy'}
							fetchpriority={i === 0 ? 'high' : undefined}
						/>
					</a>
				</li>
			{/each}
		</ul>
		<VerMas
			mostradas={fotos.length}
			total={data.total}
			que="fotos"
			enlace={(ver) => `?ver=${ver}`}
		/>
	{:else}
		<EstadoVacio icono="galeria" titulo="Muy pronto" texto="Aquí verá los tatuajes del estudio." />
	{/if}

	<PieTienda contacto={data.contacto} />
</main>

<dialog
	class="visor"
	bind:this={visor}
	aria-label="Tatuajes en grande"
	onkeydown={(e) => {
		if (e.key === 'ArrowRight') ir(1);
		if (e.key === 'ArrowLeft') ir(-1);
	}}
>
	<div class="tira" bind:this={tira} onscroll={alDeslizar}>
		{#each fotos as f, i (f.url)}
			<img
				src={img(f.url)}
				alt="Tatuaje {i + 1} de {data.total}"
				width="1200"
				height="1500"
				loading="lazy"
			/>
		{/each}
	</div>
	<p class="cuenta small num" aria-live="polite">{actual + 1} de {data.total}</p>
	<button class="redondo cerrar" type="button" aria-label="Cerrar" onclick={() => visor?.close()}>
		<Icono nombre="cerrar" />
	</button>
	{#if actual > 0}
		<button
			class="redondo antes solo-compu"
			type="button"
			aria-label="Anterior"
			onclick={() => ir(-1)}
		>
			<Icono nombre="atras" />
		</button>
	{/if}
	{#if actual < data.total - 1}
		<button
			class="redondo despues solo-compu"
			type="button"
			aria-label="Siguiente"
			onclick={() => ir(1)}
		>
			<Icono nombre="siguiente" />
		</button>
	{/if}
</dialog>

<style>
	.cabeza {
		display: grid;
		gap: 4px;
		padding: 8px 16px 16px;
	}
	.pedir {
		justify-self: start;
		margin-top: 12px;
	}
	.galeria {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 4px;
		padding: 0 16px;
		list-style: none;
	}
	.galeria a {
		display: block;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
	}
	.galeria img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 5;
		object-fit: cover;
		transition: transform var(--medio) var(--curva);
	}
	@media (hover: hover) {
		.galeria a:hover img {
			transform: scale(1.03);
		}
	}
	@media (min-width: 768px) {
		.galeria {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 8px;
			padding: 0;
		}
		.cabeza {
			padding-inline: 0;
		}
		/* En computadora el botón va a la derecha del título */
		.cabeza {
			grid-template-columns: minmax(0, 1fr) auto;
			column-gap: 24px;
			align-items: center;
		}
		.pedir {
			grid-column: 2;
			grid-row: 1 / span 2;
			margin-top: 0;
		}
	}
	@media (min-width: 1024px) {
		.galeria {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	.visor {
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--bg);
	}
	.visor::backdrop {
		background: var(--scrim);
	}
	.visor[open] {
		animation: amplia var(--medio) var(--curva-entrada);
	}
	.tira {
		display: flex;
		height: 100%;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		overscroll-behavior: contain;
		scrollbar-width: none;
	}
	.tira::-webkit-scrollbar {
		display: none;
	}
	.tira img {
		flex: none;
		width: 100%;
		height: 100%;
		object-fit: contain;
		scroll-snap-align: start;
		scroll-snap-stop: always;
	}
	.cuenta {
		position: fixed;
		left: 50%;
		bottom: calc(16px + env(safe-area-inset-bottom));
		transform: translateX(-50%);
		padding: 4px 10px;
		border-radius: 999px;
		background: var(--surface);
		color: var(--ink);
	}
	.redondo {
		position: fixed;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--surface);
		color: var(--ink);
	}
	.cerrar {
		right: 8px;
		top: calc(8px + env(safe-area-inset-top));
	}
	.antes,
	.despues {
		top: 50%;
		transform: translateY(-50%);
	}
	.antes {
		left: 16px;
	}
	.despues {
		right: 16px;
	}
</style>
