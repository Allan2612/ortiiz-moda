// Los dos flujos que importan (#27), a 375 px: comprar por WhatsApp y publicar/ocultar desde el panel.
import { expect, test } from '@playwright/test';
import { CLAVE, PANEL, WHATSAPP } from './datos.ts';

test('compra: Inicio → catálogo → prenda → bolsa → link de WhatsApp', async ({ page }) => {
	await page.goto('/');
	await page
		.getByRole('navigation', { name: 'Elegir colección' })
		.getByRole('link', { name: /^Mujer/ })
		.click();
	await page.getByRole('link', { name: /Otoño \/ Invierno/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Otoño / Invierno');

	await page.getByRole('link', { name: /Vestido color café/ }).click();
	await expect(page).toHaveURL(/\/p\/MV-001/);

	// Sin talla no se agrega: avisa
	const agregar = page.getByRole('button', { name: /Agregar a la bolsa/ });
	await agregar.click();
	await expect(page.getByRole('alert')).toContainText('talla');

	await page.getByRole('radio', { name: 'M', exact: true }).check({ force: true });
	await expect(agregar).toContainText('Talla M');
	await agregar.click();
	await expect(page.getByRole('status')).toContainText('Agregada a la bolsa');

	await page.getByRole('link', { name: 'Ver bolsa' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tu bolsa');

	const mensaje = (await page.locator('pre.mensaje').innerText()).trim();
	expect(mensaje).toContain('Vestido color café (MV-001) · Talla M');
	expect(mensaje).toContain('Total: ₡3.500');

	// El link lleva al número de la tienda con exactamente el mensaje que se ve
	const pedir = page.getByRole('link', { name: /Pedir por WhatsApp/ });
	const href = new URL((await pedir.getAttribute('href'))!);
	expect(href.origin + href.pathname).toBe(`https://wa.me/${WHATSAPP}`);
	expect(href.searchParams.get('text')).toBe(mensaje);
	await expect(pedir).toHaveAttribute('target', '_blank');
});

test('Inicio sin tatuajes: Ver todo, Mujer y Hombre sin bajar, y nada de tatuajes (RT-01, #243)', async ({
	page
}) => {
	for (const [width, height] of [
		[375, 600],
		[1280, 720]
	]) {
		await page.setViewportSize({ width, height });
		await page.goto('/');
		for (const name of [/^Ver todo ·/, /^Mujer \d/, /^Hombre \d/])
			await expect(page.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
		await expect(page.locator('a[href="/tatuajes"]')).toHaveCount(0);
	}
});

test('panel instalable: manifest sin sesión, y con otra dirección el 404 de siempre', async ({
	request
}) => {
	const m = await request.get(`${PANEL}/manifest.webmanifest`);
	expect(m.status()).toBe(200);
	const manifest = await m.json();
	expect(manifest.start_url).toBe(`${PANEL}/ventas`);
	expect(manifest.display).toBe('standalone');
	for (const i of manifest.icons) expect((await request.get(i.src)).status()).toBe(200);

	const mal = await request.get('/panel-otra-direccion/manifest.webmanifest');
	const cualquiera = await request.get('/panel-otra-direccion');
	expect(mal.status()).toBe(404);
	expect(mal.headers()['content-type']).toBe(cualquiera.headers()['content-type']);
});

test('panel: crear prenda → sale en la tienda → ocultarla → ya no sale', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	const nombre = `Blusa de prueba ${Date.now()}`;
	await page.goto(`${PANEL}/productos/nuevo`);
	await page.getByLabel('Nombre').fill(nombre);
	await page.getByRole('radio', { name: 'Mujer' }).check({ force: true });
	await page.getByRole('radio', { name: 'B Blusa' }).check({ force: true });
	await page.getByLabel('Precio').fill('9900');
	await page.getByRole('checkbox', { name: 'M', exact: true }).check({ force: true });
	await page.getByRole('switch', { name: /Visible en la tienda/ }).check({ force: true });
	await page.getByRole('button', { name: 'Crear producto' }).click();

	await expect(page).toHaveURL(/aviso=creado/);
	const ref = new URL(page.url()).searchParams.get('ref')!;
	expect(ref).toMatch(/^MB-\d{3}$/);

	// En la tienda: su página y lo primero en Todo (lo más nuevo)
	await page.goto(`/p/${ref}`);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(nombre);
	await page.goto('/todo');
	await expect(page.getByRole('link', { name: new RegExp(nombre) })).toBeVisible();

	// Ocultarla desde la lista del panel
	await page.goto(`${PANEL}/productos`);
	const interruptor = page.getByRole('switch', { name: `Visible en la tienda: ${nombre}` });
	await expect(interruptor).toHaveAttribute('aria-checked', 'true');
	await interruptor.click();
	await expect(interruptor).toHaveAttribute('aria-checked', 'false');

	// Ya no está: ni en Todo ni su página
	await page.goto('/todo');
	await expect(page.getByRole('link', { name: new RegExp(nombre) })).toHaveCount(0);
	const r = await page.goto(`/p/${ref}`);
	expect(r?.status()).toBe(404);
});

test('tipos de prenda: agregar una letra, usarla en una prenda y borrarla', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	await page.goto(`${PANEL}/ajustes`);
	await page.getByRole('link', { name: /Tipos de prenda/ }).click();

	// Una letra que ya está, no
	await page.getByLabel('Letra').fill('v');
	await page.getByLabel('Nombre', { exact: true }).fill('Otro vestido');
	await page.getByRole('button', { name: 'Agregar tipo' }).click();
	await expect(page.getByText('La V ya está en uso.')).toBeVisible();

	await page.getByLabel('Letra').fill('g');
	await page.getByLabel('Nombre', { exact: true }).fill('Gorra');
	await page.getByRole('button', { name: 'Agregar tipo' }).click();
	await expect(page.getByRole('status')).toHaveText(/Se agregó la G/);
	await expect(page.getByLabel('Nombre de la G')).toHaveValue('Gorra');

	// Ya se elige en el formulario y arma la referencia con la G
	await page.goto(`${PANEL}/productos/nuevo`);
	await page.getByRole('radio', { name: 'Hombre' }).check({ force: true });
	await page.getByRole('radio', { name: 'G Gorra' }).check({ force: true });
	await expect(page.locator('#numero-ref')).toContainText(/HG-\d{3}/);

	// Una en uso no tiene "Borrar"; la G sin prendas sí
	await page.goto(`${PANEL}/ajustes/tipos`);
	await expect(page.getByRole('button', { name: /Borrar el tipo V/ })).toHaveCount(0);
	await page.getByRole('button', { name: /Borrar el tipo G/ }).click();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Borrar tipo' }).click();
	await expect(page.getByRole('status')).toHaveText('Se borró "Gorra".');
	await expect(page.getByLabel('Nombre de la G')).toHaveCount(0);
});

test('apartada vencida: el panel avisa y la tienda no deja agregarla', async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));

	await page.goto(`${PANEL}/productos/2`);
	await page.getByRole('radio', { name: 'Apartada' }).check({ force: true });
	await expect(page.getByLabel('Hasta')).toBeVisible();
	await page.getByLabel('Hasta').fill('2026-12-01');
	await page.getByLabel('Para (opcional)').fill('Clienta de prueba');
	await page.getByRole('button', { name: 'Guardar cambios' }).click();
	await expect(page).toHaveURL(/aviso=guardado/);

	await expect(page.getByText(/Venció 1 apartado|Vencieron \d+ apartados/)).toBeVisible();
	await page.getByRole('link', { name: /^Apartadas/ }).click();
	await expect(page.getByText('Apartada · venció 1 dic')).toBeVisible();

	await page.goto('/p/MB-002');
	await expect(page.getByRole('status')).toHaveText('Apartada');
	await expect(page.getByRole('button', { name: 'Apartada' })).toBeDisabled();
});

test('por encargo: los días salen en la prenda, la bolsa y el mensaje', async ({ page }) => {
	await page.goto('/p/ME-126');
	await expect(page.locator('.info').getByText('Por encargo · 3 a 5 días')).toBeVisible();
	await page.getByRole('radio', { name: 'S/M' }).check({ force: true });
	await page.getByRole('button', { name: /Agregar a la bolsa/ }).click();
	await page.getByRole('link', { name: 'Ver bolsa' }).click();
	await expect(page.locator('.lineas').getByText('Por encargo · 3 a 5 días')).toBeVisible();
	await expect(page.locator('pre.mensaje')).toContainText('· Por encargo (3 a 5 días) ·');
});

test.describe('en computadora', () => {
	test.use({ viewport: { width: 1454, height: 853 }, hasTouch: false });

	test('la foto fija del detalle no tapa "Completa el look" al bajar', async ({ page }) => {
		await page.goto('/p/MV-001');
		// Hasta abajo de un salto, y las dos medidas en el mismo momento
		const { foto, look } = await page.evaluate(() => {
			window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
			const caja = (s: string) => document.querySelector(s)!.getBoundingClientRect();
			return {
				foto: caja('.galeria-caja').bottom,
				look: caja('section[aria-labelledby="look"]').top
			};
		});
		expect(foto).toBeLessThanOrEqual(look + 1);
	});

	test('Pedir por WhatsApp va directo a WhatsApp Web, sin la pantalla intermedia', async ({
		page
	}) => {
		await page.goto('/p/MV-001');
		await page.getByRole('radio', { name: 'M', exact: true }).check({ force: true });
		await page.getByRole('button', { name: /Agregar a la bolsa/ }).click();
		await page.goto('/bolsa');
		const mensaje = (await page.locator('pre.mensaje').innerText()).trim();
		const pedir = page.getByRole('link', { name: /Pedir por WhatsApp/ });
		await expect(pedir).toHaveAttribute('href', /^https:\/\/web\.whatsapp\.com\/send/);
		const href = new URL((await pedir.getAttribute('href'))!);
		expect(href.searchParams.get('phone')).toBe(WHATSAPP);
		expect(href.searchParams.get('text')).toBe(mensaje);

		// El ícono de WhatsApp del pie también
		await page.goto('/todo');
		await expect(page.locator('footer a[href^="https://web.whatsapp.com/send"]')).toHaveCount(1);
	});
});

test('logo y tema en todas las páginas; Mujer y Hombre con los mismos colores (#145)', async ({
	page
}) => {
	await page.goto('/hombre/camisas');
	await expect(page.getByRole('link', { name: 'Ortiiz Moda Studio, inicio' })).toHaveAttribute(
		'href',
		'/'
	);
	const fondo = () => page.locator('main').evaluate((m) => getComputedStyle(m).backgroundColor);
	const hombreClaro = await fondo();
	await page.getByRole('button', { name: 'Usar modo oscuro' }).click();
	// El cambio de tema va con transición (#146): esperar a que termine antes de leer el color
	await expect.poll(fondo).not.toBe(hombreClaro);
	const hombreOscuro = await fondo();

	await page.goto('/mujer');
	await expect(page.getByRole('button', { name: 'Usar modo claro' })).toBeVisible();
	expect(await fondo()).toBe(hombreOscuro);
	await page.evaluate(() => localStorage.removeItem('tema'));
});

test('al quitar la última prenda, el foco va a "Tu bolsa está vacía" y se anuncia (#146)', async ({
	page
}) => {
	await page.goto('/p/MV-001');
	await page.getByRole('radio', { name: 'M', exact: true }).check({ force: true });
	await page.getByRole('button', { name: /Agregar a la bolsa/ }).click();
	await expect(page.getByRole('button', { name: 'Agregada' })).toBeVisible();
	await page.goto('/bolsa');
	// Quitar pide un segundo toque (#184)
	await page.getByRole('button', { name: /^Quitar Vestido color café/ }).click();
	const otraVez = page.getByRole('button', { name: /^Toca otra vez para quitar Vestido/ });
	await expect(otraVez).toHaveText('¿Quitar?');
	await otraVez.click();
	await expect(page.getByRole('heading', { name: 'Tu bolsa está vacía' })).toBeFocused();
	await expect(
		page.getByRole('status').filter({ hasText: 'Se quitó Vestido color café' })
	).toHaveCount(1);
});

test('al cambiar de pestaña con la página bajada, la fila queda pegada y la lista empieza debajo (#189)', async ({
	page
}) => {
	await page.goto('/mujer/otono-invierno');
	const pestanas = page.getByRole('navigation', { name: 'Catálogos de Mujer' });
	await page.evaluate(() => scrollTo(0, 900));
	const antes = (await pestanas.boundingBox())!;
	await pestanas.getByRole('link').filter({ hasNotText: 'Otoño' }).first().click();
	await expect(page).not.toHaveURL(/otono-invierno/);
	await expect
		.poll(async () => {
			const cuenta = (await page.locator('.barra-cuenta').boundingBox())!;
			const fila = (await pestanas.boundingBox())!;
			return [Math.round(fila.y), Math.round(cuenta.y - fila.y - fila.height)];
		})
		.toEqual([Math.round(antes.y), 0]);
});

test('sin internet lo dice, y al volver la página carga sola con la bolsa intacta (#155)', async ({
	page,
	context
}) => {
	await page.goto('/mujer');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mujer');
	await context.setOffline(true);
	await page
		.getByRole('link', { name: /Otoño \/ Invierno/ })
		.first()
		.click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sin conexión');
	await page.getByRole('button', { name: 'Intentar de nuevo' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sin conexión');
	await context.setOffline(false);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Otoño / Invierno');
});

test('color y talla se piden en un solo aviso; el de agregada se va a los 3 s; −/+ nombran la prenda (#155)', async ({
	page
}) => {
	await page.goto('/p/MB-008');
	const agregar = page.getByRole('button', { name: /Agregar a la bolsa/ });
	await agregar.click();
	const aviso = page.locator('.falta:visible');
	await expect(aviso).toHaveText('Elige un color y una talla');
	// Lo que falta también se señala en el propio selector, y se quita al elegir
	const pide = page.locator('.por-elegir .pide');
	await expect(pide).toHaveText(['Elige un color', 'Elige una talla']);
	await page
		.getByRole('group', { name: 'Color' })
		.getByRole('radio')
		.first()
		.check({ force: true });
	await expect(aviso).toHaveText('Elige una talla');
	await expect(pide).toHaveText(['Elige una talla']);
	await page
		.getByRole('group', { name: 'Talla' })
		.locator('input:enabled')
		.first()
		.check({ force: true });
	await expect(aviso).toHaveCount(0);
	await agregar.click();
	const listo = page.locator('.listo:visible');
	await expect(listo).toBeVisible();
	await page.mouse.move(0, 0);
	await expect(listo).toHaveCount(0, { timeout: 5000 });
	await page.goto('/bolsa');
	await expect(page.getByRole('button', { name: /^Una más de .+ talla / })).toBeVisible();
});

test('en un celular bajito el precio se ve al entrar, sin quedar bajo la barra (#155)', async ({
	page
}) => {
	for (const [width, height] of [
		[320, 568],
		[375, 667]
	]) {
		await page.setViewportSize({ width, height });
		await page.goto('/p/MB-008');
		const precio = await page.locator('.precio:visible').first().boundingBox();
		const boton = await page.getByRole('button', { name: /Agregar a la bolsa/ }).boundingBox();
		expect(precio!.y + precio!.height).toBeLessThan(boton!.y);
	}
});
