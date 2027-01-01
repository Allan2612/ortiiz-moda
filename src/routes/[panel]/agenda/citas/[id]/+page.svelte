<!-- Una cita (#262): como un recibo, con la referencia grande para compararla con el SINPE. "Confirmar pago"
     la reserva; "Cancelar cita" pregunta antes (Confirmar) y deja el espacio libre. Una descartada se puede
     confirmar igual si la persona pagó tarde y el espacio sigue libre. "Mover a otro día" la pasa a otro
     espacio libre; después de la sesión se marca hecha con lo cobrado (D-107). -->
<script lang="ts">
	import { page } from '$app/state';
	import Confirmar from '#lib/components/Confirmar.svelte';
	import Icono from '#lib/components/Icono.svelte';
	import { cuandoSeLibera, diaLargo, enCR, hora, NOMBRE_ESTADO } from '#lib/agenda.ts';
	import { fechaCorta } from '#lib/estado.ts';
	import { precio } from '#lib/precio.ts';
	import { enlaceWhatsapp } from '#lib/whatsapp.ts';

	let { data, form } = $props();

	const panel = $derived(`/${page.params.panel}`);
	const c = $derived(data.cita);
	const aqui = $derived(`${panel}/agenda/citas/${c.id}`);
	const cuando = $derived(`${diaLargo(c.dia)} a las ${hora(c.inicio)}`);
	const AVISOS: Record<string, string> = {
		reservada: 'Listo: la cita quedó reservada.',
		cancelada: 'Se canceló la cita; el espacio quedó libre.',
		movida: 'Listo: la cita cambió de día. Avísele tocando su WhatsApp.',
		hecha: 'Listo: la cita quedó hecha.',
		deshecha: 'Se deshizo la confirmación del pago.'
	};
	const libresPorDia = $derived(
		data.libres.reduce(
			(m, x) => m.set(x.dia, [...(m.get(x.dia) ?? []), x]),
			new Map<string, typeof data.libres>()
		)
	);
	const anotar = $derived((c.estado === 'reservada' && data.paso) || data.corregir);
	const aviso = $derived(AVISOS[page.url.searchParams.get('aviso') ?? ''] ?? '');
	const momento = (utc: string) => {
		const cr = enCR(utc);
		return `${fechaCorta(cr.slice(0, 10))}, ${hora(cr.slice(11))}`;
	};
	const mensaje = $derived(
		page.url.searchParams.get('aviso') === 'movida'
			? `Hola ${c.nombre}, su cita C-${c.referencia} quedó para el ${cuando}.`
			: c.estado === 'reservada'
				? `Hola ${c.nombre}, su cita C-${c.referencia} del ${cuando} quedó reservada. ¡La espero!`
				: `Hola ${c.nombre}, le escribo por su cita C-${c.referencia} del ${cuando}.`
	);
</script>

<svelte:head>
	<title>Cita C-{c.referencia} · Panel</title>
</svelte:head>

<main class="lado-base">
	<header class="cabeza">
		<a class="icono" href="{panel}/agenda?dia={c.dia}#dia-titulo" aria-label="Volver a la agenda">
			<Icono nombre="atras" />
		</a>
		<h1 class="fuerte">Cita <span class="num">C-{c.referencia}</span></h1>
	</header>

	<p class="aviso small" class:error={!!form?.error} role="status">{form?.error ?? aviso}</p>

	<div class="recibo">
		<p class="estado">
			<span class="tag {c.estado}">{NOMBRE_ESTADO[c.estado]}</span>
			<span class="small muted">
				{#if c.estado === 'solicitada'}
					{c.adelanto ? 'Esperando el SINPE.' : 'Esperando que le escriba.'} Se libera
					{cuandoSeLibera(c.creada)} si no la confirma.
				{:else if c.estado === 'reservada'}
					Pago confirmado{c.confirmada ? ` el ${momento(c.confirmada)}` : '.'}
				{:else if c.estado === 'hecha'}
					Sesión hecha.
				{:else if c.estado === 'descartada'}
					Nadie confirmó el pago en 3 horas{data.paso ? ' y la hora de la cita ya pasó.' : '.'}
				{:else}
					El espacio quedó libre.
				{/if}
			</span>
		</p>

		<p class="ref num">C-{c.referencia}</p>

		<dl class="datos small">
			<dt class="muted">Cuándo</dt>
			<dd class="primera">{cuando.replace(' a las ', ', ')} a {hora(c.fin)}</dd>
			<dt class="muted">Adelanto</dt>
			<dd class="num">{precio(c.adelanto)}</dd>
			{#if c.estado === 'hecha'}
				<dt class="muted">Cobrado</dt>
				<dd>
					<span class="num">{precio(c.cobrado ?? 0)}</span>
					{#if !data.corregir}
						·
						<a class="lnk" href="?cobrado" data-sveltekit-replacestate data-sveltekit-noscroll>
							Corregir
						</a>
					{/if}
				</dd>
			{/if}
			<dt class="muted">Nombre</dt>
			<dd>{c.nombre}</dd>
			<dt class="muted">WhatsApp</dt>
			<dd>
				<a
					class="lnk num"
					href={enlaceWhatsapp(c.whatsapp, mensaje)}
					target="_blank"
					rel="noopener"
				>
					{data.telefono}
				</a>
			</dd>
			{#if c.idea}
				<dt class="muted">Idea</dt>
				<dd class="idea">{c.idea}</dd>
			{/if}
			<dt class="muted">Pedida</dt>
			<dd>{momento(c.creada)}</dd>
		</dl>
	</div>

	{#if anotar}
		<form class="hecha" method="POST" action="?/hecha" novalidate>
			<div class="campo">
				<label for="cobrado">¿Cuánto cobró en total?</label>
				<input
					id="cobrado"
					name="cobrado"
					class="entrada num"
					inputmode="numeric"
					placeholder="Ej.: 60000"
					value={form?.cobrado ?? (c.estado === 'hecha' ? c.cobrado : '')}
					aria-invalid={!!form?.errorCobrado}
					aria-describedby="cobrado-ayuda{form?.errorCobrado ? ' cobrado-error' : ''}"
				/>
				<p id="cobrado-ayuda" class="small muted">Con el adelanto incluido, en colones.</p>
				{#if form?.errorCobrado}<p id="cobrado-error" class="error">{form.errorCobrado}</p>{/if}
			</div>
			<button class="btn corto">
				<Icono nombre="check" tamano={18} />{c.estado === 'hecha' ? 'Guardar' : 'Marcar como hecha'}
			</button>
		</form>
	{/if}

	{#if data.mover}
		<section class="mover" aria-labelledby="mover-titulo">
			<h2 id="mover-titulo" class="t3">Mover a otro día</h2>
			{#if data.libres.length}
				<form method="POST" action="?/mover">
					<fieldset>
						<legend class="small muted">Elija el espacio nuevo. El adelanto no cambia.</legend>
						{#each libresPorDia as [dia, espacios] (dia)}
							<p class="fuerte primera">{diaLargo(dia)}</p>
							{#each espacios as x (x.id)}
								<label class="opcion">
									<input type="radio" name="espacio" value={x.id} required />
									<span class="num">
										<span class="solo-lectores">{diaLargo(dia)}, </span>{hora(x.inicio)} a {hora(
											x.fin
										)}
									</span>
								</label>
							{/each}
						{/each}
					</fieldset>
					<div class="botones">
						<button class="btn corto">Mover cita</button>
						<a class="btn sec corto" href={aqui} data-sveltekit-replacestate>No mover</a>
					</div>
				</form>
			{:else}
				<p class="small muted">
					No hay otros espacios libres. <a class="lnk" href="{panel}/agenda">
						Abra uno en la agenda
					</a>
					y vuelva aquí.
				</p>
			{/if}
		</section>
	{/if}

	<div class="acciones">
		{#if c.estado === 'solicitada' || (c.estado === 'descartada' && c.espacioId && !data.paso)}
			<a
				class="btn corto"
				href="?confirmar"
				data-sveltekit-replacestate
				data-sveltekit-reset="false"
			>
				<Icono nombre="check" tamano={18} />
				{c.estado === 'descartada' ? 'Confirmar pago de todos modos' : 'Confirmar pago'}
			</a>
		{/if}
		{#if c.estado === 'reservada'}
			<form method="POST" action="?/deshacer">
				<button class="btn sec corto">Deshacer confirmación</button>
			</form>
		{/if}
		{#if (c.estado === 'solicitada' || c.estado === 'reservada') && !data.mover}
			<a
				class="btn sec corto"
				href="?mover"
				data-sveltekit-replacestate
				data-sveltekit-reset="false"
			>
				Mover a otro día
			</a>
		{/if}
		{#if c.estado === 'solicitada' || c.estado === 'reservada'}
			<a
				class="btn sec corto"
				href="?cancelar"
				data-sveltekit-replacestate
				data-sveltekit-reset="false"
			>
				Cancelar cita
			</a>
		{/if}
	</div>

	{#if data.confirmar}
		<Confirmar
			titulo="¿Confirmar el pago de C-{c.referencia}?"
			texto={c.adelanto
				? `Revise que el SINPE de ${precio(c.adelanto)} traiga la referencia C-${c.referencia}. La cita del ${cuando} queda reservada.`
				: `Este espacio no pide adelanto. La cita del ${cuando} queda reservada.`}
			boton="Confirmar pago"
			cancelar="Todavía no"
			accion="{aqui}?/confirmar"
			volver={aqui}
			normal
		/>
	{/if}

	{#if data.cancelar}
		<Confirmar
			titulo="¿Cancelar la cita C-{c.referencia}?"
			texto="El espacio del {cuando} queda libre para otra persona.{c.estado === 'reservada'
				? ' Si ya pagó el adelanto, la devolución la arregla usted con la persona.'
				: ''}"
			boton="Cancelar cita"
			cancelar="No cancelar"
			accion="{aqui}?/cancelar"
			volver={aqui}
		/>
	{/if}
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
		line-height: 20px;
	}
	.icono {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
	}
	.recibo {
		display: grid;
		gap: 16px;
		margin: 16px;
		padding: 16px;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.estado {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	.estado .tag {
		margin: 0;
	}
	.ref {
		font-size: 32px;
		line-height: 40px;
		font-weight: 600;
		letter-spacing: 0.02em;
	}
	.datos {
		padding-top: 14px;
		border-top: 1px solid var(--line);
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 10px 16px;
	}
	.primera::first-letter {
		text-transform: uppercase;
	}
	.idea {
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	.acciones {
		display: grid;
		gap: 12px;
		padding: 0 16px 32px;
	}
	.hecha,
	.mover {
		display: grid;
		gap: 12px;
		margin: 0 16px 16px;
		padding: 16px;
		border: 1px solid var(--line);
		border-radius: 2px;
	}
	.mover fieldset {
		display: grid;
		gap: 8px;
		border: 0;
	}
	.mover legend {
		margin-bottom: 4px;
	}
	.mover .fuerte {
		margin-top: 8px;
	}
	.opcion {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 48px;
		padding: 0 14px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		cursor: pointer;
	}
	.opcion:has(:checked) {
		border-color: var(--ink);
		background: var(--soft);
	}
	.opcion input {
		width: 20px;
		height: 20px;
		accent-color: var(--ink);
	}
	.botones {
		display: grid;
		gap: 12px;
		margin-top: 12px;
	}
	.acciones form {
		display: grid;
	}
	/* En computadora los dos botones van en una fila, cada uno del tamaño de su texto */
	@media (min-width: 768px) {
		.acciones,
		.botones {
			display: flex;
			flex-wrap: wrap;
		}
	}
	@media (min-width: 1024px) {
		.recibo,
		.acciones,
		.hecha,
		.mover {
			max-width: 560px;
		}
	}
</style>
