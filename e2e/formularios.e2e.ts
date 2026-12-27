// Formularios del panel (#222): aviso al salir con cambios sin guardar, qué falta revisar al guardar y el
// campo a la vista por encima de la barra fija de abajo (y del teclado) al escribir. A 375 px.
import { expect, test, type Page } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

test.use({ viewport: { width: 375, height: 667 } });

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

test('salir de una prenda con cambios pregunta; sin cambios, no', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/productos/1`);
	const volver = page.getByRole('link', { name: 'Volver a productos sin guardar' });

	// Sin cambios se sale sin preguntar
	let preguntas = 0;
	page.on('dialog', () => preguntas++);
	await volver.click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/productos$`));
	expect(preguntas).toBe(0);

	await page.goto(`${PANEL}/productos/1`);
	const nombre = page.getByLabel('Nombre', { exact: true });
	await nombre.fill('Nombre cambiado sin guardar');

	// Pregunta la ventana del panel (Confirmar; más casos en confirmar.e2e.ts): "Seguir editando" se queda
	const ventana = page.getByRole('alertdialog', { name: '¿Salir sin guardar?' });
	await volver.click();
	await ventana.getByRole('button', { name: 'Seguir editando' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/productos/1$`));
	await expect(nombre).toHaveValue('Nombre cambiado sin guardar');

	// "Salir sin guardar" sale
	await volver.click();
	await ventana.getByRole('button', { name: 'Salir sin guardar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/productos$`));
	expect(preguntas).toBe(0);
});

test('crear una prenda vacía dice qué falta y enfoca el primero', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/productos/nuevo`);
	await page.getByRole('button', { name: 'Crear producto' }).last().click();

	const resumen = page.getByRole('alert').filter({ hasText: 'Revise:' });
	await expect(resumen).toContainText('Nombre');
	await expect(resumen).toContainText('Tipo de prenda');
	await expect(page.getByLabel('Nombre', { exact: true })).toBeFocused();
	await expect(page.getByLabel('Nombre', { exact: true })).toHaveAttribute('aria-invalid', 'true');

	// Cada nombre lleva a su campo
	await resumen.getByRole('button', { name: 'Tipo de prenda' }).click();
	await expect(page.locator('input[name="tipo"]').first()).toBeFocused();
});

test('el campo que se escribe queda por encima de la barra de Guardar', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/productos/1`);
	const detalles = page.getByLabel('Detalles');
	await detalles.focus();

	await expect(async () => {
		const campo = (await detalles.boundingBox())!;
		const barra = (await page.locator('[data-barra-fija]').boundingBox())!;
		expect(campo.y + campo.height).toBeLessThanOrEqual(barra.y);
		expect(campo.y).toBeGreaterThanOrEqual(56);
	}).toPass();
});
