// T7 · Bolsa (RT-07, RT-08, RP-03). Las líneas están en el navegador; el servidor da el contacto y las
// promos de hoy, que la bolsa calcula con lib/promos.ts.
import { base } from '#lib/server/db/index.ts';
import { promosVigentes } from '#lib/server/promos.ts';
import { contacto } from '#lib/server/tienda.ts';

export const load = () => ({ contacto: contacto(base()), promos: promosVigentes(base()) });
