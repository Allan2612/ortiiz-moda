// Movimientos de inventario (RI-07, RI-08, #41): desde la ficha, llegó mercadería y un ajuste, y la
// tienda muestra lo que queda. El modo "cantidades" se pone directo en la base temporal y se quita al
// final, para no cambiar lo que ven las otras pruebas.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

function modo(valor: string | null) {
	const db = new Database(BASE);
	if (valor) {
		db.prepare(
			`INSERT INTO ajuste (clave, valor) VALUES ('inventario_modo', ?)
			 ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`
		).run(valor);
	} else db.prepare(`DELETE FROM ajuste WHERE clave = 'inventario_modo'`).run();
	db.close();
}

test.beforeAll(() => modo('cantidades'));
test.afterAll(() => modo(null));

test('llegó mercadería y un ajuste: existencias, historial y "Quedan" en la tienda', async ({
	page
}) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	// De los datos a las existencias, y llegó mercadería en 3 toques
	await page.goto(`${PANEL}/productos/1`);
	await page.getByRole('link', { name: 'Existencias' }).click();
	await page.getByRole('link', { name: 'Llegó mercadería' }).click();
	const hoja = page.getByRole('dialog', { name: 'Movimiento de inventario' });
	await hoja.getByText('L', { exact: true }).click();
	await hoja.getByLabel('Cantidad').fill('4');
	// L estaba sin contar: no "pasó de 0" (#154)
	await hoja.getByRole('button', { name: 'Guardar · L queda en 4' }).click();
	await expect(page.getByRole('status')).toHaveText('Talla L: ahora hay 4 (antes sin contar).');
	await expect(hoja).toBeHidden();

	// Ajuste: quitar una dañada
	await page.getByRole('link', { name: 'Ajuste' }).click();
	await hoja.getByText('Dañada').click();
	await hoja.getByText('L', { exact: true }).click();
	await hoja.getByRole('button', { name: 'Guardar · L pasa de 4 a 3' }).click();
	await expect(page.getByLabel('3 en L')).toBeVisible();

	const movimientos = page.getByRole('region', { name: 'Movimientos' }).getByRole('listitem');
	await expect(movimientos).toHaveText([/Ajuste · Dañada\s*−1 L/, /Llegó mercadería\s*\+4 L/]);

	// Quitar más de lo que hay no se guarda
	await page.getByRole('link', { name: 'Ajuste' }).click();
	await hoja.getByText('L', { exact: true }).click();
	await hoja.getByLabel('Cantidad').fill('9');
	await hoja.getByRole('button', { name: /^Guardar/ }).click();
	await expect(hoja.getByText('Solo hay 3 en talla L')).toBeVisible();

	await page.goto('/p/MV-001');
	await page.getByText('L', { exact: true }).click();
	await expect(page.getByText('Quedan 3 en talla L')).toBeVisible();
});
