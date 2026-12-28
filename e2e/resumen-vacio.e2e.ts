// Resumen con un periodo sin ventas (#114, D-060): hay una venta del año pasado y nada este mes. El gráfico
// conserva su marco con "Sin ventas en <mes>", la última venta y el enlace al historial, sin comparaciones
// vacías ni "en 0 ventas". La venta se mete directo en la base temporal y se borra al final, porque
// ventas.e2e.ts espera empezar sin ventas.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const AHORA = new Date();
const ANIO = Number(
	AHORA.toLocaleDateString('es-CR', { year: 'numeric', timeZone: 'America/Costa_Rica' })
);
const FECHA = `${ANIO - 1}-06-15`;
let id = 0;

test.beforeAll(() => {
	const db = new Database(BASE);
	id = Number(
		db.prepare(`INSERT INTO venta (fecha, pago, total) VALUES (?, 'sinpe', 3500)`).run(FECHA)
			.lastInsertRowid
	);
	db.prepare(
		`INSERT INTO venta_item (venta_id, referencia, nombre, cantidad, pagado) VALUES (?, 'MV-001', 'Vestido', 1, 3500)`
	).run(id);
	db.close();
});

test.afterAll(() => {
	const db = new Database(BASE);
	db.prepare('DELETE FROM venta_item WHERE venta_id = ?').run(id);
	db.prepare('DELETE FROM venta WHERE id = ?').run(id);
	db.close();
});

test('un mes sin ventas lo dice en el gráfico y lleva al historial', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	const mes = AHORA.toLocaleDateString('es-CR', { month: 'long', timeZone: 'America/Costa_Rica' });
	const dias = page.getByRole('region', { name: 'Ventas por día' });
	await expect(dias.getByText(`Sin ventas en ${mes}`)).toBeVisible();
	await expect(dias.getByText(`La última fue el 15 de junio de ${ANIO - 1}.`)).toBeVisible();
	await expect(page.getByText(/ vs /)).toHaveCount(0); // sin "▼ 100 % vs noviembre"
	await expect(page.getByText('en 0 ventas')).toHaveCount(0);
	await expect(page.getByText('sin ventas', { exact: true })).toBeVisible();
	// El aviso va centrado: sin barras, el gráfico no deja libre la franja del botón + (solo las barras)
	const aviso = (await dias.getByText(`Sin ventas en ${mes}`).boundingBox())!;
	const ancho = page.viewportSize()!.width;
	expect(Math.abs(aviso.x + aviso.width / 2 - ancho / 2)).toBeLessThan(2);

	await dias.getByRole('link', { name: 'Ver el historial' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas/historial$`));
	await expect(page.getByRole('link', { name: /Vestido/ })).toBeVisible();
});
