// Valores de prueba de las E2E (#27). Solo sirven para la base temporal que arma scripts/e2e-servidor.ts.
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const PUERTO = 4173;
export const PANEL = '/panel-pruebas-e2e';
export const CLAVE = 'clave-de-prueba-e2e';
/** WhatsApp de prueba: no se manda nada, solo se revisa el link */
export const WHATSAPP = '50688880000';
export const BASE = join(tmpdir(), 'ortiiz-e2e.db');
