// Pruebas E2E (#27): npm run test:e2e. Se corren en local con Edge (el de la compu, no se descarga
// ningún navegador), a 375 px, contra la app construida y una base temporal con las 160 prendas reales.
import { defineConfig } from '@playwright/test';
import { BASE, CLAVE, PANEL, PUERTO, WHATSAPP } from './e2e/datos.ts';

const ORIGEN = `http://localhost:${PUERTO}`;

export default defineConfig({
	testDir: 'e2e',
	testMatch: '*.e2e.ts', // así Vitest no las toma
	workers: 1, // las dos pruebas comparten la base
	reporter: 'list',
	use: {
		baseURL: ORIGEN,
		channel: 'msedge',
		viewport: { width: 375, height: 812 },
		hasTouch: true,
		locale: 'es-CR'
	},
	webServer: {
		command: 'npm run build && node scripts/e2e-servidor.ts',
		url: ORIGEN,
		reuseExistingServer: false,
		timeout: 180_000,
		env: {
			PORT: String(PUERTO),
			ORIGIN: ORIGEN,
			DATABASE_PATH: BASE,
			ADMIN_PATH: PANEL,
			ADMIN_PASSWORD: CLAVE,
			E2E_WHATSAPP: WHATSAPP,
			// Sin fotos: las pruebas no suben archivos
			PUBLIC_IMG_URL: '',
			// Solo para ver en qué páginas entra a la CSP (csp.e2e.ts); sin bucket ni llaves, no sube nada
			S3_ENDPOINT: 'https://s3.e2e.test',
			// Sin bucket: dentro de Docker no hereda el de desarrollo, así la limpieza nunca toca sus fotos
			S3_BUCKET: ''
		}
	}
});
