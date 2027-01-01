<!-- A4 · Catálogos (RA-07). Por lado; "Todo" fijo arriba. Se ordena arrastrando el ⠿, con las
     flechas del teclado sobre el ⠿, o con Subir/Bajar del menú (este último funciona sin JavaScript). -->
<script lang="ts">
	import Toast from '#lib/components/Toast.svelte';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { PUBLIC_IMG_URL } from '$app/env/public';
	import { page } from '$app/state';
	import EstadoVacio from '#lib/components/EstadoVacio.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { arrastrar, moverEn } from '#lib/ordenar.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const aqui = $derived(`${panel}/catalogos?lado=${data.lado}`);

	// Copia local para reordenar al instante; se vuelve a tomar del servidor cuando cambia
	// svelte-ignore state_referenced_locally
	let lista = $state([...data.catalogos]);
	$effect.pre(() => {
		lista = [...data.catalogos];
	});
	const aviso = $derived.by(() => {
		const nombre = page.url.searchParams.get('nombre');
		const tipo = page.url.searchParams.get('aviso');
		return tipo === 'creado'
			? `Se creó "${nombre}".`
			: tipo === 'guardado'
				? `Se guardaron los cambios de "${nombre}".`
				: '';
	});
	let cambiando = $state<Record<number, boolean>>({});
	let anuncio = $state('');
	let ul = $state<HTMLElement>();
	let formOrden = $state<HTMLFormElement>();

	// tick: que los <input> del formulario ya tengan el orden nuevo antes de mandarlo
	const guardarOrden = async () => {
		await tick();
		formOrden?.requestSubmit();
	};

	function conTeclado(e: KeyboardEvent, i: number) {
		const antes = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
		const despues = e.key === 'ArrowDown' || e.key === 'ArrowRight';
		const j = antes ? i - 1 : despues ? i + 1 : -1;
		if (j < 0 || j >= lista.length) return;
		e.preventDefault();
		moverEn(lista, i, j);
		anuncio = `${lista[j].nombre}: lugar ${j + 1} de ${lista.length}`;
		guardarOrden();
	}

	// Si sale bien solo se recargan los datos: update() movería el foco al inicio
	const sinMoverFoco = () => {
		return async ({
			result,
			update
		}: {
			result: { type: string };
			update: (o?: object) => Promise<void>;
		}) => {
			if (result.type === 'success') await refreshAll();
			else await update({ reset: false });
		};
	};
</script>

<svelte:head>
	<title>Catálogos · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<h1 class="t1">Catálogos</h1>
		<a class="icono" href="/" target="_blank" rel="noopener" aria-label="Ver la tienda">
			<Icono nombre="tienda" />
		</a>
	</header>

	<nav class="seg" aria-label="Lado">
		{#each ['mujer', 'hombre'] as l (l)}
			<a
				href="{panel}/catalogos?lado={l}"
				aria-current={data.lado === l ? 'page' : undefined}
				data-sveltekit-replacestate
			>
				{l === 'mujer' ? 'Mujer' : 'Hombre'}
			</a>
		{/each}
	</nav>

	<Toast texto={form?.error ?? (anuncio || aviso)} error={!!form?.error} />

	<div class="fila todo">
		<span class="asa" aria-hidden="true"><Icono nombre="candado" tamano={18} /></span>
		<span class="texto">
			<span class="t3">Todo</span>
			<span class="meta">Automático · <span class="num">{data.todo}</span> prendas visibles</span>
		</span>
	</div>

	{#if lista.length === 0}
		<EstadoVacio
			icono="cuadros"
			titulo="Todavía no hay catálogos de {data.lado === 'mujer' ? 'Mujer' : 'Hombre'}"
			texto="Cree uno para agrupar las prendas en la tienda."
		>
			<a class="btn" href="{panel}/catalogos/nuevo?lado={data.lado}">Crear un catálogo</a>
		</EstadoVacio>
	{/if}

	<ul class="lista" bind:this={ul}>
		{#each lista as c, i (c.id)}
			{@const visible = cambiando[c.id] ?? c.visible}
			<li class="fila" class:oculto={!visible}>
				<button
					type="button"
					class="asa"
					aria-label="Mover {c.nombre}, lugar {i +
						1} de {lista.length}. Use las flechas arriba y abajo."
					onpointerdown={(e) =>
						ul && arrastrar(e, ul, i, (de, a) => moverEn(lista, de, a), guardarOrden)}
					onkeydown={(e) => conTeclado(e, i)}
				>
					<Icono nombre="arrastrar" tamano={18} />
				</button>
				<a class="datos" href="{panel}/catalogos/{c.id}">
					{#if c.portada && PUBLIC_IMG_URL}
						<img class="mini" src="{PUBLIC_IMG_URL}/{c.portada}" alt="" loading="lazy" />
					{:else if c.collage.length && PUBLIC_IMG_URL}
						<span class="mini collage">
							{#each c.collage as m (m)}<img
									src="{PUBLIC_IMG_URL}/{m}"
									alt=""
									loading="lazy"
								/>{/each}
						</span>
					{:else}
						<span class="mini sin-foto" aria-hidden="true">O</span>
					{/if}
					<span class="texto">
						<span class="t3 nombre">{c.nombre}</span>
						<span class="meta">
							{#if !visible}<span class="tag">Oculto</span>{/if}<span class="num">{c.prendas}</span>
							{c.prendas === 1 ? 'prenda' : 'prendas'}
						</span>
					</span>
				</a>

				<form
					method="POST"
					action="{aqui}&/visible"
					use:enhance={() => {
						cambiando[c.id] = !visible;
						const despues = sinMoverFoco();
						return async (x) => {
							await despues(x);
							delete cambiando[c.id];
						};
					}}
				>
					<input type="hidden" name="id" value={c.id} />
					<input type="hidden" name="visible" value={visible ? '0' : '1'} />
					<button
						class="switch"
						role="switch"
						aria-checked={visible}
						aria-label="Visible en la tienda: {c.nombre}"
					>
						<span class="pastilla"></span>
					</button>
				</form>

				<details class="mas">
					<summary aria-label="Más opciones para {c.nombre}">
						<Icono nombre="abajo" tamano={18} />
					</summary>
					<div class="menu">
						{#each [['arriba', 'Subir'], ['abajo', 'Bajar']] as [paso, texto] (paso)}
							<form method="POST" action="{aqui}&/mover" use:enhance={sinMoverFoco}>
								<input type="hidden" name="id" value={c.id} />
								<input type="hidden" name="paso" value={paso} />
								<button disabled={paso === 'arriba' ? i === 0 : i === lista.length - 1}>
									{texto}
								</button>
							</form>
						{/each}
					</div>
				</details>
			</li>
		{/each}
	</ul>

	<form
		method="POST"
		action="{aqui}&/ordenar"
		bind:this={formOrden}
		use:enhance={sinMoverFoco}
		hidden
	>
		{#each lista as c (c.id)}<input type="hidden" name="id" value={c.id} />{/each}
	</form>

	{#if lista.length > 1}<p class="small muted pista">
			Arrastre de ⠿ para cambiar el orden en la tienda.
		</p>{/if}

	<a class="fab" href="{panel}/catalogos/nuevo?lado={data.lado}">
		<Icono nombre="mas" tamano={18} />Catálogo
	</a>
</main>

<style>
	main {
		padding-bottom: calc(140px + env(safe-area-inset-bottom));
	}
	.cabeza {
		display: flex;
		align-items: center;
		padding: 16px 8px 0 16px;
	}
	.cabeza h1 {
		flex: 1;
	}
	.icono,
	.asa {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		flex: none;
	}
	.seg {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin: 8px 16px 0;
		border: 1px solid var(--muted);
		border-radius: 2px;
	}
	.seg a {
		display: grid;
		place-items: center;
		height: 44px;
	}
	.seg a[aria-current='page'] {
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 600;
	}
	.todo {
		margin-top: 12px;
		border-top: 1px solid var(--line);
		background: var(--soft);
		min-height: 64px;
	}
	.todo .asa {
		color: var(--muted);
	}
	.lista {
		list-style: none;
	}
	.fila {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 0 8px 0 4px;
		border-bottom: 1px solid var(--line);
	}
	.asa {
		color: var(--muted);
		touch-action: none;
		cursor: grab;
	}
	.datos {
		display: flex;
		align-items: center;
		gap: 12px;
		flex: 1;
		min-width: 0;
		padding: 12px 0;
	}
	.mini {
		flex: none;
		width: 52px;
		height: 65px;
		border-radius: 2px;
		object-fit: cover;
		background: var(--soft);
		overflow: hidden;
	}
	.collage {
		display: grid;
		grid-auto-flow: column;
		gap: 1px;
	}
	.collage img {
		width: 100%;
		height: 100%;
		min-width: 0;
		object-fit: cover;
	}
	.sin-foto {
		display: grid;
		place-items: center;
		color: var(--muted);
		font:
			italic 500 24px/1 'Cormorant Garamond',
			serif;
	}
	.oculto .mini {
		opacity: 0.4;
	}
	.texto {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		min-width: 0;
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
	.pista {
		padding: 16px;
	}
	/* Desde 1024 px "Ver la tienda" está en el menú lateral (D-062) */
	@media (min-width: 1024px) {
		.icono {
			display: none;
		}
	}
	/* D-086: tarjetas con la portada, en el mismo orden en que se ven en la tienda */
	@media (min-width: 1440px) {
		.seg {
			width: 420px;
		}

		.lista {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
			gap: 16px;
			margin-top: 16px;
			padding: 0 16px;
			border-top: 0;
		}
		.lista .fila {
			position: relative;
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			align-content: start;
			gap: 0;
			padding: 0;
			border: 1px solid var(--line);
			border-radius: 2px;
			background: var(--surface);
		}
		.lista .asa {
			position: absolute;
			top: 8px;
			left: 8px;
			z-index: 1;
			border-radius: 2px;
			background: var(--surface);
			color: var(--ink);
		}

		.lista .datos {
			grid-column: 1 / -1;
			flex-direction: column;
			align-items: stretch;
			padding: 0;
		}
		.lista .mini {
			width: 100%;
			height: auto;
			aspect-ratio: 4 / 5;
			border-radius: 0;
		}
		.lista .sin-foto {
			font-size: 56px;
		}
		.lista .texto {
			padding: 0 12px;
		}
		.lista form {
			padding: 4px 4px 4px 8px;
		}
		.lista .mas {
			align-self: center;
			margin-right: 4px;
		}
	}
</style>
