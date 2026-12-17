// Tienda en pantallas grandes (#135): menú con buscador arriba, "Agregar a la bolsa" junto a las tallas (no
// en la barra de abajo), bolsa en dos columnas y 6 columnas de prendas desde 1800 px.
import { expect, test } from '@playwright/test';

test.describe('a 1440 px', () => {
	test.use({ viewport: { width: 1440, height: 900 }, hasTouch: false });

	test('el buscador del menú encuentra por número y por nombre sin tildes', async ({ page }) => {
		await page.goto('/');
		const buscar = page.getByRole('searchbox', { name: 'Buscar prendas' });
		await expect(buscar).toHaveCount(1);
		await buscar.fill('mv-001');
		await buscar.press('Enter');
		await expect(page).toHaveURL(/\/todo\?q=mv-001$/);
		await expect(page.getByRole('heading', { name: 'Buscar', level: 1 })).toBeVisible();
		await expect(page.getByRole('link', { name: /Vestido color café/ })).toHaveCount(1);

		await page.goto('/todo?q=CAFE');
		await expect(page.getByRole('searchbox', { name: 'Buscar prendas' })).toHaveValue('CAFE');
		await page.goto('/todo?q=nada-que-se-llame-asi');
		await expect(page.getByRole('heading', { name: /No encontramos/ })).toBeVisible();
	});

	test('agregar a la bolsa va junto a las tallas y la bolsa tiene el resumen a la derecha', async ({
		page
	}) => {
		await page.goto('/p/MV-001');
		const agregar = page.getByRole('button', { name: /Agregar a la bolsa/ });
		await expect(agregar).toHaveCount(1); // la de la barra de abajo no se dibuja
		const boton = await agregar.boundingBox();
		expect(boton!.y + boton!.height).toBeLessThan(900); // sin bajar: arriba, en la ficha
		await page.getByRole('radio', { name: 'M', exact: true }).check({ force: true });
		await agregar.click();
		await page.getByRole('link', { name: 'Ver bolsa' }).click();

		const lineas = await page.locator('.lineas').boundingBox();
		const resumen = await page
			.getByRole('complementary', { name: 'Resumen del pedido' })
			.boundingBox();
		expect(resumen!.x).toBeGreaterThan(lineas!.x + lineas!.width - 1);
		await page.evaluate(() => localStorage.clear());
	});
});

test('a 1920 px las prendas van en 6 columnas y a 375 px el buscador está en Todo', async ({
	page
}) => {
	await page.setViewportSize({ width: 1920, height: 1080 });
	await page.goto('/todo');
	const columnas = await page
		.locator('.grilla')
		.evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
	expect(columnas).toBe(6);

	await page.setViewportSize({ width: 375, height: 812 });
	await expect(page.getByRole('searchbox', { name: 'Buscar prendas' })).toHaveCount(1);
	await expect(page.getByRole('navigation', { name: 'Tienda' })).toBeHidden();
});
