// Galería de tatuajes en el panel (#228): subir una foto, ocultarla y guardar. Sin S3 en las pruebas, la
// subida se simula (el permiso y el PUT), como en portadas.e2e.ts; al final la galería queda vacía.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const FOTO = 'fotos/00000000000003a0.webp';
// Un PNG de 1×1
const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
	'base64'
);

const filas = () => {
	const db = new Database(BASE);
	try {
		return db.prepare('SELECT url, visible FROM tatuaje ORDER BY orden').all();
	} finally {
		db.close();
	}
};
test.afterAll(() => {
	const db = new Database(BASE);
	db.prepare('DELETE FROM tatuaje').run();
	db.close();
});

test.use({ viewport: { width: 375, height: 812 } });

test('subir una foto, ocultarla y guardar la galería', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
	await page.route(`**${PANEL}/fotos`, (r) =>
		r.fulfill({
			json: {
				foto: { clave: FOTO, url: 'https://s3.e2e.test/foto' },
				mini: { clave: FOTO.replace('.webp', '-mini.webp'), url: 'https://s3.e2e.test/mini' },
				encabezados: {}
			}
		})
	);
	await page.route('https://s3.e2e.test/**', (r) =>
		r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' } })
	);

	await page
		.getByRole('navigation', { name: 'Secciones del panel' })
		.getByRole('link', { name: 'Tatuajes' })
		.click();
	// La sección abre en la agenda; la galería es la otra pestaña (D-102)
	await page
		.getByRole('navigation', { name: 'Tatuajes' })
		.getByRole('link', { name: 'Galería' })
		.click();
	await expect(page.getByRole('heading', { name: 'Tatuajes', level: 1 })).toBeVisible();
	const zona = page.getByRole('region', { name: 'Fotos' });
	await expect(zona.getByText('0 fotos', { exact: true })).toBeVisible(); // sin tope (#260)

	await zona.locator('input[type="file"]').setInputFiles({
		name: 'tatuaje.png',
		mimeType: 'image/png',
		buffer: PNG
	});
	const foto = page.getByRole('button', { name: 'Foto 1: opciones' });
	await expect(foto).toBeEnabled();
	await foto.click();
	const menu = page.getByRole('dialog');
	await expect(menu.getByRole('button', { name: 'Hacer principal' })).toHaveCount(0);
	await menu.getByRole('button', { name: 'Ocultar en la tienda' }).click();
	await menu.getByRole('button', { name: 'Cancelar' }).click();
	await expect(page.getByRole('button', { name: 'Foto 1, oculta: opciones' })).toBeVisible();
	await expect(zona.getByText('Oculta', { exact: true })).toBeVisible();

	await page.getByRole('button', { name: 'Guardar cambios' }).click();
	await expect(page.getByText('Se guardó la galería.')).toBeVisible();
	expect(filas()).toEqual([{ url: FOTO, visible: 0 }]);

	// Al volver, sigue oculta
	await page.reload();
	await expect(page.getByRole('button', { name: 'Foto 1, oculta: opciones' })).toBeVisible();
});
