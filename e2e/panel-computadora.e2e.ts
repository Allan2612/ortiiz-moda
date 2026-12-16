// Panel en computadora (#113, D-061): desde 1024 px, menú lateral de 232 px en todas las pantallas, el botón
// de crear junto al título y los formularios hasta 640 px. A 375 px, la barra abajo y solo en las secciones.
import { expect, test, type Page } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

for (const ancho of [1280, 1024]) {
	test.describe(`a ${ancho} px`, () => {
		test.use({ viewport: { width: ancho, height: 800 }, hasTouch: false });

		test('menú a la izquierda también al editar, crear junto al título y formulario de 640 px', async ({
			page
		}) => {
			await entrar(page);
			const menu = page.getByRole('navigation', { name: 'Secciones del panel' });

			// En una sección: a la izquierda, de arriba abajo, y no abajo a lo ancho
			await page.goto(`${PANEL}/productos`);
			expect(await menu.boundingBox()).toEqual({ x: 0, y: 0, width: 232, height: 800 });
			await expect(menu.getByRole('link', { name: 'Productos' })).toHaveAttribute(
				'aria-current',
				'page'
			);

			// El botón de crear no flota: va a la derecha del título, en la misma fila
			const crear = page.getByRole('link', { name: 'Producto', exact: true });
			await expect(crear).toHaveCSS('position', 'static');
			const titulo = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
			const boton = (await crear.boundingBox())!;
			expect(boton.x).toBeGreaterThan(titulo.x + titulo.width);
			expect(boton.y).toBeLessThan(titulo.y + titulo.height);

			// "Ver la tienda" una sola vez, la del menú lateral (#123): el ícono de la cabeza se oculta
			for (const seccion of ['productos', 'catalogos', 'promos']) {
				await page.goto(`${PANEL}/${seccion}`);
				const tienda = page.getByRole('link', { name: 'Ver la tienda' }).filter({ visible: true });
				await expect(tienda).toHaveCount(1);
				await expect(menu.getByRole('link', { name: 'Ver la tienda' })).toBeVisible();
			}

			// Al editar: el mismo menú, el formulario hasta 640 px y Guardar al final, no fijo abajo (editar
			// producto es la excepción: 1040 px y Guardar arriba, ver ventas-producto-computadora.e2e.ts)
			await page.goto(`${PANEL}/ajustes/contrasena`);
			expect(await menu.boundingBox()).toEqual({ x: 0, y: 0, width: 232, height: 800 });
			const formulario = (await page.getByRole('main').boundingBox())!;
			expect(formulario.x).toBeGreaterThanOrEqual(232);
			expect(formulario.width).toBeLessThanOrEqual(640);
			await expect(
				page.getByRole('button', { name: 'Cambiar contraseña' }).locator('..')
			).toHaveCSS('position', 'static');
		});
	});
}

test('a 375 px: la barra va abajo en las secciones y no aparece al editar', async ({ page }) => {
	await entrar(page);
	const menu = page.getByRole('navigation', { name: 'Secciones del panel' });

	await page.goto(`${PANEL}/productos`);
	const caja = (await menu.boundingBox())!;
	expect(caja.x).toBe(0);
	expect(caja.width).toBe(375);
	expect(caja.y + caja.height).toBe(812);
	await expect(page.getByRole('link', { name: 'Producto', exact: true })).toHaveCSS(
		'position',
		'fixed'
	);

	// Sin menú lateral, "Ver la tienda" sigue en la cabeza (#123)
	await expect(page.getByRole('main').getByRole('link', { name: 'Ver la tienda' })).toBeVisible();

	await page.goto(`${PANEL}/productos/1`);
	await expect(page.getByRole('heading', { name: 'Editar producto' })).toBeVisible();
	await expect(menu).toBeHidden();
});
