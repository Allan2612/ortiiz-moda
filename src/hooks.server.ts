import type { ServerInit } from '@sveltejs/kit/hooks';
import { base } from '#lib/server/db/index.ts';

// Migra la base al arrancar el servidor, no en la primera visita
export const init: ServerInit = () => {
	base();
};
