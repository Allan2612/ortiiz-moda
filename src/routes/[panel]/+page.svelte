<svelte:head>
	<title>Panel · Ortiiz Moda</title>
</svelte:head>

<main class="lado-base">
	<div class="caja">
		<h1 class="t1">Panel</h1>
		<p class="muted">Aquí van los productos, catálogos y ajustes (fase 3).</p>
		<form method="POST" action="?/salir">
			<button class="btn sec peq">Salir</button>
		</form>
	</div>
</main>

<style>
	.caja {
		display: grid;
		gap: 1rem;
		justify-items: start;
		padding: 1.5rem 1rem;
	}
</style>
