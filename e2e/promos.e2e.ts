// Promos en el panel (#44): crear, ver en la lista y apagar sin JavaScript; la vista previa con JavaScript.
import { expect, test, type Page } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: /Entrar/ }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/productos`));
}

test.describe('sin JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('crear un 3×2 por catálogo, verlo en Activas y apagarlo de un toque', async ({ page }) => {
		await entrar(page);
		await page
			.getByRole('navigation', { name: 'Secciones del panel' })
			.getByRole('link', { name: 'Promos' })
			.click();
		await page.getByRole('link', { name: 'Promo', exact: true }).click();

		// Sin elegir catálogo: el servidor avisa al lado del campo
		await page.getByLabel('Nombre', { exact: true }).fill('3×2 en blusas');
		await page.getByRole('button', { name: 'Crear promo' }).click();
		await expect(page.getByText('Elija al menos un catálogo')).toBeVisible();

		// Los campos de cada tipo se muestran con CSS según el elegido
		await expect(page.getByLabel('Lleva', { exact: true })).toBeVisible();
		await expect(page.getByLabel('Precio nuevo', { exact: true })).toBeHidden();

		await page.getByText('Otoño / Invierno').first().click();
		await page.getByRole('button', { name: 'Crear promo' }).click();
		await expect(page.getByRole('status')).toHaveText('Se creó "3×2 en blusas".');

		const activas = page.getByRole('region', { name: 'Activas' });
		await expect(activas.getByRole('link', { name: /3×2 en blusas/ })).toContainText(
			'Lleva 3, paga 2 · Otoño / Invierno'
		);

		await activas.getByRole('switch', { name: 'Activa: 3×2 en blusas' }).click();
		const apagadas = page.getByRole('region', { name: 'Apagadas y terminadas' });
		await expect(apagadas.getByRole('switch', { name: 'Activa: 3×2 en blusas' })).toHaveAttribute(
			'aria-checked',
			'false'
		);
	});
});

test('la vista previa calcula con promos.ts al escribir', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/promos/nueva`);
	const vista = page.getByRole('region', { name: 'Así se verá' });
	await expect(vista).toContainText('En la bolsa, con 3 prendas de ₡3.500: Promo 3×2 −₡3.500');

	await page.getByRole('radio', { name: /^Combo/ }).check();
	await expect(vista).toContainText('Complete los números del tipo');
	await page.getByLabel('Por', { exact: true }).fill('6000');
	await expect(vista).toContainText('Promo 2 × ₡6.000 −₡1.000');
});
