<!-- Una cita (#262): como un recibo, con la referencia grande para compararla con el SINPE. "Confirmar pago"
     la reserva; "Cancelar cita" pregunta antes (Confirmar) y deja el espacio libre. Una descartada se puede
     confirmar igual si la persona pagó tarde y el espacio sigue libre. -->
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
		cancelada: 'Se canceló la cita; el espacio quedó libre.'
	};
	const aviso = $derived(AVISOS[page.url.searchParams.get('aviso') ?? ''] ?? '');
	const momento = (utc: string) => {
		const cr = enCR(utc);
		return `${fechaCorta(cr.slice(0, 10))}, ${hora(cr.slice(11))}`;
	};
	const mensaje = $derived(
		c.estado === 'reservada'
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
					Esperando el SINPE. Se libera {cuandoSeLibera(c.creada)} si no lo confirma.
				{:else if c.estado === 'reservada'}
					Pago confirmado{c.confirmada ? ` el ${momento(c.confirmada)}` : '.'}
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

	<div class="acciones">
		{#if c.estado === 'solicitada' || (c.estado === 'descartada' && c.espacioId && !data.paso)}
			<form method="POST" action="?/confirmar">
				<button class="btn corto">
					<Icono nombre="check" tamano={18} />
					{c.estado === 'descartada' ? 'Confirmar pago de todos modos' : 'Confirmar pago'}
				</button>
			</form>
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
	.acciones form {
		display: grid;
	}
	/* En computadora los dos botones van en una fila, cada uno del tamaño de su texto */
	@media (min-width: 768px) {
		.acciones {
			display: flex;
			flex-wrap: wrap;
		}
	}
	@media (min-width: 1024px) {
		.recibo,
		.acciones {
			max-width: 560px;
		}
	}
</style>
