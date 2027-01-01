<!-- Íconos de línea de las maquetas. Siempre decorativos: el nombre lo lleva el botón o enlace. -->
<script lang="ts">
	const TRAZOS = {
		atras: ['M15 5l-7 7 7 7'],
		siguiente: ['M9 5l7 7-7 7'],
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
		arriba: ['M6 15l6-6 6 6'],
		calendario: ['M4 6h16v14H4zM4 10h16M9 3v4M15 3v4'],
		// Dos hojas, una encima de otra
		copiar: ['M9 9h11v11H9z', 'M15 9V4H4v11h5'],
		grafico: ['M4 20V11M10 20V5M16 20v-7M21 20H3'],
		percha: ['M10 5.5a2 2 0 1 1 2 2v1.5M12 9l8.5 6.5h-17z'],
		// Una foto: marco, montaña y sol (la galería de tatuajes)
		galeria: ['M4 5h16v14H4z', 'M4 16l5-5 4 4 2-2 5 5', 'M15.5 8.5a1 1 0 1 0 0 .01'],
		cuadros: ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
		candado: [
			'M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5z',
			'M8 10.5V7.5a4 4 0 0 1 8 0v3'
		],
		// Seis puntos: el trazo grueso los vuelve redondos
		arrastrar: [
			'M9 5.4a.6.6 0 1 0 0 1.2a.6.6 0 1 0 0-1.2zM15 5.4a.6.6 0 1 0 0 1.2a.6.6 0 1 0 0-1.2zM9 11.4a.6.6 0 1 0 0 1.2a.6.6 0 1 0 0-1.2zM15 11.4a.6.6 0 1 0 0 1.2a.6.6 0 1 0 0-1.2zM9 17.4a.6.6 0 1 0 0 1.2a.6.6 0 1 0 0-1.2zM15 17.4a.6.6 0 1 0 0 1.2a.6.6 0 1 0 0-1.2z'
		],
		cerrar: ['M6 6l12 12M18 6L6 18'],
		derecha: ['M9 6l6 6-6 6'],
		ajustes: [
			'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
			'M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8'
		],
		salir: ['M14 4.5H6.5v15H14M10 12h10M16.5 8.5L20 12l-3.5 3.5'],
		menos: ['M5 12h14'],
		// Triángulo con signo de admiración: las preguntas antes de borrar o salir sin guardar
		aviso: ['M12 4.5l8.5 15h-17z', 'M12 10v4M12 16.8v.01'],
		check: ['M5 12.5l4.5 4.5L19 7.5'],
		whatsapp: [
			'M4 20l1.2-3.8A8.5 8.5 0 1 1 8 19z',
			'M9 8.8c.2 3 3 5.9 6.2 6.2l1.3-1.6-2.1-1-1 .9c-1.1-.5-1.9-1.3-2.4-2.4l.9-1-1-2.1z'
		],
		flecha: ['M5 12h14M13 6l6 6-6 6'],
		regalo: [
			'M4 9h16v11H4z',
			'M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z'
		],
		instagram: [
			'M8.5 4h7A4.5 4.5 0 0 1 20 8.5v7a4.5 4.5 0 0 1-4.5 4.5h-7A4.5 4.5 0 0 1 4 15.5v-7A4.5 4.5 0 0 1 8.5 4z',
			'M12 8.2a3.8 3.8 0 1 0 0 7.6a3.8 3.8 0 1 0 0-7.6z',
			'M17 6.4a.6.6 0 1 0 0 1.2a.6.6 0 1 0 0-1.2z'
		],
		facebook: [
			'M14.5 20.5v-7.5h2.6l.4-3h-3V8.3c0-.9.3-1.5 1.6-1.5h1.6V4.1a19 19 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4V10H9v3h2.5v7.5'
		],
		tiktok: ['M13.5 4v10.8a3.3 3.3 0 1 1-3.3-3.3', 'M13.5 4c.4 2.4 2.1 4.1 4.7 4.3']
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
