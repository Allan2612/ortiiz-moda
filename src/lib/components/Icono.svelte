<!-- Íconos de línea de las maquetas. Siempre decorativos: el nombre lo lleva el botón o enlace. -->
<script lang="ts">
	const TRAZOS = {
		atras: ['M15 5l-7 7 7 7'],
		bolsa: ['M5.5 8h13l-1 12.5h-11z', 'M9 8V6.5a3 3 0 0 1 6 0V8'],
		sol: [
			'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z',
			'M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'
		],
		luna: ['M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z'],
		mas: ['M12 5v14M5 12h14'],
		buscar: ['M11 4.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z', 'M20 20l-4.2-4.2'],
		tienda: ['M4 9.5L5.5 4.5h13L20 9.5M4.5 9.5v10h15v-10M4 9.5h16M9.5 19.5v-5h5v5'],
		abajo: ['M6 9l6 6 6-6'],
		cerrar: ['M6 6l12 12M18 6L6 18'],
		menos: ['M5 12h14'],
		check: ['M5 12.5l4.5 4.5L19 7.5'],
		whatsapp: [
			'M4 20l1.2-3.8A8.5 8.5 0 1 1 8 19z',
			'M9 8.8c.2 3 3 5.9 6.2 6.2l1.3-1.6-2.1-1-1 .9c-1.1-.5-1.9-1.3-2.4-2.4l.9-1-1-2.1z'
		]
	};

	let { nombre, tamano = 22 }: { nombre: keyof typeof TRAZOS; tamano?: number } = $props();
</script>

<svg
	viewBox="0 0 24 24"
	width={tamano}
	height={tamano}
	aria-hidden="true"
	fill="none"
	stroke="currentColor"
	stroke-width="1.6"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{#each TRAZOS[nombre] as d (d)}<path {d} />{/each}
</svg>
