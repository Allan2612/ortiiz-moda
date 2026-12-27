// Buscadores del panel con la red lenta (#221): lo que vuelve del servidor no borra lo que se sigue
// escribiendo, y mientras busca se ve el aro y el lector oye "Buscando…" y después cuántas hay.
import { expect, test } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

test('Productos: una pausa corta al escribir no borra lo que sigue', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
	await page.goto(`${PANEL}/productos`);

	// Cada búsqueda tarda 700 ms, como en el celular con poca señal
	await page.route('**/__data.json*', async (r) => {
		await new Promise((listo) => setTimeout(listo, 700));
		await r.continue();
	});
	const campo = page.getByLabel('Buscar por nombre o número');
	await campo.pressSequentially('vestido', { delay: 60 });
	await page.waitForTimeout(450); // la búsqueda de "vestido" ya salió y todavía no vuelve
	await expect(page.locator('.lupa .aro')).toBeVisible();
	await campo.pressSequentially(' rojo', { delay: 60 });

	await expect(page).toHaveURL(/q=vestido\+rojo/);
	await expect(page.locator('.lupa .aro')).toBeHidden();
	await expect(campo).toHaveValue('vestido rojo');
	await expect(page.locator('p[aria-live]').filter({ hasText: /^\d+ prendas?$/ })).toBeAttached();
});

test('salir apenas se escribe no la devuelve a la búsqueda', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
	await page.goto(`${PANEL}/productos`);

	await page.getByLabel('Buscar por nombre o número').pressSequentially('vestido', { delay: 30 });
	// Antes de los 250 ms de espera del buscador
	await page
		.getByRole('navigation', { name: 'Secciones del panel' })
		.getByRole('link', { name: 'Promos' })
		.click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/promos$`));
	await page.waitForTimeout(800);
	await expect(page).toHaveURL(new RegExp(`${PANEL}/promos$`));
});
