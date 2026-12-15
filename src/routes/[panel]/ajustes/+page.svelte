<!-- A6 · Ajustes (RA-09, RI-01). Cada opción dice en una línea qué cambia en la tienda. El inventario
     viene apagado por defecto: lo que la dueña probablemente no use, apagado. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';
	import NavPanel from '#lib/components/NavPanel.svelte';
	import { tamano } from '#lib/tamano.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const v = $derived(form?.valores ?? data.valores);
	const e = $derived(form?.errores ?? {});
	let enviando = $state(false);

	const aviso = $derived.by(() => {
		const tipo = page.url.searchParams.get('aviso');
		const n = Number(page.url.searchParams.get('cerradas'));
		if (tipo === 'guardado') return 'Se guardaron los ajustes.';
		if (tipo === 'contrasena') {
			return `Se cambió la contraseña.${n ? ` Se cerraron ${n === 1 ? 'otra sesión abierta' : `${n} sesiones abiertas`}.` : ''}`;
		}
		return '';
	});

	const MODOS = [
		{
			valor: 'apagado',
			nombre: 'Apagado',
			texto: 'No se lleva stock. Todo se ve disponible.'
		},
		{
			valor: 'agotados',
			nombre: 'Solo agotados',
			texto: 'Marca a mano qué tallas se agotaron.'
		},
		{
			valor: 'cantidades',
			nombre: 'Cantidades',
			texto: 'Anota cuántas hay por talla. Al llegar a 0 se marca agotada.'
		}
	] as const;

	const espacio = $derived(data.espacio);
	const medido = $derived(
		espacio &&
			new Date(espacio.fecha).toLocaleString('es-CR', {
				timeZone: 'America/Costa_Rica',
				day: 'numeric',
				month: 'short',
				hour: 'numeric',
				minute: '2-digit'
			})
	);

	const ayuda = (campo: keyof typeof e & string, extra?: string) =>
		[e[campo] ? `${campo}-error` : '', extra ?? ''].filter(Boolean).join(' ') || undefined;
</script>

<svelte:head>
	<title>Ajustes · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<h1 class="t1">Ajustes</h1>
	</header>

	<p class="aviso small" role="status">{aviso}</p>

	<form
		method="POST"
		novalidate
		use:enhance={() => {
			enviando = true;
			return async ({ update }) => {
				await update({ reset: false });
				enviando = false;
				await tick();
				document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			};
		}}
	>
		<section class="grupo" aria-labelledby="contacto">
			<h2 id="contacto" class="t3">Contacto</h2>

			<div class="campo">
				<label for="whatsapp">WhatsApp de pedidos</label>
				<input
					id="whatsapp"
					name="whatsapp"
					class="entrada"
					type="tel"
					autocomplete="off"
					placeholder="8888 7777"
					value={v.whatsapp}
					aria-invalid={!!e.whatsapp}
					aria-describedby={ayuda('whatsapp', 'whatsapp-ayuda')}
				/>
				<p id="whatsapp-ayuda" class="small muted">
					Aquí llegan los pedidos de la bolsa. Sin código de país se usa +506.
				</p>
				{#if e.whatsapp}<p id="whatsapp-error" class="error">{e.whatsapp}</p>{/if}
			</div>

			<div class="campo">
				<label for="sinpe">SINPE Móvil <span class="muted">(opcional)</span></label>
				<input
					id="sinpe"
					name="sinpe"
					class="entrada"
					type="tel"
					autocomplete="off"
					placeholder="8888 7777"
					value={v.sinpe}
					aria-invalid={!!e.sinpe}
					aria-describedby={ayuda('sinpe', 'sinpe-ayuda')}
				/>
				<p id="sinpe-ayuda" class="small muted">Sale en la bolsa, para pagar.</p>
				{#if e.sinpe}<p id="sinpe-error" class="error">{e.sinpe}</p>{/if}
			</div>

			{#each [['instagram', 'Instagram', '@'], ['tiktok', 'TikTok', '@'], ['facebook', 'Facebook', 'facebook.com/']] as const as [campo, nombre, prefijo] (campo)}
				<div class="campo">
					<label for={campo}>{nombre} <span class="muted">(opcional)</span></label>
					<div class="prefijo entrada" aria-invalid={!!e[campo]}>
						<span class="muted" aria-hidden="true">{prefijo}</span>
						<input
							id={campo}
							name={campo}
							autocomplete="off"
							autocapitalize="none"
							spellcheck="false"
							value={v[campo]}
							aria-invalid={!!e[campo]}
							aria-describedby={ayuda(campo)}
						/>
					</div>
					{#if e[campo]}<p id="{campo}-error" class="error">{e[campo]}</p>{/if}
				</div>
			{/each}
		</section>

		<section class="grupo" aria-labelledby="promo">
			<label class="opcion">
				<span>
					<span id="promo" class="t3">Promo vigente</span>
					<span class="small muted">Sale en el Inicio y en la bolsa</span>
				</span>
				<input
					type="checkbox"
					role="switch"
					name="promoActiva"
					class="interruptor"
					checked={v.promoActiva}
				/>
			</label>
			<div class="campo">
				<label for="promoTexto" class="solo-lectores">Texto de la promo</label>
				<textarea
					id="promoTexto"
					name="promoTexto"
					class="entrada"
					rows="2"
					maxlength="120"
					placeholder="4 prendas en el mes = tatuaje minimalista de regalo"
					aria-invalid={!!e.promoTexto}
					aria-describedby={ayuda('promoTexto', 'promo-ayuda')}>{v.promoTexto}</textarea
				>
				<p id="promo-ayuda" class="small muted">Hasta 120 caracteres.</p>
				{#if e.promoTexto}<p id="promoTexto-error" class="error">{e.promoTexto}</p>{/if}
			</div>
		</section>

		<fieldset class="grupo" aria-describedby={ayuda('inventario', 'inventario-ayuda')}>
			<legend class="t3">Inventario</legend>
			{#each MODOS as m (m.valor)}
				<label class="tarjeta">
					<input
						type="radio"
						name="inventario"
						value={m.valor}
						checked={v.inventario === m.valor}
					/>
					<span>
						<span class="fuerte">{m.nombre}</span>
						{#if m.valor === 'apagado'}<span class="tag">Recomendado</span>{/if}
						<span class="small muted bloque">{m.texto}</span>
					</span>
				</label>
			{/each}
			<p id="inventario-ayuda" class="small muted">Cambiarlo no borra las cantidades anotadas.</p>
			{#if e.inventario}<p id="inventario-error" class="error">{e.inventario}</p>{/if}
		</fieldset>

		<div class="guardar">
			<button class="btn" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar ajustes'}</button>
		</div>
	</form>

	<section class="grupo enlaces" aria-label="Catálogo">
		<a class="fila" href="{panel}/ajustes/tipos">
			<span class="bloque">
				<span>Tipos de prenda</span>
				<span class="small muted">La letra de la referencia (MV-130) y su nombre</span>
			</span>
			<Icono nombre="derecha" tamano={18} />
		</a>
	</section>

	<!-- #64, RA-15: R2 cobra desde 10 GB; el panel deja de aceptar fotos al 95 % -->
	<section id="espacio" class="grupo" aria-labelledby="espacio-titulo">
		<h2 id="espacio-titulo" class="t3">Espacio de fotos</h2>
		{#if espacio}
			<div>
				<p>
					<span class="fuerte num">{tamano(espacio.bytes)}</span>
					<span class="muted">de 10 GB gratis</span>
				</p>
				<div class="barra" class:llena={espacio.estado !== 'bien'} aria-hidden="true">
					<span style:width="{Math.min(100, espacio.fraccion * 100)}%"></span>
				</div>
				<p class="small">
					{#if espacio.estado === 'lleno'}
						<span class="fuerte">Lleno: no se aceptan fotos nuevas.</span> Borre fotos o prendas que ya
						no use.
					{:else}
						Quedan <span class="fuerte num">{tamano(espacio.quedan)}</span>{espacio.estado ===
						'aviso'
							? '. Ya pasó del 80 %: conviene borrar fotos que no use.'
							: '.'}
					{/if}
				</p>
			</div>
			<p class="small muted">
				Fotos y respaldos de la base. Cloudflare no cobra hasta 10 GB; antes de llegar, el panel
				deja de aceptar fotos nuevas. Medido el {medido}; se mide cada hora.
			</p>
		{:else}
			<p class="small muted">
				Todavía sin medir: se mide cada hora. Cloudflare no cobra hasta 10 GB de fotos y respaldos.
			</p>
		{/if}
	</section>

	<section class="grupo ultimo cuenta" aria-label="Cuenta">
		<a class="fila" href="{panel}/ajustes/contrasena">
			<span>Cambiar contraseña</span>
			<Icono nombre="derecha" tamano={18} />
		</a>
		<form method="POST" action="{panel}?/salir">
			<button class="fila">
				<span class="con-icono"><Icono nombre="salir" tamano={18} />Cerrar sesión</span>
			</button>
		</form>
	</section>

	<NavPanel />
</main>

<style>
	main {
		padding-bottom: calc(80px + env(safe-area-inset-bottom));
	}
	.cabeza {
		padding: 16px 16px 0;
	}
	.aviso:not(:empty) {
		margin-bottom: 4px;
	}
	.prefijo {
		display: flex;
		align-items: center;
		gap: 2px;
	}
	.prefijo:focus-within {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.prefijo input {
		flex: 1;
		min-width: 0;
		height: 46px;
		border: 0;
		outline: 0;
		background: none;
		color: inherit;
		font: inherit;
	}
	textarea.entrada {
		min-height: 72px;
		padding-top: 12px;
		resize: vertical;
	}
	.opcion {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 44px;
		cursor: pointer;
	}
	.opcion > span,
	.bloque {
		display: grid;
	}
	fieldset {
		border: 0;
		border-bottom: 8px solid var(--soft);
	}
	legend {
		float: left;
		width: 100%;
	}
	.tarjeta {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		padding: 14px;
		border: 1px solid var(--line);
		border-radius: 2px;
		cursor: pointer;
	}
	.tarjeta:has(:checked) {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.tarjeta input {
		flex: none;
		width: 20px;
		height: 20px;
		margin-top: 1px;
		accent-color: var(--accent);
	}
	.tarjeta .tag {
		margin-left: 6px;
	}
	.guardar {
		padding: 20px 16px;
		border-bottom: 8px solid var(--soft);
	}
	.guardar .btn {
		width: 100%;
	}
	.cuenta,
	.enlaces {
		gap: 0;
		padding-top: 4px;
		padding-bottom: 4px;
	}
	.fila {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		min-height: 52px;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
	.enlaces .fila,
	form:last-child .fila {
		border-bottom: 0;
	}
	.barra {
		height: 8px;
		margin: 8px 0;
		border-radius: 2px;
		background: var(--soft);
		overflow: hidden;
	}
	.barra span {
		display: block;
		height: 100%;
		background: var(--accent);
	}
	.barra.llena span {
		background: var(--estado-agotado);
	}
	.con-icono {
		display: flex;
		align-items: center;
		gap: 10px;
	}
</style>
