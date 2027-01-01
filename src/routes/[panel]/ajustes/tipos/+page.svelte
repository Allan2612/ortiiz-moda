<!-- Tipos de prenda (RA-12, #37). La letra va en la referencia (MV-130) y en las etiquetas ya impresas:
     no se cambia. El nombre sí, y se ve en el formulario de la prenda y en los filtros de la tienda. -->
<script lang="ts">
	import Toast from '#lib/components/Toast.svelte';
	import { preguntarAntes } from '#lib/confirmar.svelte.ts';
	import { avisarSinGuardar } from '#lib/sinGuardar.svelte.ts';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';
	import type { SubmitFunction } from './$types';

	let { data, form } = $props();

	// Aviso al salir sin guardar (#222)
	let formulario = $state<HTMLFormElement>();
	avisarSinGuardar(() => formulario);

	const volver = $derived(`/${page.params.panel}/ajustes`);
	const nombres = $derived(form?.nombres);
	const nuevo = $derived(form?.agregar);
	let enviando = $state(false);

	const aviso = $derived.by(() => {
		const q = page.url.searchParams;
		const tipo = q.get('aviso');
		if (tipo === 'nombres') return 'Se guardaron los nombres.';
		if (tipo === 'agregado')
			return `Se agregó la ${q.get('letra')}. Ya se puede elegir en las prendas.`;
		if (tipo === 'borrado') return `Se borró "${q.get('nombre')}".`;
		return '';
	});

	// Tras un error, el foco va al primer campo marcado (o al aviso de no se pudo borrar)
	const alEnviar: SubmitFunction = () => {
		enviando = true;
		return async ({ update }) => {
			await update({ reset: false });
			enviando = false;
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus();
		};
	};
</script>

<svelte:head>
	<title>Tipos de prenda · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href={volver} aria-label="Volver a ajustes">
			<Icono nombre="cerrar" />
		</a>
		<h1 class="fuerte">Tipos de prenda</h1>
	</header>

	<Toast texto={aviso} />

	<p class="intro small muted">
		La letra va en la referencia de cada prenda: la <b>V</b> de <b class="num">MV-130</b>. Vale
		igual para Mujer y Hombre. La letra no se cambia porque ya está en las etiquetas; el nombre sí.
	</p>

	<form bind:this={formulario} method="POST" action="?/nombres" novalidate use:enhance={alEnviar}>
		<section class="grupo" aria-label="Tipos">
			{#if form?.borrar}
				<p class="error" role="alert" tabindex="-1">{form.borrar.error}</p>
			{/if}
			<ul class="tipos">
				{#each data.tipos as t (t.letra)}
					{@const error = nombres?.errores?.[t.letra]}
					<li>
						<span class="letra num" aria-hidden="true">{t.letra}</span>
						<div class="campo">
							<label for="nombre-{t.letra}" class="solo-lectores">Nombre de la {t.letra}</label>
							<input
								id="nombre-{t.letra}"
								name="nombre-{t.letra}"
								placeholder="Ej.: Blusa"
								class="entrada"
								maxlength="40"
								value={nombres?.valores?.[t.letra] ?? t.nombre}
								aria-invalid={!!error}
								aria-describedby="uso-{t.letra}{error ? ` error-${t.letra}` : ''}"
							/>
							{#if error}<p id="error-{t.letra}" class="error">{error}</p>{/if}
							<p class="uso small muted" id="uso-{t.letra}">
								{#if t.prendas}
									{t.prendas === 1 ? '1 prenda' : `${t.prendas} prendas`}
								{:else}
									Sin prendas ·
									<button
										class="lnk"
										formaction="?/borrar"
										name="letra"
										value={t.letra}
										use:preguntarAntes={{
											titulo: `¿Borrar el tipo ${t.letra}, ${t.nombre}?`,
											texto:
												'No tiene prendas. Las referencias nuevas ya no podrán usar esa letra hasta crearlo de nuevo.',
											boton: 'Borrar tipo'
										}}
										aria-label="Borrar el tipo {t.letra}, {t.nombre}"
									>
										Borrar
									</button>
								{/if}
							</p>
						</div>
					</li>
				{/each}
			</ul>
			<button class="btn corto" disabled={enviando}>
				{enviando ? 'Guardando…' : 'Guardar nombres'}
			</button>
		</section>
	</form>

	<form method="POST" action="?/agregar" novalidate use:enhance={alEnviar}>
		<section class="grupo ultimo" aria-labelledby="agregar">
			<h2 id="agregar" class="t3">Agregar tipo</h2>
			<div class="nuevo">
				<div class="campo">
					<label for="letra">Letra</label>
					<input
						id="letra"
						placeholder="G"
						name="letra"
						class="entrada num"
						maxlength="1"
						autocapitalize="characters"
						autocomplete="off"
						value={nuevo?.valores?.letra ?? ''}
						aria-invalid={!!nuevo?.errores?.letra}
						aria-describedby={nuevo?.errores?.letra ? 'letra-error' : 'letra-ayuda'}
					/>
				</div>
				<div class="campo">
					<label for="nombre">Nombre</label>
					<input
						id="nombre"
						name="nombre"
						class="entrada"
						maxlength="40"
						placeholder="Ej.: Gorra"
						value={nuevo?.valores?.nombre ?? ''}
						aria-invalid={!!nuevo?.errores?.nombre}
						aria-describedby={nuevo?.errores?.nombre ? 'nombre-error' : undefined}
					/>
				</div>
			</div>
			{#if nuevo?.errores?.letra}
				<p id="letra-error" class="error">{nuevo.errores.letra}</p>
			{:else}
				<p id="letra-ayuda" class="small muted">
					Una letra libre, de la A a la Z. Libres ahora: {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
						.split('')
						.filter((l) => !data.tipos.some((t) => t.letra === l))
						.join(' ')}.
				</p>
			{/if}
			{#if nuevo?.errores?.nombre}<p id="nombre-error" class="error">{nuevo.errores.nombre}</p>{/if}
			<button class="btn sec corto" disabled={enviando}>Agregar tipo</button>
		</section>
	</form>
</main>

<style>
	.cabeza {
		display: flex;
		align-items: center;
		gap: 4px;
		height: 52px;
		padding: 0 8px;
		border-bottom: 1px solid var(--line);
	}
	.cabeza h1 {
		font-size: 16px;
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.intro {
		margin: 16px 16px 0;
	}
	.intro .num {
		white-space: nowrap;
	}
	.tipos {
		display: grid;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.tipos li {
		display: flex;
		align-items: flex-start;
		gap: 12px;
	}
	.letra {
		flex: none;
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		border-radius: 2px;
		background: var(--soft);
		color: var(--ink);
		font-weight: 700;
		font-size: 18px;
	}
	.tipos .campo {
		flex: 1;
		min-width: 0;
		gap: 2px;
	}
	.uso {
		min-height: 20px;
	}
	.nuevo {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr);
		gap: 12px;
	}
	.nuevo .entrada.num {
		text-align: center;
		text-transform: uppercase;
	}
	/* D-086 */
	@media (min-width: 1440px) {
		.tipos {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			column-gap: 24px;
		}
		.btn {
			max-width: 420px;
		}
		.nuevo {
			max-width: 560px;
		}
	}
</style>
