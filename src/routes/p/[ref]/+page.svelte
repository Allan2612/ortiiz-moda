<!-- T6 · Producto (RT-05, RT-06, RT-07, RT-10, RT-14). Galería que se desliza con el dedo y se amplía al
     tocarla; talla (y color si hay varios) como botones; botón fijo para agregar a la bolsa. -->
<script lang="ts">
	import Compartir from '#lib/components/Compartir.svelte';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { agregar } from '#lib/bolsa.svelte.ts';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import PieTienda from '#lib/components/PieTienda.svelte';
	import SelectorTalla from '#lib/components/SelectorTalla.svelte';
	import TarjetaProducto from '#lib/components/TarjetaProducto.svelte';
	import { precio as formato } from '#lib/precio.ts';

	let { data } = $props();

	const NOMBRE = { mujer: 'Mujer', hombre: 'Hombre' } as const;
	const p = $derived(data.prenda);
	const img = (clave: string) => `${PUBLIC_IMG_URL}/${clave}`;

	// Fotos que no cargan se quitan de la galería; si no queda ninguna, monograma (RT-14)
	let rotas = $state<string[]>([]);
	const fotos = $derived(PUBLIC_IMG_URL ? p.fotos.filter((f) => !rotas.includes(f.url)) : []);
	let actual = $state(0);
	let galeria = $state<HTMLElement>();
	let ampliada = $state<HTMLDialogElement>();

	function alDeslizar() {
		if (!galeria) return;
		actual = Math.round(galeria.scrollLeft / galeria.clientWidth);
	}
	function irA(i: number) {
		// El CSS de movimiento reducido no alcanza a un scrollTo con 'smooth'
		const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
		galeria?.scrollTo({ left: i * galeria.clientWidth, behavior: quieto ? 'auto' : 'smooth' });
	}
	// Computadora: la miniatura cambia la foto grande de una vez, sin deslizar (#174)
	function verFoto(i: number) {
		actual = i;
		galeria?.scrollTo({ left: i * galeria.clientWidth });
	}

	// Con una sola talla (o color) disponible ya va elegida
	const disponibles = $derived(p.tallas.filter((t) => !t.agotada));
	// Todo lo que falta elegir va en un solo aviso, que se acorta al ir eligiendo (#155)
	let intento = $state(false);
	let agregada = $state(false);
	// Cuántas veces se agregó: el aviso vuelve a entrar y el botón confirma un momento (#146)
	let veces = $state(0);
	let confirmando = $state(false);
	let espera: ReturnType<typeof setTimeout>;
	let esperaAviso: ReturnType<typeof setTimeout>;
	let talla = $state<string>();
	let color = $state<string>();
	$effect.pre(() => {
		talla = disponibles.length === 1 ? disponibles[0].talla : undefined;
		color = p.colores.length === 1 ? p.colores[0] : undefined;
		actual = 0;
		agregada = false;
		confirmando = false;
		intento = false;
	});
	const quedan = $derived(p.tallas.find((t) => t.talla === talla)?.quedan ?? null);

	let selectorTalla = $state<HTMLElement>();
	let selectorColor = $state<HTMLElement>();

	// Con el aviso la barra de abajo crece y taparía las tallas: se centran en vez de quedar al borde (#184)
	function enfocar(selector: HTMLElement | undefined, cual: string) {
		selector?.querySelector<HTMLInputElement>(cual)?.focus({ preventScroll: true });
		selector?.scrollIntoView({ block: 'center' });
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// Se mueve en cada intento, para que el ojo vaya ahí y no al botón
		const x = [0, -6, 6, -4, 4, 0].map((n) => ({ transform: `translateX(${n}px)` }));
		selector?.animate(x, { duration: 400, easing: 'ease-out' });
	}

	const sePide = $derived(!p.agotado && !p.apartada);
	const sinColor = $derived(p.colores.length > 1 && !color);
	const sinTalla = $derived(p.tallas.length > 0 && !talla);
	const falta = $derived(
		intento && (sinColor || sinTalla)
			? `Elige ${[sinColor && 'un color', sinTalla && 'una talla'].filter(Boolean).join(' y ')}`
			: ''
	);

	function alAgregar() {
		intento = true;
		// En el orden en que se ven: el color va antes que la talla
		if (sinColor) return enfocar(selectorColor, 'input');
		if (sinTalla) return enfocar(selectorTalla, 'input:not(:disabled)');
		intento = false;
		agregar({
			ref: p.ref,
			nombre: p.nombre,
			talla: talla ?? '',
			color: p.colores.length > 1 ? (color ?? '') : '',
			precio: p.precio,
			foto: p.fotos[0]?.mini ?? null,
			...(p.encargoDias ? { encargo: p.encargoDias } : {})
		});
		agregada = true;
		veces++;
		// La foto que se está viendo viaja a la bolsa (#168)
		confirmando = true;
		clearTimeout(espera);
		espera = setTimeout(() => (confirmando = false), 1600);
		cerrarAviso();
	}

	// El aviso se va a los 3 s (#155); si el mouse o el foco están en su link, espera otros 3
	function cerrarAviso() {
		clearTimeout(esperaAviso);
		esperaAviso = setTimeout(() => {
			if (document.querySelector('.listo:is(:hover, :focus-within)')) cerrarAviso();
			else agregada = false;
		}, 3000);
	}

	// Como en la maqueta: la miga llega hasta el catálogo; el nombre de la prenda ya es el título
	const migas = $derived(
		data.deTodo
			? [
					{ texto: 'Inicio', href: '/' },
					{ texto: 'Todo', href: `/todo?lado=${p.lado}` }
				]
			: p.desde
				? [
						{ texto: NOMBRE[p.lado], href: `/${p.lado}` },
						{ texto: p.desde.nombre, href: `/${p.lado}/${p.desde.slug}` }
					]
				: [{ texto: NOMBRE[p.lado], href: `/${p.lado}` }]
	);
	const atras = $derived(
		data.deTodo ? `/todo?lado=${p.lado}` : p.desde ? `/${p.lado}/${p.desde.slug}` : `/${p.lado}`
	);
	const detalles = $derived(
		[
			p.tela && `Tela ${p.tela.toLowerCase()}`,
			p.colores.length === 1 && `Color ${p.colores[0].toLowerCase()}`
		]
			.filter(Boolean)
			.join(' · ')
	);
</script>

<Compartir
	titulo="{p.nombre} · {p.ref}"
	descripcion={[
		p.precio != null && formato(p.rebaja ?? p.precio),
		detalles,
		p.descripcion,
		'Pedidos por WhatsApp.'
	]
		.filter(Boolean)
		.join(' · ')}
	imagen={PUBLIC_IMG_URL && p.fotos[0] ? img(p.fotos[0].url) : null}
	ruta="/p/{p.ref}"
/>

<main class="tienda lado-base">
	<BarraSuperior {atras} {migas} />

	<!-- Galería y datos van juntos: así en computadora la foto fija no se sale de aquí al bajar -->
	<div class="ficha">
		<div class="galeria-caja vuela-destino">
			{#if fotos.length}
				<div
					class="galeria"
					bind:this={galeria}
					onscroll={alDeslizar}
					aria-label="Fotos de {p.nombre}"
					role="region"
					tabindex="-1"
				>
					{#each fotos as f, i (f.url)}
						<!-- Sin JavaScript el link abre la foto grande; con él, la muestra encima -->
						<a
							href={img(f.url)}
							class="foto"
							aria-label="Ampliar foto {i + 1} de {fotos.length}"
							onclick={(e) => {
								e.preventDefault();
								actual = i;
								ampliada?.showModal();
							}}
						>
							<img
								src={img(f.url)}
								alt={i === 0 ? p.nombre : ''}
								width="1200"
								height="1500"
								loading={i === 0 ? 'eager' : 'lazy'}
								fetchpriority={i === 0 ? 'high' : undefined}
								onerror={() => (rotas = [...rotas, f.url])}
							/>
						</a>
					{/each}
				</div>
				{#if fotos.length > 1}
					<div class="puntos">
						{#each fotos as f, i (f.url)}
							<button
								type="button"
								class:on={i === actual}
								aria-label="Foto {i + 1}"
								aria-current={i === actual ? 'true' : undefined}
								onclick={() => irA(i)}
							></button>
						{/each}
					</div>
					<div class="miniaturas solo-compu">
						{#each fotos as f, i (f.url)}
							<button
								type="button"
								class:on={i === actual}
								aria-label="Ver foto {i + 1} de {fotos.length}"
								aria-current={i === actual ? 'true' : undefined}
								onclick={() => verFoto(i)}
							>
								<img src={img(f.mini)} alt="" width="240" height="300" loading="lazy" />
							</button>
						{/each}
					</div>
				{/if}
			{:else}
				<div class="sin-foto" role="img" aria-label="Foto pendiente">
					<span class="monograma" aria-hidden="true">O</span>
					<span class="small">Foto pendiente</span>
				</div>
			{/if}
		</div>

		<div class="info asoma">
			<p class="small muted num">Ref. {p.ref}</p>
			<!-- El precio debajo del nombre y no al otro lado de la columna (#184) -->
			<h1 class="t2 nombre">{p.nombre}</h1>
			{#if p.precio != null}
				<p class="precio num">
					{formato(p.rebaja ?? p.precio)}
					{#if p.rebaja != null}<s class="antes">
							<span class="solo-lectores">Antes</span>
							{formato(p.precio)}
						</s>{/if}
				</p>
			{/if}
			{#if p.etiqueta && !p.apartada}<p><span class="promo">Promo {p.etiqueta}</span></p>{/if}
			{#if detalles}<p class="small muted">{detalles}</p>{/if}
			{#if p.encargo}<p class="encargo small">{p.encargo}</p>{/if}
			{#if p.descripcion}<p class="descripcion">{p.descripcion}</p>{/if}

			{#if p.apartada}
				<p class="agotado" role="status">Apartada</p>
				<p class="small muted">Ya la apartaron. Pregunta por WhatsApp si se libera.</p>
			{:else if p.agotado}
				<p class="agotado" role="status">Agotado</p>
			{/if}

			{#if p.colores.length > 1}
				<div class="selector" bind:this={selectorColor}>
					<SelectorTalla
						tallas={p.colores.map((c) => ({ talla: c }))}
						bind:elegida={color}
						nombre="color"
						titulo="Color"
						pide={sePide ? 'Elige un color' : undefined}
						falta={intento && sinColor}
					/>
				</div>
			{/if}

			{#if p.tallas.length}
				<div class="selector" bind:this={selectorTalla}>
					<SelectorTalla
						tallas={p.tallas}
						bind:elegida={talla}
						pide={sePide ? 'Elige una talla' : undefined}
						falta={intento && sinTalla}
					/>
					{#if quedan}
						<p class="quedan small">
							{quedan === 1 ? 'Queda 1' : `Quedan ${quedan}`} en talla {talla}
						</p>
					{/if}
				</div>
			{/if}

			<!-- En computadora la acción va aquí, junto a las tallas; en el celular, en la barra de abajo (#135) -->
			<div class="en-ficha solo-compu">{@render accion()}</div>

			{#if !p.apartada && !p.agotado}
				<!-- Lo que pasa después de agregar, para quien compra por primera vez (#184) -->
				<section class="pedir" aria-labelledby="pedir">
					<h2 id="pedir" class="t3">Cómo pedir</h2>
					<ol>
						<li>
							Elige {p.colores.length > 1 ? 'el color y la talla' : 'la talla'} y agrégala a la bolsa.
						</li>
						<li>Desde la bolsa, envía el pedido por WhatsApp.</li>
						<li>La tienda te confirma y pagas por SINPE Móvil.</li>
					</ol>
				</section>
			{/if}

			{#if p.catalogos.length > 1}
				<p class="t3 tambien">También está en</p>
				<nav class="chips" aria-label="Catálogos de esta prenda">
					{#each p.catalogos as c (c.slug)}
						<a href="/{p.lado}/{c.slug}">{c.nombre}</a>
					{/each}
				</nav>
			{/if}
		</div>
	</div>

	{#if p.look.length}
		<section aria-labelledby="look">
			<h2 id="look" class="t2 sh">Completa el look</h2>
			<ul class="fila">
				{#each p.look as l (l.ref)}
					<li>
						<TarjetaProducto
							href="/p/{l.ref}{p.desde ? `?de=${p.desde.slug}` : ''}"
							nombre={l.nombre}
							precio={l.precio}
							rebaja={l.rebaja}
							promo={l.promo}
							foto={l.foto && PUBLIC_IMG_URL ? img(l.foto) : undefined}
							agotado={l.agotado}
							apartada={l.apartada}
							encargo={l.encargo}
						/>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<PieTienda contacto={data.contacto} />

	<BarraInferior soloCelular>{@render accion()}</BarraInferior>
</main>

{#snippet accion()}
	<div class="accion">
		{#if falta}<p class="falta small entra" role="alert">{falta}</p>{/if}
		{#if agregada}
			{#key veces}
				<p class="listo small entra" role="status">
					{#if p.fotos[0] && PUBLIC_IMG_URL}
						<img src={img(p.fotos[0].mini)} alt="" width="32" height="40" />
					{/if}
					<Icono nombre="check" tamano={16} />
					<span>Agregada a la bolsa.</span>
					<a class="lnk ver" href="/bolsa">Ver bolsa <Icono nombre="flecha" tamano={14} /></a>
				</p>
			{/key}
		{/if}
		<button
			class="btn"
			class:confirmando
			type="button"
			disabled={p.agotado || p.apartada}
			onclick={alAgregar}
		>
			<Icono nombre={confirmando ? 'check' : 'bolsa'} tamano={18} />
			{#if confirmando}
				Agregada
			{:else if p.apartada}
				Apartada
			{:else if p.agotado}
				Agotado
			{:else}
				Agregar a la bolsa{talla ? ` · Talla ${talla}` : ''}
			{/if}
		</button>
	</div>
{/snippet}

<dialog
	class="ampliada"
	bind:this={ampliada}
	aria-label="Foto ampliada de {p.nombre}"
	onclick={(e) => e.target === e.currentTarget && ampliada?.close()}
>
	{#if fotos[actual]}<img src={img(fotos[actual].url)} alt={p.nombre} />{/if}
	<button class="cerrar" type="button" aria-label="Cerrar" onclick={() => ampliada?.close()}>
		<Icono nombre="cerrar" />
	</button>
</dialog>

<style>
	.galeria-caja {
		position: relative;
	}
	.galeria {
		display: flex;
		aspect-ratio: 4 / 5;
		max-height: 72svh;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		background: var(--soft);
	}
	.galeria::-webkit-scrollbar {
		display: none;
	}
	.foto {
		flex: none;
		width: 100%;
		height: 100%;
		scroll-snap-align: start;
	}
	.foto img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.puntos {
		display: flex;
		justify-content: center;
		gap: 2px;
		padding-top: 4px;
	}
	/* Punto chico a la vista, área de toque de 44 px; con muchas fotos se angosta para caber (#155) */
	.puntos button {
		display: grid;
		place-items: center;
		flex: 0 1 44px;
		min-width: 24px;
		height: 44px;
	}
	.puntos button::before {
		content: '';
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--line);
		transition:
			transform var(--rapido) var(--curva),
			background-color var(--rapido);
	}
	.puntos button.on::before {
		background: var(--ink);
		transform: scale(1.5);
	}
	.sin-foto {
		display: grid;
		place-content: center;
		gap: 4px;
		aspect-ratio: 4 / 5;
		max-height: 72svh;
		width: 100%;
		background: var(--soft);
		color: var(--ink);
		text-align: center;
	}
	.monograma {
		font:
			600 64px/1 'Cormorant Garamond',
			serif;
		color: var(--accent);
	}
	.info {
		display: grid;
		gap: 4px;
		padding: 12px 16px 0;
	}
	.precio {
		font:
			700 20px/28px 'DM Sans',
			sans-serif;
	}
	.antes {
		color: var(--muted);
		font-size: 14px;
		font-weight: 400;
	}
	.promo {
		display: inline-block;
		padding: 2px 7px;
		border-radius: 2px;
		background: var(--accent);
		color: var(--on-accent);
		font:
			700 12px/16px 'DM Sans',
			sans-serif;
	}
	.descripcion {
		margin-top: 8px;
	}
	.encargo {
		margin-top: 8px;
		font-weight: 600;
	}
	.agotado {
		margin-top: 8px;
		color: var(--estado-agotado);
		font-weight: 600;
	}
	.selector {
		margin-top: 20px;
	}
	.quedan {
		margin-top: 8px;
		color: var(--estado-agotado);
	}
	.tambien {
		margin-top: 24px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 4px;
	}
	.chips a {
		padding: 12px 14px; /* 44 px de alto */
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font:
			500 13px/18px 'DM Sans',
			sans-serif;
	}
	.pedir {
		margin-top: 28px;
		padding-top: 20px;
		border-top: 1px solid var(--line);
	}
	.pedir ol {
		display: grid;
		gap: 10px;
		margin-top: 12px;
		list-style: none;
		counter-reset: paso;
	}
	.pedir li {
		display: flex;
		gap: 12px;
		align-items: baseline;
		font-size: 14px;
		line-height: 20px;
		counter-increment: paso;
	}
	.pedir li::before {
		content: counter(paso);
		flex: none;
		width: 16px;
		font:
			600 22px/20px 'Cormorant Garamond',
			serif;
		color: var(--muted);
	}
	.sh {
		padding: 32px 16px 12px;
	}
	.fila {
		display: flex;
		gap: 12px;
		padding: 0 16px;
		overflow-x: auto;
		list-style: none;
		scroll-snap-type: x mandatory;
		scroll-padding: 0 16px;
		scrollbar-width: none;
	}
	.fila::-webkit-scrollbar {
		display: none;
	}
	.fila li {
		flex: none;
		width: 150px;
		scroll-snap-align: start;
	}
	.accion {
		display: grid;
		gap: 8px;
		width: 100%;
	}
	.listo {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}
	.listo > :global(svg) {
		color: var(--estado-ok);
	}
	/* La foto va en la burbuja que sale de la bolsa; aquí solo si con movimiento reducido no hay burbuja (#155) */
	.listo img {
		display: none;
		border-radius: 2px;
		object-fit: cover;
	}
	@media (prefers-reduced-motion: reduce) {
		.listo img {
			display: block;
		}
	}
	.ver {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-left: auto;
	}
	/* Un momento después de agregar, el botón confirma con un ✓ (#146) */
	.btn.confirmando {
		animation: latido 400ms var(--curva);
	}
	.en-ficha {
		max-width: 420px;
		margin-top: 24px;
	}
	.falta {
		color: var(--estado-agotado);
		font-weight: 600;
	}
	.btn:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}
	.ampliada {
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--bg);
	}
	.ampliada::backdrop {
		background: var(--scrim);
	}
	/* Se abre con un zoom corto desde un poco más chica (#166) */
	.ampliada[open] {
		animation: amplia var(--medio) var(--curva-entrada);
	}
	.ampliada img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.cerrar {
		position: fixed;
		right: 8px;
		top: calc(8px + env(safe-area-inset-top));
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--surface);
		color: var(--ink);
	}
	/* Celular bajito: la foto deja lugar al nombre, el precio y la barra en la primera vista, con los puntos encima (#155) */
	@media (max-width: 767px) and (max-height: 700px) and (orientation: portrait) {
		.galeria,
		.sin-foto {
			width: 100%;
			max-height: calc(100svh - 240px);
		}
		.puntos {
			position: absolute;
			inset: auto 0 0;
		}
		.puntos button::before {
			box-shadow: 0 0 0 2px var(--surface);
		}
	}
	/* Computadora: galería a la izquierda (fija al bajar) y datos a la derecha */
	@media (min-width: 1024px) {
		.ficha {
			display: grid;
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			column-gap: 48px;
			align-items: start;
		}
		.galeria-caja {
			grid-column: 1;
			position: sticky;
			top: 68px;
			margin-top: 16px;
		}
		.info {
			grid-column: 2;
			max-width: 600px;
		}
		/* Sin carrusel (#174): la foto grande no se desliza y las demás quedan a la vista abajo */
		.galeria {
			overflow-x: hidden;
		}
		.puntos {
			display: none;
		}
		.nombre {
			font-size: 36px;
			line-height: 40px;
		}
		.miniaturas {
			display: grid;
			grid-template-columns: repeat(6, minmax(0, 1fr));
			gap: 8px;
			margin-top: 8px;
		}
		.miniaturas button {
			aspect-ratio: 4 / 5;
			overflow: hidden;
			border-radius: 2px;
			outline: 2px solid transparent;
			outline-offset: 2px;
			background: var(--soft);
			transition:
				outline-color var(--rapido),
				opacity var(--rapido);
		}
		.miniaturas button:not(.on) {
			opacity: 0.7;
		}
		.miniaturas button:hover {
			opacity: 1;
		}
		.miniaturas button.on {
			outline-color: var(--ink);
		}
		.miniaturas img {
			width: 100%;
			height: 100%;
			object-fit: cover;
		}
	}
</style>
