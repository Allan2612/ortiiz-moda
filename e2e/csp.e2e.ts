// La CSP (#129, #142) no bloquea nada de la app: ni en la tienda ni en el panel aparece un error de CSP.
// La tienda no lleva la dirección de S3 (tiene el ID de la cuenta); el panel sí, para subir fotos.
import { expect, test } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

test('ninguna página de la tienda ni del panel choca con la CSP', async ({ page }) => {
	const errores: string[] = [];
	page.on('console', (m) => {
		if (m.type() === 'error' && /Content Security Policy/i.test(m.text())) errores.push(m.text());
	});

	for (const ruta of [
		'/',
		'/mujer',
		'/mujer/otono-invierno',
		'/todo?q=cafe',
		'/p/MV-001',
		'/bolsa'
	]) {
		const r = await page.goto(ruta);
		expect(r!.headers()['content-security-policy']).not.toContain('s3.e2e.test');
		await page.waitForLoadState('networkidle');
	}

	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas$`));
	for (const ruta of ['/productos/1', '/catalogos/1', '/promos/nueva', '/ajustes']) {
		const r = await page.goto(`${PANEL}${ruta}`);
		expect(r!.headers()['content-security-policy']).toContain(
			"connect-src 'self' https://s3.e2e.test"
		);
		await page.waitForLoadState('networkidle');
	}
	expect(errores).toEqual([]);
});
