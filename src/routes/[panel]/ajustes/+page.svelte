<!-- A6 · Ajustes (RA-09, RI-01, #151). Cada opción dice en una línea qué cambia en la tienda. El inventario
     viene apagado por defecto: lo que la dueña probablemente no use, apagado. -->
<script lang="ts">
	import Toast from '#lib/components/Toast.svelte';
	import { avisarSinGuardar } from '#lib/sinGuardar.svelte.ts';
	import { CERRAR_SESION, preguntarAntes } from '#lib/confirmar.svelte.ts';
	import ResumenErrores from '#lib/components/ResumenErrores.svelte';
	import { tick } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Icono from '#lib/components/Icono.svelte';
	import FotoInicio from './FotoInicio.svelte';
	import { nombreDia } from '#lib/estado.ts';
	import { tamano } from '#lib/tamano.ts';

	let { data, form } = $props();

	// Aviso al salir sin guardar (#222)
	let formulario = $state<HTMLFormElement>();
	avisarSinGuardar(() => formulario);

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
			texto: 'Marque a mano qué tallas se agotaron.'
		},
		{
			valor: 'cantidades',
			nombre: 'Cantidades',
			texto: 'Anote cuántas hay por talla. Al llegar a 0 se marca agotada.'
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

	// Con menos de 1 MB el porcentaje redondeado sería 0 %: se dice "menos de 0,1 %"
	const porcentaje = (f: number) =>
		f > 0 && f < 0.001
			? 'menos de 0,1\u00a0%'
			: `${(Math.round(f * 1000) / 10).toString().replace('.', ',')}\u00a0%`;
	const cuantas = $derived(`${data.cuantasFotos} ${data.cuantasFotos === 1 ? 'foto' : 'fotos'}`);
	const gb = (b: number) => `${(Math.round(b / 1e8) / 10).toString().replace('.', ',')}\u00a0GB`;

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

	<Toast texto={aviso} />

	<form
		bind:this={formulario}
		method="POST"
		action="?/guardar"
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
		<ResumenErrores errores={form?.errores} />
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
					placeholder="Ej.: 8888 7777"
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
					placeholder="Ej.: 8888 7777"
					value={v.sinpe}
					aria-invalid={!!e.sinpe}
					aria-describedby={ayuda('sinpe', 'sinpe-ayuda')}
				/>
				<p id="sinpe-ayuda" class="small muted">Sale en la bolsa, para pagar.</p>
				{#if e.sinpe}<p id="sinpe-error" class="error">{e.sinpe}</p>{/if}
			</div>

			{#each [['instagram', 'Instagram', '@', 'su.usuario'], ['tiktok', 'TikTok', '@', 'su.usuario'], ['facebook', 'Facebook', 'facebook.com/', 'su.pagina']] as const as [campo, nombre, prefijo, ejemplo] (campo)}
				<div class="campo">
					<label for={campo}>{nombre} <span class="muted">(opcional)</span></label>
					<div class="prefijo entrada" aria-invalid={!!e[campo]}>
						<span class="muted" aria-hidden="true">{prefijo}</span>
						<input
							id={campo}
							name={campo}
							placeholder={ejemplo}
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
					placeholder="Ej.: 4 prendas en el mes = tatuaje minimalista de regalo"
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
			<button class="btn corto" disabled={enviando}>
				{enviando ? 'Guardando…' : 'Guardar ajustes'}
			</button>
		</div>
	</form>

	<!-- #151: fotos propias de Inicio, encuadradas como las de las prendas: la portada 4:5 (D-097) y cada lado 2:1 -->
	<section class="grupo" aria-labelledby="inicio-titulo">
		<h2 id="inicio-titulo" class="t3">Fotos de Inicio</h2>
		<p class="small muted">
			La portada es la foto grande de la primera pantalla, vertical. Sin ella, la portada va sin
			foto. Mujer y Hombre, mejor horizontales y sin texto; sin foto propia, usan la portada del
			primer catálogo del lado.
		</p>
		{#each ['portada', 'mujer', 'hombre'] as const as l (l)}
			<FotoInicio
				lado={l}
				foto={data.fotosLado[l]}
				error={form?.errorFoto?.lado === l ? form.errorFoto.texto : ''}
			/>
		{/each}
	</section>

	<!-- #64, RA-15: R2 cobra desde 10 GB; el panel deja de aceptar fotos al 95 % -->
	<section id="espacio" class="grupo" aria-labelledby="espacio-titulo">
		<h2 id="espacio-titulo" class="t3">Espacio de fotos</h2>
		{#if espacio && data.partes}
			<p>
				<span class="fuerte num">{porcentaje(espacio.fraccion)}</span>
				<span class="muted">usado de 10 GB gratis</span>
			</p>
			<!-- El dibujo es aria-hidden: la leyenda de abajo dice lo mismo con palabras -->
			<div class="grafico" data-estado={espacio.estado} aria-hidden="true">
				{#each data.partes as p (p.nombre)}
					<span class="parte {p.nombre}" style:width="{p.ancho}%"></span>
				{/each}
			</div>
			<ul class="leyenda small">
				{#if espacio.fotos !== null && espacio.respaldos !== null}
					<li>
						<span class="muestra fotos" data-estado={espacio.estado}></span>
						<span>Fotos</span>
						<span class="num">{tamano(espacio.fotos)} · {cuantas}</span>
					</li>
					<li>
						<span class="muestra respaldos"></span>
						<span>Respaldos</span>
						<span class="num">{tamano(espacio.respaldos)}</span>
					</li>
				{:else}
					<li>
						<span class="muestra fotos" data-estado={espacio.estado}></span>
						<span>Fotos y respaldos</span>
						<span class="num">{tamano(espacio.bytes)}</span>
					</li>
				{/if}
				<li>
					<span class="muestra libre"></span>
					<span>Libre</span>
					<span class="num">{gb(espacio.quedan)}</span>
				</li>
			</ul>
			{#if espacio.estado === 'lleno'}
				<p class="small alerta">
					<span class="fuerte">Lleno: no se aceptan fotos nuevas.</span> Borre fotos o prendas que ya
					no use.
				</p>
			{:else if espacio.estado === 'aviso'}
				<p class="small alerta">
					<span class="fuerte">Ya pasó del 80 %:</span> conviene borrar fotos que no use.
				</p>
			{/if}
			<p class="small muted">
				Cloudflare no cobra hasta 10 GB; antes de llegar, el panel deja de aceptar fotos nuevas.
				Medido el {medido}; se mide cada hora.
			</p>
		{:else}
			<p class="small muted">
				Todavía sin medir: se mide cada hora. Cloudflare no cobra hasta 10 GB de fotos y respaldos.
			</p>
		{/if}
		<!-- #215: el aviso de atraso sale arriba en todas las pantallas; aquí, cuándo fue el último -->
		{#if data.respaldo && !data.respaldo.atrasado && data.respaldo.ultimo}
			<p class="small muted">
				Último respaldo de la información: {nombreDia(data.respaldo.ultimo).toLowerCase()}. Se hace
				uno cada día.
			</p>
		{/if}
	</section>

	<section class="grupo ultimo cuenta" aria-label="Cuenta">
		<a class="fila" href="{panel}/ajustes/tipos">
			<span class="bloque">
				<span>Tipos de prenda</span>
				<span class="small muted">Las letras de las referencias, como la V de MV-130</span>
			</span>
			<Icono nombre="derecha" tamano={18} />
		</a>
		<a class="fila" href="{panel}/ajustes/contrasena">
			<span>Cambiar contraseña</span>
			<Icono nombre="derecha" tamano={18} />
		</a>
		<form method="POST" action="{panel}?/salir">
			<button class="fila" use:preguntarAntes={CERRAR_SESION}>
				<span class="con-icono"><Icono nombre="salir" tamano={18} />Cerrar sesión</span>
			</button>
		</form>
	</section>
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
	.cuenta {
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
	form:last-child .fila {
		border-bottom: 0;
	}
	.grafico {
		display: flex;
		gap: 2px;
		height: 16px;
		margin: 4px 0;
		border-radius: 2px;
		overflow: hidden;
	}
	.parte,
	.muestra {
		flex: none;
		background: var(--soft);
	}
	.parte.libre {
		flex: 1;
	}
	.fotos,
	.usado {
		background: var(--accent);
	}
	.respaldos {
		background: var(--muted);
	}
	[data-estado='aviso'] .fotos,
	[data-estado='aviso'] .usado,
	[data-estado='lleno'] .fotos,
	[data-estado='lleno'] .usado,
	.muestra.fotos:not([data-estado='bien']) {
		background: var(--estado-agotado);
	}
	.leyenda {
		display: grid;
		gap: 6px;
		max-width: 400px; /* en computadora, que el número no quede lejos de su nombre */
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.leyenda li {
		display: grid;
		grid-template-columns: 12px 1fr auto;
		align-items: center;
		gap: 8px;
	}
	.muestra {
		width: 12px;
		height: 12px;
		border-radius: 2px;
	}
	.muestra.libre {
		box-shadow: inset 0 0 0 1px var(--line);
	}
	.alerta {
		padding-left: 10px;
		border-left: 3px solid var(--estado-agotado);
	}
	.con-icono {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	/* Desde 1440 px (#135): contacto, promo e inventario a la izquierda; fotos de Inicio, espacio y cuenta a la
	   derecha */
	@media (min-width: 1440px) {
		main {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			grid-template-rows: repeat(4, auto) 1fr;
			column-gap: 32px;
			align-items: start;
			align-content: start;
		}
		main > * {
			grid-column: 1 / -1;
		}
		main > form {
			grid-column: 1;
			grid-row: 3 / -1;
		}
		main > form ~ section {
			grid-column: 2;
		}
	}
	/* D-086: el formulario en dos columnas, y la tercera para lo demás */
	@media (min-width: 1800px) {
		main {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		main > form {
			display: grid;
			grid-column: 1 / 3;
			grid-template-columns: subgrid;
			grid-template-rows: auto 1fr auto;
			align-items: start;
		}
		main > form > * {
			grid-column: 2;
		}
		/* El resumen de errores (#222) va arriba a la derecha: a todo el ancho empujaba la columna hacia abajo */
		main > form > :global(.caja) {
			grid-area: 1 / 2;
		}
		/* Contacto a la izquierda (no :first-child: ese es el resumen) */
		main > form > section:first-of-type {
			grid-area: 1 / 1 / -1 / 2;
			border-bottom: 0;
		}
		main > form > .guardar {
			border-bottom: 0;
		}
		main > form ~ section {
			grid-column: 3;
		}
	}
</style>
