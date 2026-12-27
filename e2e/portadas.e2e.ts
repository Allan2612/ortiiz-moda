// Portadas horneadas (#151): la del catálogo (4:5) y la de un lado en Inicio (2:1) se encuadran con el
// editor de las prendas, se sube el original y la horneada, y se guarda el encuadre con el original. Sin S3
// en las pruebas, la subida se simula (el permiso y el PUT); al final todo queda como estaba.
import Database from 'better-sqlite3';
import { expect, test, type Page } from '@playwright/test';
import { BASE, CLAVE, PANEL } from './datos.ts';

const ORIGINAL = 'fotos/00000000000000a0.webp';
const HORNEADA = 'fotos/00000000000000b0.webp';
let antes: { portada_url: string | null; portada_encuadre: string | null };

const sql = <T>(consulta: string, ...args: unknown[]) => {
	const db = new Database(BASE);
	try {
		const st = db.prepare(consulta);
		return (st.reader ? st.get(...args) : st.run(...args)) as T;
	} finally {
		db.close();
	}
};
const catalogo1 = () =>
	sql<typeof antes>('SELECT portada_url, portada_encuadre FROM catalogo WHERE id = 1');
const fotoMujer = () =>
	sql<{ valor: string } | undefined>("SELECT valor FROM ajuste WHERE clave = 'foto_mujer'");

test.beforeAll(() => {
	antes = catalogo1();
	sql('UPDATE catalogo SET portada_url = NULL, portada_encuadre = NULL WHERE id = 1');
});
test.afterAll(() => {
	sql(
		'UPDATE catalogo SET portada_url = ?, portada_encuadre = ? WHERE id = 1',
		antes.portada_url,
		antes.portada_encuadre
	);
	sql("DELETE FROM ajuste WHERE clave = 'foto_mujer'");
});

// La primera subida es el original; la segunda, la horneada
async function simularSubidas(page: Page) {
	let n = 0;
	await page.route(`**${PANEL}/fotos`, (r) => {
		const clave = n++ === 0 ? ORIGINAL : HORNEADA;
		return r.fulfill({
			json: {
				foto: { clave, url: 'https://s3.e2e.test/foto' },
				mini: { clave: clave.replace('.webp', '-mini.webp'), url: 'https://s3.e2e.test/mini' },
				encabezados: {}
			}
		});
	});
	await page.route('https://s3.e2e.test/**', (r) =>
		r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' } })
	);
}

async function encuadrarConTeclado(page: Page) {
	const dialogo = page.getByRole('dialog', { name: 'Encuadrar' });
	const marco = dialogo.getByRole('application');
	await marco.focus();
	await page.keyboard.press('+');
	await page.keyboard.press('ArrowDown');
	await dialogo.getByRole('button', { name: 'Listo' }).click();
	await expect(dialogo).toBeHidden();
}

test.beforeEach(async ({ page }) => {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas$`));
	await simularSubidas(page);
});

test('la portada del catálogo se encuadra 4:5 y se guarda con su original', async ({ page }) => {
	await page.goto(`${PANEL}/catalogos/1`);
	await page.getByLabel('Elegir foto').setInputFiles('static/icono-192.png');
	await encuadrarConTeclado(page);
	await expect(page.getByRole('button', { name: 'Ajustar' })).toBeFocused();

	await page.getByRole('button', { name: 'Guardar cambios' }).click();
	await expect.poll(() => catalogo1().portada_url).toBe(HORNEADA);
	const encuadre = JSON.parse(catalogo1().portada_encuadre!);
	expect(encuadre).toMatchObject({ original: ORIGINAL, giro: 0 });
	expect(encuadre.zoom).toBeGreaterThan(1);
});

test('la foto de Mujer en Inicio se encuadra 2:1 y se guarda al instante', async ({ page }) => {
	await page.goto(`${PANEL}/ajustes`);
	await page.getByLabel('Elegir foto de Mujer').setInputFiles('static/icono-192.png');
	await encuadrarConTeclado(page);
	await expect.poll(() => fotoMujer()?.valor).toContain(HORNEADA);
	expect(JSON.parse(fotoMujer()!.valor).encuadre.original).toBe(ORIGINAL);
	// Quitar pregunta antes: Cancelar la deja; Quitar foto la quita
	const quitar = page.getByRole('button', { name: 'Quitar' }).first();
	const ventana = page.getByRole('alertdialog', { name: '¿Quitar la foto de Mujer?' });
	await quitar.click();
	await expect(ventana.getByRole('button', { name: 'Cancelar' })).toBeFocused();
	await ventana.getByRole('button', { name: 'Cancelar' }).click();
	await expect(ventana).toBeHidden();
	expect(fotoMujer()?.valor).toContain(HORNEADA);
	await quitar.click();
	await ventana.getByRole('button', { name: 'Quitar foto' }).click();
	await expect.poll(() => fotoMujer()).toBeUndefined();
});
