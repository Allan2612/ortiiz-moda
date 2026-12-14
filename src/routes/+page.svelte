<script lang="ts">
	import { precio } from '#lib/precio.ts';
</script>

<svelte:head>
	<title>Ortiiz Moda Studio</title>
</svelte:head>

<main class="lado-base">
	<h1 class="t1">Ortiiz Moda Studio</h1>
	<p class="muted">Catálogo en construcción. Prendas desde {precio(3500)}.</p>
</main>

<style>
	main {
		display: grid;
		gap: 8px;
		align-content: center;
		padding: 0 16px;
	}
</style>
