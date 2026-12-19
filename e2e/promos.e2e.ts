// Promos en el panel (#44): crear, ver en la lista y apagar sin JavaScript; la vista previa con JavaScript.
import { expect, test, type Page } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: /Entrar/ }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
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

test('una promo nueva va por pasos, con las prendas de a 24 (#210)', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/promos/nueva`);
	const siguiente = page.getByRole('button', { name: /^Siguiente/ });
	const prendas = page.getByRole('region', { name: '¿A qué aplica?' });

	// Solo el primer paso abierto; los demás, con su título
	await expect(page.getByLabel('Lleva', { exact: true })).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Póngale nombre' })).toBeVisible();
	await page.getByRole('radio', { name: /^Combo/ }).check();
	await siguiente.click();

	// Sin el precio no deja seguir; Enter en el campo también avanza
	await siguiente.click();
	await expect(page.getByLabel('Por', { exact: true })).toBeFocused();
	await expect(page.getByText('Escriba el precio del combo')).toBeVisible();
	await page.getByLabel('Por', { exact: true }).fill('6000');
	await page.getByLabel('Por', { exact: true }).press('Enter');
	await expect(page.getByRole('heading', { name: '¿A qué aplica?' })).toBeFocused();

	// De a 24, y lo elegido no se pierde al buscar ni al filtrar
	await prendas.getByText('Prendas', { exact: true }).click();
	const filas = prendas.getByRole('checkbox');
	await expect(filas).toHaveCount(24);
	await prendas.getByRole('button', { name: 'Ver más prendas' }).click();
	await expect(filas).toHaveCount(48);
	await filas.nth(30).check();
	await prendas.getByRole('radiogroup').getByText('Hombre').click();
	await expect(prendas.getByText('Mostrando 24 de 34')).toBeVisible();
	await filas.first().check();
	await prendas.getByRole('searchbox').fill('zzz');
	await expect(prendas.getByText('No hay prendas con "zzz".')).toBeVisible();
	await prendas.getByRole('button', { name: 'Borrar la búsqueda' }).click();
	await prendas.getByText(/^Elegidas/).click();
	await expect(filas).toHaveCount(2);

	await siguiente.click();
	await siguiente.click();
	const vista = page.getByRole('region', { name: 'Así se verá' });
	await expect(vista).toContainText('Promo 2 × ₡6.000');
	await page.getByLabel('Nombre', { exact: true }).fill('Combo por pasos');
	await page.getByRole('button', { name: 'Crear promo' }).click();
	await expect(page.getByRole('status')).toHaveText('Se creó "Combo por pasos".');
	await expect(page.getByRole('link', { name: /Combo por pasos/ })).toContainText(
		'Combo 2 por ₡6.000'
	);

	// Al editar está todo abierto, con la vista previa al escribir
	await page.getByRole('link', { name: /Combo por pasos/ }).click();
	await expect(page.getByRole('button', { name: 'Guardar cambios' })).toBeVisible();
	await page.getByLabel('Por', { exact: true }).fill('');
	await expect(vista).toContainText('Complete los números del tipo');
	await page.getByLabel('Por', { exact: true }).fill('5000');
	await expect(vista).toContainText('Promo 2 × ₡5.000');
});

test('todos los campos de texto tienen un ejemplo (#210)', async ({ page }) => {
	const sinEjemplo = () =>
		page.locator('input, textarea').evaluateAll((campos) =>
			(campos as HTMLInputElement[])
				.filter((c) => /^(text|search|tel|password|number|email|url|textarea)$/.test(c.type))
				.filter((c) => !c.placeholder)
				.map((c) => c.name || c.id)
		);
	await page.goto(`${PANEL}/entrar`);
	expect(await sinEjemplo()).toEqual([]);
	await entrar(page);
	for (const ruta of [
		'/productos',
		'/productos/nuevo',
		'/productos/1',
		'/productos/1/existencias',
		'/productos/etiquetas?producto=1',
		'/catalogos/nuevo',
		'/catalogos/1',
		'/catalogos/1/agregar',
		'/promos/1',
		'/ventas/nueva',
		'/ventas/historial',
		'/ajustes',
		'/ajustes/contrasena',
		'/ajustes/tipos'
	]) {
		const r = await page.goto(`${PANEL}${ruta}`);
		expect(r?.status(), ruta).toBe(200);
		expect(await sinEjemplo(), ruta).toEqual([]);
	}
	await page.goto('/todo');
	expect(await sinEjemplo()).toEqual([]);
});
