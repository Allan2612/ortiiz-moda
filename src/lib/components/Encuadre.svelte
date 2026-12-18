<!-- A18 · Encuadre (RIM-06, #39). El marco 4:5 es la tarjeta de la tienda: se mueve la foto con el dedo
     (o las flechas), se acerca con dos dedos o la barra, se gira de a 90°. Solo navegador, sin librerías:
     la cuenta vive en lib/encuadre.ts y es la misma con la que después se hornea la foto. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { estiloVista, normalizar, SIN_AJUSTE, ZOOM_MAX, type Ajuste } from '#lib/encuadre.ts';

	let {
		fuente,
		inicial,
		onlisto,
		oncerrar,
		proporcion = 1.25,
		donde = 'la tarjeta de la tienda'
	}: {
		/** URL (blob:) del original */
		fuente: string;
		inicial: Ajuste;
		onlisto: (a: Ajuste) => void;
		oncerrar: () => void;
		/** Alto del marco sobre su ancho: 1.25 es 4:5 (#151) */
		proporcion?: number;
		/** Dónde se ve la foto, para la muestra y el lector de pantalla */
		donde?: string;
	} = $props();

	// svelte-ignore state_referenced_locally
	let a = $state<Ajuste>({ ...inicial });
	let ancho = $state(0);
	let alto = $state(0);
	let W = $state(0);
	const H = $derived(W * proporcion);
	const listo = $derived(ancho > 0 && W > 0);

	const estilo = (w: number) => {
		const s = estiloVista(ancho, alto, a, w, w * proporcion);
		return `width:${s.width};height:${s.height};left:${s.left};top:${s.top};transform:${s.transform}`;
	};
	const poner = (cambio: Partial<Ajuste>) =>
		(a = normalizar(ancho, alto, { ...a, ...cambio }, proporcion));

	// Arrastrar con un dedo mueve; con dos, la distancia entre ellos acerca o aleja
	const dedos = new Map<number, { x: number; y: number }>();
	const distancia = () => {
		const [p, q] = [...dedos.values()];
		return Math.hypot(p.x - q.x, p.y - q.y);
	};
	function bajar(e: PointerEvent) {
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
	}
	function mover(e: PointerEvent) {
		const antes = dedos.get(e.pointerId);
		if (!antes || !listo) return;
		const d0 = dedos.size === 2 ? distancia() : 0;
		dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
		if (dedos.size === 2) {
			if (d0 > 0) poner({ zoom: (a.zoom * distancia()) / d0 });
			return;
		}
		const s = estiloVista(ancho, alto, a, W, H);
		// El tamaño ya girado: con 90° o 270° el ancho que se ve es el alto de la foto
		const [vw, vh] = a.giro % 180 ? [s.height, s.width] : [s.width, s.height];
		poner({
			x: a.x - (e.clientX - antes.x) / parseFloat(vw),
			y: a.y - (e.clientY - antes.y) / parseFloat(vh)
		});
	}
	const soltar = (e: PointerEvent) => dedos.delete(e.pointerId);

	function teclas(e: KeyboardEvent) {
		const paso = 0.02;
		const cambios: Record<string, Partial<Ajuste>> = {
			ArrowLeft: { x: a.x - paso },
			ArrowRight: { x: a.x + paso },
			ArrowUp: { y: a.y - paso },
			ArrowDown: { y: a.y + paso },
			'+': { zoom: a.zoom + 0.1 },
			'-': { zoom: a.zoom - 0.1 }
		};
		if (!cambios[e.key]) return;
		e.preventDefault();
		poner(cambios[e.key]);
	}

	let dialogo = $state<HTMLDialogElement>();
	onMount(() => dialogo?.showModal());
</script>

<dialog
	bind:this={dialogo}
	class="editor"
	aria-labelledby="encuadre-titulo"
	oncancel={(e) => {
		e.preventDefault();
		oncerrar();
	}}
>
	<div class="barra">
		<button type="button" class="icono" aria-label="Cerrar sin cambiar" onclick={oncerrar}>
			<Icono nombre="cerrar" />
		</button>
		<h2 id="encuadre-titulo" class="fuerte">Encuadrar</h2>
		<button type="button" class="lnk listo" disabled={!listo} onclick={() => onlisto(a)}>
			Listo
		</button>
	</div>

	<!-- Un control propio de dos dimensiones (role application): recibe foco y las flechas lo mueven -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class="marco"
		bind:clientWidth={W}
		style:height="{H}px"
		role="application"
		aria-label="Foto en el marco de {donde}. Las flechas la mueven; más y menos acercan."
		aria-describedby="encuadre-ayuda"
		tabindex="0"
		onpointerdown={bajar}
		onpointermove={mover}
		onpointerup={soltar}
		onpointercancel={soltar}
		onkeydown={teclas}
	>
		<img
			src={fuente}
			alt=""
			draggable="false"
			style={listo ? estilo(W) : 'opacity:0'}
			onload={(e) => {
				const img = e.currentTarget as HTMLImageElement;
				ancho = img.naturalWidth;
				alto = img.naturalHeight;
				a = normalizar(ancho, alto, a, proporcion);
			}}
		/>
		<span class="tercios" aria-hidden="true"></span>
	</div>
	<p id="encuadre-ayuda" class="small muted centro">
		<span class="tactil">Arrastre para mover · pellizque para acercar</span>
		<span class="mouse">Arrastre para mover · use la barra o + y − para acercar</span>
	</p>

	<label class="zoom">
		<Icono nombre="menos" tamano={16} />
		<span class="solo-lectores">Zoom</span>
		<input
			type="range"
			min="1"
			max={ZOOM_MAX}
			step="0.01"
			value={a.zoom}
			oninput={(e) => poner({ zoom: Number(e.currentTarget.value) })}
		/>
		<Icono nombre="mas" tamano={16} />
	</label>

	<div class="herramientas">
		<button type="button" class="btn sec peq" onclick={() => poner({ giro: a.giro + 90 })}>
			Girar
		</button>
		<button type="button" class="btn sec peq" onclick={() => poner({ x: 0.5, y: 0.5, zoom: 1 })}>
			Centrar
		</button>
		<button type="button" class="btn sec peq" onclick={() => (a = { ...SIN_AJUSTE })}>
			Original
		</button>
	</div>

	<div class="muestra">
		<div class="tarjeta" aria-hidden="true" style:height="{64 * proporcion}px">
			{#if listo}<img src={fuente} alt="" style={estilo(64)} />{/if}
		</div>
		<p class="small muted">Así se ve en {donde}</p>
	</div>
</dialog>

<style>
	.editor {
		width: 100%;
		max-width: 480px;
		height: 100dvh;
		max-height: none;
		margin: 0 auto;
		padding: 0 16px calc(16px + env(safe-area-inset-bottom));
		border: 0;
		background: var(--surface);
		color: var(--ink);
		overflow-y: auto;
	}
	.editor[open] {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.editor::backdrop {
		background: var(--scrim);
	}
	.barra {
		display: grid;
		grid-template-columns: 44px 1fr auto;
		align-items: center;
		min-height: 52px;
		margin: 0 -8px;
	}
	.barra h2 {
		font-size: 16px;
		text-align: center;
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.listo {
		min-height: 44px;
		padding: 0 8px;
		font-weight: 600;
	}
	.marco {
		position: relative;
		flex: none;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
		touch-action: none;
		cursor: grab;
	}
	.marco:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.marco img,
	.tarjeta img {
		position: absolute;
		max-width: none;
		user-select: none;
		pointer-events: none;
	}
	/* Guías de tercios, como en la maqueta */
	.tercios {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(to right, transparent 33.2%, var(--foto-texto) 33.3%, transparent 33.4%),
			linear-gradient(to right, transparent 66.6%, var(--foto-texto) 66.7%, transparent 66.8%),
			linear-gradient(to bottom, transparent 33.2%, var(--foto-texto) 33.3%, transparent 33.4%),
			linear-gradient(to bottom, transparent 66.6%, var(--foto-texto) 66.7%, transparent 66.8%);
		opacity: 0.5;
		pointer-events: none;
	}
	.centro {
		text-align: center;
	}
	/* Una sola ayuda según haya mouse o dedo; la oculta sale del árbol de accesibilidad */
	.mouse {
		display: none;
	}
	@media (pointer: fine) {
		.tactil {
			display: none;
		}
		.mouse {
			display: inline;
		}
	}
	.zoom {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 44px;
	}
	.zoom input {
		flex: 1;
		height: 44px; /* el área para tocar; la línea que se ve sigue delgada (#154) */
		margin: 0;
		accent-color: var(--accent);
	}
	.herramientas {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.muestra {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.tarjeta {
		position: relative;
		flex: none;
		width: 64px;
		overflow: hidden;
		border-radius: 2px;
		background: var(--soft);
	}
</style>
