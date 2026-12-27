// Galería de tatuajes en la tienda (#229): desde Inicio, la cuadrícula con las visibles y una foto grande que
// se pasa a la siguiente. Las fotos se ponen en la base para la prueba y se quitan al final.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE } from './datos.ts';

const sql = (consulta: string, ...args: unknown[]) => {
	const db = new Database(BASE);
	try {
		db.prepare(consulta).run(...args);
	} finally {
		db.close();
	}
};
test.beforeAll(() => {
	for (let i = 1; i <= 3; i++)
		sql(
			'INSERT INTO tatuaje (url, url_mini, orden, visible) VALUES (?, ?, ?, ?)',
			`fotos/00000000000005${i}0.webp`,
			`fotos/00000000000005${i}0-mini.webp`,
			i,
			i === 2 ? 0 : 1
		);
});
test.afterAll(() => sql('DELETE FROM tatuaje'));

test('a 375 px: de Inicio a la galería, solo las visibles, y una foto grande que pasa a la siguiente', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await page.goto('/');
	const muestra = page.getByRole('region', { name: 'Tatuajes' });
	await expect(muestra.getByRole('listitem')).toHaveCount(2);
	await muestra.getByRole('link', { name: 'Ver los tatuajes' }).click();
	await expect(page).toHaveURL(/\/tatuajes$/);
	await expect(page.getByRole('heading', { name: 'Tatuajes', level: 1 })).toBeVisible();

	const fotos = page.getByRole('link', { name: /^Ver grande el tatuaje/ });
	await expect(fotos).toHaveCount(2);
	await fotos.first().click();
	const visor = page.getByRole('dialog', { name: 'Tatuajes en grande' });
	await expect(visor).toBeVisible();
	await expect(visor.getByText('1 de 2')).toBeVisible();
	await page.keyboard.press('ArrowRight');
	await expect(visor.getByText('2 de 2')).toBeVisible();
	await visor.getByRole('button', { name: 'Cerrar' }).click();
	await expect(visor).toBeHidden();
});

test('Inicio: Ver todo, Mujer, Hombre y Tatuajes se ven sin bajar (#243)', async ({ page }) => {
	for (const [width, height] of [
		[375, 600],
		[1280, 720]
	]) {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		for (const name of [/^Ver todo ·/, /^Mujer \d/, /^Hombre \d/, /^Tatuajes Trabajos/])
			await expect(page.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
	}
	await page.getByRole('link', { name: /^Tatuajes Trabajos/ }).click();
	await expect(page).toHaveURL(/\/tatuajes$/);
});

test('en computadora, el menú lleva a Tatuajes y el sitemap la incluye', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto('/mujer');
	await page
		.getByRole('navigation', { name: 'Tienda' })
		.getByRole('link', { name: 'Tatuajes' })
		.click();
	await expect(page).toHaveURL(/\/tatuajes$/);
	const mapa = await (await page.request.get('/sitemap.xml')).text();
	expect(mapa).toContain('/tatuajes</loc>');
});
