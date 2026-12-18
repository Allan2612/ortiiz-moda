<!-- Tallas como botones cuadrados (RT-05). Son radios de verdad: teclado y lectores de pantalla
     los entienden sin trucos. Las agotadas se tachan y van punteadas, no solo con color (RT-10). -->
<script lang="ts">
	let {
		tallas,
		elegida = $bindable(),
		nombre = 'talla',
		titulo = 'Talla'
	}: {
		tallas: { talla: string; agotada?: boolean }[];
		elegida?: string;
		nombre?: string;
		titulo?: string;
	} = $props();
</script>

<fieldset>
	<legend class="t3">{titulo}</legend>
	<div class="tallas">
		{#each tallas as t (t.talla)}
			<label class:ancha={t.talla.length > 3} class:agotada={t.agotada}>
				<input
					type="radio"
					name={nombre}
					value={t.talla}
					disabled={t.agotada}
					bind:group={elegida}
				/>
				{t.talla}
				{#if t.agotada}<span class="solo-lectores">, agotada</span>{/if}
			</label>
		{/each}
	</div>
</fieldset>

<style>
	fieldset {
		border: 0;
	}
	legend {
		margin-bottom: 10px;
	}
	.tallas {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	label {
		display: grid;
		place-items: center;
		min-width: 48px;
		height: 48px;
		padding: 0 6px;
		border: 1px solid var(--line);
		border-radius: 2px;
		background: var(--surface);
		font:
			500 14px/1 'DM Sans',
			sans-serif;
		cursor: pointer;
	}
	.ancha {
		padding: 0 14px;
	}
	input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	label {
		transition:
			background-color var(--rapido),
			border-color var(--rapido);
	}
	/* La elegida late una vez (#166) */
	label:has(input:checked) {
		animation: pulso 300ms var(--curva);
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}
	label:has(input:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	.agotada {
		background: transparent;
		border-style: dashed;
		color: var(--muted);
		text-decoration: line-through;
		cursor: not-allowed;
	}
</style>
