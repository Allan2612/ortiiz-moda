// Panel en computadora, segunda parte (#113): EP1 Ventas sin deslizar, EP3 editar producto con fotos y datos lado a
// lado y "Guardar" arriba, soltar fotos desde la computadora, y "Ver la tienda" y "Cerrar sesión" en el menú.
// Las ventas se meten directo en la base temporal y se borran al final (ventas.e2e.ts espera empezar sin ventas);
// el nombre de la prenda 1 se devuelve a como estaba.
import Database from 'better-sqlite3';
import { expect, test, type Page } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const HOY = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Costa_Rica' });
const ids: number[] = [];
let nombre = '';

test.beforeAll(() => {
	const db = new Database(BASE);
	for (const [ref, n] of [
		['MV-001', 2],
		['HT-128', 1]
	] as const) {
		const id = Number(
			db.prepare(`INSERT INTO venta (fecha, pago, total) VALUES (?, 'sinpe', ?)`).run(HOY, n * 3500)
				.lastInsertRowid
		);
		db.prepare(
			`INSERT INTO venta_item (venta_id, referencia, nombre, cantidad, pagado) VALUES (?, ?, 'Prenda', ?, ?)`
		).run(id, ref, n, n * 3500);
		ids.push(id);
	}
	nombre = (db.prepare('SELECT nombre FROM producto WHERE numero = 1').get() as { nombre: string })
		.nombre;
	db.close();
});

test.afterAll(() => {
	const db = new Database(BASE);
	for (const id of ids) {
		db.prepare('DELETE FROM venta_item WHERE venta_id = ?').run(id);
		db.prepare('DELETE FROM venta WHERE id = ?').run(id);
	}
	db.prepare('UPDATE producto SET nombre = ? WHERE numero = 1').run(nombre);
	db.close();
});

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

const caja = async (page: Page, texto: string) =>
	(await page.getByText(texto, { exact: true }).locator('..').boundingBox())!;

for (const ancho of [1280, 1024]) {
	test.describe(`a ${ancho} px`, () => {
		test.use({ viewport: { width: ancho, height: 800 }, hasTouch: false });

		test('Ventas en una pantalla, editar con fotos a la izquierda y el menú con tienda y salir', async ({
			page
		}) => {
			await entrar(page);

			// EP1: las 4 cifras en la misma fila; "Últimas ventas" y "Lo más vendido" lado a lado
			const cifras = await Promise.all(
				['Vendido', 'Prendas', 'Venta promedio', 'Por lado'].map((t) => caja(page, t))
			);
			for (const c of cifras) expect(c.y).toBe(cifras[0].y);
			for (let i = 1; i < 4; i++) expect(cifras[i].x).toBeGreaterThan(cifras[i - 1].x);
			const ultimas = (await page.getByRole('region', { name: 'Últimas ventas' }).boundingBox())!;
			const top = (await page.getByRole('region', { name: 'Lo más vendido' }).boundingBox())!;
			expect(top.y).toBe(ultimas.y);
			expect(top.x).toBeGreaterThanOrEqual(ultimas.x + ultimas.width);

			// Un solo menú, y abajo "Ver la tienda" (pestaña nueva) y "Cerrar sesión"
			await expect(page.getByRole('navigation', { name: 'Secciones del panel' })).toHaveCount(1);
			const menu = page.getByRole('navigation', { name: 'Secciones del panel' });
			const tienda = menu.getByRole('link', { name: 'Ver la tienda' });
			await expect(tienda).toHaveAttribute('href', '/');
			await expect(tienda).toHaveAttribute('target', '_blank');
			await expect(menu.getByRole('button', { name: 'Cerrar sesión' })).toBeInViewport();

			// EP3: fotos a la izquierda de los datos y "Guardar cambios" a la vista, también al bajar
			await page.goto(`${PANEL}/productos/1`);
			const fotos = (await page.getByRole('region', { name: 'Fotos' }).boundingBox())!;
			const campo = (await page.getByLabel('Nombre', { exact: true }).boundingBox())!;
			expect(fotos.x + fotos.width).toBeLessThanOrEqual(campo.x);
			expect(fotos.y).toBeLessThan(campo.y + campo.height);
			const guardar = page.getByRole('button', { name: 'Guardar cambios' });
			await expect(guardar).toHaveCount(1); // el de la barra de abajo se oculta
			await expect(guardar).toBeInViewport();
			await page.getByRole('switch', { name: /Visible en la tienda/ }).scrollIntoViewIfNeeded();
			await expect(guardar).toBeInViewport();
			await expect(page.getByText('Arrastre fotos aquí o elija varias')).toBeVisible();

			// Crear también: "Crear producto" arriba
			await page.goto(`${PANEL}/productos/nuevo`);
			await expect(page.getByRole('button', { name: 'Crear producto' })).toBeInViewport();
		});
	});
}

test.describe('a 1280 px', () => {
	test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false });

	test('"Guardar cambios" de arriba guarda', async ({ page }) => {
		await entrar(page);
		await page.goto(`${PANEL}/productos/1`);
		await page.getByLabel('Nombre', { exact: true }).fill('Vestido de prueba EP3');
		await page.getByRole('button', { name: 'Guardar cambios' }).click();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos\\?aviso=guardado`));
		await page.goto(`${PANEL}/productos/1`);
		await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Vestido de prueba EP3');
	});

	test('soltar fotos: la imagen entra a la cuadrícula y lo que no es imagen se ignora con aviso', async ({
		page
	}) => {
		await entrar(page);
		await page.goto(`${PANEL}/productos/1`);
		const zona = page.getByRole('region', { name: 'Fotos' });
		const cuenta = zona.getByText(/^\d+ de 8$/);
		const antes = Number((await cuenta.textContent())!.split(' ')[0]);

		const soltar = async (tipo: string) => {
			const dt = await page.evaluateHandle(async (tipo) => {
				const dt = new DataTransfer();
				const lienzo = document.createElement('canvas');
				lienzo.width = 40;
				lienzo.height = 50;
				const blob =
					tipo === 'image/png'
						? await new Promise<Blob>((r) => lienzo.toBlob((b) => r(b!), tipo))
						: new Blob(['hola'], { type: tipo });
				dt.items.add(
					new File([blob], tipo === 'image/png' ? 'foto.png' : 'nota.txt', { type: tipo })
				);
				return dt;
			}, tipo);
			await zona.dispatchEvent('dragover', { dataTransfer: dt });
			await expect(zona).toHaveClass(/encima/);
			await zona.dispatchEvent('drop', { dataTransfer: dt });
			await expect(zona).not.toHaveClass(/encima/);
		};

		await soltar('image/png');
		await expect(cuenta).toHaveText(`${antes + 1} de 8`);
		// Sin S3 en las E2E la subida no termina: la foto queda en la cuadrícula con su reintento
		await expect(zona.getByRole('listitem').nth(antes)).toContainText(/Subiendo|No subió/);

		await soltar('text/plain');
		await expect(cuenta).toHaveText(`${antes + 1} de 8`);
		await expect(
			zona.getByText('No se pudo abrir la foto. Pruebe con una en JPG o PNG.')
		).toBeVisible();
	});
});

test('a 375 px: sin "Ver la tienda" ni "Cerrar sesión" en la barra de abajo', async ({ page }) => {
	await entrar(page);
	const menu = page.getByRole('navigation', { name: 'Secciones del panel' });
	await expect(menu).toBeVisible();
	await expect(menu.getByRole('link', { name: 'Ver la tienda' })).toBeHidden();
	await expect(menu.getByRole('button', { name: 'Cerrar sesión' })).toBeHidden();

	await page.goto(`${PANEL}/productos/1`);
	await expect(page.getByText('Agregar fotos')).toBeVisible();
	await expect(page.getByText('Arrastre fotos aquí o elija varias')).toBeHidden();
});
