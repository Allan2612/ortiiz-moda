// T7 · Bolsa (RT-07, RT-08). Las líneas están en el navegador; el servidor solo da el contacto.
import { base } from '#lib/server/db/index.ts';
import { contacto } from '#lib/server/tienda.ts';

export const load = () => ({ contacto: contacto(base()) });
