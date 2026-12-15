import { readFileSync } from 'node:fs';
import { and, asc, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { catalogo, foto, producto, productoCatalogo } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import { catalogosVisibles, inicio, prendasVisibles } from './tienda';

const semilla: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));

function base() {
	const db = abrir(':memory:');
	sembrar(db, semilla);
	return db;
}
const idDe = (db: ReturnType<typeof base>, nombre: string, lado = 'mujer') =>
	db
		.select({ id: catalogo.id })
		.from(catalogo)
		.where(and(eq(catalogo.nombre, nombre), eq(catalogo.lado, lado as 'mujer')))
		.get()!.id;
const prendasDe = (db: ReturnType<typeof base>, catalogoId: number) =>
	db
		.select({ id: productoCatalogo.productoId })
		.from(productoCatalogo)
		.where(eq(productoCatalogo.catalogoId, catalogoId))
		.orderBy(asc(productoCatalogo.orden))
		.all()
		.map((f) => f.id);

describe('catálogos de la tienda', () => {
	it('solo los visibles con alguna prenda visible, en el orden del panel', () => {
		const db = base();
		const nombres = () => catalogosVisibles(db, 'mujer').map((c) => c.nombre);
		const todos = nombres();
		expect(todos.length).toBeGreaterThan(1);

		// Ocultar un catálogo lo saca
		const oculto = idDe(db, todos[0]);
		db.update(catalogo).set({ visible: false }).where(eq(catalogo.id, oculto)).run();
		expect(nombres()).toEqual(todos.slice(1));

		// Un catálogo con todas sus prendas ocultas cuenta como vacío
		const segundo = idDe(db, todos[1]);
		for (const id of prendasDe(db, segundo)) {
			db.update(producto).set({ visible: false }).where(eq(producto.id, id)).run();
		}
		expect(nombres()).not.toContain(todos[1]);

		// Cuenta solo prendas visibles
		const tercero = catalogosVisibles(db, 'mujer').find((c) => c.nombre === todos[2])!;
		const [una] = prendasDe(db, idDe(db, todos[2]));
		db.update(producto).set({ visible: false }).where(eq(producto.id, una)).run();
		expect(catalogosVisibles(db, 'mujer').find((c) => c.nombre === todos[2])!.prendas).toBe(
			tercero.prendas - 1
		);
	});

	it('sin lado trae Mujer primero y después Hombre', () => {
		const lados = catalogosVisibles(base()).map((c) => c.lado);
		expect(lados.indexOf('hombre')).toBeGreaterThan(lados.lastIndexOf('mujer'));
	});

	it('sin portada arma el collage con las 3 primeras prendas visibles que tienen foto', () => {
		const db = base();
		const [c] = catalogosVisibles(db, 'mujer');
		const id = idDe(db, c.nombre);
		const ids = prendasDe(db, id);
		// La 1ª sin foto, la 2ª oculta y con foto; las demás con dos fotos
		db.update(producto).set({ visible: false }).where(eq(producto.id, ids[1])).run();
		for (const p of ids.slice(1, 6)) {
			db.insert(foto)
				.values([
					{ productoId: p, url: `fotos/${p}b.webp`, urlMini: `fotos/${p}b-mini.webp`, orden: 1 },
					{ productoId: p, url: `fotos/${p}a.webp`, urlMini: `fotos/${p}a-mini.webp`, orden: 0 }
				])
				.run();
		}
		const collage = catalogosVisibles(db, 'mujer')[0].collage;
		expect(collage).toEqual(ids.slice(2, 5).map((p) => `fotos/${p}a-mini.webp`));

		db.update(catalogo).set({ portadaUrl: 'portadas/x.webp' }).where(eq(catalogo.id, id)).run();
		expect(catalogosVisibles(db, 'mujer')[0]).toMatchObject({
			portada: 'portadas/x.webp',
			collage: []
		});
	});
});

describe('inicio', () => {
	it('cuenta por lado y en total solo lo visible', () => {
		const db = base();
		const i = inicio(db);
		expect(i.mujer.prendas + i.hombre.prendas).toBe(i.todo.prendas);
		expect(i.todo.prendas).toBe(prendasVisibles(db));
		expect(i.mujer.catalogos).toBe(catalogosVisibles(db, 'mujer').length);
		expect(i.catalogos).toHaveLength(i.mujer.catalogos + i.hombre.catalogos);
		// Sin fotos todavía: los bloques quedan sin foto, nunca con una rota
		expect(i.mujer.foto).toBeNull();
		expect(i.todo.mosaico).toEqual([]);
	});

	it('la foto del lado es la portada del primer catálogo que tenga; si no, la prenda más nueva', () => {
		const db = base();
		const mujeres = db
			.select({ id: producto.id, numero: producto.numero })
			.from(producto)
			.where(eq(producto.lado, 'mujer'))
			.all()
			.sort((a, b) => b.numero - a.numero);
		for (const p of mujeres.slice(0, 5)) {
			db.insert(foto)
				.values({
					productoId: p.id,
					url: `fotos/${p.numero}.webp`,
					urlMini: `fotos/${p.numero}-mini.webp`
				})
				.run();
		}
		expect(inicio(db).mujer.foto).toBe(`fotos/${mujeres[0].numero}.webp`);
		expect(inicio(db).todo.mosaico).toHaveLength(4);

		const segundo = catalogosVisibles(db, 'mujer')[1];
		db.update(catalogo)
			.set({ portadaUrl: 'portadas/2.webp' })
			.where(eq(catalogo.id, idDe(db, segundo.nombre)))
			.run();
		expect(inicio(db).mujer.foto).toBe('portadas/2.webp');
		expect(inicio(db).hombre.foto).toBeNull();
	});
});
