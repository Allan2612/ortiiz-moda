<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { cargarBolsa } from '#lib/bolsa.svelte.ts';

	let { children } = $props();
	onMount(cargarBolsa);
</script>

{@render children()}
