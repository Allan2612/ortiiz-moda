// Detalles del panel de la prueba en celular (#154, RNF-01, RA-02), a 375 px: intentos que quedan al entrar,
// lo que lee el lector en Productos, la × propia del buscador y los avisos de Editar catálogo.
import { expect, test, type Page } from '@playwright/test';
import { CLAVE, PANEL } from './datos.ts';

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

test('entrar mal dice cuántos intentos quedan', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill('no-es-la-clave');
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page.getByRole('alert')).toHaveText(
		'Contraseña incorrecta. Le quedan 4 intentos; después hay que esperar 15 minutos.'
	);
	// Entrar bien borra el fallo: las pruebas que siguen no quedan más cerca del bloqueo
	await entrar(page);
});

test('la entrada va centrada y deja ver la contraseña (#207)', async ({ page }) => {
	for (const [width, height] of [
		[375, 812],
		[1440, 900],
		[2560, 1440]
	]) {
		await page.setViewportSize({ width, height });
		await page.goto(`${PANEL}/entrar`);
		const { x, y } = await page.evaluate(() => {
			const main = document.querySelector('main')!;
			const borde = (e: Element) => e.getBoundingClientRect();
			const caja = borde(main.firstElementChild!);
			const centro = (a: number, b: number) => (a + b) / 2;
			return {
				x: centro(caja.left, caja.right) - document.documentElement.clientWidth / 2,
				y: centro(caja.top, borde(main.lastElementChild!).bottom) - window.innerHeight / 2
			};
		});
		expect(Math.abs(x)).toBeLessThan(2);
		// El link lleva 13 px de área de toque que no se ven
		expect(Math.abs(y)).toBeLessThan(10);
	}

	const campo = page.getByLabel('Contraseña');
	await campo.fill('una-frase');
	await page.getByRole('button', { name: 'Mostrar' }).click();
	await expect(campo).toHaveAttribute('type', 'text');
	await expect(campo).toHaveValue('una-frase');
	await page.getByRole('button', { name: 'Ocultar' }).click();
	await expect(campo).toHaveAttribute('type', 'password');
});

test('Productos: el estado y el catálogo se leen separados', async ({ page }) => {
	await entrar(page);
	// MJ-102 está "Por encargo" y en el catálogo que se llama "Por encargo": se leía "Por encargoPor encargo"
	await page.goto(`${PANEL}/productos?q=MJ-102`);
	const fila = page.getByRole('link', { name: /MJ-102/ });
	await expect(fila).toHaveAccessibleName(/₡[\d.]+ Por encargo\s*,\s*Catálogo: Por encargo$/);
});

test('la × del buscador borra lo escrito y deja el foco en el campo', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/productos`);
	const campo = page.getByLabel('Buscar por nombre o número');
	const borrar = page.locator('.busca').getByRole('button', { name: 'Borrar la búsqueda' });
	await expect(borrar).toBeHidden();
	await campo.fill('vestido');
	await expect(page).toHaveURL(/q=vestido/);
	const caja = (await borrar.boundingBox())!;
	expect(caja.width).toBeGreaterThanOrEqual(44);
	expect(caja.height).toBeGreaterThanOrEqual(44);
	await borrar.click();
	await expect(campo).toHaveValue('');
	await expect(campo).toBeFocused();
	await expect(borrar).toBeHidden();
	// También vuelve a buscar, como al borrar escribiendo
	await expect(page).not.toHaveURL(/q=vestido/);
});

test.describe('sin JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	// La × propia no haría nada: queda la del navegador, que borra sola (#170)
	test('el buscador no muestra la × propia', async ({ page }) => {
		await entrar(page);
		await page.goto(`${PANEL}/productos?q=vestido`);
		await expect(page.getByLabel('Buscar por nombre o número')).toHaveValue('vestido');
		await expect(page.getByRole('button', { name: 'Borrar la búsqueda' })).toHaveCount(0);
	});
});

test('Editar catálogo: mover anuncia el lugar y quita "Se agregaron"', async ({ page }) => {
	await entrar(page);
	await page.goto(`${PANEL}/catalogos/1?aviso=agregadas&n=2`);
	// El toast (D-110) va al principio de la página, fuera de la lista
	const estado = page.getByRole('status').first();
	await expect(estado).toHaveText('Se agregaron 2 prendas al final.');
	const total = (await page.getByRole('heading', { name: /^Prendas · / }).innerText()).split(
		'· '
	)[1];
	const primera = page.locator('#prendas .lista > li').first();
	const ref = (await primera.locator('.meta .num').innerText()).match(/M[A-Z]-\d{3}/)![0];

	await primera.getByLabel(/^Más opciones para/).click();
	await primera.getByRole('button', { name: 'Bajar' }).click();
	await expect(estado).toHaveText(`${ref} quedó en el lugar 2 de ${total}.`);
	await expect(page).not.toHaveURL(/aviso=/);

	// Vuelve a su lugar, para no cambiar lo que ven las otras pruebas
	const segunda = page.locator('#prendas .lista > li').nth(1);
	await segunda.getByLabel(/^Más opciones para/).click();
	await segunda.getByRole('button', { name: 'Subir' }).click();
	await expect(estado).toHaveText(`${ref} quedó en el lugar 1 de ${total}.`);
	// Recargar ya no trae el aviso viejo
	await page.reload();
	await expect(estado).toHaveText('');
});
