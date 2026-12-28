// Ventas (RV-01 a RV-07, #42, #43): anotar una venta con promo desde el número de la etiqueta, verla en el
// resumen y en la prenda, que baje las existencias y que anularla las devuelva. El modo "cantidades", la promo y las
// existencias de MB-002 se ponen directo en la base temporal y se quitan al final.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

function preparar(activo: boolean) {
	const db = new Database(BASE);
	if (activo) {
		db.prepare(
			`INSERT INTO ajuste (clave, valor) VALUES ('inventario_modo', 'cantidades')
			 ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`
		).run();
		db.prepare(`UPDATE producto SET tallas = '{"M":2,"L":null}' WHERE numero = 2`).run();
		db.prepare(
			`INSERT INTO promo (nombre, tipo, alcance, cantidad, precio) VALUES ('Dos por 6000', 'combo', 'todo', 2, 6000)`
		).run();
	} else {
		db.prepare(`DELETE FROM ajuste WHERE clave = 'inventario_modo'`).run();
		db.prepare(`UPDATE producto SET tallas = '{"M":null,"L":null}' WHERE numero = 2`).run();
		db.prepare(`UPDATE promo SET activa = 0 WHERE nombre = 'Dos por 6000'`).run();
	}
	db.close();
}

test.beforeAll(() => preparar(true));
test.afterAll(() => preparar(false));

test('anotar una venta con promo, verla en el día y anularla', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	await page
		.getByRole('navigation', { name: 'Secciones del panel' })
		.getByRole('link', { name: 'Ventas' })
		.click();
	await page.getByRole('link', { name: 'Anotar la primera venta' }).click();

	// El número de la etiqueta y Enter eligen la prenda (en la ventana de elegir, D-099: escribir la abre
	// con esa tecla); luego talla, cantidad y agregar
	const buscar = page.getByRole('button', { name: /^Agregar una prenda/ });
	await expect(buscar).toBeFocused();
	await page.keyboard.type('2');
	const ventana = page.getByRole('dialog', { name: 'Elegir la prenda' });
	await expect(ventana.getByRole('combobox')).toHaveValue('2');
	await page.keyboard.press('Enter');
	await expect(ventana).toHaveCount(0);
	await expect(page.getByText('MB-002', { exact: true })).toBeVisible();
	// Con dos tallas y ninguna elegida, el botón dice por qué no se puede (#154)
	const agregar = page.getByRole('button', { name: 'Agregar a la venta' });
	await expect(agregar).toBeDisabled();
	await expect(agregar).toHaveAccessibleDescription('Elija la talla');
	await page.getByText('M', { exact: true }).click();
	await expect(page.getByText('Elija la talla')).toBeHidden();
	await page.getByRole('button', { name: 'Una más' }).click();
	await agregar.click();
	// Con una prenda en la venta, el botón grande dice "otra" y el teclado vuelve a él
	await expect(page.getByRole('button', { name: /^Agregar otra prenda/ })).toBeFocused();

	const venta = page.getByRole('region', { name: 'En esta venta' });
	await expect(venta).toContainText('Blusa a rayas · M × 2');
	await expect(venta).toContainText(/Promo 2 × ₡6.000\s*−₡1.000/);
	await page.getByLabel('Clienta (opcional)').fill('Ana R.');
	await page.getByText('Efectivo').click();
	await page.getByRole('button', { name: 'Guardar venta · ₡6.000' }).click();

	await expect(page.getByRole('status')).toHaveText('Se guardó la venta de ₡6.000.');
	const fila = page.getByRole('link', { name: /MB-002 Blusa a rayas · M × 2/ });
	await expect(fila).toContainText('Ana R. · Efectivo');
	// El resumen (A10) ya la cuenta
	await expect(page.getByRole('region', { name: 'Lo más vendido' })).toContainText(
		'MB-002 Blusa a rayas'
	);
	// "+ Venta" no tapa la barra de hoy, ni en un celular bajo con el aviso arriba (#153)
	await page.setViewportSize({ width: 375, height: 568 });
	const hoy = (await page.locator('.barras li').last().boundingBox())!;
	const mas = (await page.getByRole('link', { name: 'Nueva venta' }).boundingBox())!;
	expect(hoy.x + hoy.width <= mas.x || hoy.y + hoy.height <= mas.y).toBe(true);
	await page.setViewportSize({ width: 375, height: 812 });

	// Bajó la talla M
	await page.goto(`${PANEL}/productos/2/existencias`);
	await expect(page.getByLabel('0 en M')).toBeVisible();
	await expect(page.getByRole('region', { name: 'Lo vendido' })).toContainText(
		/Vendidas\s*2\s*Ingresos\s*₡6.000/
	);

	// Anular pide confirmación y devuelve las unidades
	await page.goto(`${PANEL}/ventas`);
	await fila.click();
	await page.getByRole('link', { name: 'Anular venta' }).click();
	const dialogo = page.getByRole('alertdialog', { name: '¿Anular esta venta de ₡6.000?' });
	await expect(dialogo.getByRole('link', { name: 'Cancelar' })).toBeFocused();
	// Escape no anula
	await page.keyboard.press('Escape');
	await expect(dialogo).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Anular venta' })).toBeVisible();
	await page.getByRole('link', { name: 'Anular venta' }).click();
	await dialogo.getByRole('button', { name: 'Anular venta' }).click();
	await expect(page.getByRole('status')).toHaveText(
		'Se anuló la venta y las prendas volvieron a las existencias.'
	);
	await page.goto(`${PANEL}/productos/2/existencias`);
	await expect(page.getByLabel('2 en M')).toBeVisible();
});
