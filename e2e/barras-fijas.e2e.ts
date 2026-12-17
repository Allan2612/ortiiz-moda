// Barras fijas que no tapan (#153, RNF-01): a 375 px, el menú "Más opciones" de la última prenda de un
// catálogo queda entero encima de "Guardar cambios" y se puede tocar. El de "+ Venta" está en ventas.e2e.ts.
import { expect, test } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

test('el menú de la última prenda queda encima de "Guardar cambios"', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	await page.goto(`${PANEL}/catalogos/8`); // Shorts: 6 prendas, todas en la primera tanda
	await page
		.getByLabel(/^Más opciones para/)
		.last()
		.click();
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

	const quitar = page.getByRole('button', { name: 'Quitar del catálogo' });
	const caja = (await quitar.boundingBox())!;
	const barra = (await page.locator('.barra').boundingBox())!;
	expect(caja.y).toBeGreaterThanOrEqual(0);
	expect(caja.x + caja.width).toBeLessThanOrEqual(375);
	expect(caja.y + caja.height).toBeLessThanOrEqual(barra.y);
	// El toque cae en el botón y no en la barra
	await quitar.click({ trial: true });
});
