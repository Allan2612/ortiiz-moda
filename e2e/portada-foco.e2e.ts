// Punto de interés de la portada (#134, #142): con teclado, dos barras nativas mueven el punto; "Listo"
// devuelve el foco a "Ajustar" y lo elegido se guarda. Sin S3 en las pruebas, la subida se simula (el permiso
// y el PUT); al final se deja el catálogo como estaba.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const CLAVE_PORTADA = 'fotos/0123456789abcdef.webp';
let antes: { portada_url: string | null; portada_foco: string | null };

function catalogo1() {
	const db = new Database(BASE);
	const fila = db.prepare('SELECT portada_url, portada_foco FROM catalogo WHERE id = 1').get();
	db.close();
	return fila as typeof antes;
}

function guardar(portada: string | null, foco: string | null) {
	const db = new Database(BASE);
	db.prepare('UPDATE catalogo SET portada_url = ?, portada_foco = ? WHERE id = 1').run(
		portada,
		foco
	);
	db.close();
}

test.beforeAll(() => {
	antes = catalogo1();
	guardar(null, null);
});

test.afterAll(() => guardar(antes.portada_url, antes.portada_foco));

test('las barras mueven el punto con el teclado y se guarda', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas$`));

	await page.route(`**${PANEL}/fotos`, (r) =>
		r.fulfill({
			json: {
				foto: { clave: CLAVE_PORTADA, url: 'https://s3.e2e.test/foto' },
				mini: { clave: 'fotos/0123456789abcdef-m.webp', url: 'https://s3.e2e.test/mini' },
				encabezados: {}
			}
		})
	);
	await page.route('https://s3.e2e.test/**', (r) =>
		r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' } })
	);

	await page.goto(`${PANEL}/catalogos/1`);
	await page.getByLabel('Elegir foto').setInputFiles('static/icono-192.png');
	const ajustar = page.getByRole('button', { name: 'Ajustar' });
	await ajustar.click();
	await expect(ajustar).toHaveAttribute('aria-expanded', 'true');

	const horizontal = page.getByRole('slider', { name: 'Horizontal' });
	const vertical = page.getByRole('slider', { name: 'Vertical' });
	await expect(horizontal).toHaveAttribute('aria-valuetext', '50 % desde la izquierda');
	await horizontal.focus();
	await page.keyboard.press('End');
	await vertical.focus();
	await page.keyboard.press('Home');
	await expect(vertical).toHaveAttribute('aria-valuetext', '0 % desde arriba');

	await page.getByRole('button', { name: 'Listo' }).click();
	await expect(ajustar).toBeFocused();

	await page.getByRole('button', { name: 'Guardar cambios' }).click();
	await expect.poll(() => catalogo1().portada_foco).toBe('{"x":1,"y":0}');
	expect(catalogo1().portada_url).toBe(CLAVE_PORTADA);
});
