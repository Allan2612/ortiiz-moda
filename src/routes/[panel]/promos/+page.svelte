<!-- A14 · Promos (RP-01, RP-02). Tres grupos según el día de hoy en Costa Rica; una promo vencida deja de
     valer sola, sin apagarla. El interruptor guarda al tocarlo, también sin JavaScript. La fila dice cuánto
     se cobró en ventas con la promo (RP-05). -->
<script lang="ts">
	import Toast from '#lib/components/Toast.svelte';
	import { enhance } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import EstadoVacio from '#lib/components/EstadoVacio.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { precio } from '#lib/precio.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const grupos = $derived(
		[
			{ id: 'activas', titulo: 'Activas', filas: data.activas },
			{ id: 'programadas', titulo: 'Programadas', filas: data.programadas },
			{ id: 'terminadas', titulo: 'Apagadas y terminadas', filas: data.terminadas }
		].filter((g) => g.filas.length)
	);
	const aviso = $derived.by(() => {
		const nombre = page.url.searchParams.get('nombre');
		const tipo = page.url.searchParams.get('aviso');
		return tipo === 'creada'
			? `Se creó "${nombre}".`
			: tipo === 'guardada'
				? `Se guardaron los cambios de "${nombre}".`
				: '';
	});
	let cambiando = $state<Record<number, boolean>>({});
</script>

<svelte:head>
	<title>Promos · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<h1 class="t1">Promos</h1>
		<a class="icono" href="/" target="_blank" rel="noopener" aria-label="Ver la tienda">
			<Icono nombre="tienda" />
		</a>
	</header>

	<Toast texto={form?.error ?? aviso} error={!!form?.error} />

	{#if grupos.length === 0}
		<EstadoVacio
			icono="regalo"
			titulo="Todavía no hay promos"
			texto="Cree una con 3×2, combo, rebaja o un regalo por cantidad."
		>
			<a class="btn" href="{panel}/promos/nueva">Crear una promo</a>
		</EstadoVacio>
	{/if}

	{#each grupos as g (g.id)}
		<section aria-labelledby="g-{g.id}">
			<h2 id="g-{g.id}" class="eyebrow muted grupo-titulo">{g.titulo}</h2>
			<ul class="lista">
				{#each g.filas as p (p.id)}
					{@const activa = cambiando[p.id] ?? p.activa}
					<li class="fila">
						<a class="datos" href="{panel}/promos/{p.id}">
							<span class="etiqueta num" aria-hidden="true">{p.etiqueta}</span>
							<span class="texto">
								<span class="t3 nombre">{p.nombre}</span>
								<span class="meta">
									{#if !activa}<span class="tag">Apagada</span>{/if}{p.detalle}
								</span>
								{#if p.vendido}
									<span class="meta num">Vendido con la promo: {precio(p.vendido)}</span>
								{/if}
							</span>
						</a>
						<form
							method="POST"
							action="?/activa"
							use:enhance={() => {
								cambiando[p.id] = !activa;
								return async ({ result, update }) => {
									// Si sale bien solo se recargan los datos: update() movería el foco al inicio
									if (result.type === 'success') await refreshAll();
									else await update({ reset: false });
									delete cambiando[p.id];
								};
							}}
						>
							<input type="hidden" name="id" value={p.id} />
							<input type="hidden" name="activa" value={activa ? '0' : '1'} />
							<button
								class="switch"
								role="switch"
								aria-checked={activa}
								aria-label="Activa: {p.nombre}"
							>
								<span class="pastilla"></span>
							</button>
						</form>
					</li>
				{/each}
			</ul>
			{#if g.id === 'terminadas'}
				<VerMas
					mostradas={data.terminadas.length}
					total={data.totalTerminadas}
					que="promos"
					enlace={(n) => `${panel}/promos?ver=${n}`}
				/>
			{/if}
		</section>
	{/each}

	<a class="fab" href="{panel}/promos/nueva"><Icono nombre="mas" tamano={18} />Promo</a>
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
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.grupo-titulo {
		padding: 24px 16px 8px;
	}
	.lista {
		list-style: none;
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
		align-items: center;
		gap: 4px;
		padding-right: 8px;
		border-bottom: 1px solid var(--line);
	}
	.datos {
		display: flex;
		align-items: center;
		gap: 12px;
		flex: 1;
		min-width: 0;
		padding: 12px 0 12px 16px;
	}
	/* La etiqueta como en la tarjeta de la tienda, en un cuadro fijo (maqueta A14) */
	.etiqueta {
		display: grid;
		place-items: center;
		flex: none;
		min-width: 56px;
		height: 56px;
		padding: 0 6px;
		border-radius: 2px;
		background: var(--soft);
		color: var(--ink);
		font:
			700 13px/16px 'DM Sans',
			sans-serif;
		text-align: center;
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
	/* Desde 1024 px "Ver la tienda" está en el menú lateral (D-062) */
	@media (min-width: 1024px) {
		.icono {
			display: none;
		}
	}
	/* D-086: tarjetas en vez de filas a dos columnas */
	@media (min-width: 1440px) {
		.lista {
			grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
			gap: 16px;
			padding: 0 16px;
			border-top: 0;
		}
		.fila,
		.fila:nth-child(odd) {
			border: 1px solid var(--line);
			border-radius: 2px;
			background: var(--surface);
		}
	}
</style>
