import { readFileSync } from 'node:fs';
import { and, asc, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { catalogo, foto, producto, productoCatalogo } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import { POR_PAGINA } from '../tienda';
import { ajuste } from './db/schema';
import {
	catalogoDeTienda,
	prendaDeTienda,
	estadoBolsa,
	catalogosVisibles,
	inicio,
	prendasVisibles,
	rutasPublicas,
	todo
} from './tienda';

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
		expect(i.catalogos).toEqual(catalogosVisibles(db));
		// Sin fotos todavía: los bloques quedan sin foto, nunca con una rota
		expect(i.mujer.foto).toBeNull();
		// Lo nuevo solo muestra prendas con foto (#180)
		expect(i.nuevas).toEqual([]);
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
		// Lo nuevo: las que tienen foto, de la más nueva a la más vieja (#180)
		expect(inicio(db).nuevas.map((p) => p.foto)).toEqual(
			mujeres.slice(0, 5).map((p) => `fotos/${p.numero}-mini.webp`)
		);

		const segundo = catalogosVisibles(db, 'mujer')[1];
		db.update(catalogo)
			.set({ portadaUrl: 'portadas/2.webp' })
			.where(eq(catalogo.id, idDe(db, segundo.nombre)))
			.run();
		expect(inicio(db).mujer.foto).toBe('portadas/2.webp');
		expect(inicio(db).hombre.foto).toBeNull();
	});
});

describe('página de catálogo', () => {
	it('trae las prendas visibles en el orden del panel, con referencia y primera foto', () => {
		const db = base();
		const [c] = catalogosVisibles(db, 'mujer');
		const id = idDe(db, c.nombre);
		const ids = prendasDe(db, id);
		db.update(producto).set({ visible: false }).where(eq(producto.id, ids[0])).run();
		db.insert(foto)
			.values([
				{ productoId: ids[1], url: 'fotos/b.webp', urlMini: 'fotos/b-mini.webp', orden: 1 },
				{ productoId: ids[1], url: 'fotos/a.webp', urlMini: 'fotos/a-mini.webp', orden: 0 }
			])
			.run();
		const r = catalogoDeTienda(db, 'mujer', c.slug, '1000')!;
		expect(r.nombre).toBe(c.nombre);
		expect(r.prendas).toHaveLength(ids.length - 1);
		expect(r.total).toBe(ids.length - 1);
		expect(r.prendas[0].foto).toBe('fotos/a-mini.webp');
		expect(r.prendas[1].foto).toBeNull();
		expect(r.prendas[0].ref).toMatch(/^M[A-Z]-\d{3,}$/);
		expect(r.tallas).toMatch(/^Talla/);
		expect(r.fotoPrenda).toBe('fotos/a.webp'); // la grande de la primera prenda con foto, para compartir
	});

	it('de a 24 con ?ver= (#112): el mismo orden, y la cantidad y las tallas son de todas', () => {
		const db = base();
		const c = catalogosVisibles(db, 'mujer').find((x) => x.prendas > 2 * POR_PAGINA)!;
		const todas = catalogoDeTienda(db, 'mujer', c.slug, '1000')!;
		const refs = todas.prendas.map((p) => p.ref);
		expect(refs).toHaveLength(c.prendas);

		const primera = catalogoDeTienda(db, 'mujer', c.slug)!;
		expect(primera.prendas.map((p) => p.ref)).toEqual(refs.slice(0, POR_PAGINA));
		expect(primera.total).toBe(c.prendas);
		expect(primera.tallas).toBe(todas.tallas);
		expect(catalogoDeTienda(db, 'mujer', c.slug, '48')!.prendas.map((p) => p.ref)).toEqual(
			refs.slice(0, 48)
		);
		expect(catalogoDeTienda(db, 'mujer', c.slug, 'basura')!.prendas).toHaveLength(POR_PAGINA);
	});

	it('oculto, de otro lado, inexistente o sin prendas visibles: no está', () => {
		const db = base();
		const [c] = catalogosVisibles(db, 'mujer');
		expect(catalogoDeTienda(db, 'hombre', c.slug)).toBeNull();
		expect(catalogoDeTienda(db, 'mujer', 'no-existe')).toBeNull();
		const id = idDe(db, c.nombre);
		db.update(catalogo).set({ visible: false }).where(eq(catalogo.id, id)).run();
		expect(catalogoDeTienda(db, 'mujer', c.slug)).toBeNull();
		db.update(catalogo).set({ visible: true }).where(eq(catalogo.id, id)).run();
		for (const p of prendasDe(db, id))
			db.update(producto).set({ visible: false }).where(eq(producto.id, p)).run();
		expect(catalogoDeTienda(db, 'mujer', c.slug)).toBeNull();
	});

	it('cada prenda trae su propia foto, aunque el id de una foto coincida con el de otra prenda', () => {
		const db = base();
		const todas = todo(db, { ver: 1000 }).prendas;
		const ids = db
			.select({ id: producto.id })
			.from(producto)
			.all()
			.map((p) => p.id);
		// La foto 1 es de la prenda 1: con la subconsulta mal hecha, todas salían con esa foto
		db.insert(foto)
			.values({
				id: 1,
				productoId: ids[0],
				url: 'fotos/x.webp',
				urlMini: 'fotos/x-mini.webp',
				orden: 0
			})
			.run();
		const con = todo(db, { ver: 1000 }).prendas.filter((p) => p.foto);
		expect(todas.every((p) => p.foto === null)).toBe(true);
		expect(con).toHaveLength(ids[0] === undefined ? 0 : 1);
	});

	it('marca "Agotado" solo con inventario activo y todas las tallas en 0', () => {
		const db = base();
		const [c] = catalogosVisibles(db, 'mujer');
		const [primera] = prendasDe(db, idDe(db, c.nombre));
		db.update(producto)
			.set({ tallas: { S: 0, M: 0 } })
			.where(eq(producto.id, primera))
			.run();
		expect(catalogoDeTienda(db, 'mujer', c.slug)!.prendas[0].agotado).toBe(false); // inventario apagado
		db.insert(ajuste).values({ clave: 'inventario_modo', valor: 'cantidades' }).run();
		expect(catalogoDeTienda(db, 'mujer', c.slug)!.prendas[0].agotado).toBe(true);
	});
});

describe('Todo', () => {
	it('de la más nueva a la más vieja, de a 24, y "ver" se redondea', () => {
		const db = base();
		const r = todo(db, {});
		expect(r.total).toBe(prendasVisibles(db));
		expect(r.prendas).toHaveLength(POR_PAGINA);
		const numeros = r.prendas.map((p) => Number(p.ref.split('-')[1]));
		expect(numeros).toEqual([...numeros].sort((a, b) => b - a));
		expect(todo(db, { ver: 30 }).prendas).toHaveLength(48);
		expect(todo(db, { ver: 100000 }).prendas).toHaveLength(r.total);
		expect(todo(db, { ver: -5 }).prendas).toHaveLength(POR_PAGINA);
		expect(r.catalogos).toEqual([]);
	});

	it('busca por nombre sin tildes, número o referencia, también dentro de un lado (#135)', () => {
		const db = base();
		expect(todo(db, { q: 'MV-001' }).prendas.map((p) => p.ref)).toEqual(['MV-001']);
		expect(todo(db, { q: '1' }).prendas.map((p) => p.ref)).toEqual(['MV-001']);
		const cafe = todo(db, { q: 'CAFE', ver: 1000 });
		expect(cafe.q).toBe('CAFE');
		expect(cafe.total).toBeGreaterThan(0);
		expect(cafe.prendas.some((p) => /caf[eé]/i.test(p.nombre))).toBe(true);
		// También por palabras sueltas, con el color aunque no esté en el nombre (#212)
		expect(todo(db, { q: 'camiseta negra' }).prendas.map((p) => p.ref)).toContain('HT-145');
		expect(todo(db, { q: 'MV-001', lado: 'hombre' }).total).toBe(0);
		expect(todo(db, { q: 'zzz-no-existe' })).toMatchObject({ total: 0, prendas: [] });
		expect(todo(db, { q: '   ' }).total).toBe(prendasVisibles(db));
	});

	it('filtra por lado y por un catálogo de ese lado; un catálogo de otro lado se ignora', () => {
		const db = base();
		const mujer = todo(db, { lado: 'mujer', ver: 1000 });
		expect(mujer.total).toBe(prendasVisibles(db, 'mujer'));
		expect(mujer.prendas.every((p) => p.lado === 'mujer')).toBe(true);
		expect(mujer.catalogos.map((c) => c.slug)).toEqual(
			catalogosVisibles(db, 'mujer').map((c) => c.slug)
		);

		const [c] = mujer.catalogos;
		const uno = todo(db, { lado: 'mujer', catalogo: c.slug, ver: 1000 });
		expect(uno.catalogo).toBe(c.slug);
		expect(uno.total).toBe(c.prendas);

		const [h] = catalogosVisibles(db, 'hombre');
		const otro = todo(db, { lado: 'mujer', catalogo: h.slug === c.slug ? 'nada' : h.slug });
		expect(otro.catalogo).toBeNull();
		expect(otro.total).toBe(mujer.total);
	});
});

describe('detalle de prenda', () => {
	it('trae fotos en orden, tallas, colores separados y la miga del catálogo de donde vino', () => {
		const db = base();
		const [c1, c2] = catalogosVisibles(db, 'mujer');
		const [id] = prendasDe(db, idDe(db, c1.nombre));
		db.insert(productoCatalogo)
			.values({ productoId: id, catalogoId: idDe(db, c2.nombre), orden: 99 })
			.run();
		db.update(producto)
			.set({ colores: 'Blanca, negra y café', tallas: { L: null, S: 2 } })
			.where(eq(producto.id, id))
			.run();
		db.insert(foto)
			.values([
				{ productoId: id, url: 'fotos/2.webp', urlMini: 'fotos/2-mini.webp', orden: 1 },
				{ productoId: id, url: 'fotos/1.webp', urlMini: 'fotos/1-mini.webp', orden: 0 }
			])
			.run();
		const { ref } = catalogoDeTienda(db, 'mujer', c1.slug)!.prendas[0];
		const p = prendaDeTienda(db, ref)!;
		expect(p.ref).toBe(ref);
		expect(p.fotos.map((f) => f.url)).toEqual(['fotos/1.webp', 'fotos/2.webp']);
		expect(p.colores).toEqual(['Blanca', 'Negra', 'Café']);
		expect(p.tallas.map((t) => t.talla)).toEqual(['L', 'S']);
		expect(p.tallas.every((t) => !t.agotada && t.quedan === null)).toBe(true); // inventario apagado
		expect(p.catalogos.map((c) => c.slug)).toEqual([c1.slug, c2.slug]);
		expect(p.desde?.slug).toBe(c1.slug);
		expect(prendaDeTienda(db, ref, c2.slug)!.desde?.slug).toBe(c2.slug);
		expect(prendaDeTienda(db, ref, 'otro')!.desde?.slug).toBe(c1.slug);
		expect(p.look.length).toBeGreaterThan(0);
		expect(p.look.some((l) => l.ref === ref)).toBe(false);
	});

	it('acepta la referencia escrita de otra forma; oculta o inexistente no está', () => {
		const db = base();
		const [c] = catalogosVisibles(db, 'mujer');
		const [id] = prendasDe(db, idDe(db, c.nombre));
		const { ref } = catalogoDeTienda(db, 'mujer', c.slug)!.prendas[0];
		expect(prendaDeTienda(db, ref.toLowerCase().replace('-', ''))!.ref).toBe(ref);
		expect(prendaDeTienda(db, 'XX-YY')).toBeNull();
		expect(prendaDeTienda(db, '99999')).toBeNull();
		db.update(producto).set({ visible: false }).where(eq(producto.id, id)).run();
		expect(prendaDeTienda(db, ref)).toBeNull();
	});
});

describe('estado de la bolsa', () => {
	it('por talla, cuántas se pueden pedir según el modo de inventario; ocultas y referencias viejas no vienen', () => {
		const db = base();
		const [c] = catalogosVisibles(db, 'mujer');
		const [a, b] = catalogoDeTienda(db, 'mujer', c.slug)!.prendas;
		const [ida, idb] = prendasDe(db, idDe(db, c.nombre));
		db.update(producto)
			.set({ tallas: { S: 0, M: 2, L: null } })
			.where(eq(producto.id, ida))
			.run();
		db.update(producto).set({ visible: false }).where(eq(producto.id, idb)).run();
		const otraLetra = a.ref.replace(/^M./, (x) => (x === 'MZ' ? 'MY' : 'MZ'));

		const apagado = estadoBolsa(db, [a.ref, b.ref, otraLetra, 'basura']);
		expect(Object.keys(apagado)).toEqual([a.ref]);
		expect(apagado[a.ref].tallas).toEqual({ S: 20, M: 20, L: 20 });

		db.insert(ajuste).values({ clave: 'inventario_modo', valor: 'agotados' }).run();
		expect(estadoBolsa(db, [a.ref])[a.ref].tallas).toEqual({ S: 0, M: 20, L: 20 });
		db.update(ajuste).set({ valor: 'cantidades' }).where(eq(ajuste.clave, 'inventario_modo')).run();
		expect(estadoBolsa(db, [a.ref])[a.ref].tallas).toEqual({ S: 0, M: 2, L: 20 });
		expect(estadoBolsa(db, [])).toEqual({});
	});
});

describe('sitemap', () => {
	it('lista lados, catálogos y solo las prendas visibles', () => {
		const db = base();
		const rutas = rutasPublicas(db);
		expect(rutas.slice(0, 4)).toEqual(['/', '/mujer', '/hombre', '/todo']);
		expect(rutas).toContain('/mujer/otono-invierno');
		expect(rutas.filter((r) => r.startsWith('/p/'))).toHaveLength(prendasVisibles(db));
		expect(new Set(rutas).size).toBe(rutas.length);
	});
});

describe('apartada y por encargo en la tienda (#38)', () => {
	it('la tarjeta, la prenda y la bolsa dicen el estado', () => {
		const db = base();
		const [c] = catalogosVisibles(db, 'mujer');
		const [ida, idb] = prendasDe(db, idDe(db, c.nombre));
		db.update(producto)
			.set({ estado: 'apartado', apartadoHasta: '2026-12-29' })
			.where(eq(producto.id, ida))
			.run();
		db.update(producto)
			.set({ estado: 'encargo', encargoDias: '3 a 5' })
			.where(eq(producto.id, idb))
			.run();
		const [a, b] = catalogoDeTienda(db, 'mujer', c.slug)!.prendas;

		expect(a).toMatchObject({ apartada: true, encargo: '' });
		expect(b).toMatchObject({ apartada: false, encargo: 'Por encargo · 3 a 5 días' });
		expect(prendaDeTienda(db, b.ref)).toMatchObject({
			encargoDias: '3 a 5',
			encargo: 'Por encargo · 3 a 5 días'
		});
		const bolsa = estadoBolsa(db, [a.ref, b.ref]);
		expect(bolsa[a.ref]).toMatchObject({ apartada: true, encargo: null });
		expect(bolsa[b.ref]).toMatchObject({ apartada: false, encargo: '3 a 5' });
	});
});
