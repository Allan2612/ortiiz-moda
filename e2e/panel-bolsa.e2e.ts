// La bolsa como panel lateral (#168), a 375 px: el ícono la abre encima de la página, Esc y la × la cierran
// volviendo en el historial, y con Ctrl el ícono sigue siendo un link a /bolsa.
import { expect, test } from '@playwright/test';

test('el ícono de la bolsa abre el panel y Esc o la × lo cierran', async ({ page }) => {
	await page.goto('/p/MV-001');
	await page.getByRole('radio', { name: 'M', exact: true }).check({ force: true });
	await page.getByRole('button', { name: /Agregar a la bolsa/ }).click();

	const icono = page.getByRole('link', { name: /^Bolsa, 1 prenda/ });
	await icono.click();
	const panel = page.getByRole('dialog', { name: 'Tu bolsa' });
	await expect(panel.getByRole('heading', { level: 1 })).toHaveText('Tu bolsa');
	await expect(panel.getByRole('link', { name: 'Vestido color café' })).toBeVisible();
	await expect(page).toHaveURL(/\/bolsa$/);

	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();
	await expect(page).toHaveURL(/\/p\/MV-001$/);

	await icono.click();
	await panel.getByRole('button', { name: 'Cerrar la bolsa' }).click();
	await expect(panel).toBeHidden();
	await expect(page).toHaveURL(/\/p\/MV-001$/);
});

test('con Ctrl el ícono abre la página de la bolsa, no el panel', async ({ page, context }) => {
	await page.goto('/mujer');
	const nueva = context.waitForEvent('page');
	await page.getByRole('link', { name: /^Bolsa/ }).click({ modifiers: ['ControlOrMeta'] });
	await expect(await nueva).toHaveURL(/\/bolsa$/);
	await expect(page.getByRole('dialog')).toHaveCount(0);
});
