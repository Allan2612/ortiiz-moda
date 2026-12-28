<!-- Elegir prendas en una ventana aparte (D-099), en vez de listas largas dentro del formulario: buscador
     arriba, filtros, la lista que se desplaza adentro y, si son varias, "Listo" abajo. En el celular ocupa la
     pantalla; desde 640 px es una ventana al centro.
     La fila bajo el mouse o elegida con las flechas se resalta (la misma); Enter la elige. Escribir el número
     de la etiqueta y Enter elige esa prenda. Con `varias`, tocar marca o desmarca y lo marcado cambia en el
     momento (bind:elegidas); sin `varias`, tocar elige y cierra (onelegir). -->
<script lang="ts" module>
	import type { Buscable } from '#lib/producto.ts';

	/** Lo que necesita la ventana de cada prenda */
	export type Prenda = Buscable & {
		id: number;
		nombre: string;
		referencia: string;
		precio: number | null;
		mini?: string | null;
		lado?: 'mujer' | 'hombre';
	};
</script>

<script lang="ts" generics="P extends Prenda">
	import { onMount, tick } from 'svelte';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import Icono from '#lib/components/Icono.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { precio as formato } from '#lib/precio.ts';
	import { buscar } from '#lib/producto.ts';
	import { numeroDeReferencia } from '#lib/referencia.ts';
	import { POR_PAGINA } from '#lib/tienda.ts';
	import BorrarBusqueda from './BorrarBusqueda.svelte';

	type Props = {
		prendas: P[];
		titulo: string;
		varias?: boolean;
		elegidas?: number[];
		/** Lo ya escrito: Nueva venta abre la ventana con la tecla que se tocó */
		q?: string;
		/** Una línea más bajo la referencia, como "quedan M 2" */
		detalle?: (p: P) => string;
		onelegir?: (p: P) => void;
		oncerrar: () => void;
	};
	let {
		prendas,
		titulo,
		varias = false,
		elegidas = $bindable([]),
		q = $bindable(''),
		detalle,
		onelegir,
		oncerrar
	}: Props = $props();

	const id = $props.id();
	let dialogo = $state<HTMLDialogElement>();
	let lista = $state<HTMLElement>();
	let filtro = $state<'todas' | 'mujer' | 'hombre' | 'elegidas'>('todas');
	let ver = $state(POR_PAGINA);
	let activa = $state(0);
	// Con el filtro Elegidas, las que había al tocarlo: desmarcar una no la saca de la lista bajo el dedo
	let fijas = $state<number[]>([]);

	const conLados = $derived(prendas.some((p) => p.lado));
	const FILTROS = $derived([
		{ valor: 'todas', nombre: 'Todas' },
		...(conLados
			? [
					{ valor: 'mujer', nombre: 'Mujer' },
					{ valor: 'hombre', nombre: 'Hombre' }
				]
			: []),
		...(varias ? [{ valor: 'elegidas', nombre: `Elegidas · ${elegidas.length}` }] : [])
	] as const);

	// Primero la del número exacto (la etiqueta); después en el orden que vienen
	const encontradas = $derived.by(() => {
		const n = numeroDeReferencia(q);
		return buscar(
			prendas.filter((p) =>
				filtro === 'todas' ? true : filtro === 'elegidas' ? fijas.includes(p.id) : p.lado === filtro
			),
			q
		).toSorted((a, b) => Number(b.numero === n) - Number(a.numero === n));
	});
	const vistas = $derived(encontradas.slice(0, ver));

	onMount(() => dialogo?.showModal());

	// Otra búsqueda u otro filtro: vuelve a la primera fila y a la primera tanda
	function reiniciar() {
		if (filtro === 'elegidas') fijas = [...elegidas];
		activa = 0;
		ver = POR_PAGINA;
		lista?.scrollTo({ top: 0 });
	}

	function tocar(p: P) {
		if (!varias) return onelegir?.(p);
		elegidas = elegidas.includes(p.id) ? elegidas.filter((x) => x !== p.id) : [...elegidas, p.id];
	}

	async function mover(paso: number) {
		if (!vistas.length) return;
		activa = Math.min(Math.max(activa + paso, 0), vistas.length - 1);
		// Al llegar al final de la tanda, trae la siguiente
		if (activa === vistas.length - 1 && vistas.length < encontradas.length) ver += POR_PAGINA;
		await tick();
		document.getElementById(`${id}-${vistas[activa]?.id}`)?.scrollIntoView({ block: 'nearest' });
	}

	function teclas(e: KeyboardEvent) {
		if (e.key === 'ArrowDown') mover(1);
		else if (e.key === 'ArrowUp') mover(-1);
		// Enter nunca envía el formulario de la página (en Promos la ventana está dentro), ni sin resultados
		else if (e.key === 'Enter') {
			if (vistas[activa]) tocar(vistas[activa]);
		}
		// En un campo de búsqueda, Escape solo borraría lo escrito: aquí cierra la ventana de una vez
		else if (e.key === 'Escape') dialogo?.close();
		else return;
		e.preventDefault();
	}

	const foto = (p: P) => (p.mini && PUBLIC_IMG_URL ? `${PUBLIC_IMG_URL}/${p.mini}` : null);
	const cuantas = (n: number) => (n === 1 ? '1 prenda' : `${n} prendas`);
</script>

<dialog
	bind:this={dialogo}
	aria-labelledby="{id}-titulo"
	onclose={oncerrar}
	onclick={(e) => e.target === dialogo && dialogo?.close()}
>
	<header class="cabeza">
		<h2 id="{id}-titulo" class="fuerte">{titulo}</h2>
		<button type="button" class="icono" aria-label="Cerrar" onclick={() => dialogo?.close()}>
			<Icono nombre="cerrar" />
		</button>
	</header>

	<div class="arriba">
		<div class="busca">
			<Icono nombre="buscar" tamano={18} />
			<label for="{id}-q" class="solo-lectores">Buscar por número, referencia o nombre</label>
			<!-- svelte-ignore a11y_autofocus -->
			<input
				id="{id}-q"
				type="search"
				role="combobox"
				aria-expanded="true"
				aria-controls="{id}-lista"
				aria-activedescendant={vistas[activa] ? `${id}-${vistas[activa].id}` : undefined}
				autocomplete="off"
				autofocus
				placeholder="Ej.: 130, MV-130 o vestido rojo"
				bind:value={q}
				oninput={reiniciar}
				onkeydown={teclas}
			/>
			<BorrarBusqueda />
		</div>
		{#if FILTROS.length > 1}
			<div class="chips" role="radiogroup" aria-label="Cuáles prendas se ven">
				{#each FILTROS as f (f.valor)}
					<label class="chip">
						<input
							type="radio"
							name="{id}-filtro"
							value={f.valor}
							bind:group={filtro}
							onchange={reiniciar}
						/>{f.nombre}
					</label>
				{/each}
			</div>
		{/if}
		<p class="cuantas small muted" role="status">
			{q.trim() ? `${cuantas(encontradas.length)} con "${q.trim()}"` : cuantas(encontradas.length)}
		</p>
	</div>

	<div class="lista" bind:this={lista}>
		{#if vistas.length}
			<!-- Las teclas van en el buscador (combobox); el mouse y el dedo tocan la fila -->
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<ul id="{id}-lista" role="listbox" aria-label={titulo} aria-multiselectable={varias}>
				{#each vistas as p, i (p.id)}
					{@const marcada = varias && elegidas.includes(p.id)}
					<li
						id="{id}-{p.id}"
						role="option"
						aria-selected={varias ? marcada : i === activa}
						class:activa={i === activa}
						class:marcada
						onclick={() => tocar(p)}
						onpointermove={() => (activa = i)}
					>
						{#if varias}
							<span class="caja" aria-hidden="true">
								{#if marcada}<Icono nombre="check" tamano={16} />{/if}
							</span>
						{/if}
						{#if foto(p)}
							<img class="mini" src={foto(p)} alt="" loading="lazy" />
						{:else}
							<span class="mini sin-foto" aria-hidden="true">O</span>
						{/if}
						<span class="texto">
							<span class="nombre">{p.nombre}</span>
							<span class="meta num">
								{p.referencia} · {p.precio === null ? 'sin precio' : formato(p.precio)}{detalle?.(p)
									? ` · ${detalle(p)}`
									: ''}
							</span>
						</span>
						{#if !varias}<Icono nombre="derecha" tamano={18} />{/if}
					</li>
				{/each}
			</ul>
			<VerMas
				mostradas={vistas.length}
				total={encontradas.length}
				alVer={() => (ver += POR_PAGINA)}
			/>
		{:else}
			<p class="vacio small">
				{q.trim()
					? `No hay prendas con "${q.trim()}".`
					: filtro === 'elegidas'
						? 'Todavía no ha elegido ninguna.'
						: 'No hay prendas.'}
			</p>
		{/if}
	</div>

	{#if varias}
		<footer class="abajo">
			<button type="button" class="btn" onclick={() => dialogo?.close()}>
				Listo{elegidas.length
					? ` · ${elegidas.length === 1 ? '1 elegida' : `${elegidas.length} elegidas`}`
					: ''}
			</button>
		</footer>
	{/if}
</dialog>

<style>
	dialog {
		inset: 0;
		width: 100%;
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--surface);
		color: var(--ink);
		flex-direction: column;
	}
	dialog[open] {
		display: flex;
	}
	dialog::backdrop {
		background: var(--scrim);
	}
	.cabeza {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		height: 52px;
		padding: 0 4px 0 16px;
		border-bottom: 1px solid var(--line);
	}
	.cabeza h2 {
		font-size: 16px;
		line-height: 20px;
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		color: var(--ink);
	}
	.arriba {
		display: grid;
		gap: 10px;
		padding: 12px 16px 8px;
		border-bottom: 1px solid var(--line);
	}
	.busca {
		display: flex;
		align-items: center;
		gap: 10px;
		height: 48px;
		padding: 0 12px;
		border: 1px solid var(--muted);
		border-radius: 2px;
		color: var(--muted);
	}
	.busca:focus-within {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.busca input {
		flex: 1;
		min-width: 0;
		height: 100%;
		border: 0;
		outline: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		font-size: 16px;
	}
	.chips {
		display: flex;
		gap: 6px;
		overflow-x: auto;
	}
	.chip {
		display: inline-flex;
		flex: none;
		align-items: center;
		height: 40px;
		padding: 0 12px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font-size: 14px;
		cursor: pointer;
	}
	.chip:hover {
		background: color-mix(in srgb, var(--ink) 8%, var(--surface));
	}
	.chip:has(:checked) {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}
	.chip:has(:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.chip input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.cuantas {
		margin: 0;
	}
	.lista {
		flex: 1;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding-bottom: 16px;
	}
	ul {
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 64px;
		padding: 8px 16px;
		border-bottom: 1px solid var(--line);
		cursor: pointer;
		color: var(--ink);
	}
	/* La fila bajo el mouse o elegida con las flechas: fondo suave (sin raya al costado) */
	li.activa {
		background: color-mix(in srgb, var(--ink) 8%, var(--surface));
	}
	li.activa :global(svg) {
		color: var(--ink);
	}
	li.marcada .nombre {
		font-weight: 600;
	}
	.caja {
		flex: none;
		display: grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border: 1.5px solid var(--muted);
		border-radius: 2px;
	}
	li.marcada .caja {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--on-accent);
	}
	.mini {
		flex: none;
		width: 38px;
		height: 48px;
		border-radius: 2px;
		object-fit: cover;
		background: var(--soft);
	}
	.sin-foto {
		display: grid;
		place-items: center;
		font:
			italic 500 20px/1 'Cormorant Garamond',
			serif;
	}
	.texto {
		flex: 1;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
		font-size: 14px;
		line-height: 19px;
	}
	.nombre {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.meta {
		color: var(--muted);
		font-size: 12px;
		line-height: 16px;
	}
	.vacio {
		padding: 24px 16px;
	}
	.abajo {
		padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
		border-top: 1px solid var(--line);
	}
	@media (min-width: 640px) {
		dialog {
			inset: 0;
			margin: auto;
			width: min(600px, calc(100% - 48px));
			height: min(760px, calc(100dvh - 64px));
			border-radius: 2px;
		}
	}
</style>
