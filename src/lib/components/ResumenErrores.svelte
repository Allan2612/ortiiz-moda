<!-- Qué falta revisar en un formulario del panel (#222): cuando el servidor devuelve errores, dice cuáles
     campos quedaron marcados ("Revise: Nombre y Precio") y cada nombre lleva a su campo. Cada campo sigue
     con su propio mensaje (aria-invalid). Va dentro del <form>; solo con JavaScript. -->
<script lang="ts">
	import { tick } from 'svelte';

	let { errores }: { errores?: Record<string, string | undefined> | null } = $props();

	let caja = $state<HTMLElement>();
	let campos = $state<{ nombre: string; ir: () => void }[]>([]);

	// Un radio o una casilla se nombra por su grupo (el tipo de prenda), no por su opción
	const nombreDe = (el: HTMLElement) => {
		const grupo = el.closest('fieldset');
		const delGrupo =
			grupo?.querySelector('legend')?.textContent ??
			(grupo?.getAttribute('aria-labelledby') &&
				document.getElementById(grupo.getAttribute('aria-labelledby')!)?.textContent);
		const propio = (el as HTMLInputElement).labels?.[0]?.textContent;
		const opcion = el.matches('[type=radio], [type=checkbox]');
		return ((opcion ? delGrupo || propio : propio || delGrupo) ?? '').replace(/\s+/g, ' ').trim();
	};

	$effect(() => {
		const hay = Object.values(errores ?? {}).some(Boolean);
		if (!hay) {
			campos = [];
			return;
		}
		void tick().then(() => {
			const form = caja?.closest('form');
			if (!form) return;
			const vistos = new Set<string>();
			campos = [...form.querySelectorAll<HTMLElement>('[aria-invalid="true"], .invalido input')]
				.map((el) => ({ nombre: nombreDe(el), ir: () => el.focus() }))
				.filter((c) => c.nombre && !vistos.has(c.nombre) && vistos.add(c.nombre));
		});
	});
</script>

<div class="caja" bind:this={caja} role="alert">
	{#if campos.length}
		<p class="resumen small">
			Revise:
			{#each campos as c, i (c.nombre)}
				<button type="button" class="lnk" onclick={c.ir}>{c.nombre}</button>{i < campos.length - 2
					? ', '
					: i === campos.length - 2
						? ' y '
						: '.'}
			{/each}
		</p>
	{/if}
</div>

<style>
	/* En los formularios de dos columnas (computadora) va arriba, a todo el ancho; vacío no mide nada */
	.caja {
		grid-column: 1 / -1;
	}
	.resumen {
		margin: 12px 16px 0;
		padding: 10px 12px;
		border: 1px solid var(--estado-agotado);
		border-radius: 2px;
		color: var(--estado-agotado);
	}
	.lnk {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-weight: 600;
		text-decoration: underline;
		cursor: pointer;
	}
</style>
