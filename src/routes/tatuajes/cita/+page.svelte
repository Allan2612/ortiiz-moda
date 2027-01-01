<!-- Pedir cita de tatuaje (#264, D-102). Los espacios libres por día; se elige uno y se dejan nombre y
     WhatsApp. Al pedir, la misma página muestra la referencia (C-4827) y cómo reservar: SINPE del adelanto con
     la referencia en el detalle y el comprobante por WhatsApp. Si este teléfono ya tiene una cita activa (su
     cookie), se le muestra esa en vez del formulario. Sin JavaScript es un formulario común. -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import BarraSuperior from '#lib/components/BarraSuperior.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import PieTienda from '#lib/components/PieTienda.svelte';
	import ResumenErrores from '#lib/components/ResumenErrores.svelte';
	import VerMas from '#lib/components/VerMas.svelte';
	import { cuandoSeLibera, diaLargo, hora, HORAS_POR_TANDA } from '#lib/agenda.ts';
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
	// Con estado propio: "Ver más horas" cambia de página sin borrar lo ya escrito
	let nombre = $state(untrack(() => form?.valores?.nombre ?? ''));
	let whatsapp = $state(untrack(() => form?.valores?.whatsapp ?? ''));
	let idea = $state(untrack(() => form?.valores?.idea ?? ''));
	const lista = $derived(form?.cita ?? data.activa);
	const reservada = $derived(lista?.estado === 'reservada');
	const sinpe = $derived(data.contacto.sinpe.replace(/^(\d{4})(\d{4})$/, '$1 $2'));
	const cuando = $derived(lista ? `${diaLargo(lista.dia)} a las ${hora(lista.inicio)}` : '');
	// Lo que llega al WhatsApp del estudio: qué espacio, la referencia para buscarla y, si la contó, la idea
	// (con ella empieza la cotización en el mismo chat)
	const mensaje = $derived.by(() => {
		if (!lista) return '';
		// Sin el punto de "p. m." al final, para no escribir "p. m.."
		const espacio = `${diaLargo(lista.dia)}, de ${hora(lista.inicio)} a ${hora(lista.fin)}`.replace(
			/\.$/,
			''
		);
		if (reservada) return `Hola, tengo reservada la cita C-${lista.referencia} del ${espacio}.`;
		const pago = lista.adelanto
			? ` Le mando el comprobante del SINPE de ${precio(lista.adelanto)}.`
			: '';
		const idea = lista.idea ? `\n\nMi idea: ${lista.idea}` : '';
		return `Hola, quiero reservar el espacio del ${espacio}. Mi referencia es C-${lista.referencia}.${pago}${idea}`;
	});
	// Copiar la referencia para pegarla en el detalle del SINPE (solo con JavaScript)
	let puedeCopiar = $state(false);
	let copiada = $state(false);
	onMount(() => (puedeCopiar = !!navigator.clipboard));
	async function copiar() {
		if (!lista) return;
		try {
			await navigator.clipboard.writeText(`C-${lista.referencia}`);
			copiada = true;
			setTimeout(() => (copiada = false), 2000);
		} catch {
			puedeCopiar = false;
		}
	}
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
			<h1 id="listo-titulo" class="t1">
				{reservada ? 'Su cita está reservada' : 'Su cita quedó solicitada'}
			</h1>
			<p class="fuerte primera">{cuando.replace(' a las ', ', ')} a {hora(lista.fin)}</p>

			<div class="recibo">
				<p class="eyebrow muted">Su referencia</p>
				<p class="ref num">C-{lista.referencia}</p>
				{#if puedeCopiar}
					<button type="button" class="btn sec peq copiar" onclick={copiar}>
						<Icono nombre={copiada ? 'check' : 'copiar'} tamano={16} />{copiada
							? 'Copiada'
							: 'Copiar'}
					</button>
					<span class="solo-lectores" role="status">{copiada ? 'Referencia copiada' : ''}</span>
				{/if}
			</div>

			{#if reservada}
				<p>El pago está confirmado. Si necesita cambiar algo, escríbanos por WhatsApp.</p>
			{:else}
				<ol class="pasos">
					{#if lista.adelanto}
						<li>
							Haga un SINPE Móvil de <strong class="num">{precio(lista.adelanto)}</strong>
							{#if sinpe}al <strong class="num">{sinpe}</strong>{/if}
							y escriba <strong class="num">C-{lista.referencia}</strong> en el detalle.
						</li>
						<li>
							Mande el comprobante por WhatsApp con el botón de abajo: el mensaje ya lleva la
							referencia. Ahí mismo puede mandar fotos de su idea para cotizar.
						</li>
						<li>
							Cuando confirmemos el pago, la cita queda reservada. El espacio se libera
							{cuandoSeLibera(lista.creada)} si no se confirma.
						</li>
					{:else}
						<li>
							No necesita adelanto. Escríbanos por WhatsApp con el botón de abajo: el mensaje ya
							lleva la referencia.
						</li>
						<li>
							Cuando la confirmemos, la cita queda reservada. El espacio se libera
							{cuandoSeLibera(lista.creada)} si no se confirma.
						</li>
					{/if}
				</ol>
			{/if}

			{#if data.contacto.whatsapp}
				<a
					class="btn corto"
					href={enlaceWhatsapp(data.contacto.whatsapp, mensaje)}
					target="_blank"
					rel="noopener"
				>
					<Icono nombre="whatsapp" tamano={18} />{reservada
						? 'Escribir por WhatsApp'
						: 'Mandar por WhatsApp'}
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
				<div class="resumen"><ResumenErrores errores={form?.errores} /></div>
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
										<span class="num">
											<span class="solo-lectores">{diaLargo(dia)}, </span>{hora(x.inicio)} a {hora(
												x.fin
											)}
										</span>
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
						tanda={HORAS_POR_TANDA}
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
						bind:value={nombre}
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
						bind:value={whatsapp}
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
						aria-describedby={e.idea ? 'idea-error' : undefined}
						bind:value={idea}></textarea>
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
				<button class="btn corto">Pedir cita</button>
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
	.resumen :global(.resumen) {
		margin: 0;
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
	.copiar {
		justify-self: center;
		margin-top: 4px;
		padding: 0 16px;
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
