// Filtros de Productos (#225): Visibles con su cuenta, y Agotadas solo con el inventario encendido.
import { expect, test } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

test('Visibles deja solo las que se ven en la tienda; sin inventario no hay Agotadas', async ({
	page
}) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
	await page.goto(`${PANEL}/productos`);

	const filtros = page.getByRole('navigation', { name: 'Filtrar' });
	await expect(filtros.getByRole('link', { name: /^Agotadas/ })).toHaveCount(0);
	await filtros.getByRole('link', { name: /^Visibles · \d+/ }).click();
	await expect(page).toHaveURL(/filtro=visibles/);
	await expect(filtros.getByRole('link', { name: /^Visibles/ })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await expect(page.getByText('Oculto', { exact: true })).toHaveCount(0);

	// ?filtro=agotadas sin inventario vuelve a Todos
	await page.goto(`${PANEL}/productos?filtro=agotadas`);
	await expect(filtros.getByRole('link', { name: /^Todos/ })).toHaveAttribute(
		'aria-current',
		'page'
	);
});
