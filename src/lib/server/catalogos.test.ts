import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import {
	agregarPorNumero,
	agregarPrendas,
	cambiarVisibleCatalogo,
	guardarCatalogo,
	listarCatalogos,
	moverCatalogo,
	ordenarCatalogos,
	ordenarPrendas,
	ordenarPrimeras,
	prendasDelCatalogo,
	prendasParaAgregar,
	prendasVisibles,
	quitarPrenda,
	moverPrenda,
	nombresDeCatalogos,
	valoresDeCatalogo,
	valoresDeFormulario,
	type ValoresCatalogo
} from './catalogos';
import { abrir } from './db/conexion';
import { catalogo, foto, producto, productoCatalogo } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import { miniDe } from '../producto';

const semilla: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));

function base() {
	const db = abrir(':memory:');
	sembrar(db, semilla);
	return db;
}

const P1 = 'fotos/0123456789abcdef.webp';
const P2 = 'fotos/fedcba9876543210.webp';
const v = (c: Partial<ValoresCatalogo> = {}): ValoresCatalogo => ({
	nombre: 'Verano',
	lado: 'mujer',
	descripcion: '',
	visible: true,
	portada: '',
	encuadre: '',
	...c
});
const nombres = (db: ReturnType<typeof base>, lado: 'mujer' | 'hombre') =>
	listarCatalogos(db, lado).map((c) => c.nombre);

describe('lista', () => {
	it('trae los catálogos del lado en orden, con cantidad de prendas', () => {
		const db = base();
		const mujer = listarCatalogos(db, 'mujer');
		expect(mujer.map((c) => c.nombre)).toEqual([
			'Otoño / Invierno',
			'Navidad',
			'Conjuntos',
			'Por encargo'
		]);
		const total = db
			.select()
			.from(productoCatalogo)
			.all()
			.filter((pc) => mujer.some((c) => c.id === pc.catalogoId)).length;
		expect(mujer.reduce((s, c) => s + c.prendas, 0)).toBe(total);
		expect(prendasVisibles(db, 'mujer')).toBeGreaterThan(0);
	});

	it('sin portada arma el collage con la foto principal de las 3 primeras prendas que tienen', () => {
		const db = base();
		const c = listarCatalogos(db, 'mujer')[0];
		const prendas = db
			.select()
			.from(productoCatalogo)
			.where(eq(productoCatalogo.catalogoId, c.id))
			.orderBy(productoCatalogo.orden)
			.all();
		// La primera prenda no tiene fotos; la segunda tiene dos; tercera, cuarta y quinta una
		const fotos = (i: number, ...ordenes: number[]) =>
			ordenes.forEach((orden) =>
				db
					.insert(foto)
					.values({
						productoId: prendas[i].productoId,
						url: `fotos/${i}${orden}.webp`,
						urlMini: `fotos/${i}${orden}-mini.webp`,
						orden
					})
					.run()
			);
		fotos(1, 1, 0);
		fotos(2, 0);
		fotos(3, 0);
		fotos(4, 0);
		expect(listarCatalogos(db, 'mujer')[0].collage).toEqual([
			'fotos/10-mini.webp',
			'fotos/20-mini.webp',
			'fotos/30-mini.webp'
		]);

		guardarCatalogo(db, v({ nombre: c.nombre, portada: P1 }), c.id);
		expect(listarCatalogos(db, 'mujer')[0]).toMatchObject({
			portada: 'fotos/0123456789abcdef-mini.webp',
			collage: []
		});
	});
});

describe('orden y visible', () => {
	it('mover sube o baja un lugar y no pasa de los bordes', () => {
		const db = base();
		const [a, b] = listarCatalogos(db, 'mujer');
		expect(moverCatalogo(db, b.id, -1)).toBe(true);
		expect(nombres(db, 'mujer').slice(0, 2)).toEqual([b.nombre, a.nombre]);
		expect(moverCatalogo(db, b.id, -1)).toBe(true);
		expect(nombres(db, 'mujer')[0]).toBe(b.nombre);
		expect(moverCatalogo(db, 9999, 1)).toBe(false);
		// Mover en mujer no toca hombre
		expect(nombres(db, 'hombre')[0]).toBe('Camisas');
	});

	it('ordenar exige todos los catálogos del lado y ninguno de otro', () => {
		const db = base();
		const ids = listarCatalogos(db, 'mujer').map((c) => c.id);
		const hombre = listarCatalogos(db, 'hombre')[0].id;
		expect(ordenarCatalogos(db, 'mujer', ids.slice(1))).toBe(false);
		expect(ordenarCatalogos(db, 'mujer', [...ids.slice(1), hombre])).toBe(false);
		expect(ordenarCatalogos(db, 'mujer', [...ids].reverse())).toBe(true);
		expect(listarCatalogos(db, 'mujer').map((c) => c.id)).toEqual([...ids].reverse());
	});

	it('cambiar visible', () => {
		const db = base();
		const c = listarCatalogos(db, 'hombre')[0];
		expect(cambiarVisibleCatalogo(db, c.id, false)).toBe(true);
		expect(listarCatalogos(db, 'hombre')[0].visible).toBe(false);
		expect(cambiarVisibleCatalogo(db, 9999, true)).toBe(false);
	});
});

describe('guardar', () => {
	it('crea al final de su lado con un slug libre', () => {
		const db = base();
		const r = guardarCatalogo(
			db,
			v({ nombre: 'Día de playa', descripcion: 'Sol', portada: P1 }),
			null
		);
		expect(r.errores).toBeUndefined();
		const c = db.select().from(catalogo).where(eq(catalogo.id, r.id!)).get()!;
		expect(c).toMatchObject({ slug: 'dia-de-playa', descripcion: 'Sol', portadaUrl: P1 });
		expect(nombres(db, 'mujer').at(-1)).toBe('Día de playa');

		// "Por encargo" ya existe en mujer como slug: el nuevo de hombre puede repetirlo, el de mujer no
		const otro = guardarCatalogo(db, v({ nombre: 'Día de playa!' }), null);
		expect(otro.errores).toBeUndefined();
		expect(db.select().from(catalogo).where(eq(catalogo.id, otro.id!)).get()!.slug).toBe(
			'dia-de-playa-2'
		);
	});

	it('no repite nombres en el mismo lado', () => {
		const db = base();
		expect(guardarCatalogo(db, v({ nombre: 'navidad' }), null).errores?.nombre).toMatch(/Ya hay/);
		expect(
			guardarCatalogo(db, v({ nombre: 'Navidad', lado: 'hombre' }), null).errores
		).toBeUndefined();
	});

	it('valida nombre, descripción y portada', () => {
		const db = base();
		expect(guardarCatalogo(db, v({ nombre: '' }), null).errores?.nombre).toBeTruthy();
		expect(guardarCatalogo(db, v({ nombre: '¡¡!!' }), null).errores?.nombre).toBeTruthy();
		expect(
			guardarCatalogo(db, v({ descripcion: 'x'.repeat(301) }), null).errores?.descripcion
		).toBeTruthy();
		expect(
			guardarCatalogo(db, v({ portada: 'otra/cosa.jpg' }), null).errores?.portada
		).toBeTruthy();
		expect(guardarCatalogo(db, v(), 9999).errores?.general).toBeTruthy();
	});

	it('guarda el encuadre de la portada y al cambiarla devuelve solo lo que ya no se usa (#151)', () => {
		const db = base();
		const ORIGINAL = 'fotos/00000000000000aa.webp';
		const enc = (original: string) =>
			JSON.stringify({ x: 0.5, y: 0.4, zoom: 1.2, giro: 0, original });
		const { id } = guardarCatalogo(db, v({ portada: P1, encuadre: enc(ORIGINAL) }), null);
		expect(db.select().from(catalogo).where(eq(catalogo.id, id!)).get()!.portadaEncuadre).toEqual(
			JSON.parse(enc(ORIGINAL))
		);
		expect(valoresDeCatalogo(db, id!)?.encuadre).toBe(enc(ORIGINAL));
		// Reencuadrar: otra portada horneada del mismo original; el original sigue
		const P3 = 'fotos/00000000000000bb.webp';
		expect(guardarCatalogo(db, v({ portada: P3, encuadre: enc(ORIGINAL) }), id!).quitadas).toEqual([
			P1,
			miniDe(P1)
		]);
		// Sin portada: se van la horneada y su original
		expect(guardarCatalogo(db, v(), id!).quitadas).toEqual([
			P3,
			miniDe(P3),
			ORIGINAL,
			miniDe(ORIGINAL)
		]);
		// Un encuadre roto se olvida, la portada queda
		guardarCatalogo(db, v({ portada: P1, encuadre: '{"x":3}' }), id!);
		expect(valoresDeCatalogo(db, id!)).toMatchObject({ portada: P1, encuadre: '' });
	});

	it('al editar conserva el slug y el orden, y devuelve la portada vieja', () => {
		const db = base();
		const { id } = guardarCatalogo(db, v({ portada: P1 }), null);
		const antes = db.select().from(catalogo).where(eq(catalogo.id, id!)).get()!;
		expect(guardarCatalogo(db, v({ nombre: 'Verano 2027', portada: P2 }), id!)).toEqual({
			id,
			quitadas: [P1, 'fotos/0123456789abcdef-mini.webp']
		});
		expect(db.select().from(catalogo).where(eq(catalogo.id, id!)).get()).toMatchObject({
			nombre: 'Verano 2027',
			slug: antes.slug,
			orden: antes.orden,
			portadaUrl: P2
		});
		// Quitar la portada también la devuelve; dejarla igual no
		expect(guardarCatalogo(db, v({ nombre: 'Verano 2027', portada: P2 }), id!).quitadas).toEqual(
			[]
		);
		expect(guardarCatalogo(db, v({ nombre: 'Verano 2027' }), id!).quitadas).toHaveLength(2);
		// Renombrar con su propio nombre en otras mayúsculas no choca consigo mismo
		expect(guardarCatalogo(db, v({ nombre: 'VERANO 2027' }), id!).errores).toBeUndefined();
	});

	it('no cambia de lado si tiene prendas', () => {
		const db = base();
		const conPrendas = listarCatalogos(db, 'mujer')[0];
		const r = guardarCatalogo(
			db,
			{ ...valoresDeCatalogo(db, conPrendas.id)!, lado: 'hombre' },
			conPrendas.id
		);
		expect(r.errores?.lado).toBeTruthy();
		const { id } = guardarCatalogo(db, v(), null);
		expect(guardarCatalogo(db, v({ lado: 'hombre' }), id!).errores).toBeUndefined();
	});

	it('lee el formulario', () => {
		const fd = new FormData();
		fd.append('nombre', ' Verano ');
		fd.append('lado', 'hombre');
		fd.append('visible', 'on');
		fd.append('portada', P1);
		fd.append('encuadre', '{}');
		expect(valoresDeFormulario(fd)).toEqual({
			nombre: 'Verano',
			lado: 'hombre',
			descripcion: '',
			visible: true,
			portada: P1,
			encuadre: '{}'
		});
	});
});

describe('prendas del catálogo (RA-08)', () => {
	const ids = (db: ReturnType<typeof base>, c: number) =>
		prendasDelCatalogo(db, c).map((p) => p.id);
	const conPrendas = (db: ReturnType<typeof base>) =>
		listarCatalogos(db, 'mujer').find((c) => c.prendas >= 3)!.id;

	it('cada catálogo tiene su propio orden', () => {
		const db = base();
		const c = conPrendas(db);
		const antes = ids(db, c);
		expect(ordenarPrendas(db, c, [...antes].reverse())).toBe(true);
		expect(ids(db, c)).toEqual([...antes].reverse());
		// La misma prenda en otro catálogo no se mueve
		const otro = listarCatalogos(db, 'mujer').find((x) => x.id !== c && x.prendas > 1)!.id;
		const delOtro = ids(db, otro);
		ordenarPrendas(db, c, antes);
		expect(ids(db, otro)).toEqual(delOtro);
	});

	it('no acepta un orden que no traiga exactamente sus prendas', () => {
		const db = base();
		const c = conPrendas(db);
		const antes = ids(db, c);
		expect(ordenarPrendas(db, c, antes.slice(1))).toBe(false);
		expect(ordenarPrendas(db, c, [...antes.slice(1), 99999])).toBe(false);
		expect(ids(db, c)).toEqual(antes);
	});

	it('con la lista cortada (#112, D-058) ordena las primeras y deja igual las que no se ven', () => {
		const db = base();
		const c = listarCatalogos(db, 'mujer').find((x) => x.prendas > 30)!.id;
		const antes = ids(db, c);
		const primeras = antes.slice(0, 24);
		expect(ordenarPrimeras(db, c, [...primeras].reverse())).toBe(true);
		expect(ids(db, c)).toEqual([...[...primeras].reverse(), ...antes.slice(24)]);
		// Con todas, igual que ordenarPrendas
		expect(ordenarPrimeras(db, c, antes)).toBe(true);
		expect(ids(db, c)).toEqual(antes);
		// Que no sean justo las primeras, repetidas o de otro catálogo: no guarda
		expect(ordenarPrimeras(db, c, antes.slice(1, 25))).toBe(false);
		expect(ordenarPrimeras(db, c, [antes[0], antes[0]])).toBe(false);
		expect(ordenarPrimeras(db, c, [antes[0], 99999])).toBe(false);
		expect(ordenarPrimeras(db, c, [...antes, 99999])).toBe(false);
		expect(ids(db, c)).toEqual(antes);
		// El menú mueve sobre todo el catálogo: "Al final" la lleva detrás de las que no se ven
		moverPrenda(db, c, antes[0], 'fin');
		expect(ids(db, c).at(-1)).toBe(antes[0]);
	});

	it('sube, baja, al principio y al final; en los bordes no cambia nada', () => {
		const db = base();
		const c = conPrendas(db);
		const [a, b, x] = ids(db, c);
		expect(moverPrenda(db, c, b, 'arriba')).toBe(true);
		expect(ids(db, c).slice(0, 2)).toEqual([b, a]);
		moverPrenda(db, c, b, 'arriba');
		expect(ids(db, c)[0]).toBe(b);
		moverPrenda(db, c, x, 'fin');
		expect(ids(db, c).at(-1)).toBe(x);
		moverPrenda(db, c, x, 'inicio');
		expect(ids(db, c)[0]).toBe(x);
		moverPrenda(db, c, x, 'abajo');
		expect(ids(db, c)[1]).toBe(x);
		expect(moverPrenda(db, c, 99999, 'abajo')).toBe(false);
	});

	it('agrega al final solo prendas del lado que no estén, y quita', () => {
		const db = base();
		const c = conPrendas(db);
		const antes = ids(db, c);
		const candidatas = prendasParaAgregar(db, c);
		expect(candidatas.every((p) => p.lado === 'mujer' && !antes.includes(p.id))).toBe(true);
		const hombre = listarCatalogos(db, 'hombre')[0].id;
		const deHombre = ids(db, hombre)[0];
		const [n1, n2] = candidatas.map((p) => p.id);
		expect(agregarPrendas(db, c, [n2, n1, n2, antes[0], deHombre])).toBe(2);
		expect(ids(db, c)).toEqual([...antes, n2, n1]);
		expect(prendasParaAgregar(db, c).some((p) => p.id === n1)).toBe(false);
		expect(agregarPrendas(db, 99999, [n1])).toBeNull();
		expect(quitarPrenda(db, c, n2)).toBe(true);
		expect(quitarPrenda(db, c, n2)).toBe(false);
		expect(ids(db, c)).toEqual([...antes, n1]);
	});
});

describe('agregar desde Productos (EP2)', () => {
	it('agrega por número las del lado del catálogo y cuenta las de otro lado y las que ya estaban', () => {
		const db = base();
		const c = listarCatalogos(db, 'mujer')[0];
		const numeros = db
			.select({ id: producto.id, numero: producto.numero, lado: producto.lado })
			.from(producto)
			.all();
		const ya = new Set(prendasDelCatalogo(db, c.id).map((p) => p.numero));
		const estaba = [...ya][0];
		const [m1, m2] = numeros
			.filter((p) => p.lado === 'mujer' && !ya.has(p.numero))
			.map((p) => p.numero);
		const [h1, h2] = numeros.filter((p) => p.lado === 'hombre').map((p) => p.numero);
		const antes = prendasDelCatalogo(db, c.id).length;

		expect(agregarPorNumero(db, c.id, [m2, h1, m1, estaba, h2, m2, 99999])).toEqual({
			nombre: c.nombre,
			lado: 'mujer',
			encontradas: 5,
			agregadas: 2,
			otroLado: 2,
			yaEstaban: 1
		});
		// Al final, en el orden de la lista
		const despues = prendasDelCatalogo(db, c.id).map((p) => p.numero);
		expect(despues).toHaveLength(antes + 2);
		expect(despues.slice(-2)).toEqual([m2, m1]);

		expect(agregarPorNumero(db, c.id, [99999])).toMatchObject({ encontradas: 0, agregadas: 0 });
		expect(agregarPorNumero(db, c.id, [])).toMatchObject({ encontradas: 0 });
		expect(agregarPorNumero(db, 99999, [m1])).toBeNull();
	});

	it('lista los catálogos de los dos lados para elegir', () => {
		const db = base();
		const todos = nombresDeCatalogos(db);
		expect(todos.filter((c) => c.lado === 'mujer').map((c) => c.nombre)).toEqual(
			nombres(db, 'mujer')
		);
		expect(todos.filter((c) => c.lado === 'hombre').map((c) => c.nombre)).toEqual(
			nombres(db, 'hombre')
		);
	});
});
