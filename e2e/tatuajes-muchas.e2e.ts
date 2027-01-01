// Tatuajes sin tope de fotos (#260): con 100 fotos el panel guarda sin quejarse y la tienda muestra de a 24 con
// "Ver más" (?ver=N, D-040), que también funciona sin JavaScript. Las fotos se ponen en la base y se quitan.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const clave = (i: number) => `fotos/${(0x9000 + i).toString(16).padStart(16, '0')}`;
const usar = <T>(f: (db: Database.Database) => T) => {
	const db = new Database(BASE);
	try {
		return f(db);
	} finally {
		db.close();
	}
};
test.beforeAll(() =>
	usar((db) => {
		db.prepare('DELETE FROM tatuaje').run();
		const poner = db.prepare(
			'INSERT INTO tatuaje (url, url_mini, orden, visible) VALUES (?, ?, ?, 1)'
		);
		for (let i = 0; i < 100; i++) poner.run(`${clave(i)}.webp`, `${clave(i)}-mini.webp`, i);
	})
);
test.afterAll(() => usar((db) => db.prepare('DELETE FROM tatuaje').run()));

test('la tienda muestra 24 y "Ver más" trae las siguientes, sin perderlas al volver', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/tatuajes');
	await expect(page.getByText('100 fotos de trabajos del estudio.')).toBeVisible();
	const fotos = page.getByRole('link', { name: /^Ver grande el tatuaje/ });
	await expect(fotos).toHaveCount(24);
	await expect(page.getByText('Mostrando 24 de 100')).toBeVisible();
	await page.getByRole('link', { name: 'Ver más fotos' }).click();
	await expect(fotos).toHaveCount(48);
	await expect(page).toHaveURL(/\/tatuajes\?ver=48$/);
	// La foto 30 se abre grande y dice de cuántas
	await expect(fotos.nth(29)).toHaveAccessibleName('Ver grande el tatuaje 30 de 100');
	await page.reload();
	await expect(fotos).toHaveCount(48);
	for (let i = 0; i < 3; i++) await page.getByRole('link', { name: 'Ver más fotos' }).click();
	await expect(fotos).toHaveCount(100);
	await expect(page.getByRole('link', { name: 'Ver más fotos' })).toHaveCount(0);
});

test('el panel guarda la galería con 100 fotos, sin tope', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
	await page.goto(`${PANEL}/tatuajes`);
	await expect(page.getByText('100 fotos', { exact: true })).toBeVisible();
	await expect(page.getByText(/de 60/)).toHaveCount(0);
	await page.getByRole('button', { name: 'Guardar cambios' }).click();
	await expect(page.getByText('Se guardó la galería.')).toBeVisible();
	expect(usar((db) => db.prepare('SELECT count(*) AS n FROM tatuaje').get())).toEqual({ n: 100 });
});

test.describe('sin JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('"Ver más" es un link que trae la tanda siguiente', async ({ page }) => {
		await page.goto('/tatuajes');
		await expect(page.getByRole('link', { name: /^Ver grande el tatuaje/ })).toHaveCount(24);
		await page.getByRole('link', { name: 'Ver más fotos' }).click();
		await expect(page).toHaveURL(/\?ver=48$/);
		await expect(page.getByRole('link', { name: /^Ver grande el tatuaje/ })).toHaveCount(48);
	});
});
