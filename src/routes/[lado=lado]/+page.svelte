<!-- T2 · Catálogos de Mujer u Hombre (RT-02, RT-06). El primero sale destacado y el resto en cuadrícula;
     el selector cambia de lado sin volver al Inicio. -->
<script lang="ts">
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import Compartir from '#lib/components/Compartir.svelte';
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import BuscarTienda from '#lib/components/BuscarTienda.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import PieTienda from '#lib/components/PieTienda.svelte';
	import PortadaCatalogo from '#lib/components/PortadaCatalogo.svelte';

	let { data } = $props();

	const NOMBRE = { mujer: 'Mujer', hombre: 'Hombre' } as const;
	const nombre = $derived(NOMBRE[data.lado]);
	const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;
</script>

<Compartir
	titulo="Catálogos de {nombre}"
	descripcion="{data.catalogos.length
		? `${plural(data.catalogos.length, 'catálogo', 'catálogos')} y ${plural(data.prendas, 'prenda', 'prendas')} de ${nombre}`
		: `Catálogos de ${nombre}`}. Pedidos por WhatsApp."
	imagen={PUBLIC_IMG_URL && data.foto ? `${PUBLIC_IMG_URL}/${data.foto}` : null}
/>

<main class="tienda lado-base">
	<BarraSuperior atras="/" migas={[{ texto: 'Inicio', href: '/' }, { texto: nombre }]} />

	<div class="cabeza asoma">
		<h1 class="t1">{nombre}</h1>
		{#if data.catalogos.length}
			<p class="small muted">
				{plural(data.catalogos.length, 'catálogo', 'catálogos')} · {plural(
					data.prendas,
					'prenda',
					'prendas'
				)}
			</p>
		{/if}
	</div>

	<nav class="seg" aria-label="Colección">
		{#each ['mujer', 'hombre'] as const as l (l)}
			<a
				href="/{l}"
				class:on={l === data.lado}
				aria-current={l === data.lado ? 'page' : undefined}
				data-sveltekit-reset="false"
			>
				{NOMBRE[l]}
			</a>
		{/each}
	</nav>

	<div class="buscar solo-celular">
		<BuscarTienda id="buscar-lado" lado={data.lado} />
	</div>

	{#if data.catalogos.length}
		<ul class="cgrid">
			{#each data.catalogos as c, i (c.slug)}
				<li>
					<PortadaCatalogo
						href="/{c.lado}/{c.slug}"
						nombre={c.nombre}
						prendas={c.prendas}
						portada={c.portada}
						collage={c.collage}
						cargar={i < 3 ? 'eager' : 'lazy'}
					/>
				</li>
			{/each}
		</ul>
		<div class="todo">
			<a class="btn sec corto" href="/todo?lado={data.lado}">
				Ver todo {nombre} · {plural(data.prendas, 'prenda', 'prendas')}
			</a>
		</div>
	{:else}
		<div class="vacio">
			<span class="circulo" aria-hidden="true"><Icono nombre="percha" tamano={32} /></span>
			<h2 class="t2">Muy pronto</h2>
			<p class="muted">
				Todavía no hay catálogos de {nombre}.{data.prendas
					? ' Mientras tanto, puedes ver todas las prendas.'
					: ''}
			</p>
			<a class="btn" href={data.prendas ? `/todo?lado=${data.lado}` : '/'}>
				{data.prendas ? `Ver todo ${nombre}` : 'Volver al inicio'}
			</a>
		</div>
	{/if}

	<PieTienda contacto={data.contacto} />
</main>

<style>
	.cabeza {
		display: grid;
		gap: 4px;
		padding: 0 16px;
	}
	.seg {
		display: flex;
		margin: 16px 16px 0;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
	}
	@media (min-width: 768px) {
		.seg {
			max-width: 420px;
		}
	}
	.seg a {
		flex: 1;
		padding: 12px;
		color: var(--muted);
		font:
			500 14px/20px 'DM Sans',
			sans-serif;
		text-align: center;
	}
	/* La opción elegida se desliza a la nueva (#166) */
	.seg a.on {
		view-transition-name: seg;
		background: var(--accent);
		color: var(--on-accent);
	}
	.buscar {
		padding: 12px 16px 0;
	}
	.cgrid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		padding: 16px 16px 0;
		list-style: none;
	}
	.todo {
		display: flex;
		justify-content: center;
		padding: 16px 16px 0;
	}
	.vacio {
		display: grid;
		justify-items: center;
		gap: 12px;
		padding: 48px 24px 0;
		text-align: center;
	}
	.vacio .btn {
		width: auto;
	}
	.circulo {
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		border-radius: 50%;
		background: var(--soft);
		color: var(--ink);
	}
	/* Todas las portadas verticales 4:5, también la primera (#151) */
	@media (min-width: 768px) {
		.cgrid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 24px 16px;
		}
	}
	@media (min-width: 1024px) {
		.cgrid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	@media (min-width: 1800px) {
		.cgrid {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
</style>
