<script lang="ts">
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import CambiarTema from '#lib/components/CambiarTema.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import SelectorTalla from '#lib/components/SelectorTalla.svelte';
	import TarjetaProducto from '#lib/components/TarjetaProducto.svelte';

	let { data } = $props();
	const foto = (n: string) => `/@fs/${data.raiz}/design/img/${n}.jpg`;

	let talla = $state('M');
	const tallas = [
		{ talla: 'S' },
		{ talla: 'M' },
		{ talla: 'L', agotada: true },
		{ talla: 'XL' },
		{ talla: 'Única' }
	];
</script>

<svelte:head>
	<title>Componentes · Ortiiz Moda</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#each ['base', 'mujer', 'hombre'] as lado (lado)}
	<section class="lado-{lado}" style="min-height: auto; padding-bottom: 32px">
		<BarraSuperior
			atras="/"
			migas={[
				{ texto: 'Inicio', href: '/' },
				{ texto: lado === 'hombre' ? 'Hombre' : 'Mujer', href: '/' },
				{ texto: 'Otoño / Invierno' }
			]}
			enBolsa={2}
		/>
		<div class="pad">
			<div class="fila">
				<p class="eyebrow muted">Lado {lado}</p>
				{#if lado === 'base'}<CambiarTema />{/if}
			</div>
			<h1 class="display">Nueva colección</h1>
			<h2 class="t1">Otoño / Invierno</h2>
			<p class="t2">Vestido color café</p>
			<p>Cuerpo de texto en DM Sans. <span class="muted">Texto secundario.</span></p>
			<p class="price">₡3.500 <span class="promo">2 × ₡11.000</span></p>
			<p><a class="lnk" href="/">Guía de tallas</a></p>

			<div class="cuadricula">
				<TarjetaProducto
					href="/"
					referencia="MV-001"
					nombre="Vestido color café"
					precio={3500}
					foto={foto('blusa_marron')}
				/>
				<TarjetaProducto
					href="/"
					referencia="MB-014"
					nombre="Blusa de rayas"
					precio={5500}
					promo="2 × ₡11.000"
					foto={foto('blusa_rayas')}
				/>
				<TarjetaProducto
					href="/"
					referencia="MA-020"
					nombre="Abrigo rojo"
					precio={18000}
					agotado
					foto={foto('abrigo_rojo')}
				/>
				<TarjetaProducto
					href="/"
					referencia="MV-130"
					nombre="Prenda sin foto todavía"
					precio={4000}
				/>
				<TarjetaProducto href="/" nombre="Foto que no carga" precio={4000} foto="/no-existe.webp" />
			</div>

			<div style="margin-top: 24px">
				<SelectorTalla {tallas} bind:elegida={talla} nombre="talla-{lado}" />
				<p class="small muted" style="margin-top: 8px">Elegida: {talla}</p>
			</div>

			<form class="campo" style="margin-top: 24px" onsubmit={(e) => e.preventDefault()}>
				<label for="tel-{lado}">Teléfono</label>
				<input id="tel-{lado}" class="entrada" type="tel" placeholder="8888 8888" />
			</form>

			<div class="botones">
				<button class="btn" type="button">Agregar a la bolsa</button>
				<button class="btn sec" type="button">
					<Icono nombre="whatsapp" /> Pedir por WhatsApp
				</button>
				<button class="btn" type="button" disabled>Escoja una talla</button>
			</div>
		</div>
	</section>
{/each}

<div class="lado-base" style="min-height: auto">
	<BarraInferior>
		<button class="btn" type="button">Acción principal fija</button>
	</BarraInferior>
</div>

<style>
	.pad {
		padding: 0 16px;
		display: grid;
		gap: 12px;
	}
	.fila {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.cuadricula {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 22px 12px;
		margin-top: 12px;
	}
	@media (min-width: 768px) {
		.cuadricula {
			grid-template-columns: repeat(4, 1fr);
		}
	}
	.botones {
		display: grid;
		gap: 8px;
		margin-top: 24px;
	}
</style>
