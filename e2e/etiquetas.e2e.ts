// Imprimir etiquetas (RA-14, #40, #105, #153): marcar en Productos, ajustar por talla (con JavaScript se
// ve al momento, sin "Actualizar"), medir la hoja impresa y su reverso con el logo.
import { expect, test } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

const CM = 96 / 2.54; // px CSS por centímetro

test.beforeEach(async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
	await page.goto(`${PANEL}/productos`);
});

test('marcar con un filtro, cambiar una talla sin actualizar y la hoja mide 4 × 6 cm al imprimir', async ({
	page
}) => {
	// Fuera del modo marcar, la lista no tiene casillas
	await expect(page.getByRole('checkbox')).toHaveCount(0);

	await page.getByRole('link', { name: 'Etiquetas' }).click();
	await page.getByRole('link', { name: /^Mujer/ }).click();
	await expect(page).toHaveURL(/filtro=mujer.*marcar=1/);
	// Las dos más viejas de Mujer (126) están en la última tanda (#112)
	for (const ver of [48, 72, 96, 120, 144]) {
		await page.getByRole('button', { name: 'Ver más prendas' }).click();
		await expect(page).toHaveURL(new RegExp(`ver=${ver}`));
	}
	await page.getByRole('checkbox', { name: /MV-001/ }).check();
	await page.getByRole('checkbox', { name: /MB-002/ }).check();
	await page.getByRole('button', { name: 'Imprimir etiquetas' }).click();

	// Con la búsqueda y el filtro, para que "Ver más" vuelva a la misma lista
	await expect(page).toHaveURL(/\/productos\/etiquetas\?n=2&n=1&filtro=mujer&marcar=1$/);
	// Una por talla: MV-001 en M, L y XL; MB-002 en M y L
	await expect(page.getByText('2 prendas · 5 etiquetas · 1 hoja')).toBeVisible();
	await expect(page.locator('.etq')).toHaveCount(5);

	// Lo escrito cuenta al momento: el botón, el resumen y la vista previa (lo que se imprime)
	await expect(page.getByRole('button', { name: 'Actualizar' })).toHaveCount(0);
	const vestido = page.getByRole('group', { name: /MV-001/ });
	await vestido.getByLabel('M', { exact: true }).fill('13');
	await expect(page.getByRole('button', { name: 'Imprimir 17 etiquetas' })).toBeVisible();
	await expect(page.getByText('2 prendas · 17 etiquetas · 2 hojas')).toBeVisible();
	await expect(page.locator('.etq')).toHaveCount(17);
	// Fuera de 0 a 99 no vale: queda lo de antes, como en el servidor
	await vestido.getByLabel('M', { exact: true }).fill('100');
	await expect(page.locator('.etq')).toHaveCount(5);
	await vestido.getByLabel('M', { exact: true }).fill('13');
	// Al recargar sigue lo escrito
	await expect(page).toHaveURL(/c%3A1%3AM=13/);
	await page.reload();
	await expect(vestido.getByLabel('M', { exact: true })).toHaveValue('13');
	await expect(page.locator('.etq')).toHaveCount(17);

	// Al imprimir solo salen las hojas, y cada etiqueta mide 4 × 6 cm
	await page.emulateMedia({ media: 'print' });
	await expect(page.getByRole('button', { name: /Imprimir \d+ etiquetas/ })).toBeHidden();
	await expect(page.getByRole('navigation')).toHaveCount(0);
	const caja = (await page.locator('.etq').first().boundingBox())!;
	expect(caja.width / CM).toBeCloseTo(4, 2);
	expect(caja.height / CM).toBeCloseTo(6, 2);
	await expect(page.locator('.hoja:not(.atras)')).toHaveCount(2);
	// 16 por hoja carta (#218)
	await expect(page.locator('.hoja:not(.atras)').first().locator('.etq')).toHaveCount(16);

	// Reverso (#105): después de cada hoja, otra con un logo detrás de cada etiqueta
	await expect(page.locator('.hoja.atras')).toHaveCount(2);
	await expect(page.locator('.hoja.atras img')).toHaveCount(await page.locator('.etq').count());
	const logo = (await page.locator('.hoja.atras img').first().boundingBox())!;
	expect(logo.width / CM).toBeCloseTo(3.4, 2);

	await page.emulateMedia({ media: 'screen' });
	await page.getByText('Nada', { exact: true }).click();
	await expect(page.locator('.hoja.atras')).toHaveCount(0);
	await expect(page).toHaveURL(/reverso=no/);
});

test.describe('sin JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('cambiar una talla funciona con "Actualizar"', async ({ page }) => {
		await page.goto(`${PANEL}/productos/etiquetas?n=1`);
		await expect(page.getByText('1 prenda · 3 etiquetas · 1 hoja')).toBeVisible();
		await page.getByLabel('M', { exact: true }).fill('13');
		await page.getByRole('button', { name: 'Actualizar' }).click();
		await expect(page).toHaveURL(/c%3A1%3AM=13/);
		await expect(page.getByText('1 prenda · 15 etiquetas · 1 hoja')).toBeVisible();
		await expect(page.locator('.etq')).toHaveCount(15);
	});
});

test('sin prendas o con números que no existen: lista vacía con un enlace para volver', async ({
	page
}) => {
	for (const q of ['', '?n=99999', '?n=abc&c%3A1%3AM=5']) {
		const r = await page.goto(`${PANEL}/productos/etiquetas${q}`);
		expect(r?.status()).toBe(200);
		await expect(page.getByText('0 prendas · 0 etiquetas · 0 hojas')).toBeVisible();
		await expect(page.getByRole('link', { name: 'Marcar prendas en Productos' })).toBeVisible();
	}
});
