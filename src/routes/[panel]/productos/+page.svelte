<!-- A2 · Productos (RA-03, RA-05, RA-06). Todo funciona también sin JavaScript:
     búsqueda y filtro van en la URL, el switch es un formulario y borrar abre una confirmación.
     Con ?marcar=1 (RA-14) cada fila es una casilla del formulario GET de etiquetas. Se ve de a 24 con
     "Ver más" (?ver=, #112); en modo etiquetas, lo marcado viaja en la URL (n=…) y no se pierde.
     Desde 1024 px (EP2) la misma lista se ve como tabla, y en modo etiquetas la barra va arriba con
     "Agregar a catálogo" y "Ocultar" para las marcadas. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto, refreshAll } from '$app/navigation';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import BarraInferior from '#lib/components/BarraInferior.svelte';
	import EstadoVacio from '#lib/components/EstadoVacio.svelte';
	import BorrarBusqueda from '../BorrarBusqueda.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { fechaCorta, vencido } from '#lib/estado.ts';
	import { precio } from '#lib/precio.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const lista = $derived(`${panel}/productos`);
	const marcar = $derived(page.url.searchParams.get('marcar') === '1');
	const ver = $derived(page.url.searchParams.get('ver'));
	// La lista tal como está ahora (para volver a ella después de cada acción)
	const aqui = $derived(
		`${lista}?${new URLSearchParams({ q: data.q, filtro: data.filtro, ...(ver ? { ver } : {}) })}`
	);
	const enlaceFiltro = (filtro: string) =>
		`${lista}?${new URLSearchParams(data.q ? { q: data.q, filtro } : { filtro }).toString()}${marcar ? '&marcar=1' : ''}`;

	// Modo etiquetas: las marcadas que no están en la lista de ahora (otra búsqueda o filtro) van ocultas.
	// Después de Ocultar o Agregar a catálogo vuelven en form (la acción no las pone en la URL).
	const marcadas = $derived(form?.marcadas ?? data.marcadas);
	const enLista = $derived(new Set(data.productos.map((p) => p.numero)));
	const marcadasFuera = $derived(marcadas.filter((n) => !enLista.has(n)));
	// "3 seleccionadas" (desde 1024 px); con JavaScript se cuenta al marcar
	let cuenta = $derived(marcadas.length);
	const contar = () => {
		if (etiquetas) cuenta = new FormData(etiquetas).getAll('n').length;
	};
	let etiquetas = $state<HTMLFormElement>();
	// Con JavaScript, buscar y filtrar también llevan lo marcado
	const conMarcas = (url: string) =>
		etiquetas
			? url +
				new FormData(etiquetas)
					.getAll('n')
					.map((n) => `&n=${n}`)
					.join('')
			: url;

	const LADOS = { mujer: 'Mujer', hombre: 'Hombre' } as const;
	const NOMBRES = {
		todos: 'Todos',
		mujer: 'Mujer',
		hombre: 'Hombre',
		apartadas: 'Apartadas',
		ocultos: 'Ocultos'
	} as const;

	const aviso = $derived.by(() => {
		if (form?.error) return form.error;
		if (form?.aviso) return form.aviso;
		const ref = page.url.searchParams.get('ref');
		switch (page.url.searchParams.get('aviso')) {
			case 'duplicado':
				return `Se duplicó como ${ref}. Quedó oculta hasta que le agregue fotos.`;
			case 'creado':
				return `Se creó ${ref}.`;
			case 'guardado':
				return `Se guardaron los cambios de ${ref}.`;
			case 'eliminado':
				return `Se eliminó ${ref}.`;
			default:
				return '';
		}
	});

	// Búsqueda mientras se escribe. goto con reset: false deja el foco en el campo
	// (el atributo data-sveltekit-keepfocus no lo conserva al enviar el formulario)
	let espera: ReturnType<typeof setTimeout>;
	function buscar(form: HTMLFormElement) {
		clearTimeout(espera);
		const datos = new URLSearchParams(new FormData(form) as unknown as Record<string, string>);
		if (!datos.get('q')) datos.delete('q');
		return goto(conMarcas(`${lista}?${datos}`), { replace: true, reset: false });
	}

	// Existencias (#19): un toque guarda y se anuncia; el foco queda en el botón
	let anuncio = $state('');
	const recargar = () => {
		return async ({
			result,
			update
		}: {
			result: { type: string; data?: Record<string, unknown> };
			update: (o?: object) => Promise<void>;
		}) => {
			if (result.type === 'success') {
				anuncio = String(result.data?.aviso ?? '');
				await refreshAll();
			} else await update({ reset: false, navigate: false });
		};
	};
	/** "S 2 · M — · L 0" o "Agotada en M, L" */
	function resumen(tallas: Record<string, number | null>) {
		const entradas = Object.entries(tallas);
		if (data.modo === 'cantidades') {
			return entradas.map(([t, n]) => `${t} ${n ?? '—'}`).join(' · ');
		}
		const agotadas = entradas.filter(([, n]) => n === 0).map(([t]) => t);
		if (!agotadas.length) return 'Todas las tallas disponibles';
		return agotadas.length === entradas.length ? 'Agotada' : `Agotada en ${agotadas.join(', ')}`;
	}

	// El switch cambia al instante; si el servidor falla, vuelve a como estaba
	let cambiando = $state<Record<number, boolean>>({});

	let dialogo = $state<HTMLDialogElement>();
	$effect(() => {
		if (!dialogo || !data.borrar) return;
		// Sin JavaScript se ve abierto (atributo open); con JavaScript pasa a modal
		// removeAttribute en vez de close(): close() dispararía onclose y lo cerraría del todo
		dialogo.removeAttribute('open');
		dialogo.showModal();
	});
	// El filtro elegido se ve aunque los chips no quepan (a 320 px Ocultos queda fuera)
	let chips = $state<HTMLElement>();
	$effect(() => {
		void data.filtro;
		chips?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});

	const cerrarDialogo = () => goto(aqui, { replace: true, reset: false });
</script>

<svelte:head>
	<title>Productos · Panel</title>
</svelte:head>

<main class="lado-base" class:marcar>
	<header class="cabeza">
		<h1 class="t1">Productos</h1>
		{#if !marcar && data.cuentas.todos}
			<a class="lnk etiquetas" href="{aqui}&marcar=1">Etiquetas</a>
		{/if}
		<a class="icono" href="/" target="_blank" rel="noopener" aria-label="Ver la tienda">
			<Icono nombre="tienda" />
		</a>
	</header>

	<form
		class="busca"
		role="search"
		onsubmit={(e) => {
			e.preventDefault();
			buscar(e.currentTarget);
		}}
	>
		<Icono nombre="buscar" tamano={18} />
		<label class="solo-lectores" for="q">Buscar por nombre o número</label>
		<input
			id="q"
			name="q"
			type="search"
			value={data.q}
			placeholder="Ej.: vestido rojo o MV-130"
			autocomplete="off"
			oninput={(e) => {
				const form = e.currentTarget.form!;
				clearTimeout(espera);
				espera = setTimeout(() => buscar(form), 250);
			}}
		/>
		<BorrarBusqueda />
		{#if data.filtro !== 'todos'}<input type="hidden" name="filtro" value={data.filtro} />{/if}
		{#if marcar}<input type="hidden" name="marcar" value="1" />{/if}
	</form>

	<nav class="chips" aria-label="Filtrar" bind:this={chips}>
		{#each Object.entries(NOMBRES) as [filtro, nombre] (filtro)}
			<a
				class="chip"
				href={enlaceFiltro(filtro)}
				aria-current={data.filtro === filtro ? 'page' : undefined}
				data-sveltekit-replacestate
				data-sveltekit-reset="false"
				onclick={(e) => {
					if (!etiquetas) return;
					e.preventDefault();
					goto(conMarcas(enlaceFiltro(filtro)), { replace: true, reset: false });
				}}
			>
				{nombre} · <span class="num">{data.cuentas[filtro as keyof typeof NOMBRES]}</span>
			</a>
		{/each}
	</nav>

	<p class="aviso small" role="status">{anuncio || aviso}</p>
	{#if marcar}
		<p class="ayuda small muted">Marque las prendas y toque "Imprimir etiquetas".</p>
	{/if}

	{#if data.vencidos.length}
		<!-- RA-13: un apartado vencido no se libera solo; la dueña lo pasa a Disponible o le da más días -->
		<div class="vencidos small">
			<p>
				<span class="fuerte">
					{data.vencidos.length === 1
						? 'Venció 1 apartado'
						: `Vencieron ${data.vencidos.length} apartados`}:
				</span>
				{#each data.vencidos as p, i (p.numero)}{i ? ', ' : ''}<a
						class="lnk"
						href="{lista}/{p.numero}"
					>
						{p.nombre} ({p.referencia})
					</a>{/each}.
			</p>
			<p class="muted">Siguen apartadas en la tienda hasta que las cambie.</p>
		</div>
	{/if}

	{#if data.cuentas.todos === 0}
		<EstadoVacio
			icono="percha"
			titulo="Todavía no hay prendas"
			texto="Empiece con la primera: una foto, el nombre y el precio."
		>
			<a class="btn" href="{lista}/nuevo">Agregar la primera prenda</a>
		</EstadoVacio>
	{:else if data.productos.length === 0}
		<p class="vacio small">
			{#if data.q}
				No hay prendas con "{data.q}".
				<a class="lnk" href="{lista}?filtro={data.filtro}{marcar ? '&marcar=1' : ''}">
					Borrar la búsqueda
				</a>
			{:else}
				No hay prendas en este filtro.
				<a class="lnk" href="{lista}{marcar ? '?marcar=1' : ''}">Ver todas</a>
			{/if}
		</p>
	{:else}
		<!-- Desde 1024 px, tabla (EP2). Sigue siendo una lista: cada fila es un enlace (o una casilla) que abarca
		     varias columnas, y eso no cabe en una tabla ARIA. Los encabezados son solo para la vista; el lector de
		     pantalla lee cada fila completa, como en el celular. -->
		<div class="tabla">
			<div
				class="encabezados"
				class:marcar
				class:cantidades={data.modo === 'cantidades'}
				aria-hidden="true"
			>
				<span class="h-ref">Ref.</span>
				<span class="h-nombre">Nombre</span>
				<span class="h-cats">Catálogos</span>
				<span class="h-precio">Precio</span>
				{#if data.modo === 'cantidades'}<span class="h-exist">Existencias</span>{/if}
				<span class="h-estado">Estado</span>
				<span class="h-visible">Visible</span>
			</div>
			<ul
				class="lista"
				class:marcar
				class:cantidades={data.modo === 'cantidades'}
				onchange={marcar ? contar : undefined}
			>
				{#each data.productos as p (p.numero)}
					{@const visible = cambiando[p.numero] ?? p.visible}
					<li class="fila" class:oculto={!visible}>
						<svelte:element
							this={marcar ? 'label' : 'a'}
							class="datos"
							href={marcar ? undefined : `${lista}/${p.numero}`}
						>
							{#if marcar}
								<input
									class="marca"
									type="checkbox"
									name="n"
									value={p.numero}
									form="etiquetas"
									checked={marcadas.includes(p.numero)}
								/>
							{/if}
							{#if p.mini && PUBLIC_IMG_URL}
								<img src="{PUBLIC_IMG_URL}/{p.mini}" alt="" width="52" height="65" loading="lazy" />
							{:else}
								<span class="sin-foto" aria-hidden="true">O</span>
							{/if}
							<span class="texto">
								<span class="t3 nombre">{p.nombre}</span>
								<span class="meta num ref-precio">
									{p.referencia} · {p.precio == null ? 'Sin precio' : precio(p.precio)}
								</span>
								{#if !visible || p.catalogos.length || p.estado !== 'disponible'}
									<!-- Las etiquetas van pegadas: sin los separadores para lectores, el nombre del enlace se
									     leía "Por encargoPor encargo" (estado y un catálogo con ese nombre, #154) -->
									<span class="meta">
										{#if !visible}<span class="tag oculta">
												Oculto<span class="solo-lectores">,</span>
											</span>{/if}{#if p.estado === 'apartado'}<span
												class="tag estado"
												class:vencida={vencido(p.apartadoHasta)}
											>
												{!p.apartadoHasta
													? 'Apartada'
													: vencido(p.apartadoHasta)
														? `Apartada · venció ${fechaCorta(p.apartadoHasta)}`
														: `Apartada hasta ${fechaCorta(p.apartadoHasta)}`}<span
													class="solo-lectores"
												>
													,
												</span>
											</span>{:else if p.estado === 'encargo'}<span class="tag estado">
												Por encargo<span class="solo-lectores">,</span>
											</span>{/if}<span class="cats">
											{#if p.catalogos.length}<span class="solo-lectores">
													{p.catalogos.length === 1 ? 'Catálogo:' : 'Catálogos:'}
												</span>{/if}{p.catalogos.join(', ')}
										</span>
									</span>
								{/if}
								<!-- Solo en la tabla (desde 1024 px); ahí "ref-precio" no se ve, así se lee una vez -->
								<span class="ref num">{p.referencia}</span>
								<span class="precio num">{p.precio == null ? 'Sin precio' : precio(p.precio)}</span>
								{#if p.estado === 'disponible'}<span class="disponible">Disponible</span>{/if}
								{#if marcar && data.modo === 'cantidades' && Object.keys(p.tallas).length}
									<span class="exist-texto">{resumen(p.tallas)}</span>
								{/if}
							</span>
						</svelte:element>

						{#if !marcar}
							<form
								method="POST"
								action="{aqui}&/visible"
								use:enhance={() => {
									cambiando[p.numero] = !visible;
									// Si sale bien solo se recargan los datos: update() movería el foco al inicio
									return async ({ result, update }) => {
										if (result.type === 'success') await refreshAll();
										else await update({ reset: false, navigate: false });
										delete cambiando[p.numero];
									};
								}}
							>
								<input type="hidden" name="numero" value={p.numero} />
								<input type="hidden" name="visible" value={visible ? '0' : '1'} />
								<button
									class="switch"
									role="switch"
									aria-checked={visible}
									aria-label="Visible en la tienda: {p.nombre}"
								>
									<span class="pastilla"></span>
								</button>
							</form>

							<details class="mas">
								<summary aria-label="Más opciones para {p.nombre}">
									<Icono nombre="abajo" tamano={18} />
								</summary>
								<div class="menu">
									<form method="POST" action="{aqui}&/duplicar">
										<input type="hidden" name="numero" value={p.numero} />
										<button>Duplicar</button>
									</form>
									<a
										class="peligro"
										href="{aqui}&borrar={p.numero}"
										data-sveltekit-reset="false"
										data-sveltekit-replacestate
									>
										Eliminar…
									</a>
								</div>
							</details>

							{#if data.modo !== 'apagado' && Object.keys(p.tallas).length}
								<details class="existencias" open={form?.numero === p.numero}>
									<summary>
										<span class="small">{resumen(p.tallas)}</span>
										<Icono nombre="abajo" tamano={16} />
										<span class="solo-lectores">: existencias de {p.nombre}</span>
									</summary>
									<ul>
										{#each Object.entries(p.tallas) as [t, n] (t)}
											<li>
												<span class="talla" class:agotada={n === 0}>{t}</span>
												{#if data.modo === 'cantidades'}
													<form method="POST" action="{aqui}&/existencia" use:enhance={recargar}>
														<input type="hidden" name="numero" value={p.numero} />
														<input type="hidden" name="talla" value={t} />
														<button
															class="paso"
															name="paso"
															value="-1"
															disabled={!n}
															aria-label="Una menos en talla {t}"
														>
															<Icono nombre="menos" tamano={16} />
														</button>
														<span class="num cuenta">{n ?? '—'}</span>
														<button
															class="paso"
															name="paso"
															value="1"
															aria-label="Una más en talla {t}"
														>
															<Icono nombre="mas" tamano={16} />
														</button>
													</form>
												{:else}
													<form method="POST" action="{aqui}&/existencia" use:enhance={recargar}>
														<input type="hidden" name="numero" value={p.numero} />
														<input type="hidden" name="talla" value={t} />
														<input type="hidden" name="agotada" value={n === 0 ? '0' : '1'} />
														<button
															class="switch"
															role="switch"
															aria-checked={n !== 0}
															aria-label="Talla {t} disponible"
														>
															<span class="pastilla"></span>
														</button>
													</form>
												{/if}
											</li>
										{/each}
									</ul>
								</details>
							{/if}
						{/if}
					</li>
				{/each}
			</ul>
			<VerMas
				mostradas={data.productos.length}
				total={data.total}
				enlace={(n) =>
					`${lista}?${new URLSearchParams({ q: data.q, filtro: data.filtro, ver: String(n) })}`}
				form={marcar ? 'etiquetas' : undefined}
				accion={lista}
			/>
		</div>
	{/if}

	<!-- El panel vacío tiene un solo paso (A7) -->
	{#if marcar}
		<form id="etiquetas" method="GET" action="{lista}/etiquetas" bind:this={etiquetas}>
			{#each marcadasFuera as n (n)}<input type="hidden" name="n" value={n} />{/each}
			<!-- Para "Ver más", que manda este formulario a la lista -->
			{#if data.q}<input type="hidden" name="q" value={data.q} />{/if}
			<input type="hidden" name="filtro" value={data.filtro} />
			<input type="hidden" name="marcar" value="1" />
			<BarraInferior panel>
				<!-- Desde 1024 px: cuántas, y Agregar a catálogo y Ocultar (EP2), por POST a la lista -->
				<span class="lote seleccionadas" aria-live="polite">
					{cuenta}
					{cuenta === 1 ? 'seleccionada' : 'seleccionadas'}
				</span>
				<a class="btn sec cancelar" href={aqui}>Cancelar</a>
				<button class="btn">Imprimir etiquetas</button>
				<label class="lote">
					<span class="solo-lectores">Catálogo</span>
					<!-- La opción vacía va deshabilitada: sin elegir, no viaja en la URL de imprimir -->
					<select class="entrada" name="catalogo">
						<option value="" disabled selected>Elija un catálogo</option>
						{#each Object.entries(LADOS) as [lado, nombre] (lado)}
							<optgroup label={nombre}>
								{#each data.catalogos.filter((c) => c.lado === lado) as c (c.id)}
									<option value={c.id}>{c.nombre}</option>
								{/each}
							</optgroup>
						{/each}
					</select>
				</label>
				<button class="btn sec lote" formmethod="POST" formaction="{aqui}&marcar=1&/agregar">
					Agregar a catálogo
				</button>
				<button class="btn sec lote" formmethod="POST" formaction="{aqui}&marcar=1&/ocultar">
					Ocultar
				</button>
			</BarraInferior>
		</form>
	{:else if data.cuentas.todos}
		<a
			class="fab"
			href="{lista}/nuevo{data.filtro === 'mujer' || data.filtro === 'hombre'
				? `?lado=${data.filtro}`
				: ''}"
		>
			<Icono nombre="mas" tamano={18} />Producto
		</a>
	{/if}

	{#if data.borrar}
		{@const b = data.borrar}
		<dialog
			bind:this={dialogo}
			open
			aria-labelledby="borrar-titulo"
			aria-describedby="borrar-texto"
			onclose={cerrarDialogo}
		>
			<h2 id="borrar-titulo" class="t3">¿Eliminar "{b.nombre}"?</h2>
			<p id="borrar-texto" class="small muted">
				{b.referencia}{b.catalogos
					? ` se quita de ${b.catalogos} ${b.catalogos === 1 ? 'catálogo' : 'catálogos'}`
					: ''}{b.fotos
					? `${b.catalogos ? ' y' : ''} se borran sus ${b.fotos} ${b.fotos === 1 ? 'foto' : 'fotos'}`
					: ''}{b.catalogos || b.fotos ? '. ' : ': '}No se puede deshacer. Si solo quiere
				esconderla, apague "Visible".
			</p>
			<form method="POST" action="{aqui}&/borrar">
				<input type="hidden" name="numero" value={b.numero} />
				<button class="btn eliminar">Eliminar</button>
			</form>
			<!-- Empieza en Cancelar: lo seguro -->
			<!-- svelte-ignore a11y_autofocus -->
			<a
				autofocus
				class="btn sec"
				href={aqui}
				data-sveltekit-replacestate
				data-sveltekit-reset="false"
			>
				Cancelar
			</a>
		</dialog>
	{/if}
</main>

<style>
	main {
		/* barra de secciones (61 px) + botón flotante */
		padding-bottom: calc(140px + env(safe-area-inset-bottom));
	}
	.cabeza {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 16px 8px 0 16px;
	}
	.cabeza h1 {
		flex: 1;
	}
	.etiquetas {
		margin-right: 8px;
	}
	.ayuda {
		margin: 12px 16px 0;
	}
	.cancelar {
		flex: none;
		width: auto;
	}
	.marca {
		flex: none;
		width: 22px;
		height: 22px;
		accent-color: var(--accent);
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.busca {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 8px 16px 0;
		padding: 0 14px;
		border: 1px solid var(--muted);
		border-radius: 2px;
		background: var(--surface);
		color: var(--muted);
	}
	.busca:focus-within {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.busca input {
		flex: 1;
		min-width: 0;
		height: 46px;
		border: 0;
		outline: 0;
		background: transparent;
		color: var(--ink);
		font-size: 16px;
	}
	.chips {
		display: flex;
		gap: 8px;
		margin-top: 12px;
		padding: 0 16px;
		overflow-x: auto;
		scrollbar-width: none;
		scroll-padding-inline: 16px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		flex: none;
		height: 44px;
		padding: 0 14px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font-size: 13px;
		white-space: nowrap;
	}
	.chip[aria-current='page'] {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}
	.lista {
		list-style: none;
		margin-top: 12px;
		border-top: 1px solid var(--line);
	}
	/* Desde 768 px, en dos columnas (D-061) */
	@media (min-width: 768px) {
		.lista {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.fila:nth-child(odd) {
			border-right: 1px solid var(--line);
		}
	}
	.fila {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
		padding: 0 8px 0 16px;
		border-bottom: 1px solid var(--line);
	}
	/* Debajo de la fila, alineado con el texto (foto de 52 + 12 de separación) */
	.existencias {
		flex-basis: 100%;
		margin: -8px 0 8px 64px;
	}
	.existencias summary {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		color: var(--muted);
		list-style: none;
		cursor: pointer;
	}
	.existencias summary::-webkit-details-marker {
		display: none;
	}
	.existencias[open] summary :global(svg) {
		transform: rotate(180deg);
	}
	.existencias ul {
		list-style: none;
	}
	.existencias li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 48px;
		padding-right: 8px;
		border-top: 1px solid var(--line);
	}
	.existencias form {
		display: flex;
		align-items: center;
	}
	.talla.agotada {
		color: var(--estado-agotado);
		text-decoration: line-through;
	}
	.paso {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.paso:disabled {
		color: var(--muted);
		opacity: 0.5;
	}
	.cuenta {
		min-width: 40px;
		text-align: center;
	}
	.datos {
		display: flex;
		align-items: center;
		gap: 12px;
		flex: 1;
		min-width: 0;
		padding: 12px 0;
	}
	.datos img,
	.sin-foto {
		flex: none;
		width: 52px;
		height: 65px;
		border-radius: 2px;
		object-fit: cover;
		background: var(--soft);
	}
	.sin-foto {
		display: grid;
		place-items: center;
		color: var(--muted);
		font:
			italic 500 24px/1 'Cormorant Garamond',
			serif;
	}
	.oculto img {
		opacity: 0.4;
	}
	.texto {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
	}
	.nombre,
	.meta {
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.meta {
		color: var(--muted);
		font-size: 12px;
		line-height: 16px;
	}
	/* Debajo de 360 px (#154) el nombre usa hasta dos renglones y el catálogo baja en vez de cortarse;
	   desde 360 se ve igual que antes */
	@media (max-width: 359px) {
		.nombre {
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 2;
			line-clamp: 2;
			white-space: normal;
		}
		.meta {
			white-space: normal;
		}
	}
	.tag.vencida {
		box-shadow: inset 0 0 0 1px var(--estado-agotado);
	}
	.vencidos {
		display: grid;
		gap: 4px;
		margin: 12px 16px 0;
		padding: 12px 14px;
		border-left: 3px solid var(--estado-agotado);
		background: var(--surface);
	}
	.peligro {
		color: var(--estado-agotado);
		border-top: 1px solid var(--line);
	}
	.vacio {
		padding: 16px;
	}
	dialog {
		inset: auto 0 0;
		width: 100%;
		max-width: 480px;
		margin: 0 auto;
		padding: 20px 16px calc(20px + env(safe-area-inset-bottom));
		border: 0;
		border-radius: 2px 2px 0 0;
		background: var(--surface);
		color: var(--ink);
		display: grid;
		gap: 8px;
	}
	dialog:not([open]) {
		display: none;
	}
	dialog:not(:modal) {
		position: fixed;
		z-index: 10;
		box-shadow: 0 0 0 100vmax var(--scrim);
	}
	dialog::backdrop {
		background: var(--scrim);
	}
	dialog p {
		margin-bottom: 8px;
	}
	.eliminar {
		background: var(--estado-agotado);
		color: var(--base-surface);
	}
	/* Lo que solo se ve en computadora: encabezados y celdas de la tabla, y las acciones de la barra */
	.encabezados,
	.ref,
	.precio,
	.disponible,
	.exist-texto,
	.lote {
		display: none;
	}
	/* EP2: desde 1024 px la lista es una tabla (D-063). Cada fila es una subgrilla de la lista, y el enlace o
	   la casilla de la fila otra: así cada dato cae en su columna sin cambiar el orden del HTML. */
	@media (min-width: 1024px) {
		.encabezados,
		.lista {
			display: grid;
			grid-template-columns:
				var(--marca,) [foto] 40px [ref] 56px [nombre] minmax(0, 3fr) [cats] minmax(0, 2fr)
				[precio] 76px var(--exist,) [estado] minmax(88px, 1fr)
				var(--fin, [visible] 52px [menu] 44px) [fin];
			column-gap: 12px;
			padding: 0 8px 0 16px;
		}
		/* En modo etiquetas: la casilla al principio y, en vez del interruptor, "Oculto" */
		.marcar {
			--marca: [marca] 22px;
			--fin: [visible] 76px;
		}
		.cantidades {
			--exist: [exist] 112px;
		}
		.encabezados {
			margin-top: 16px;
			color: var(--muted);
			font:
				500 11px/14px 'DM Sans',
				sans-serif;
			letter-spacing: 0.12em;
			text-transform: uppercase;
		}
		.encabezados span {
			grid-row: 1;
			padding-bottom: 10px;
		}
		.h-ref {
			grid-column: ref;
		}
		.h-nombre {
			grid-column: nombre;
		}
		.h-cats {
			grid-column: cats;
		}
		.h-precio {
			grid-column: precio;
			text-align: right;
		}
		.h-exist {
			grid-column: exist;
		}
		.h-estado {
			grid-column: estado;
		}
		.h-visible {
			grid-column: visible;
		}
		.lista {
			margin-top: 0;
		}
		.fila,
		.datos {
			display: grid;
			grid-template-columns: subgrid;
			align-items: center;
			gap: normal;
		}
		.fila {
			grid-column: 1 / -1;
			padding: 0;
		}
		.fila:nth-child(odd) {
			border-right: 0;
		}
		.fila > *,
		.datos > *,
		.texto > *,
		.meta > * {
			grid-row: 1;
			min-width: 0;
		}
		.datos {
			grid-column: foto / visible;
			padding: 8px 0;
		}
		.marcar .datos {
			grid-column: marca / fin;
		}
		.texto,
		.meta {
			display: contents;
		}
		.marca {
			grid-column: marca;
		}
		.datos img,
		.sin-foto {
			grid-column: foto;
			width: 40px;
			height: 50px;
		}
		.sin-foto {
			font-size: 20px;
		}
		/* A 1024 px, con todas las columnas, el nombre y los catálogos usan hasta dos renglones */
		.nombre,
		.cats {
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 2;
			line-clamp: 2;
			white-space: normal;
		}
		.nombre {
			grid-column: nombre;
		}
		.oculto .nombre {
			color: var(--muted);
		}
		.meta > * {
			overflow: hidden;
			text-overflow: ellipsis;
			font-size: 13px;
			line-height: 18px;
		}
		.ref-precio {
			display: none;
		}
		.ref,
		.precio {
			display: block;
			font-size: 13px;
			line-height: 18px;
			white-space: nowrap;
		}
		.ref {
			grid-column: ref;
			color: var(--muted);
		}
		.precio {
			grid-column: precio;
			font-weight: 600;
			text-align: right;
		}
		.cats {
			grid-column: cats;
		}
		.estado,
		.disponible {
			grid-column: estado;
			justify-self: start;
		}
		.meta > .estado {
			font-size: 11px;
			line-height: 14px;
			white-space: normal;
		}
		.disponible {
			display: block;
			color: var(--muted);
			font-size: 13px;
		}
		.oculta {
			display: none;
		}
		.marcar .oculta {
			display: block;
			grid-column: visible;
			justify-self: start;
		}
		.exist-texto {
			display: block;
			grid-column: exist;
			color: var(--muted);
			font-size: 13px;
			line-height: 18px;
		}
		.fila > form {
			grid-column: visible;
		}
		.fila > .mas {
			grid-column: menu;
		}
		/* "Agotada": debajo de la fila, como en el celular */
		.existencias {
			grid-column: nombre / fin;
			grid-row: 2;
			margin: -8px 0 8px;
		}
		/* Cantidades: en su columna, y las − / + se abren encima, como el menú de la fila */
		.cantidades .existencias {
			position: relative;
			grid-column: exist;
			grid-row: 1;
			margin: 0;
		}
		.cantidades .existencias ul {
			position: absolute;
			top: 44px;
			left: 0;
			z-index: 4;
			min-width: 220px;
			padding-left: 12px;
			border: 1px solid var(--line);
			border-radius: 2px;
			background: var(--surface);
			box-shadow: 0 12px 30px -12px var(--sombra);
		}
		.cantidades .existencias li:first-child {
			border-top: 0;
		}

		/* Modo etiquetas: la barra va arriba de la tabla. Solo cambia el orden en pantalla: con Tab se marca
		   primero y se actúa después, como en el celular, donde la barra está abajo. */
		main.marcar {
			display: flex;
			flex-direction: column;
		}
		main.marcar > form#etiquetas {
			order: 1;
		}
		main.marcar > .tabla,
		main.marcar > .vacio {
			order: 2;
		}
		/* BarraInferior con panel ya deja de ser fija desde 1024 px; aquí cabe con las acciones nuevas */
		#etiquetas :global(.barra) {
			flex-wrap: wrap;
			justify-content: flex-start;
			align-items: center;
			margin: 16px 16px 0;
			padding: 8px 8px 8px 16px;
			border: 1px solid var(--line);
			border-radius: 2px;
			background: var(--surface);
		}
		#etiquetas :global(.barra > *) {
			max-width: none;
		}
		#etiquetas .btn {
			flex: none;
			width: auto;
			min-height: 44px;
			font-size: 14px;
		}
		.lote {
			display: flex;
		}
		.seleccionadas {
			align-items: center;
			margin-right: auto;
			font-weight: 600;
		}
		.lote select {
			width: auto;
			max-width: 240px;
			min-height: 44px;
			font-size: 14px;
		}
	}
	/* Desde 1024 px "Ver la tienda" está en el menú lateral (D-062) */
	@media (min-width: 1024px) {
		.icono {
			display: none;
		}
	}
	/* D-086: con más ancho, foto y letra más grandes */
	@media (min-width: 1440px) {
		.encabezados,
		.lista {
			grid-template-columns:
				var(--marca,) [foto] 52px [ref] 72px [nombre] minmax(0, 3fr) [cats] minmax(0, 2fr)
				[precio] 96px var(--exist,) [estado] minmax(120px, 1fr)
				var(--fin, [visible] 64px [menu] 44px) [fin];
			column-gap: 20px;
		}
		.datos img,
		.sin-foto {
			width: 52px;
			height: 65px;
		}
		.ref,
		.precio,
		.disponible,
		.meta > * {
			font-size: 14px;
			line-height: 20px;
		}
	}
</style>
