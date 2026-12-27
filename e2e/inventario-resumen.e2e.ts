// Bloque Inventario del resumen de Ventas (#226): cada cuenta lleva a Productos con ese filtro y el mismo número.
import { expect, test } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

test('tocar "Visibles" en Inventario abre Productos con ese filtro y la misma cuenta', async ({
	page
}) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	const bloque = page.getByRole('region', { name: 'Inventario' });
	const visibles = bloque.getByRole('link', { name: /^Visibles \d+/ });
	const n = (await visibles.textContent())!.match(/\d+/)![0];
	await visibles.click();
	await expect(page).toHaveURL(/productos\?filtro=visibles/);
	await expect(
		page.getByRole('navigation', { name: 'Filtrar' }).getByRole('link', { name: /^Visibles/ })
	).toHaveText(new RegExp(`Visibles · ${n}`));
});
