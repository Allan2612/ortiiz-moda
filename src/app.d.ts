// Tipos globales de SvelteKit: https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Locals {
			/** Solo en rutas del panel: hay una sesión válida */
			conSesion?: boolean;
		}
		interface PageState {
			/** La bolsa abierta como panel lateral (#168): los datos de /bolsa */
			bolsa?: import('./routes/bolsa/$types').PageData;
		}
	}
}

export {};
