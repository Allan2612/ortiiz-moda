// La ventana para elegir prendas (ElegirPrendas.svelte, D-099): en Nueva venta elige una y cierra; en Promos
// marca varias y las elegidas quedan a la vista con × para quitarlas. La fila bajo el mouse y la de las
// flechas es la misma y se resalta; Enter la elige; Escape cierra sin elegir.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

const fondo = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);

async function abrirEnVenta(page: Page) {
	await page.goto(`${PANEL}/ventas/nueva`);
	await page.getByRole('button', { name: /^Agregar una prenda/ }).click();
	const ventana = page.getByRole('dialog', { name: 'Elegir la prenda' });
	await expect(ventana).toBeVisible();
	return ventana;
}

test.beforeEach(async ({ page }) => entrar(page));

test('Nueva venta: el mouse y las flechas resaltan la misma fila y Enter la elige', async ({
	page
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const ventana = await abrirEnVenta(page);
	const buscar = ventana.getByRole('combobox');
	const filas = ventana.getByRole('option');
	await expect(buscar).toBeFocused();

	// Empieza en la primera; las demás sin resaltar
	await expect(filas.nth(0)).toHaveClass(/activa/);
	const normal = await fondo(filas.nth(3));
	expect(await fondo(filas.nth(0))).not.toBe(normal);

	// Flechas: la siguiente, y el buscador dice cuál es (lectores de pantalla)
	await buscar.press('ArrowDown');
	await buscar.press('ArrowDown');
	await expect(filas.nth(2)).toHaveClass(/activa/);
	await expect(filas.nth(0)).not.toHaveClass(/activa/);
	const id2 = await filas.nth(2).getAttribute('id');
	await expect(buscar).toHaveAttribute('aria-activedescendant', id2!);
	await buscar.press('ArrowUp');
	await expect(filas.nth(1)).toHaveClass(/activa/);

	// El mouse encima pasa el resaltado a esa fila
	await filas.nth(4).hover();
	await expect(filas.nth(4)).toHaveClass(/activa/);
	await expect(filas.nth(1)).not.toHaveClass(/activa/);
	expect(await fondo(filas.nth(4))).not.toBe(normal);

	// Enter elige la resaltada y cierra
	const referencia = (await filas.nth(4).locator('.meta').textContent())!.split(' · ')[0].trim();
	await buscar.press('Enter');
	await expect(ventana).toHaveCount(0);
	await expect(page.getByText(referencia, { exact: true })).toBeVisible();
});

test('Nueva venta: después de elegir, el teclado sigue en la talla o en Agregar', async ({
	page
}) => {
	const ventana = await abrirEnVenta(page);
	// MB-002 tiene dos tallas (M y L): el foco va a la primera
	await ventana.getByRole('combobox').fill('2');
	await page.keyboard.press('Enter');
	await expect(ventana).toHaveCount(0);
	await expect(page.getByRole('radio', { name: 'M', exact: true })).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expect(page.getByRole('radio', { name: 'L', exact: true })).toBeChecked();
});

test('Nueva venta: el número de la etiqueta va primero y Escape cierra sin elegir', async ({
	page
}) => {
	const ventana = await abrirEnVenta(page);
	await ventana.getByRole('combobox').fill('12');
	await expect(ventana.getByRole('option').first()).toContainText('-012');
	await page.keyboard.press('Escape');
	await expect(ventana).toHaveCount(0);
	// Sigue sin prenda elegida y el foco vuelve al botón de buscar
	await expect(page.getByRole('button', { name: 'Agregar a la venta' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: /^Agregar una prenda/ })).toBeFocused();

	// La × de arriba también cierra
	await page.getByRole('button', { name: /^Agregar una prenda/ }).click();
	await ventana.getByRole('button', { name: 'Cerrar' }).click();
	await expect(ventana).toHaveCount(0);
});

test('en el celular ocupa la pantalla; en computadora es una ventana al centro', async ({
	page
}) => {
	let ventana = await abrirEnVenta(page);
	let caja = (await ventana.boundingBox())!;
	expect(caja).toMatchObject({ x: 0, y: 0, width: 375, height: 812 });
	// La lista se desplaza por dentro: el buscador queda arriba
	await ventana.getByRole('option').nth(20).scrollIntoViewIfNeeded();
	await expect(ventana.getByRole('combobox')).toBeInViewport();
	await page.keyboard.press('Escape');

	await page.setViewportSize({ width: 1280, height: 800 });
	ventana = await abrirEnVenta(page);
	caja = (await ventana.boundingBox())!;
	expect(Math.round(caja.width)).toBe(600);
	expect(Math.abs(caja.x + caja.width / 2 - 640)).toBeLessThan(2);
});

test('Promos: se marcan varias, quedan a la vista y se quitan con la ×', async ({ page }) => {
	await page.goto(`${PANEL}/promos/nueva`);
	await page.getByRole('radio', { name: /^Rebaja/ }).check();
	await page.getByRole('button', { name: /^Siguiente/ }).click();
	const prendas = page.getByRole('region', { name: '¿A qué aplica?' });
	await prendas.getByText('Prendas', { exact: true }).click();
	await expect(prendas.getByText('Todavía no ha elegido ninguna.')).toBeVisible();

	await prendas.getByRole('button', { name: 'Elegir prendas' }).click();
	const ventana = page.getByRole('dialog', { name: 'Prendas de la promo' });
	const filas = ventana.getByRole('option');
	// Tocar marca; tocar de nuevo desmarca; con las flechas y Enter también se marca
	await filas.nth(0).click();
	await expect(filas.nth(0)).toHaveAttribute('aria-selected', 'true');
	await filas.nth(0).click();
	await expect(filas.nth(0)).toHaveAttribute('aria-selected', 'false');
	await filas.nth(1).click();
	await filas.nth(2).click();
	// La resaltada es la última tocada (la 3.ª): la flecha baja a la 4.ª y Enter la marca
	await ventana.getByRole('combobox').press('ArrowDown');
	await ventana.getByRole('combobox').press('Enter');
	await expect(filas.nth(3)).toHaveAttribute('aria-selected', 'true');
	await expect(ventana.getByText('Elegidas · 3')).toBeVisible();
	// Escape también cierra y guarda lo marcado
	await page.keyboard.press('Escape');
	await expect(ventana).toHaveCount(0);

	const elegidas = prendas.getByRole('list', { name: '3 elegidas' });
	await expect(elegidas.getByRole('listitem')).toHaveCount(3);
	await elegidas
		.getByRole('button', { name: /^Quitar .* de la promo$/ })
		.first()
		.click();
	await expect(prendas.getByRole('list', { name: '2 elegidas' }).getByRole('listitem')).toHaveCount(
		2
	);

	const enviadas = () =>
		page
			.locator('input[type=hidden][name=prenda]')
			.evaluateAll((l) => l.map((i) => (i as HTMLInputElement).value));
	const antes = await enviadas();
	expect(antes).toHaveLength(2);

	// Al volver a abrir, "Elegidas" dice las mismas; desmarcar una no la saca de la lista bajo el dedo
	await prendas.getByRole('button', { name: 'Agregar o quitar prendas' }).click();
	await ventana.getByText(/^Elegidas/).click();
	await expect(filas).toHaveCount(2);
	await filas.nth(0).click();
	await expect(filas).toHaveCount(2);
	await expect(filas.nth(0)).toHaveAttribute('aria-selected', 'false');
	await expect(ventana.getByText('Elegidas · 1')).toBeVisible();
	await filas.nth(0).click();
	await ventana.getByRole('button', { name: 'Listo · 2 elegidas' }).click();
	// Lo que se envía no cambia de orden por quitar y volver a poner (no cuenta como cambio sin guardar)
	expect(await enviadas()).toEqual(antes);
});

test('Promos: Enter sin resultados no envía el formulario', async ({ page }) => {
	await page.goto(`${PANEL}/promos/nueva`);
	await page.getByRole('radio', { name: /^Rebaja/ }).check();
	await page.getByRole('button', { name: /^Siguiente/ }).click();
	const prendas = page.getByRole('region', { name: '¿A qué aplica?' });
	await prendas.getByText('Prendas', { exact: true }).click();
	await prendas.getByRole('button', { name: 'Elegir prendas' }).click();
	const ventana = page.getByRole('dialog', { name: 'Prendas de la promo' });
	await ventana.getByRole('combobox').fill('zzz');
	await page.keyboard.press('Enter');
	await page.waitForTimeout(300);
	await expect(ventana).toBeVisible();
	await expect(page.getByText('Elija al menos una prenda')).toHaveCount(0);
});

test.describe('sin JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('Promos sigue con la lista de casillas de siempre', async ({ page }) => {
		await page.goto(`${PANEL}/promos/nueva`);
		const prendas = page.getByRole('region', { name: '¿A qué aplica?' });
		await prendas.getByText('Prendas', { exact: true }).click();
		await expect(prendas.getByRole('button', { name: 'Elegir prendas' })).toHaveCount(0);
		await expect(prendas.getByRole('checkbox').first()).toBeAttached();
		expect(await prendas.getByRole('checkbox').count()).toBeGreaterThan(160);
	});
});
