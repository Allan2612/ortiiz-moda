// Agenda de citas de punta a punta (#262-#264): la dueña abre espacios en el panel, alguien pide uno en la
// tienda y recibe la referencia, la dueña la busca y confirma el pago, o la cancela; sin confirmar no se libera
// sola (D-109). También sin JavaScript. La base queda sin espacios ni citas al final.
import Database from 'better-sqlite3';
import { expect, test, type Page } from '@playwright/test';
import { BASE, CLAVE, PANEL, WHATSAPP } from './datos.ts';

const usar = <T>(f: (db: Database.Database) => T) => {
	const db = new Database(BASE);
	try {
		return f(db);
	} finally {
		db.close();
	}
};
const limpiar = () =>
	usar((db) => {
		db.prepare('DELETE FROM cita').run();
		db.prepare('DELETE FROM espacio').run();
		db.prepare("DELETE FROM ajuste WHERE clave = 'sinpe'").run();
	});
/** Un día desde hoy en Costa Rica, YYYY-MM-DD */
const enDias = (n: number) =>
	new Date(Date.now() + n * 86_400_000).toLocaleDateString('en-CA', {
		timeZone: 'America/Costa_Rica'
	});
const MANANA = enDias(1);
const abrirEnBase = (dia: string, inicio: string, fin: string, adelanto = 20000) =>
	usar((db) =>
		db
			.prepare('INSERT INTO espacio (dia, inicio, fin, adelanto) VALUES (?, ?, ?, ?)')
			.run(dia, inicio, fin, adelanto)
	);

async function entrar(page: Page) {
	await page.goto(`${PANEL}/entrar`);
	await page.getByLabel('Contraseña').fill(CLAVE);
	await page.getByRole('button', { name: 'Entrar' }).click();
	await expect(page).toHaveURL(new RegExp(`${PANEL}/ventas`));
}

async function pedir(page: Page, nombre = 'Ana Prueba', whatsapp = '8888 7777') {
	await page.goto('/tatuajes/cita');
	await page
		.getByRole('radio', { name: /2:00 p\. m\. a 4:00 p\. m\./ })
		.first()
		.check();
	await page.getByLabel('Su nombre').fill(nombre);
	await page.getByLabel('Su WhatsApp').fill(whatsapp);
	await page.getByLabel(/Su idea/).fill('Una golondrina en la muñeca');
	await page.getByRole('button', { name: 'Pedir cita' }).click();
	await expect(page.getByRole('heading', { name: 'Su cita quedó solicitada' })).toBeVisible();
	return (await page.locator('.ref').innerText()).trim();
}

test.beforeEach(limpiar);
test.afterAll(limpiar);

test('la dueña abre y cierra espacios en el calendario', async ({ page }) => {
	await entrar(page);
	await page
		.getByRole('navigation', { name: 'Secciones del panel' })
		.getByRole('link', { name: 'Tatuajes' })
		.click();
	await expect(page.getByRole('heading', { name: 'Agenda', level: 1 })).toBeVisible();
	await expect(page.getByText('Toque un día para ver sus espacios o abrir uno.')).toBeVisible();

	await page.goto(`${PANEL}/agenda?dia=${MANANA}`);
	await expect(page.getByText('No hay espacios abiertos este día.')).toBeVisible();
	await page.getByLabel('Desde').fill('14:00');
	await page.getByLabel('Hasta').fill('16:00');
	await page.getByLabel('Adelanto para reservar (₡)').fill('20000');
	await page.getByRole('button', { name: 'Abrir espacio' }).click();
	await expect(page.getByText('Se abrió el espacio.')).toBeVisible();
	const lista = page.getByRole('region', { name: /./ }).last();
	await expect(lista.getByText('2:00 p. m. a 4:00 p. m.')).toBeVisible();
	await expect(lista.getByText('Adelanto ₡20.000')).toBeVisible();
	// El día del calendario lo dice para los lectores de pantalla
	await expect(page.locator(`a[href="?dia=${MANANA}#dia-titulo"]`)).toHaveAttribute(
		'aria-label',
		/1 espacio, 1 libre/
	);

	// El adelanto queda puesto para el siguiente; uno que choca no se abre
	await expect(page.getByLabel('Adelanto para reservar (₡)')).toHaveValue('20000');
	await page.getByLabel('Desde').fill('15:00');
	await page.getByLabel('Hasta').fill('17:00');
	await page.getByRole('button', { name: 'Abrir espacio' }).click();
	await expect(page.getByText('Choca con el espacio de 2:00 p. m. a 4:00 p. m.')).toBeVisible();
	await expect(page.getByLabel('Desde')).toHaveValue('15:00');

	await page.getByRole('button', { name: 'Cerrar el espacio de 2:00 p. m.' }).click();
	await expect(page.getByText('Se cerró el espacio.')).toBeVisible();
	await expect(page.getByText('No hay espacios abiertos este día.')).toBeVisible();
});

test('pedir en la tienda, buscar la referencia en el panel, confirmar y cancelar', async ({
	page
}) => {
	usar((db) => db.prepare("INSERT INTO ajuste (clave, valor) VALUES ('sinpe', '88887777')").run());
	abrirEnBase(MANANA, '14:00', '16:00');

	// Sin espacios abiertos, la galería no ofrece cita; con uno, sí
	await page.goto('/tatuajes');
	await page.getByRole('link', { name: 'Pedir cita' }).click();
	await expect(page).toHaveURL(/\/tatuajes\/cita$/);

	// Sin elegir ni llenar nada
	await page.getByRole('button', { name: 'Pedir cita' }).click();
	await expect(page.getByText('Elija un día y una hora')).toBeVisible();
	await expect(page.getByText('Escriba su nombre')).toBeVisible();

	const ref = await pedir(page);
	expect(ref).toMatch(/^C-\d{4}$/);
	await expect(
		page.getByText(`Haga un SINPE Móvil de ₡20.000 al 8888 7777 y escriba ${ref}`)
	).toBeVisible();
	const wa = page.getByRole('link', { name: 'Mandar por WhatsApp' });
	const link = new URL((await wa.getAttribute('href'))!);
	expect(link.pathname).toBe(`/${WHATSAPP}`);
	expect(link.searchParams.get('text')).toMatch(
		new RegExp(
			`^Hola, quiero reservar el espacio del .+, de 2:00 p\\. m\\. a 4:00 p\\. m\\. Mi referencia es ${ref}\\. Le mando el comprobante`
		)
	);

	// Al volver a la página, ese teléfono ve su cita otra vez, no el formulario
	await page.goto('/tatuajes/cita');
	await expect(page.locator('.ref')).toHaveText(ref);
	// Y a otra persona ya no se le ofrece el espacio
	await page.context().clearCookies();
	await page.goto('/tatuajes/cita');
	await expect(page.getByText('Ahora no hay espacios libres.')).toBeVisible();

	// La dueña la ve por confirmar y la busca por la referencia, como viene en el SINPE
	await entrar(page);
	await page.goto(`${PANEL}/agenda`);
	const pendientes = page.getByRole('region', { name: /Por confirmar/ });
	await expect(pendientes.getByText(ref)).toBeVisible();
	await expect(pendientes.getByText(/Pedida/)).toBeVisible();
	// El menú avisa cuántas esperan el pago
	await expect(page.getByRole('link', { name: 'Tatuajes, 1 por confirmar' })).toBeVisible();
	await page.getByRole('searchbox', { name: 'Buscar una cita' }).fill(ref.toLowerCase());
	await page.getByRole('button', { name: 'Buscar' }).click();
	await expect(page.getByText('1 cita con')).toBeVisible();
	await page.getByRole('link', { name: new RegExp(ref) }).click();
	await expect(page.getByRole('heading', { name: `Cita ${ref}` })).toBeVisible();
	await expect(page.getByText('Ana Prueba')).toBeVisible();
	await expect(page.getByText('Una golondrina en la muñeca')).toBeVisible();
	await expect(page.getByRole('link', { name: '+506 8888 7777' })).toHaveAttribute(
		'href',
		/wa\.me\/50688887777/
	);

	// Pregunta antes; "Todavía no" no cambia nada
	await page.getByRole('link', { name: 'Confirmar pago' }).click();
	const confirmar = page.getByRole('alertdialog', { name: `¿Confirmar el pago de ${ref}?` });
	await expect(confirmar).toContainText('₡20.000');
	await confirmar.getByRole('link', { name: 'Todavía no' }).click();
	await expect(page.locator('.tag.solicitada')).toHaveText('Solicitada');
	await page.getByRole('link', { name: 'Confirmar pago' }).click();
	await confirmar.getByRole('button', { name: 'Confirmar pago' }).click();
	await expect(page.getByText('Listo: la cita quedó reservada.')).toBeVisible();
	await expect(page.locator('.tag.reservada')).toHaveText('Reservada');
	await expect(page.getByRole('link', { name: 'Confirmar pago' })).toHaveCount(0);
	// Confirmada por error: se deshace y vuelve a esperar el pago; después se confirma otra vez
	await page.getByRole('button', { name: 'Deshacer confirmación' }).click();
	await expect(page.getByText('Se deshizo la confirmación del pago.')).toBeVisible();
	await expect(page.locator('.tag.solicitada')).toHaveText('Solicitada');
	await page.getByRole('link', { name: 'Confirmar pago' }).click();
	await confirmar.getByRole('button', { name: 'Confirmar pago' }).click();
	await expect(page.locator('.tag.reservada')).toHaveText('Reservada');

	// En el calendario, el día tiene su cita reservada
	await page.goto(`${PANEL}/agenda?dia=${MANANA}`);
	await expect(page.locator(`a[href="?dia=${MANANA}#dia-titulo"]`)).toHaveAttribute(
		'aria-label',
		/1 reservada/
	);
	await expect(page.getByRole('region', { name: /Por confirmar/ })).toHaveCount(0);

	// Cancelar pregunta antes; "No cancelar" no hace nada
	await page.getByRole('link', { name: new RegExp(`Reservada ${ref}`) }).click();
	await page.getByRole('link', { name: 'Cancelar cita' }).click();
	const pregunta = page.getByRole('alertdialog', { name: `¿Cancelar la cita ${ref}?` });
	await expect(pregunta).toBeVisible();
	await pregunta.getByRole('link', { name: 'No cancelar' }).click();
	await expect(pregunta).toBeHidden();
	await page.getByRole('link', { name: 'Cancelar cita' }).click();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar cita' }).click();
	await expect(page.getByText('Se canceló la cita; el espacio quedó libre.')).toBeVisible();

	// El espacio vuelve a la tienda
	await page.goto('/tatuajes/cita');
	await expect(page.getByRole('radio', { name: /2:00 p\. m\./ })).toBeVisible();
});

test('sin confirmar no se libera sola: espera hasta que la dueña la cancele', async ({ page }) => {
	abrirEnBase(MANANA, '14:00', '16:00');
	const ref = await pedir(page);
	// La cita se pidió hace un día y nadie la confirmó
	usar((db) => db.prepare("UPDATE cita SET creada = datetime('now', '-1 day')").run());

	await page.goto('/tatuajes/cita');
	await expect(page.getByRole('radio', { name: /2:00 p\. m\./ })).toHaveCount(0);

	await entrar(page);
	await page.goto(`${PANEL}/agenda`);
	const pendientes = page.getByRole('region', { name: /Por confirmar/ });
	await pendientes.getByRole('link', { name: new RegExp(ref) }).click();
	await expect(
		page.getByText('Aparta el espacio hasta que la confirme o la cancele.')
	).toBeVisible();
	await page.getByRole('link', { name: 'Cancelar cita' }).click();
	await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar cita' }).click();
	await expect(page.getByText('Se canceló la cita; el espacio quedó libre.')).toBeVisible();

	await page.goto('/tatuajes/cita');
	await expect(page.getByRole('radio', { name: /2:00 p\. m\./ })).toBeVisible();
});

test('con el WhatsApp de otra persona no se ve su cita, y el campo trampa frena a los robots', async ({
	page,
	browser
}) => {
	abrirEnBase(MANANA, '14:00', '16:00');
	abrirEnBase(enDias(2), '14:00', '16:00');
	await pedir(page);

	// Otra persona, en otro teléfono, escribe ese número
	const otro = await browser.newPage();
	await otro.goto('/tatuajes/cita');
	await otro.getByRole('radio', { name: /2:00 p\. m\./ }).check();
	await otro.getByLabel('Su nombre').fill('Alguien');
	await otro.getByLabel('Su WhatsApp').fill('+506 8888-7777');
	await otro.getByRole('button', { name: 'Pedir cita' }).click();
	await expect(
		otro.getByText(
			'Ese número ya tiene una cita pendiente o reservada. Si es suyo, escríbale al estudio por WhatsApp'
		)
	).toBeVisible();
	await expect(otro.getByText(/C-\d{4}/)).toHaveCount(0);
	// El error se anuncia arriba del formulario, a la vista
	await expect(otro.getByRole('alert').getByRole('button', { name: 'Su WhatsApp' })).toBeVisible();
	await expect(otro.getByLabel('Su nombre')).toHaveValue('Alguien');

	await otro.locator('#sitio').fill('https://spam.example');
	await otro.getByLabel('Su WhatsApp').fill('7777 6666');
	await otro.getByRole('button', { name: 'Pedir cita' }).click();
	await expect(otro.getByText('No se pudo enviar: intente de nuevo')).toBeVisible();
	expect(usar((db) => db.prepare('SELECT count(*) AS n FROM cita').get())).toEqual({ n: 1 });
	await otro.close();
});

test('pedidos a la vez: el mismo formulario es una cita y dos personas no se llevan el mismo espacio; las horas vienen de a tandas', async ({
	page
}) => {
	for (let d = 1; d <= 15; d++) {
		abrirEnBase(enDias(d), '09:00', '10:00');
		abrirEnBase(enDias(d), '11:00', '12:00');
	}
	abrirEnBase(MANANA, '14:00', '16:00');
	await page.goto('/tatuajes/cita');
	// De a 8, para que el formulario quede cerca
	await expect(page.getByRole('radio')).toHaveCount(8);
	await expect(page.getByText('Mostrando 8 de 31')).toBeVisible();
	// Lo ya escrito no se pierde al ver más horas
	await page.getByLabel('Su nombre').fill('Ana Prueba');
	await page.getByLabel('Su WhatsApp').fill('8888 7777');
	await page.getByRole('link', { name: 'Ver más horas' }).click();
	await expect(page.getByRole('radio')).toHaveCount(16);
	await expect(page.getByLabel('Su nombre')).toHaveValue('Ana Prueba');
	await expect(page.getByLabel('Su WhatsApp')).toHaveValue('8888 7777');
	await page.getByRole('link', { name: 'Ver más horas' }).click();
	await page.getByRole('link', { name: 'Ver más horas' }).click();
	await expect(page.getByRole('radio')).toHaveCount(31);
	await expect(page.getByRole('link', { name: 'Ver más horas' })).toHaveCount(0);

	// Ana manda su formulario dos veces y Beto pide el mismo espacio, todo a la vez
	const espacio = await page
		.getByRole('radio', { name: /2:00 p\. m\. a 4:00 p\. m\./ })
		.inputValue();
	const pedidoAna = await page.locator('input[name="pedido"]').inputValue();
	const mandar = (nombre: string, whatsapp: string, pedido: string) =>
		page.request.post('/tatuajes/cita', {
			form: { espacio, nombre, whatsapp, idea: '', sitio: '', pedido },
			headers: { origin: new URL(page.url()).origin }
		});
	const [ana1, ana2, beto] = await Promise.all([
		mandar('Ana Prueba', '8888 7777', pedidoAna),
		mandar('Ana Prueba', '8888 7777', pedidoAna),
		mandar('Beto Prueba', '7777 6666', crypto.randomUUID())
	]);
	const citas = usar((db) => db.prepare('SELECT referencia, nombre FROM cita').all()) as {
		referencia: string;
		nombre: string;
	}[];
	expect(citas).toHaveLength(1);
	const [{ referencia, nombre }] = citas;
	const ref = `C-${referencia}`;
	const ganaAna = nombre === 'Ana Prueba';
	for (const r of ganaAna ? [ana1, ana2] : [beto]) {
		expect(r.status()).toBe(200);
		expect(await r.text()).toContain(referencia);
	}
	for (const r of ganaAna ? [beto] : [ana1, ana2]) {
		expect(r.status()).toBe(400);
		expect(await r.text()).toContain('Ese espacio ya no está libre: elija otro');
	}

	// Al volver, el teléfono ve la cita que quedó (la cookie la puso la respuesta que ganó)
	await page.goto('/tatuajes/cita');
	await expect(page.locator('.ref')).toHaveText(ref);
	await expect(page.getByRole('button', { name: 'Pedir cita' })).toHaveCount(0);
	expect(usar((db) => db.prepare('SELECT count(*) AS n FROM cita').get())).toEqual({ n: 1 });
});

test('la referencia se copia y va en el mensaje; la dueña mueve la cita y después la marca hecha', async ({
	page
}) => {
	abrirEnBase(MANANA, '14:00', '16:00');
	abrirEnBase(enDias(2), '10:00', '12:00');
	await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
	const ref = await pedir(page);

	await page.getByRole('button', { name: 'Copiar' }).click();
	await expect(page.getByRole('button', { name: 'Copiada' })).toBeVisible();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(ref);
	// El mensaje de WhatsApp dice qué espacio quiere, la referencia y la idea para cotizar
	const enlace = decodeURIComponent(
		(await page.getByRole('link', { name: 'Mandar por WhatsApp' }).getAttribute('href')) ?? ''
	);
	expect(enlace).toContain('Hola, quiero reservar el espacio del');
	expect(enlace).toContain(`Mi referencia es ${ref}.`);
	expect(enlace).toContain('Mi idea: Una golondrina en la muñeca');

	const id = usar((db) => (db.prepare('SELECT id FROM cita').get() as { id: number }).id);
	await entrar(page);
	await page.goto(`${PANEL}/agenda/citas/${id}`);
	await page.getByRole('link', { name: 'Mover a otro día' }).click();
	await page.getByRole('radio', { name: /10:00 a\. m\. a 12:00 p\. m\./ }).check();
	await page.getByRole('button', { name: 'Mover cita' }).click();
	await expect(page.getByText('Listo: la cita cambió de día.')).toBeVisible();
	expect(usar((db) => db.prepare('SELECT dia, inicio, estado FROM cita').get())).toEqual({
		dia: enDias(2),
		inicio: '10:00',
		estado: 'solicitada'
	});

	// Pasó la sesión: reservada y de ayer, se marca hecha con lo cobrado
	const ayer = enDias(-1);
	usar((db) => db.prepare("UPDATE cita SET estado = 'reservada', dia = ?").run(ayer));
	// La agenda la pone en "Por marcar como hechas"
	await page.goto(`${PANEL}/agenda`);
	const porMarcar = page.getByRole('region', { name: /Por marcar como hechas/ });
	await porMarcar.getByRole('link', { name: new RegExp(ref) }).click();
	await page.getByLabel('¿Cuánto cobró en total?').fill('abc');
	await page.getByRole('button', { name: 'Marcar como hecha' }).click();
	await expect(page.getByText('Escriba cuánto cobró en total')).toBeVisible();
	await page.getByLabel('¿Cuánto cobró en total?').fill('₡60.000');
	await page.getByRole('button', { name: 'Marcar como hecha' }).click();
	await expect(page.getByText('Listo: la cita quedó hecha.')).toBeVisible();
	await expect(page.getByText('₡60.000')).toBeVisible();
	await page.goto(`${PANEL}/agenda?mes=${ayer.slice(0, 7)}`);
	await expect(page.getByText('1 cita hecha')).toBeVisible();
	await expect(page.locator('.cobrado')).toContainText('₡60.000');
	await expect(page.getByRole('region', { name: /Por marcar como hechas/ })).toHaveCount(0);
	await page.goto(`${PANEL}/agenda/citas?estado=hecha`);
	await expect(page.getByRole('link', { name: new RegExp(ref) })).toBeVisible();
});

test.describe('sin JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('se pide la cita con un formulario común', async ({ page }) => {
		abrirEnBase(MANANA, '14:00', '16:00', 0);
		const ref = await pedir(page, 'Beto Prueba', '7777 6666');
		await expect(page.getByText('No necesita adelanto.')).toBeVisible();
		expect(usar((db) => db.prepare('SELECT referencia, estado FROM cita').get())).toEqual({
			referencia: ref.slice(2),
			estado: 'solicitada'
		});
	});
});
