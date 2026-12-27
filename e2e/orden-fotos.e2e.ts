// Orden de las fotos de una prenda (#224, RIM-05): moverlas desde el menú de la foto o arrastrándolas, y
// guardar ese orden. Las fotos se ponen en la base para la prueba (sin S3 no se suben) y se quitan al final.
import Database from 'better-sqlite3';
import { expect, test, type Page } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const [A, B, C] = ['a', 'b', 'c'].map((x) => `fotos/00000000000002${x}0.webp`);
let producto: number;

const sql = <T>(consulta: string, ...args: unknown[]) => {
	const db = new Database(BASE);
	try {
		const st = db.prepare(consulta);
		return (st.reader ? st.all(...args) : st.run(...args)) as T;
	} finally {
		db.close();
	}
};

test.use({ viewport: { width: 375, height: 812 } });

test.beforeAll(() => {
	producto = sql<{ id: number }[]>('SELECT id FROM producto WHERE numero = 2')[0].id;
	[A, B, C].forEach((url, orden) =>
		sql(
			'INSERT INTO foto (producto_id, url, url_mini, orden) VALUES (?, ?, ?, ?)',
			producto,
			url,
			url.replace('.webp', '-mini.webp'),
			orden
		)
	);
});
test.afterAll(() => {
	sql('DELETE FROM foto WHERE producto_id = ?', producto);
});

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

test('mover una foto con el menú y arrastrando, y guardar el orden', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/productos/2`);
	const orden = () =>
		page
			.locator('input[name="foto"]')
			.evaluateAll((c) => c.map((i) => (i as HTMLInputElement).value));
	await expect.poll(orden).toEqual([A, B, C]);

	// Menú: la tercera pasa a la izquierda y el menú sigue abierto con su lugar nuevo
	await page.getByRole('button', { name: 'Foto 3: opciones' }).click();
	const menu = page.getByRole('dialog');
	await menu.getByRole('button', { name: 'Mover a la izquierda' }).click();
	await expect(menu.getByRole('heading', { name: 'Foto 2' })).toBeVisible();
	await expect(menu.getByText('La foto quedó en el lugar 2 de 3.')).toBeAttached();
	await expect(menu.getByRole('button', { name: 'Mover a la derecha' })).toBeVisible();
	await menu.getByRole('button', { name: 'Cancelar' }).click();
	await expect.poll(orden).toEqual([A, C, B]);

	// Arrastrar con el mouse la última al primer lugar; soltar no abre el menú
	const ultima = (await page.getByRole('button', { name: 'Foto 3: opciones' }).boundingBox())!;
	const primera = (await page.getByRole('button', { name: /^Foto 1, principal/ }).boundingBox())!;
	await page.mouse.move(ultima.x + ultima.width / 2, ultima.y + ultima.height / 2);
	await page.mouse.down();
	await page.mouse.move(ultima.x + ultima.width / 2 - 20, ultima.y + ultima.height / 2, {
		steps: 4
	});
	await page.mouse.move(primera.x + primera.width / 2, primera.y + primera.height / 2, {
		steps: 8
	});
	await page.mouse.up();
	await expect.poll(orden).toEqual([B, A, C]);
	await expect(menu).toBeHidden();

	// Se guarda en ese orden
	await page.getByRole('button', { name: 'Guardar cambios' }).last().click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/productos`));
	expect(
		sql<{ url: string }[]>(
			'SELECT url FROM foto WHERE producto_id = ? ORDER BY orden',
			producto
		).map((f) => f.url)
	).toEqual([B, A, C]);
});
