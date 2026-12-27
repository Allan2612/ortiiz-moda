import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { foto, producto, productoCatalogo } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import {
	buscarPorNumero,
	cambiarVisible,
	contar,
	duplicarProducto,
	filtrar,
	inventario,
	listaDelPanel,
	listarProductos,
	ocultarPrendas,
	resumenParaBorrar,
	ajustarExistencia,
	vencidos,
	type FilaProducto
} from './productos';
import { POR_PAGINA } from '../tienda';

const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));

function base() {
	const db = abrir(':memory:');
	sembrar(db, datos);
	return db;
}

describe('lista de productos', () => {
	it('trae las 161 con referencia, catálogos y las más nuevas primero', () => {
		const lista = listarProductos(base());
		expect(lista).toHaveLength(161);
		expect(lista[0].numero).toBe(161);
		const vestido = lista.find((p) => p.numero === 1)!;
		expect(vestido).toMatchObject({
			referencia: 'MV-001',
			nombre: 'Vestido color café',
			precio: 3500
		});
		expect(vestido.catalogos.length).toBeGreaterThan(0);
		expect(vestido.mini).toBeNull();
	});

	it('la miniatura es la de la foto principal (orden más bajo)', () => {
		const db = base();
		const p = buscarPorNumero(db, 1)!;
		db.insert(foto)
			.values([
				{ productoId: p.id, url: 'fotos/b.webp', urlMini: 'fotos/b-mini.webp', orden: 1 },
				{ productoId: p.id, url: 'fotos/a.webp', urlMini: 'fotos/a-mini.webp', orden: 0 }
			])
			.run();
		expect(listarProductos(db).find((x) => x.numero === 1)!.mini).toBe('fotos/a-mini.webp');
	});

	it('cuenta por lado y ocultas', () => {
		const c = contar(listarProductos(base()));
		expect(c.todos).toBe(161);
		expect(c.mujer + c.hombre).toBe(161);
		expect(c.ocultos).toBe(8);
	});
});

describe('ocultar varias (EP2)', () => {
	it('oculta las marcadas de una vez; las ya ocultas cuentan y las que no existen se ignoran', () => {
		const db = base();
		const yaOculta = listarProductos(db).find((p) => !p.visible)!.numero;
		expect(cambiarVisible(db, 2, true)).toBe(true);
		expect(ocultarPrendas(db, [1, 2, yaOculta, 99999])).toBe(3);
		for (const n of [1, 2, yaOculta]) expect(buscarPorNumero(db, n)!.visible).toBe(false);
		expect(contar(listarProductos(db)).ocultos).toBe(8 + 2);
		expect(ocultarPrendas(db, [])).toBe(0);
		expect(ocultarPrendas(db, [99999])).toBe(0);
	});
});

describe('búsqueda', () => {
	const lista = listarProductos(base());
	const nums = (q: string, f: Parameters<typeof filtrar>[2] = 'todos') =>
		filtrar(lista, q, f).map((p) => p.numero);

	it('por número o referencia en cualquier forma', () => {
		for (const q of ['1', '001', 'MV-001', 'mv001', ' MV 1 ']) expect(nums(q)).toContain(1);
		expect(nums('MV-001')).toEqual([1]);
	});

	it('por nombre sin importar tildes ni mayúsculas', () => {
		expect(nums('VESTIDO COLOR CAFE')).toContain(1);
		expect(nums('café')).toEqual(nums('cafe'));
	});

	it('por palabras, sin importar plural, género ni orden, y también en el color (#212)', () => {
		for (const [a, b] of [
			['vestidos', 'vestido'],
			['shorts', 'short'],
			['pantalones', 'pantalón'],
			['grises', 'gris'],
			['blusas negras', 'negro blusa'],
			['tops', 'top']
		]) {
			expect(nums(a), a).not.toEqual([]);
			expect(nums(a), a).toEqual(nums(b));
		}
		expect(nums('vestido rojo')).toContain(47); // "Vestido romántico…", color Rojo
		expect(nums('blusa con flores')).toEqual([12]); // "Blusa rosa de flores"
		// "camisa" no trae las camisetas
		expect(
			lista.filter((p) => nums('camisa').includes(p.numero)).map((p) => p.nombre)
		).not.toContainEqual(expect.stringMatching(/camiseta/i));
		expect(nums('¿?')).toEqual([]);
	});

	it('el nombre del tipo solo cuenta si no hay nada más', () => {
		expect(nums('suéteres')).toEqual([17, 10, 7, 5, 4]); // "Abrigo / suéter"
		expect(nums('body')).toHaveLength(4); // no todas las de "Blusa / top / body"
	});

	it('combina búsqueda y filtro', () => {
		expect(filtrar(lista, '', 'hombre').every((p) => p.lado === 'hombre')).toBe(true);
		expect(filtrar(lista, '', 'ocultos').every((p) => !p.visible)).toBe(true);
		expect(nums('MV-001', 'hombre')).toEqual([]);
		expect(nums('esto no existe')).toEqual([]);
	});
});

describe('filtros Visibles y Agotadas (#225)', () => {
	const todas = listarProductos(base());
	// Dos de prueba: una con todas las tallas en 0 y otra con una talla sin contar
	const lista = [
		{ ...todas[0], numero: 9001, tallas: { S: 0, M: 0 } },
		{ ...todas[1], numero: 9002, tallas: { S: 0, M: null } },
		...todas.slice(2)
	];

	it('visibles y ocultos se reparten todas', () => {
		const c = contar(lista);
		expect(c.visibles + c.ocultos).toBe(c.todos);
		expect(filtrar(lista, '', 'visibles').every((p) => p.visible)).toBe(true);
	});

	it('agotada es con todas las tallas en 0, y solo con inventario', () => {
		const agotadas = filtrar(lista, '', 'agotadas', 'agotados').map((p) => p.numero);
		expect(agotadas).toContain(9001);
		expect(agotadas).not.toContain(9002);
		expect(filtrar(lista, '', 'agotadas', 'cantidades').map((p) => p.numero)).toContain(9001);
		expect(filtrar(lista, '', 'agotadas')).toEqual([]);
		expect(contar(lista).agotadas).toBe(0);
		expect(contar(lista, 'agotados').agotadas).toBe(agotadas.length);
	});
});

describe('bloque Inventario de Ventas (#226)', () => {
	const todas = listarProductos(base());
	const lista: FilaProducto[] = [
		{ ...todas[0], precio: 5000, tallas: { S: 2, M: 0, L: null } },
		{ ...todas[1], precio: null, tallas: { U: 3 } }
	];

	it('las cuentas son las de los filtros de Productos', () => {
		expect(inventario(todas, 'apagado').cuentas).toEqual(contar(todas));
		const c = inventario(todas, 'apagado').cuentas;
		expect(c.apartadas + c.encargo).toBeLessThanOrEqual(c.todos);
		expect(filtrar(todas, '', 'encargo').every((p) => p.estado === 'encargo')).toBe(true);
	});

	it('apagado: solo cuentas; agotados: tallas en 0; cantidades: unidades y valor', () => {
		expect(inventario(lista, 'apagado')).toMatchObject({
			tallasAgotadas: null,
			unidades: null,
			valor: null
		});
		expect(inventario(lista, 'agotados')).toMatchObject({ tallasAgotadas: 1, unidades: null });
		// La sin precio suma unidades pero no valor
		expect(inventario(lista, 'cantidades')).toMatchObject({
			tallasAgotadas: 1,
			unidades: 5,
			valor: 10000
		});
	});
});

describe('lista del panel de a 24 (#112)', () => {
	const db = base();

	it('manda solo la primera tanda, en el mismo orden, y cuenta todas', () => {
		const r = listaDelPanel(db, '', 'todos');
		expect(r.productos.map((p) => p.numero)).toEqual(
			listarProductos(db)
				.slice(0, POR_PAGINA)
				.map((p) => p.numero)
		);
		expect(r.total).toBe(161);
		expect(r.cuentas).toEqual(contar(listarProductos(db)));
		expect(listaDelPanel(db, '', 'todos', '48').productos).toHaveLength(48);
		expect(listaDelPanel(db, '', 'todos', '9999').productos).toHaveLength(161);
		expect(listaDelPanel(db, '', 'todos', 'abc').productos).toHaveLength(POR_PAGINA);
	});

	it('la búsqueda y el filtro valen sobre todas, no solo sobre la primera tanda', () => {
		// MV-001 es la más vieja: no está en la primera tanda
		expect(listaDelPanel(db, '', 'todos').productos.some((p) => p.numero === 1)).toBe(false);
		const r = listaDelPanel(db, 'MV-001', 'todos');
		expect(r.productos.map((p) => p.numero)).toEqual([1]);
		expect(r.total).toBe(1);
		// Los conteos de los filtros no cambian con la búsqueda
		expect(r.cuentas.todos).toBe(161);
		const ocultos = listaDelPanel(db, '', 'ocultos');
		expect(ocultos.total).toBe(8);
		expect(ocultos.productos.every((p) => !p.visible)).toBe(true);
	});
});

describe('acciones', () => {
	it('cambiar visible guarda y avisa si la prenda no existe', () => {
		const db = base();
		expect(cambiarVisible(db, 1, false)).toBe(true);
		expect(buscarPorNumero(db, 1)!.visible).toBe(false);
		expect(cambiarVisible(db, 9999, true)).toBe(false);
	});

	it('duplicar copia todo menos fotos y referencia, oculta y al final de sus catálogos', () => {
		const db = base();
		const original = buscarPorNumero(db, 1)!;
		db.insert(foto)
			.values({ productoId: original.id, url: 'fotos/a.webp', urlMini: 'fotos/a-mini.webp' })
			.run();

		const nuevo = duplicarProducto(db, 1)!;
		expect(nuevo).toBe(162);
		const copia = buscarPorNumero(db, nuevo)!;
		expect(copia).toMatchObject({
			nombre: 'Vestido color café (copia)',
			lado: original.lado,
			tipo: original.tipo,
			precio: original.precio,
			tallas: original.tallas,
			visible: false
		});
		expect(db.select().from(foto).where(eq(foto.productoId, copia.id)).all()).toEqual([]);

		const catalogosDe = (id: number) =>
			db.select().from(productoCatalogo).where(eq(productoCatalogo.productoId, id)).all();
		const deOriginal = catalogosDe(original.id);
		const deCopia = catalogosDe(copia.id);
		expect(deCopia.map((c) => c.catalogoId).sort()).toEqual(
			deOriginal.map((c) => c.catalogoId).sort()
		);
		for (const c of deCopia) {
			const ordenes = db
				.select()
				.from(productoCatalogo)
				.where(eq(productoCatalogo.catalogoId, c.catalogoId))
				.all()
				.map((x) => x.orden);
			expect(c.orden).toBe(Math.max(...ordenes));
		}

		expect(duplicarProducto(db, 1)).toBe(163);
		expect(duplicarProducto(db, 9999)).toBeNull();
	});

	it('el resumen para borrar dice cuántas fotos y catálogos se pierden', () => {
		const db = base();
		const p = buscarPorNumero(db, 1)!;
		db.insert(foto)
			.values({ productoId: p.id, url: 'fotos/a.webp', urlMini: 'fotos/a-mini.webp' })
			.run();
		const r = resumenParaBorrar(db, 1)!;
		expect(r).toMatchObject({ referencia: 'MV-001', fotos: 1 });
		expect(r.catalogos).toBe(
			db.select().from(productoCatalogo).where(eq(productoCatalogo.productoId, p.id)).all().length
		);
		expect(resumenParaBorrar(db, 9999)).toBeNull();
		expect(db.select().from(producto).all()).toHaveLength(161);
	});
});

describe('existencias desde la lista (RI-03)', () => {
	it('− / + y agotada cambian una sola talla; una talla que no tiene no se toca', () => {
		const db = base();
		const p = listarProductos(db).find((x) => Object.keys(x.tallas).length >= 2)!;
		const [t1, t2] = Object.keys(p.tallas);
		expect(ajustarExistencia(db, p.numero, t1, { paso: 1 })?.[t1]).toBe(1);
		expect(ajustarExistencia(db, p.numero, t1, { paso: 1 })?.[t1]).toBe(2);
		expect(ajustarExistencia(db, p.numero, t2, { agotada: true })).toMatchObject({
			[t1]: 2,
			[t2]: 0
		});
		expect(ajustarExistencia(db, p.numero, 'inventada', { paso: 1 })).toBeNull();
		expect(ajustarExistencia(db, 99999, t1, { paso: 1 })).toBeNull();
	});
});

describe('apartadas (#38)', () => {
	it('el filtro las cuenta y avisa solo las que vencieron', () => {
		const db = abrir(':memory:');
		sembrar(db, datos);
		db.update(producto)
			.set({ estado: 'apartado', apartadoHasta: '2026-12-10' })
			.where(eq(producto.numero, 1))
			.run();
		db.update(producto)
			.set({ estado: 'apartado', apartadoHasta: '2026-12-20' })
			.where(eq(producto.numero, 2))
			.run();
		const lista = listarProductos(db);
		const apartadas = filtrar(lista, '', 'apartadas');
		expect(apartadas.every((p) => p.estado === 'apartado')).toBe(true);
		expect(contar(lista).apartadas).toBe(apartadas.length);
		expect(vencidos(lista, '2026-12-14').map((p) => p.numero)).toEqual([1]);
	});
});
