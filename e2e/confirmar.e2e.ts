// La ventana que pregunta antes de lo que no se deshace (Confirmar.svelte): salir sin guardar (enlace, Atrás
// y cerrar la pestaña), eliminar una prenda (con y sin JavaScript), borrar un tipo y cerrar sesión. Escape,
// tocar fuera y Cancelar se quedan; el botón rojo sigue. Nunca sale la ventana del navegador, salvo al cerrar.
import Database from 'better-sqlite3';
import { expect, test, type Page } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const sql = <T>(consulta: string, ...args: unknown[]) => {
	const db = new Database(BASE);
	try {
		const st = db.prepare(consulta);
		return (st.reader ? st.get(...args) : st.run(...args)) as T;
	} finally {
		db.close();
	}
};
const hay = (numero: number) =>
	sql<{ n: number }>('SELECT count(*) AS n FROM producto WHERE numero = ?', numero).n;
const prendaDePrueba = (numero: number) =>
	sql(
		`INSERT OR IGNORE INTO producto (numero, lado, tipo, nombre, precio)
		 VALUES (?, 'mujer', (SELECT letra FROM tipo_prenda ORDER BY letra LIMIT 1), 'Prenda para borrar', 1000)`,
		numero
	);
const LIBRE = [...'ZYXWVUTSRQ'];

test.afterAll(() => {
	sql('DELETE FROM producto WHERE numero IN (9001, 9002)');
	sql("DELETE FROM tipo_prenda WHERE nombre = 'Prueba borrar'");
});

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

/** Ninguna ventana del navegador (confirm, alert): todo pregunta la del panel */
function sinVentanasDelNavegador(page: Page) {
	const vistas: string[] = [];
	page.on('dialog', (d) => {
		vistas.push(d.type());
		void d.dismiss();
	});
	return vistas;
}

const salirSinGuardar = (page: Page) =>
	page.getByRole('alertdialog', { name: '¿Salir sin guardar?' });

test.describe('salir sin guardar', () => {
	test.beforeEach(async ({ page }) => entrar(page));

	test('con un enlace: Escape, tocar fuera y Seguir editando se quedan; Salir sin guardar sale', async ({
		page
	}) => {
		const vistas = sinVentanasDelNavegador(page);
		await page.goto(`${PANEL}/productos/1`);
		const volver = page.getByRole('link', { name: 'Volver a productos sin guardar' });
		const nombre = page.getByLabel('Nombre', { exact: true });

		// Sin cambios no pregunta
		await volver.click();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos$`));
		await page.goto(`${PANEL}/productos/1`);

		await nombre.fill('Nombre cambiado sin guardar');
		const ventana = salirSinGuardar(page);

		await volver.click();
		await expect(ventana).toBeVisible();
		await expect(ventana).toContainText('Los cambios de este formulario se pierden.');
		// Empieza en lo seguro
		await expect(ventana.getByRole('button', { name: 'Seguir editando' })).toBeFocused();
		await page.keyboard.press('Escape');
		await expect(ventana).toBeHidden();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos/1$`));
		await expect(nombre).toHaveValue('Nombre cambiado sin guardar');

		// Tocar fuera (arriba, sobre el fondo oscuro) también se queda
		await volver.click();
		await expect(ventana).toBeVisible();
		await page.mouse.click(187, 40);
		await expect(ventana).toBeHidden();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos/1$`));

		// Enter sobre Seguir editando, también
		await volver.click();
		await expect(ventana.getByRole('button', { name: 'Seguir editando' })).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(ventana).toBeHidden();
		await expect(nombre).toHaveValue('Nombre cambiado sin guardar');

		await volver.click();
		await ventana.getByRole('button', { name: 'Salir sin guardar' }).click();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos$`));
		await expect(ventana).toHaveCount(0);

		// Vuelve sin lo escrito
		await page.goto(`${PANEL}/productos/1`);
		await expect(nombre).not.toHaveValue('Nombre cambiado sin guardar');
		expect(vistas).toEqual([]);
	});

	test('con Atrás o Adelante: Seguir editando se queda en la página; Salir sin guardar sigue', async ({
		page
	}) => {
		const vistas = sinVentanasDelNavegador(page);
		// Editor → lista → Atrás: la lista queda adelante en la misma página (si fuera otra página, pregunta
		// el navegador). Adelante y Atrás son lo mismo para la pregunta: moverse en el historial
		await page.goto(`${PANEL}/productos/1`);
		await page.getByRole('link', { name: 'Volver a productos sin guardar' }).click();
		// La lista dibujada, no solo la dirección: si no, Atrás le gana a la navegación a medias
		await expect(page.getByRole('heading', { name: 'Productos', level: 1 })).toBeVisible();
		await page.goBack();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos/1$`));
		const nombre = page.getByLabel('Nombre', { exact: true });
		await expect(page.getByRole('heading', { name: 'Editar producto' })).toBeVisible();
		// Atrás cambia la dirección antes de dibujar la página; al terminar se toma el punto de partida
		// del formulario. Una persona no escribe tan rápido
		await page.waitForTimeout(300);
		await nombre.fill('Cambio antes de ir atrás');

		// goForward esperaría una navegación que la pregunta detiene
		await page.evaluate(() => history.forward());
		const ventana = salirSinGuardar(page);
		await expect(ventana).toBeVisible();
		await ventana.getByRole('button', { name: 'Seguir editando' }).click();
		await expect(ventana).toBeHidden();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos/1$`));
		await expect(nombre).toHaveValue('Cambio antes de ir atrás');

		// goForward esperaría una navegación que la pregunta detiene
		await page.evaluate(() => history.forward());
		await ventana.getByRole('button', { name: 'Salir sin guardar' }).click();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos$`));
		expect(vistas).toEqual([]);
	});

	test('dejarlo como estaba no cuenta como cambio: sale sin preguntar', async ({ page }) => {
		const vistas = sinVentanasDelNavegador(page);
		await page.goto(`${PANEL}/productos/1`);
		const nombre = page.getByLabel('Nombre', { exact: true });
		const antes = await nombre.inputValue();
		await nombre.fill(`${antes} otro`);
		await nombre.fill(antes);
		await page.getByRole('link', { name: 'Volver a productos sin guardar' }).click();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos$`));
		await expect(salirSinGuardar(page)).toHaveCount(0);
		expect(vistas).toEqual([]);
	});

	test('al cerrar la pestaña con cambios pregunta el navegador (la única que se puede)', async ({
		page
	}) => {
		await page.goto(`${PANEL}/productos/1`);
		const nombre = page.getByLabel('Nombre', { exact: true });
		await nombre.click();
		await page.keyboard.type(' cambio');
		const tipo = new Promise<string>((listo) =>
			page.once('dialog', (d) => {
				listo(d.type());
				void d.accept();
			})
		);
		await page.close({ runBeforeUnload: true });
		expect(await tipo).toBe('beforeunload');
	});
});

test.describe('eliminar una prenda', () => {
	test.beforeEach(async ({ page }) => entrar(page));

	test('pregunta con lo que se pierde; Escape y Cancelar no borran; Eliminar sí', async ({
		page
	}) => {
		prendaDePrueba(9001);
		await page.goto(`${PANEL}/productos/9001`);
		await page.getByRole('link', { name: 'Eliminar producto' }).click();
		const ventana = page.getByRole('alertdialog', { name: '¿Eliminar "Prenda para borrar"?' });
		await expect(ventana).toBeVisible();
		await expect(ventana).toContainText('No se puede deshacer');
		await expect(ventana.getByRole('link', { name: 'Cancelar' })).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(ventana).toHaveCount(0);
		await expect(page).not.toHaveURL(/borrar=/);
		expect(hay(9001)).toBe(1);

		await page.goto(`${PANEL}/productos?q=9001&borrar=9001`);
		await ventana.getByRole('link', { name: 'Cancelar' }).click();
		await expect(ventana).toHaveCount(0);
		await expect(page).not.toHaveURL(/borrar=/);
		expect(hay(9001)).toBe(1);

		await page.goto(`${PANEL}/productos?q=9001&borrar=9001`);
		await ventana.getByRole('button', { name: 'Eliminar' }).click();
		await expect.poll(() => hay(9001)).toBe(0);
		await expect(ventana).toHaveCount(0);
	});

	test.describe('sin JavaScript', () => {
		test.use({ javaScriptEnabled: false });

		test('la pregunta se ve abierta en la página, Cancelar vuelve y Eliminar borra', async ({
			page
		}) => {
			prendaDePrueba(9002);
			await page.goto(`${PANEL}/productos?q=9002&borrar=9002`);
			const ventana = page.getByRole('alertdialog', { name: '¿Eliminar "Prenda para borrar"?' });
			await expect(ventana).toBeVisible();
			await ventana.getByRole('link', { name: 'Cancelar' }).click();
			await expect(ventana).toHaveCount(0);
			expect(hay(9002)).toBe(1);

			await page.goto(`${PANEL}/productos?q=9002&borrar=9002`);
			await ventana.getByRole('button', { name: 'Eliminar' }).click();
			await expect.poll(() => hay(9002)).toBe(0);
		});
	});
});

test('borrar un tipo sin prendas pregunta antes', async ({ page }) => {
	const usadas = new Set(
		(new Database(BASE).prepare('SELECT letra FROM tipo_prenda').all() as { letra: string }[]).map(
			(t) => t.letra
		)
	);
	const letra = LIBRE.find((l) => !usadas.has(l))!;
	sql("INSERT INTO tipo_prenda (letra, nombre) VALUES (?, 'Prueba borrar')", letra);
	const existe = () =>
		sql<{ n: number }>('SELECT count(*) AS n FROM tipo_prenda WHERE letra = ?', letra).n;

	await entrar(page);
	await page.goto(`${PANEL}/ajustes/tipos`);
	const borrar = page.getByRole('button', { name: `Borrar el tipo ${letra}, Prueba borrar` });
	const ventana = page.getByRole('alertdialog', {
		name: `¿Borrar el tipo ${letra}, Prueba borrar?`
	});

	await borrar.click();
	await expect(ventana).toBeVisible();
	await expect(ventana.getByRole('button', { name: 'Cancelar' })).toBeFocused();
	await ventana.getByRole('button', { name: 'Cancelar' }).click();
	await expect(ventana).toBeHidden();
	expect(existe()).toBe(1);

	await borrar.click();
	await ventana.getByRole('button', { name: 'Borrar tipo' }).click();
	await expect.poll(existe).toBe(0);
	await expect(borrar).toHaveCount(0);
});

test.describe('cerrar sesión', () => {
	test('en Ajustes (375 px): Cancelar sigue en el panel; Cerrar sesión pide la contraseña', async ({
		page
	}) => {
		await entrar(page);
		await page.goto(`${PANEL}/ajustes`);
		const boton = page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' });
		const ventana = page.getByRole('alertdialog', { name: '¿Cerrar sesión?' });

		await boton.click();
		await expect(ventana).toBeVisible();
		await ventana.getByRole('button', { name: 'Cancelar' }).click();
		await expect(ventana).toBeHidden();
		await page.goto(`${PANEL}/productos`);
		await expect(page).toHaveURL(new RegExp(`${PANEL}/productos$`));

		await page.goto(`${PANEL}/ajustes`);
		await boton.click();
		await ventana.getByRole('button', { name: 'Cerrar sesión' }).click();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/entrar`));
		await page.goto(`${PANEL}/productos`);
		await expect(page).toHaveURL(new RegExp(`${PANEL}/entrar`));
	});

	test('en computadora la ventana va al centro, con Cancelar a la izquierda', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await entrar(page);
		await page.getByRole('navigation').getByRole('button', { name: 'Cerrar sesión' }).click();
		const ventana = page.getByRole('alertdialog', { name: '¿Cerrar sesión?' });
		await expect(ventana).toBeVisible();
		// Al centro, una vez terminada la entrada (sube 16 px)
		const centro = async () => {
			const c = (await ventana.boundingBox())!;
			return Math.round(Math.abs(c.x + c.width / 2 - 640) + Math.abs(c.y + c.height / 2 - 400));
		};
		await expect.poll(centro).toBeLessThan(2);
		const cancelar = (await ventana.getByRole('button', { name: 'Cancelar' }).boundingBox())!;
		const rojo = (await ventana.getByRole('button', { name: 'Cerrar sesión' }).boundingBox())!;
		expect(cancelar.x + cancelar.width).toBeLessThanOrEqual(rojo.x);
		expect(Math.abs(cancelar.y - rojo.y)).toBeLessThan(1);
		await page.keyboard.press('Escape');
		await expect(ventana).toBeHidden();
		await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
	});

	test('tocar el borde de adentro no la cierra; tocar fuera sí', async ({ page }) => {
		await entrar(page);
		await page.goto(`${PANEL}/ajustes`);
		await page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' }).click();
		const ventana = page.getByRole('alertdialog', { name: '¿Cerrar sesión?' });
		await expect(ventana).toBeVisible();
		const c = (await ventana.boundingBox())!;
		await page.mouse.click(c.x + 6, c.y + c.height / 2);
		await page.mouse.click(c.x + c.width / 2, c.y + 6);
		await expect(ventana).toBeVisible();
		await page.mouse.click(c.x + c.width / 2, Math.max(c.y - 40, 4));
		await expect(ventana).toBeHidden();
	});

	test('con Atrás la pregunta no sigue abierta en la otra página', async ({ page }) => {
		await entrar(page);
		await page
			.getByRole('navigation', { name: 'Secciones del panel' })
			.getByRole('link', { name: 'Ajustes' })
			.click();
		await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
		await page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' }).click();
		const ventana = page.getByRole('alertdialog', { name: '¿Cerrar sesión?' });
		await expect(ventana).toBeVisible();
		await page.evaluate(() => history.back());
		await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas$`));
		await expect(ventana).toHaveCount(0);
	});
});
