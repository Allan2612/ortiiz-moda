// "Ver más" en las listas largas (#112, D-058): de a 24 con el conteo, el mismo orden, y lo marcado
// (etiquetas, agregar a un catálogo) no se pierde. Primero sin JavaScript, después con.
import { expect, test, type Page } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

// Conjuntos (Mujer) tiene 4 prendas: las otras 122 de Mujer se pueden agregar
const AGREGAR = `${PANEL}/catalogos/3/agregar`;

test.describe('sin JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('tienda: un catálogo de a 24, en el mismo orden, hasta verlas todas', async ({ page }) => {
		await page.goto('/mujer/navidad');
		const tarjetas = page.locator('.grilla > li');
		await expect(tarjetas).toHaveCount(24);
		await expect(page.getByText('Mostrando 24 de 53')).toBeVisible();
		const primeras = await tarjetas.allInnerTexts();

		await page.getByRole('link', { name: 'Ver más prendas' }).click();
		await expect(page).toHaveURL(/\/mujer\/navidad\?ver=48$/);
		await expect(tarjetas).toHaveCount(48);
		expect((await tarjetas.allInnerTexts()).slice(0, 24)).toEqual(primeras);

		await page.getByRole('link', { name: 'Ver más prendas' }).click();
		await expect(tarjetas).toHaveCount(53);
		await expect(page.getByText('Viste las 53 prendas de Navidad')).toBeVisible();
		await expect(page.getByRole('link', { name: 'Ver más prendas' })).toHaveCount(0);
	});

	test('panel: Productos de a 24, buscar en todas y las etiquetas marcadas siguen con "Ver más"', async ({
		page
	}) => {
		await entrar(page);
		await page.goto(`${PANEL}/productos`);
		const filas = page.locator('.lista > li');
		await expect(filas).toHaveCount(24);
		await expect(page.getByText('Mostrando 24 de 161')).toBeVisible();
		await page.getByRole('link', { name: 'Ver más prendas' }).click();
		await expect(page).toHaveURL(/ver=48/);
		await expect(filas).toHaveCount(48);
		await expect(page.getByText('Mostrando 48 de 161')).toBeVisible();
		// Los conteos de los filtros son de todas
		await expect(page.getByRole('link', { name: 'Todos · 161' })).toBeVisible();

		// MV-001 es la más vieja: no se ve, pero la búsqueda la encuentra
		const buscar = page.getByLabel('Buscar por nombre o número');
		await buscar.fill('MV-001');
		await buscar.press('Enter');
		await expect(filas).toHaveCount(1);
		await expect(filas.first()).toContainText('MV-001');

		// Modo etiquetas: marcar, "Ver más", marcar otra e imprimir las dos
		await page.goto(`${PANEL}/productos?marcar=1`);
		await page.getByRole('checkbox', { name: /HJ-160/ }).check();
		await page.getByRole('button', { name: 'Ver más prendas' }).click();
		await expect(filas).toHaveCount(48);
		await expect(page.getByRole('checkbox', { name: /HJ-160/ })).toBeChecked();
		await page.getByRole('checkbox', { name: /MP-120/ }).check();
		await page.getByRole('button', { name: 'Imprimir etiquetas' }).click();
		await expect(page).toHaveURL(/\/productos\/etiquetas\?n=160&n=120&/);
		await expect(page.getByText(/^2 prendas · /)).toBeVisible();
	});

	test('panel: Agregar prendas no pierde lo marcado con "Ver más" ni al buscar', async ({
		page
	}) => {
		await entrar(page);
		await page.goto(AGREGAR);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Agregar a Conjuntos');
		const filas = page.locator('.lista > li');
		await expect(filas).toHaveCount(24);
		await expect(page.getByText('Mostrando 24 de 123')).toBeVisible();

		// a en la primera tanda, b en la segunda y c lejos, para buscarla
		const [a, b, c] = ['MP-125', 'MS-096', 'MB-036'];
		await page.getByRole('checkbox', { name: new RegExp(a) }).check();
		await page.getByRole('button', { name: 'Ver más prendas' }).click();
		await expect(filas).toHaveCount(48);
		await expect(page.getByRole('checkbox', { name: new RegExp(a) })).toBeChecked();
		await page.getByRole('checkbox', { name: new RegExp(b) }).check();

		// Buscar (Enter) no agrega y no pierde las dos marcadas, que ya no se ven
		const buscar = page.getByLabel('Buscar por nombre o referencia');
		await buscar.fill(c);
		await buscar.press('Enter');
		await expect(filas).toHaveCount(1);
		await page.getByRole('checkbox', { name: new RegExp(c) }).check();
		await page.getByRole('button', { name: /al final$/ }).click();

		await expect(page.getByText('Se agregaron 3 prendas al final.')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Prendas · 7' })).toBeVisible();
		// Al final y en el orden de la lista (las más nuevas primero), aunque una se marcó buscando
		const refs = await page.locator('#prendas .lista > li .meta').allInnerTexts();
		expect(refs.slice(-3).map((t) => t.match(/M[A-Z]-\d{3}/)![0])).toEqual([a, b, c]);
	});
});

test.describe('con JavaScript', () => {
	test('panel: buscar en modo etiquetas ya no borra lo marcado', async ({ page }) => {
		await entrar(page);
		await page.goto(`${PANEL}/productos?marcar=1`);
		await page.getByRole('checkbox', { name: /HJ-160/ }).check();
		await page.getByRole('button', { name: 'Ver más prendas' }).click();
		await expect(page).toHaveURL(/ver=48/);
		await expect(page.getByRole('checkbox', { name: /HJ-160/ })).toBeChecked();

		await page.getByLabel('Buscar por nombre o número').fill('MV-001');
		await expect(page.locator('.lista > li')).toHaveCount(1);
		await page.getByRole('checkbox', { name: /MV-001/ }).check();
		await page.getByRole('link', { name: /^Mujer/ }).click();
		await expect(page).toHaveURL(/filtro=mujer/);
		await page.getByRole('button', { name: 'Imprimir etiquetas' }).click();
		await expect(page).toHaveURL(/\/productos\/etiquetas\?/);
		await expect(page.getByText(/^2 prendas · /)).toBeVisible();
		await expect(page.getByRole('group', { name: /HJ-160/ })).toBeVisible();
		await expect(page.getByRole('group', { name: /MV-001/ })).toBeVisible();
	});

	test('panel: Agregar prendas con la búsqueda mientras se escribe', async ({ page }) => {
		await entrar(page);
		await page.goto(AGREGAR);
		await page.getByRole('checkbox', { name: /MP-124/ }).check();
		await page.getByRole('button', { name: 'Ver más prendas' }).click();
		await expect(page).toHaveURL(/ver=48/);
		await expect(page.locator('.lista > li')).toHaveCount(48);
		await expect(page.getByRole('checkbox', { name: /MP-124/ })).toBeChecked();
		await page.getByLabel('Buscar por nombre o referencia').fill('MB-035');
		await expect(page.locator('.lista > li')).toHaveCount(1);
		await page.getByRole('checkbox', { name: /MB-035/ }).check();
		await page.getByRole('button', { name: 'Agregar 2 prendas al final' }).click();
		await expect(page.getByText('Se agregaron 2 prendas al final.')).toBeVisible();
	});
});

test('Nueva venta: la ventana de elegir dice cuántas hay y las muestra todas (#212, D-099)', async ({
	page
}) => {
	await entrar(page);
	await page.goto(`${PANEL}/ventas/nueva`);
	await page.getByRole('button', { name: /^Agregar una prenda/ }).click();
	const ventana = page.getByRole('dialog', { name: 'Elegir la prenda' });
	const filas = ventana.getByRole('option');
	await expect(ventana.getByText(/^16\d prendas$/)).toBeVisible();
	await expect(filas).toHaveCount(24);
	await ventana.getByRole('combobox').fill('vestidos');
	await expect(ventana.getByText('27 prendas con "vestidos"')).toBeVisible();
	await expect(ventana.getByText('Mostrando 24 de 27')).toBeVisible();
	await ventana.getByRole('button', { name: 'Ver más prendas' }).click();
	await expect(filas).toHaveCount(27);
});

test('Editar catálogo: buscar una prenda y moverla en todo el catálogo (#212)', async ({
	page
}) => {
	await entrar(page);
	await page.goto(`${PANEL}/catalogos/1`);
	const prendas = page.getByRole('region', { name: /^Prendas/ });
	const filas = prendas.locator('.fila');
	await expect(filas).toHaveCount(24);
	// Lo escrito arriba sin guardar no se pierde al buscar
	await page.getByLabel(/^Descripción/).fill('Sin guardar');
	await prendas.getByLabel('Buscar en este catálogo').fill('MV-029');
	await expect(filas).toHaveCount(1);
	await expect(page.getByLabel(/^Descripción/)).toHaveValue('Sin guardar');
	await expect(prendas.getByRole('button', { name: /^Mover / })).toHaveCount(0);
	await filas.getByLabel(/^Más opciones/).click();
	await filas.getByRole('button', { name: 'Al principio' }).click();
	await expect(page.getByRole('status').first()).toContainText('lugar 1 de');
	await prendas.getByLabel('Buscar en este catálogo').fill('');
	await expect(filas).toHaveCount(24);
	await expect(filas.first()).toContainText('MV-029');
});

test('en el celular se busca desde Inicio, un lado y un catálogo (#212)', async ({ page }) => {
	for (const [ruta, lado] of [
		['/', ''],
		['/mujer', 'lado=mujer&'],
		['/mujer/otono-invierno', 'lado=mujer&']
	]) {
		await page.goto(ruta);
		await page.getByRole('searchbox', { name: 'Buscar prendas' }).fill('vestidos');
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(new RegExp(`/todo\\?${lado}q=vestidos$`));
		await expect(page.getByRole('heading', { name: 'Buscar', level: 1 })).toBeVisible();
	}
});
