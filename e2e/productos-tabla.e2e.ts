// Productos en computadora (EP2, #113): desde 1024 px la lista es una tabla con encabezados, y en modo
// Etiquetas la barra de arriba oculta las marcadas o las agrega a un catálogo, también sin JavaScript.
// Lo que cambia en la base se deja como estaba al final (las E2E comparten la base).
import Database from 'better-sqlite3';
import { expect, test, type Page } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

type Prenda = { id: number; numero: number; visible: number };

function consultar<T>(sql: string, ...args: unknown[]): T[] {
	const db = new Database(BASE);
	const filas = db.prepare(sql).all(...args) as T[];
	db.close();
	return filas;
}
function ejecutar(sql: string, ...args: unknown[]) {
	const db = new Database(BASE);
	db.prepare(sql).run(...args);
	db.close();
}
const prenda = (numero: number) =>
	consultar<Prenda>('SELECT id, numero, visible FROM producto WHERE numero = ?', numero)[0];
const enCatalogo = (catalogo: number) =>
	consultar<{ producto_id: number }>(
		'SELECT producto_id FROM producto_catalogo WHERE catalogo_id = ? ORDER BY orden',
		catalogo
	).map((f) => f.producto_id);

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false });

test('tabla con encabezados; marcar, ocultar y agregar a un catálogo', async ({ page }) => {
	// Dos de Hombre visibles de la primera tanda, un catálogo de Hombre donde no están y una de Mujer
	const catalogo = consultar<{ id: number; nombre: string }>(
		`SELECT id, nombre FROM catalogo WHERE lado = 'hombre' ORDER BY orden, id LIMIT 1`
	)[0];
	const [h1, h2, h3, h4] = consultar<Prenda>(
		`SELECT id, numero, visible FROM producto WHERE lado = 'hombre' AND visible = 1 AND numero > 136
		   AND id NOT IN (SELECT producto_id FROM producto_catalogo WHERE catalogo_id = ?)
		 ORDER BY numero DESC LIMIT 4`,
		catalogo.id
	);
	const antes = enCatalogo(catalogo.id);
	const ref = (n: number) => new RegExp(`H.-${n}\\b`);

	try {
		await entrar(page);
		await page.goto(`${PANEL}/productos`);
		const encabezados = page.locator('.encabezados');
		for (const t of ['Ref.', 'Nombre', 'Catálogos', 'Precio', 'Estado', 'Visible']) {
			await expect(encabezados.getByText(t, { exact: true })).toBeVisible();
		}
		// Una sola lista: el interruptor de cada fila sigue ahí, en su columna
		await expect(page.getByRole('switch', { name: /^Visible en la tienda/ }).first()).toBeVisible();

		// Ocultar dos de una vez; la página sigue en Etiquetas con las mismas marcadas
		await page.getByRole('link', { name: 'Etiquetas' }).click();
		await page.getByRole('checkbox', { name: ref(h1.numero) }).check();
		await page.getByRole('checkbox', { name: ref(h2.numero) }).check();
		await expect(page.getByText('2 seleccionadas')).toBeVisible();
		await page.getByRole('button', { name: 'Ocultar' }).click();
		await expect(page.getByRole('status').first()).toHaveText('Se ocultaron 2 prendas.');
		expect(prenda(h1.numero).visible).toBe(0);
		expect(prenda(h2.numero).visible).toBe(0);
		const fila = page.getByRole('checkbox', { name: ref(h1.numero) });
		await expect(fila).toBeChecked();
		await expect(page.locator('li', { has: fila }).getByText('Oculto')).toBeVisible();

		// Sin catálogo elegido: error claro y no se pierde lo marcado
		await fila.uncheck();
		await page.getByRole('checkbox', { name: ref(h2.numero) }).uncheck();
		await page.getByRole('checkbox', { name: ref(h3.numero) }).check();
		await page.getByRole('checkbox', { name: ref(h4.numero) }).check();
		await page.getByRole('button', { name: 'Agregar a catálogo' }).click();
		await expect(page.getByRole('status').first()).toHaveText('Elija un catálogo.');
		await expect(page.getByRole('checkbox', { name: ref(h3.numero) })).toBeChecked();

		// Con una de Mujer (se busca y la búsqueda conserva lo marcado): entran solo las de Hombre
		await page.getByLabel('Buscar por nombre o número').fill('MV-001');
		await expect(page.getByRole('checkbox')).toHaveCount(1);
		await page.getByRole('checkbox', { name: /MV-001/ }).check();
		await expect(page.getByText('3 seleccionadas')).toBeVisible();
		await page
			.getByRole('combobox', { name: /^Catálogo/ })
			.selectOption({ label: catalogo.nombre });
		await page.getByRole('button', { name: 'Agregar a catálogo' }).click();
		await expect(page.getByRole('status').first()).toHaveText(
			`Se agregaron 2 prendas a "${catalogo.nombre}". 1 de Mujer no se agregó a un catálogo de Hombre.`
		);
		// Al final del catálogo, en el orden de la lista
		expect(enCatalogo(catalogo.id)).toEqual([...antes, h3.id, h4.id]);

		// Lo marcado llega del formulario: números falsos o nada no rompen nada
		for (const datos of ['', 'n=abc&n=-3&n=1.5&n=99999']) {
			const r = await page.request.post(`${PANEL}/productos?/ocultar`, {
				headers: {
					origin: new URL(page.url()).origin,
					'content-type': 'application/x-www-form-urlencoded'
				},
				data: datos
			});
			expect(r.status()).toBe(400);
			expect(await r.text()).toContain('Marque al menos una prenda.');
		}
	} finally {
		ejecutar('UPDATE producto SET visible = 1 WHERE id IN (?, ?)', h1.id, h2.id);
		ejecutar(
			`DELETE FROM producto_catalogo WHERE catalogo_id = ? AND producto_id IN (?, ?)`,
			catalogo.id,
			h3.id,
			h4.id
		);
	}
});

test.describe('sin JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('marcar y ocultar desde la barra de arriba', async ({ page }) => {
		const [p] = consultar<Prenda>(
			`SELECT id, numero, visible FROM producto WHERE visible = 1 ORDER BY numero DESC LIMIT 1`
		);
		try {
			await entrar(page);
			await page.goto(`${PANEL}/productos?marcar=1`);
			await page.getByRole('checkbox', { name: new RegExp(`-${p.numero}\\b`) }).check();
			await page.getByRole('button', { name: 'Ocultar' }).click();
			await expect(page.getByRole('status').first()).toHaveText('Se ocultó 1 prenda.');
			expect(prenda(p.numero).visible).toBe(0);
			await expect(
				page.getByRole('checkbox', { name: new RegExp(`-${p.numero}\\b`) })
			).toBeChecked();
		} finally {
			ejecutar('UPDATE producto SET visible = 1 WHERE id = ?', p.id);
		}
	});
});
