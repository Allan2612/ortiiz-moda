<!-- Una venta en una lista (historial y "Últimas ventas" del resumen): la primera prenda, cuántas más,
     clienta y pago, y el total. Las anuladas se ven tachadas. -->
<script lang="ts">
	import { precio } from '#lib/precio.ts';
	import { NOMBRE_PAGO, type Pago } from '#lib/ventas.ts';

	let {
		href,
		venta: v,
		dia = ''
	}: {
		href: string;
		venta: {
			total: number;
			pago: Pago;
			clienta: string | null;
			anulada: boolean;
			primera: string;
			mas: number;
		};
		/** "Hoy", "Ayer"… cuando la lista no va agrupada por día */
		dia?: string;
	} = $props();
</script>

<a class="fila" {href}>
	<span class="texto">
		<span class="small prenda" class:anulada={v.anulada}>{v.primera}</span>
		<span class="meta">
			{#if v.anulada}<span class="tag">Anulada</span>{/if}
			{[dia, v.mas ? `y ${v.mas} más` : '', v.clienta ?? '', NOMBRE_PAGO[v.pago]]
				.filter(Boolean)
				.join(' · ')}
		</span>
	</span>
	<span class="small num total" class:anulada={v.anulada}>{precio(v.total)}</span>
</a>

<style>
	.fila {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 60px;
		padding: 8px 16px;
		border-bottom: 1px solid var(--line);
		color: inherit;
		text-decoration: none;
	}
	.texto {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.prenda {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.meta {
		color: var(--muted);
		font-size: 12px;
		line-height: 16px;
	}
	.total {
		flex: none;
	}
	.anulada {
		text-decoration: line-through;
		color: var(--muted);
	}
</style>
