<svelte:head>
	<title>Panel · Ortiiz Moda</title>
</svelte:head>

<main>
	<h1>Panel</h1>
	<p>Aquí van los productos, catálogos y ajustes (fase 3).</p>
	<form method="POST" action="?/salir">
		<button>Salir</button>
	</form>
</main>

<style>
	/* Solo estructura; el panel real llega en la fase 3 */
	main {
		padding: 1.5rem 1.25rem;
	}
	button {
		min-height: 44px;
		padding: 0 1.25rem;
		font: inherit;
	}
</style>
