// Promos en la tienda (RP-03, #45): la tarjeta y la prenda las muestran, la bolsa las aplica sola y el
// total de la bolsa es el del mensaje de WhatsApp. Las promos se ponen directo en la base temporal y se
// apagan al final.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE } from './datos.ts';

const PROMOS = ['Rebaja e2e', 'Combo e2e', 'Regalo e2e'];

function preparar(activo: boolean) {
	const db = new Database(BASE);
	if (activo) {
		const id = (numero: number) =>
			(db.prepare('SELECT id FROM producto WHERE numero = ?').get(numero) as { id: number }).id;
		const nueva = (sql: string) => db.prepare(sql).run().lastInsertRowid;
		const rebaja = nueva(
			`INSERT INTO promo (nombre, tipo, alcance, porcentaje) VALUES ('Rebaja e2e', 'rebaja', 'prendas', 20)`
		);
		const combo = nueva(
			`INSERT INTO promo (nombre, tipo, alcance, cantidad, precio) VALUES ('Combo e2e', 'combo', 'prendas', 2, 7000)`
		);
		nueva(
			`INSERT INTO promo (nombre, tipo, alcance, cantidad, regalo) VALUES ('Regalo e2e', 'regalo', 'todo', 4, 'un tatuaje')`
		);
		const objetivo = db.prepare('INSERT INTO promo_objetivo (promo_id, producto_id) VALUES (?, ?)');
		objetivo.run(rebaja, id(1)); // MV-001, ₡3.500
		objetivo.run(combo, id(3)); // MC-003, ₡4.000
	} else {
		db.prepare(`UPDATE promo SET activa = 0 WHERE nombre IN (${PROMOS.map(() => '?')})`).run(
			...PROMOS
		);
	}
	db.close();
}

test.beforeAll(() => preparar(true));
test.afterAll(() => preparar(false));

test('la tarjeta muestra la promo, la bolsa la aplica y el mensaje lleva el mismo total', async ({
	page
}) => {
	await page.goto('/todo?ver=400');
	const vestido = page.getByRole('link', { name: /Vestido color café/ }).first();
	await expect(vestido).toContainText('−20 %');
	await expect(vestido).toContainText(/₡2\.800\s*Antes ₡3\.500/);
	await expect(page.getByRole('link', { name: /Camisa a cuadros/ }).first()).toContainText(
		'2 × ₡7.000'
	);

	await page.goto('/p/MC-003');
	await expect(page.getByText('Promo 2 × ₡7.000')).toBeVisible();
	await page.getByRole('radio', { name: 'M', exact: true }).check({ force: true });
	await page.getByRole('button', { name: /Agregar a la bolsa/ }).click();
	await expect(page.getByRole('status')).toContainText('Agregada a la bolsa');

	await page.goto('/p/MV-001');
	await page.getByRole('radio', { name: 'L', exact: true }).check({ force: true });
	await page.getByRole('button', { name: /Agregar a la bolsa/ }).click();
	await expect(page.getByRole('status')).toContainText('Agregada a la bolsa');
	await page.getByRole('link', { name: 'Ver bolsa' }).click();

	// Dos camisas para el combo: ₡8.000 − ₡1.000; el vestido con rebaja: ₡3.500 − ₡700
	await page
		.getByRole('listitem')
		.filter({ hasText: 'Camisa a cuadros' })
		.getByRole('button', { name: 'Una más' })
		.click();
	// La línea con rebaja muestra lo que se paga, con el precio de lista tachado
	await expect(
		page.getByRole('listitem').filter({ hasText: 'Vestido color café' }).locator('.precio')
	).toHaveText(/−20 %\s*Antes ₡3\.500\s*₡2\.800/);
	await expect(page.getByText(/Promo 2 × ₡7\.000\s*−₡1\.000/)).toBeVisible();
	await expect(page.getByText(/Rebaja 20 %\s*−₡700/)).toBeVisible();
	await expect(page.getByText(/^Total\s*₡9\.800$/)).toBeVisible();
	await expect(page.getByText('Ahorras ₡1.700.')).toBeVisible();
	await expect(page.getByText('te regalamos un tatuaje')).toBeVisible();

	const mensaje = (await page.locator('pre.mensaje').innerText()).trim();
	expect(mensaje).toContain('Promo 2 × ₡7.000: −₡1.000 · Rebaja 20 %: −₡700\nTotal: ₡9.800');
	const pedir = page.getByRole('link', { name: /Pedir por WhatsApp/ });
	await expect(pedir).toContainText('₡9.800');
	expect(new URL((await pedir.getAttribute('href'))!).searchParams.get('text')).toBe(mensaje);
});
