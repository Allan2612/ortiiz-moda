<!-- Pedir cita de tatuaje (#264, D-102). Los espacios libres por día; se elige uno y se dejan nombre y
     WhatsApp. Al pedir, la misma página muestra la referencia (C-4827) y cómo reservar: SINPE del adelanto con
     la referencia en el detalle y el comprobante por WhatsApp. Sin JavaScript es un formulario común. -->
<script lang="ts">
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import PieTienda from '#lib/components/PieTienda.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { diaLargo, HORAS_PARA_PAGAR, hora } from '#lib/agenda.ts';
	import { precio } from '#lib/precio.ts';
	import { enlaceWhatsapp } from '#lib/whatsapp.ts';

	let { data, form } = $props();

	const porDia = $derived(
		data.espacios.reduce(
			(m, x) => m.set(x.dia, [...(m.get(x.dia) ?? []), x]),
			new Map<string, typeof data.espacios>()
		)
	);
	const v = $derived(form?.valores);
	const e = $derived(form?.errores ?? {});
	const lista = $derived(form?.cita);
	const sinpe = $derived(data.contacto.sinpe.replace(/^(\d{4})(\d{4})$/, '$1 $2'));
	const cuando = $derived(lista ? `${diaLargo(lista.dia)} a las ${hora(lista.inicio)}` : '');
	const mensaje = $derived(
		lista
			? `Hola, pedí la cita C-${lista.referencia} para el ${cuando.replace(/\.$/, '')}.${
					lista.adelanto ? ` Le mando el comprobante del SINPE de ${precio(lista.adelanto)}.` : ''
				}`
			: ''
	);
</script>

<svelte:head>
	<title>{lista ? `Cita C-${lista.referencia}` : 'Pedir cita'} · Tatuajes · Ortiiz</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="tienda lado-base">
	<BarraSuperior
		atras="/tatuajes"
		migas={[{ texto: 'Tatuajes', href: '/tatuajes' }, { texto: 'Pedir cita' }]}
	/>

	{#if lista}
		<section class="lista-cita" aria-labelledby="listo-titulo">
			<h1 id="listo-titulo" class="t1">Su cita quedó solicitada</h1>
			<p class="small muted primera">{cuando.replace(' a las ', ', ')} a {hora(lista.fin)}</p>

			<div class="recibo">
				<p class="eyebrow muted">Su referencia</p>
				<p class="ref num">C-{lista.referencia}</p>
			</div>

			<ol class="pasos">
				{#if lista.adelanto}
					<li>
						Haga un SINPE Móvil de <strong class="num">{precio(lista.adelanto)}</strong>
						{#if sinpe}al <strong class="num">{sinpe}</strong>{/if}
						y escriba <strong class="num">C-{lista.referencia}</strong> en el detalle.
					</li>
					<li>Mande el comprobante por WhatsApp.</li>
					<li>
						Cuando confirmemos el pago, la cita queda reservada. Si no se confirma en {HORAS_PARA_PAGAR}
						horas, el espacio se libera.
					</li>
				{:else}
					<li>No necesita adelanto. Escríbanos por WhatsApp con la referencia.</li>
					<li>
						Cuando la confirmemos, la cita queda reservada. Si no se confirma en {HORAS_PARA_PAGAR}
						horas, el espacio se libera.
					</li>
				{/if}
			</ol>

			{#if data.contacto.whatsapp}
				<a
					class="btn"
					href={enlaceWhatsapp(data.contacto.whatsapp, mensaje)}
					target="_blank"
					rel="noopener"
				>
					<Icono nombre="whatsapp" tamano={18} />Mandar por WhatsApp
				</a>
			{/if}
			<p class="small muted">Guarde la referencia: con ella buscamos su cita.</p>
		</section>
	{:else}
		<div class="cabeza asoma">
			<h1 class="t1">Pedir cita</h1>
			<p class="small muted">
				Elija el día y la hora. Para reservarla se paga un adelanto por SINPE Móvil.
			</p>
		</div>

		{#if data.espacios.length}
			<form class="pedir" method="POST" novalidate>
				<input type="hidden" name="pedido" value={data.pedido} />
				<fieldset class="espacios" aria-describedby={e.espacio ? 'espacio-error' : undefined}>
					<legend class="t3">¿Qué día y hora?</legend>
					{#if e.espacio}<p id="espacio-error" class="error" role="alert">{e.espacio}</p>{/if}
					{#each porDia as [dia, espacios] (dia)}
						<div class="dia">
							<p class="fuerte primera">{diaLargo(dia)}</p>
							{#each espacios as x (x.id)}
								<label class="opcion">
									<input
										type="radio"
										name="espacio"
										value={x.id}
										required
										checked={v?.espacio === String(x.id)}
									/>
									<span>
										<span class="num">{hora(x.inicio)} a {hora(x.fin)}</span>
										<span class="small muted num">
											{x.adelanto ? `Adelanto ${precio(x.adelanto)}` : 'Sin adelanto'}
										</span>
									</span>
								</label>
							{/each}
						</div>
					{/each}
					<VerMas
						mostradas={data.espacios.length}
						total={data.total}
						que="horas"
						enlace={(ver) => `?ver=${ver}`}
					/>
				</fieldset>

				<div class="campo">
					<label for="nombre">Su nombre</label>
					<input
						id="nombre"
						name="nombre"
						class="entrada"
						autocomplete="name"
						maxlength="60"
						required
						value={v?.nombre ?? ''}
						aria-invalid={!!e.nombre}
						aria-describedby={e.nombre ? 'nombre-error' : undefined}
					/>
					{#if e.nombre}<p id="nombre-error" class="error">{e.nombre}</p>{/if}
				</div>
				<div class="campo">
					<label for="whatsapp">Su WhatsApp</label>
					<input
						id="whatsapp"
						name="whatsapp"
						class="entrada num"
						type="tel"
						inputmode="tel"
						autocomplete="tel"
						placeholder="Ej.: 8888 7777"
						required
						value={v?.whatsapp ?? ''}
						aria-invalid={!!e.whatsapp}
						aria-describedby={e.whatsapp ? 'whatsapp-error' : undefined}
					/>
					{#if e.whatsapp}<p id="whatsapp-error" class="error">{e.whatsapp}</p>{/if}
				</div>
				<div class="campo">
					<label for="idea">Su idea <span class="muted">(opcional)</span></label>
					<textarea
						id="idea"
						name="idea"
						class="entrada"
						maxlength="500"
						placeholder="Ej.: una rosa pequeña en el antebrazo, a color"
						aria-invalid={!!e.idea}
						aria-describedby={e.idea ? 'idea-error' : undefined}>{v?.idea ?? ''}</textarea
					>
					{#if e.idea}<p id="idea-error" class="error">{e.idea}</p>{/if}
				</div>
				<!-- Campo trampa para robots: fuera de la vista, del teclado y de los lectores -->
				<div class="trampa" aria-hidden="true">
					<label for="sitio">Sitio web</label>
					<input id="sitio" name="sitio" tabindex="-1" autocomplete="off" />
				</div>
				<p class="small muted">
					Su nombre y WhatsApp solo los ve el estudio, para confirmar la cita.
				</p>
				<button class="btn">Pedir cita</button>
			</form>
		{:else}
			<p class="vacio small">
				Ahora no hay espacios libres.
				{#if data.contacto.whatsapp}
					<a
						class="lnk"
						href={enlaceWhatsapp(data.contacto.whatsapp, 'Hola, quiero una cita para un tatuaje.')}
						target="_blank"
						rel="noopener"
					>
						Escríbanos por WhatsApp
					</a> y le avisamos cuando haya.
				{/if}
			</p>
		{/if}
	{/if}

	<PieTienda contacto={data.contacto} />
</main>

<style>
	.cabeza {
		display: grid;
		gap: 4px;
		padding: 8px 16px 16px;
	}
	.pedir {
		display: grid;
		gap: 18px;
		padding: 0 16px 32px;
		max-width: 560px;
	}
	.espacios {
		display: grid;
		gap: 16px;
		border: 0;
	}
	.espacios legend {
		margin-bottom: 8px;
	}
	.dia {
		display: grid;
		gap: 8px;
	}
	.primera::first-letter {
		text-transform: uppercase;
	}
	.opcion {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 56px;
		padding: 8px 14px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		cursor: pointer;
	}
	.opcion:hover {
		border-color: var(--muted);
	}
	.opcion:has(input:checked) {
		border-color: var(--ink);
		background: var(--soft);
	}
	.opcion input {
		width: 20px;
		height: 20px;
		accent-color: var(--accent);
	}
	.opcion > span {
		display: grid;
		gap: 2px;
	}
	.trampa {
		position: absolute;
		left: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	.vacio {
		padding: 0 16px 32px;
	}
	.lista-cita {
		display: grid;
		gap: 16px;
		padding: 8px 16px 32px;
		max-width: 560px;
	}
	.recibo {
		display: grid;
		gap: 4px;
		padding: 16px;
		border: 1px solid var(--line);
		border-radius: 2px;
		text-align: center;
	}
	.ref {
		font-size: 40px;
		line-height: 48px;
		font-weight: 600;
		letter-spacing: 0.02em;
	}
	.pasos {
		display: grid;
		gap: 10px;
		padding-left: 20px;
	}
	@media (min-width: 768px) {
		.cabeza,
		.pedir,
		.lista-cita {
			padding-inline: 24px;
		}
	}
</style>
