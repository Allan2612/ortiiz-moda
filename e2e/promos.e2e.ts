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

test('una promo nueva va por pasos: a qué aplica antes de cuánto (#210, #223)', async ({
	page
}) => {
	await entrar(page);
	await page.goto(`${PANEL}/promos/nueva`);
	const siguiente = page.getByRole('button', { name: /^Siguiente/ });
	const prendas = page.getByRole('region', { name: '¿A qué aplica?' });

	// Solo el primer paso abierto; los demás, con su título
	await expect(page.getByLabel('Lleva', { exact: true })).toHaveCount(0);
	await expect(page.getByRole('heading', { name: '¿De cuánto?' })).toBeVisible();
	await page.getByRole('radio', { name: /^Combo/ }).check();
	await siguiente.click();
	await expect(page.getByRole('heading', { name: '¿A qué aplica?' })).toBeFocused();

	// Sin prendas no deja seguir
	await prendas.getByText('Prendas', { exact: true }).click();
	await siguiente.click();
	await expect(page.getByText('Elija al menos una prenda')).toBeVisible();

	// Se eligen en la ventana (D-099): de a 24, y lo elegido no se pierde al buscar ni al filtrar
	await prendas.getByRole('button', { name: 'Elegir prendas' }).click();
	const ventana = page.getByRole('dialog', { name: 'Prendas de la promo' });
	const filas = ventana.getByRole('option');
	await expect(filas).toHaveCount(24);
	await ventana.getByRole('button', { name: 'Ver más prendas' }).click();
	await expect(filas).toHaveCount(48);
	await filas.nth(30).click();
	await ventana.getByText('Hombre', { exact: true }).click();
	await expect(ventana.getByText('Mostrando 24 de 34')).toBeVisible();
	await filas.first().click();
	await ventana.getByRole('combobox').fill('zzz');
	await expect(ventana.getByText('No hay prendas con "zzz".')).toBeVisible();
	await ventana.getByRole('button', { name: 'Borrar la búsqueda' }).click();
	await ventana.getByText(/^Elegidas/).click();
	await expect(filas).toHaveCount(2);
	await ventana.getByRole('button', { name: 'Listo · 2 elegidas' }).click();
	await expect(ventana).toHaveCount(0);
	// Y quedan a la vista bajo "A qué aplica"
	await expect(prendas.getByRole('list', { name: '2 elegidas' }).getByRole('listitem')).toHaveCount(
		2
	);

	// De cuánto: ya dice cuántas prendas y sus precios; es el último paso
	await siguiente.click();
	const cuanto = page.getByRole('region', { name: '¿De cuánto?' });
	await expect(page.getByRole('heading', { name: '¿De cuánto?' })).toBeFocused();
	await expect(cuanto).toContainText(/2 prendas de ₡/);
	const crear = page.getByRole('button', { name: 'Crear promo' });
	await crear.click();
	await expect(page.getByLabel('Por', { exact: true })).toBeFocused();
	await expect(page.getByText('Escriba el precio del combo')).toBeVisible();
	await page.getByLabel('Por', { exact: true }).fill('6000');

	// El nombre se propone solo y la vista previa usa una prenda de verdad
	const nombre = page.getByLabel('Nombre', { exact: true });
	await expect(nombre).toHaveValue('Promo 2 × ₡6.000 en 2 prendas');
	const vista = page.getByRole('region', { name: 'Así se verá' });
	await expect(vista).toContainText('Promo 2 × ₡6.000');
	await expect(vista).not.toContainText('Prenda de ejemplo');
	await nombre.fill('Combo por pasos');
	await crear.click();
	await expect(page.getByRole('status')).toHaveText('Se creó "Combo por pasos".');
	await expect(page.getByRole('link', { name: /Combo por pasos/ })).toContainText(
		'Combo 2 por ₡6.000'
	);

	// Al editar está todo abierto, con la vista previa al escribir, y el nombre no se cambia solo
	await page.getByRole('link', { name: /Combo por pasos/ }).click();
	await expect(page.getByRole('button', { name: 'Guardar cambios' })).toBeVisible();
	await page.getByLabel('Por', { exact: true }).fill('');
	await expect(vista).toContainText('Complete los números del tipo');
	await page.getByLabel('Por', { exact: true }).fill('5000');
	await expect(vista).toContainText('Promo 2 × ₡5.000');
	await expect(nombre).toHaveValue('Combo por pasos');
});

test('rebaja: cada precio con el nuevo, y avisa si no baja (#223)', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/promos/nueva`);
	const siguiente = page.getByRole('button', { name: /^Siguiente/ });
	await page.getByRole('radio', { name: /^Rebaja/ }).check();
	await siguiente.click();
	const prendas = page.getByRole('region', { name: '¿A qué aplica?' });
	await prendas.getByText('Prendas', { exact: true }).click();
	await prendas.getByRole('button', { name: 'Elegir prendas' }).click();
	const ventana = page.getByRole('dialog', { name: 'Prendas de la promo' });
	await ventana.getByRole('option').first().click();
	await ventana.getByRole('button', { name: 'Listo · 1 elegida' }).click();
	await siguiente.click();

	const cuanto = page.getByRole('region', { name: '¿De cuánto?' });
	await expect(cuanto).toContainText(/1 prenda de ₡/);
	await page.getByLabel('o porcentaje').fill('20');
	const lista = cuanto.getByRole('list', { name: 'Cómo quedan los precios' });
	await expect(lista.getByRole('listitem')).toHaveCount(1);
	await expect(lista.locator('s')).toHaveCount(1);

	await page.getByLabel('o porcentaje').fill('');
	await page.getByLabel('Precio nuevo', { exact: true }).fill('999999');
	await expect(cuanto).toContainText('1 prenda ya cuesta eso o menos: no baja.');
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
