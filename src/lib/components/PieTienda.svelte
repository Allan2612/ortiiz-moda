<!-- Franja de promo y pie de la tienda (RT-09): todo sale de Ajustes; lo que no está configurado no aparece.
     Ningún enlace lleva al panel (RT-12). -->
<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { CONSULTA_COMPUTADORA, enlaceWhatsapp } from '#lib/whatsapp.ts';
	import Icono from './Icono.svelte';

	type Contacto = {
		whatsapp: string;
		sinpe: string;
		instagram: string;
		facebook: string;
		tiktok: string;
		promo: string | null;
	};
	let { contacto }: { contacto: Contacto } = $props();
	const computadora = new MediaQuery(CONSULTA_COMPUTADORA, false);

	const redes = $derived(
		[
			contacto.whatsapp && {
				nombre: 'WhatsApp',
				icono: 'whatsapp' as const,
				href: enlaceWhatsapp(contacto.whatsapp, '', computadora.current)
			},
			contacto.instagram && {
				nombre: 'Instagram',
				icono: 'instagram' as const,
				href: `https://www.instagram.com/${contacto.instagram}`
			},
			contacto.tiktok && {
				nombre: 'TikTok',
				icono: 'tiktok' as const,
				href: `https://www.tiktok.com/@${contacto.tiktok}`
			},
			contacto.facebook && {
				nombre: 'Facebook',
				icono: 'facebook' as const,
				href: `https://www.facebook.com/${contacto.facebook}`
			}
		].filter((r) => !!r)
	);
	// 88887777 → "8888 7777"
	const sinpe = $derived(contacto.sinpe.replace(/^(\d{4})(\d{4})$/, '$1 $2'));
</script>

{#if contacto.promo}
	<p class="promo-franja">
		<Icono nombre="regalo" />
		<span><b>Promo:</b> {contacto.promo}</span>
	</p>
{/if}

<footer class="pie">
	<img
		class="sello"
		src="/logo-256.webp"
		srcset="/logo-128.webp 128w, /logo-256.webp 256w"
		sizes="88px"
		width="88"
		height="88"
		alt=""
		loading="lazy"
	/>
	<p class="logo">Ortiiz</p>
	<p class="logo-sub">Moda Studio</p>
	<p class="small muted">
		Pedidos por WhatsApp{sinpe ? ' · Pago por SINPE Móvil ' : ''}{#if sinpe}<span class="num">
				{sinpe}
			</span>{/if}
	</p>
	{#if redes.length}
		<ul class="redes">
			{#each redes as r (r.nombre)}
				<li>
					<a href={r.href} aria-label={r.nombre} rel="noopener">
						<Icono nombre={r.icono} tamano={20} />
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</footer>

<style>
	.promo-franja {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 28px 16px 0;
		padding: 14px 16px;
		border-radius: 2px;
		background: var(--soft);
		color: var(--ink); /* ink sobre soft (regla 11) */
		font-size: 13px;
		line-height: 18px;
	}
	.promo-franja :global(svg) {
		flex: none;
	}
	.pie {
		display: grid;
		justify-items: center;
		gap: 8px;
		margin-top: 28px;
		padding: 28px 16px calc(36px + env(safe-area-inset-bottom));
		border-top: 1px solid var(--line);
		text-align: center;
	}
	.logo {
		font:
			600 22px/24px 'Cormorant Garamond',
			serif;
	}
	.logo-sub {
		margin-top: -8px;
		color: var(--muted);
		font:
			500 10px/14px 'DM Sans',
			sans-serif;
		letter-spacing: 0.34em;
		text-transform: uppercase;
	}
	.redes {
		display: flex;
		gap: 8px;
		margin-top: 4px;
		list-style: none;
	}
	.redes a {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 1px solid var(--line);
		border-radius: 50%;
	}
</style>
