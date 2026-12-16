// Espacio de fotos en Ajustes (RA-15, #115): gráfico con fotos, respaldos y libre, sus números y los
// avisos del 80 % y el 95 % con texto. La medición se pone directo en la base temporal (las E2E no
// tienen R2) y se quita al final, para no cambiar lo que ven las otras pruebas.
import Database from 'better-sqlite3';
import { expect, test } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const FECHA = '2026-12-14T18:00:00.000Z';

function medicion(valor: object | null) {
	const db = new Database(BASE);
	if (valor) {
		db.prepare(
			`INSERT INTO ajuste (clave, valor) VALUES ('espacio_r2', ?)
			 ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor`
		).run(JSON.stringify(valor));
	} else db.prepare(`DELETE FROM ajuste WHERE clave = 'espacio_r2'`).run();
	db.close();
}

test.afterAll(() => medicion(null));

test('espacio de fotos: sin medir, casi vacío, 85 %, 96 % y el formato viejo', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	const espacio = page.getByRole('region', { name: 'Espacio de fotos' });
	const leyenda = espacio.getByRole('listitem');

	medicion(null);
	await page.goto(`${PANEL}/ajustes`);
	await expect(espacio).toContainText('Todavía sin medir: se mide cada hora.');

	// Menos de 1 MB: los números lo dicen aunque la barra sea mínima
	medicion({ fotos: 300_000, respaldos: 200_000, fecha: FECHA });
	await page.reload();
	await expect(espacio).toContainText(/menos de 0,1\s% usado de 10 GB gratis/);
	await expect(leyenda).toHaveText([
		/Fotos\s*menos de 1\sMB · \d+ fotos?/,
		/Respaldos\s*menos de 1\sMB/,
		/Libre\s*10\sGB/
	]);
	await expect(espacio).toContainText('Medido el 14 dic');
	await expect(espacio.locator('.parte.fotos')).toHaveCSS('width', /^[1-9]/);

	// 85 %: aviso con texto aquí y arriba en las demás pantallas
	medicion({ fotos: 8e9, respaldos: 0.5e9, fecha: FECHA });
	await page.reload();
	await expect(espacio).toContainText(/85\s% usado/);
	await expect(leyenda).toHaveText([/Fotos\s*8\sGB/, /Respaldos\s*500\sMB/, /Libre\s*1,5\sGB/]);
	await expect(espacio).toContainText('Ya pasó del 80 %: conviene borrar fotos que no use.');
	await page.goto(`${PANEL}/productos`);
	await expect(page.getByText('Las fotos usan el 85 % del espacio gratis.')).toBeVisible();

	// 96 %: lleno
	medicion({ fotos: 9e9, respaldos: 0.6e9, fecha: FECHA });
	await page.goto(`${PANEL}/ajustes`);
	await expect(espacio).toContainText(/96\s% usado/);
	await expect(espacio).toContainText('Lleno: no se aceptan fotos nuevas.');

	// Formato de antes de #115 (lo que tiene producción hasta la siguiente medición): total sin partir
	medicion({ bytes: 2e9, fecha: FECHA });
	await page.reload();
	await expect(espacio).toContainText(/20\s% usado/);
	await expect(leyenda).toHaveText([/Fotos y respaldos\s*2\sGB/, /Libre\s*8\sGB/]);
});
