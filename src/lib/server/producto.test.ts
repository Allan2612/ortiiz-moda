import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import type { Valores } from '../producto';
import { abrir } from './db/conexion';
import { catalogo, foto, producto, productoCatalogo } from './db/schema';
import { sembrar, type DatosCatalogo } from './db/seed';
import {
	guardarProducto,
	letrasDeTipo,
	validar,
	valoresDe,
	valoresDeProducto,
	valoresNuevos,
	type Datos
} from './producto';

const semilla: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));

function base() {
	const db = abrir(':memory:');
	sembrar(db, semilla);
	return db;
}

const F1 = 'fotos/0123456789abcdef.webp';
const F2 = 'fotos/fedcba9876543210.webp';
const F3 = 'fotos/aaaaaaaaaaaaaaaa.webp';
const F4 = 'fotos/bbbbbbbbbbbbbbbb.webp';
const F5 = 'fotos/cccccccccccccccc.webp';
const mini = (f: string) => f.replace('.webp', '-mini.webp');
const enc = (original: string, giro = 0) =>
	JSON.stringify({ x: 0.5, y: 0.4, zoom: 1.2, giro, original });

const valores = (cambios: Partial<Valores> = {}): Valores => ({
	numero: '500',
	lado: 'mujer',
	tipo: 'V',
	nombre: 'Vestido de prueba',
	precio: '₡3.500',
	tela: 'Lino',
	colores: 'Azul',
	descripcion: '',
	tallas: ['S', 'M'],
	tallasOtras: '',
	existencias: null,
	agotadas: [],
	catalogos: [],
	visible: true,
	fotos: [],
	encuadres: {},
	estado: 'disponible',
	apartadoHasta: '',
	apartadoPara: '',
	encargoDias: '',
	...cambios
});

const TIPOS = ['V', 'B', 'C'];
const datos = (cambios: Partial<Valores> = {}): Datos => {
	const r = validar(valores(cambios), TIPOS);
	if (!('datos' in r)) throw new Error(JSON.stringify(r.errores));
	return r.datos;
};
const errores = (cambios: Partial<Valores>) => {
	const r = validar(valores(cambios), TIPOS);
	return 'errores' in r ? r.errores : {};
};

describe('validar', () => {
	it('limpia el precio en colones y deja vacíos como null', () => {
		const d = datos({ precio: '₡ 3.500', tela: '', descripcion: '' });
		expect(d).toMatchObject({ precio: 3500, tela: null, descripcion: null, numero: 500 });
		expect(datos({ precio: '3,500' }).precio).toBe(3500);
		expect(datos({ precio: '' }).precio).toBeNull();
	});

	it('ordena las tallas como la lista y agrega las otras sin repetir', () => {
		expect(datos({ tallas: ['XL', 'S', 'inventada'], tallasOtras: '28, 30 ,28,' }).tallas).toEqual([
			'S',
			'XL',
			'28',
			'30'
		]);
	});

	it('explica cada error en español', () => {
		expect(errores({ nombre: '' }).nombre).toMatch(/nombre/);
		expect(errores({ tipo: 'Z' }).tipo).toMatch(/tipo/);
		expect(errores({ numero: '0' }).numero).toBeTruthy();
		expect(errores({ numero: 'MV-1' }).numero).toBeTruthy();
		expect(errores({ precio: 'tres mil' }).precio).toMatch(/número/);
		expect(errores({ precio: '99999999' }).precio).toBeTruthy();
		expect(errores({ descripcion: 'x'.repeat(1001) }).descripcion).toBeTruthy();
		expect(errores({ tallasOtras: 'muy-larga-de-verdad' }).tallasOtras).toBeTruthy();
	});

	it('solo acepta claves de foto como las que da pedirSubida', () => {
		expect(errores({ fotos: ['../secreto.webp'] }).fotos).toBeTruthy();
		expect(errores({ fotos: ['fotos/0123456789abcdef-mini.webp'] }).fotos).toBeTruthy();
		expect(errores({ fotos: [F1, F1] }).fotos).toMatch(/repetida/);
		expect(errores({ fotos: Array(9).fill(F1) }).fotos).toMatch(/8/);
		expect(datos({ fotos: [F1, F2] }).fotos).toEqual([F1, F2]);
	});

	it('lee el formulario del navegador', () => {
		const fd = new FormData();
		for (const [k, v] of [
			['numero', ' 7 '],
			['lado', 'hombre'],
			['tipo', 'C'],
			['nombre', 'Camisa'],
			['talla', 'M'],
			['talla', 'L'],
			['catalogo', '3'],
			['catalogo', 'x'],
			['visible', 'on'],
			['foto', F1]
		])
			fd.append(k, v);
		expect(valoresDe(fd)).toMatchObject({
			numero: '7',
			lado: 'hombre',
			tallas: ['M', 'L'],
			catalogos: [3],
			visible: true,
			fotos: [F1]
		});
		expect(valoresDe(new FormData())).toMatchObject({ lado: 'mujer', visible: false });
	});
});

describe('guardar', () => {
	const catalogosDe = (db: ReturnType<typeof base>, lado: 'mujer' | 'hombre') =>
		db.select().from(catalogo).where(eq(catalogo.lado, lado)).all();

	it('crea la prenda con tallas, catálogos de su lado y fotos en orden', () => {
		const db = base();
		const [m1, m2] = catalogosDe(db, 'mujer');
		const [h1] = catalogosDe(db, 'hombre');
		const v = valoresNuevos(db, 'mujer');
		expect(v.numero).toBe('161');

		const r = guardarProducto(
			db,
			datos({ numero: v.numero, catalogos: [m1.id, m2.id, h1.id], fotos: [F2, F1] }),
			null
		);
		expect(r).toEqual({ numero: 161, quitadas: [] });

		const guardado = valoresDeProducto(db, 161)!;
		expect(guardado).toMatchObject({
			nombre: 'Vestido de prueba',
			precio: '3.500',
			tallas: ['S', 'M'],
			fotos: [F2, F1]
		});
		// El catálogo de hombre se ignora: la prenda es de mujer
		expect(guardado.catalogos.sort()).toEqual([m1.id, m2.id].sort());
		const enM1 = db
			.select()
			.from(productoCatalogo)
			.where(eq(productoCatalogo.catalogoId, m1.id))
			.all();
		expect(
			enM1.find(
				(c) => c.productoId === db.select().from(producto).where(eq(producto.numero, 161)).get()!.id
			)!.orden
		).toBe(Math.max(...enM1.map((c) => c.orden)));
		expect(db.select().from(foto).where(eq(foto.url, F2)).get()!.urlMini).toBe(
			'fotos/fedcba9876543210-mini.webp'
		);
		expect(valoresNuevos(db, 'mujer').numero).toBe('162');
	});

	it('no deja usar un número que ya existe', () => {
		const db = base();
		expect(guardarProducto(db, datos({ numero: '1' }), null)).toEqual({
			errores: { numero: 'El número 1 ya lo usa otra prenda' }
		});
	});

	it('al editar conserva número, existencias y orden en catálogos; devuelve las fotos quitadas', () => {
		const db = base();
		const [m1, m2] = catalogosDe(db, 'mujer');
		guardarProducto(db, datos({ catalogos: [m1.id], fotos: [F1, F2], tallas: ['S', 'M'] }), null);
		const p = db.select().from(producto).where(eq(producto.numero, 500)).get()!;
		db.update(producto)
			.set({ tallas: { S: 2, M: 0 } })
			.where(eq(producto.id, p.id))
			.run();
		const ordenAntes = db
			.select()
			.from(productoCatalogo)
			.where(eq(productoCatalogo.productoId, p.id))
			.get()!.orden;

		const r = guardarProducto(
			db,
			datos({
				numero: '999',
				nombre: 'Otro nombre',
				tallas: ['M', 'L'],
				catalogos: [m1.id, m2.id],
				// F2 se encuadró: ahora se ve F4, horneada desde F2
				fotos: [F4, F3],
				encuadres: { [F4]: enc(F2) }
			}),
			500
		);
		// El original F2 y su mini se quedan: de ahí se vuelve a encuadrar
		expect(r).toEqual({ numero: 500, quitadas: [F1, mini(F1)] });

		const despues = db.select().from(producto).where(eq(producto.id, p.id)).get()!;
		expect(despues).toMatchObject({
			numero: 500,
			nombre: 'Otro nombre',
			tallas: { M: 0, L: null }
		});
		expect(
			db
				.select()
				.from(foto)
				.where(eq(foto.productoId, p.id))
				.orderBy(foto.orden)
				.all()
				.map((f) => [f.url, f.orden, f.encuadre])
		).toEqual([
			[F4, 0, { x: 0.5, y: 0.4, zoom: 1.2, giro: 0, original: F2 }],
			[F3, 1, null]
		]);
		expect(
			db
				.select()
				.from(productoCatalogo)
				.where(eq(productoCatalogo.catalogoId, m1.id))
				.all()
				.find((c) => c.productoId === p.id)!.orden
		).toBe(ordenAntes);

		// Quitar todos los catálogos y fotos
		const vacio = guardarProducto(db, datos({ catalogos: [], fotos: [] }), 500);
		// F4 y F3 con sus minis, y el original F2 de la encuadrada con el suyo
		expect(vacio.quitadas).toHaveLength(6);
		expect(valoresDeProducto(db, 500)).toMatchObject({ catalogos: [], fotos: [] });
	});

	it('cambiar de lado saca la prenda de los catálogos del otro lado', () => {
		const db = base();
		const [m1] = catalogosDe(db, 'mujer');
		guardarProducto(db, datos({ catalogos: [m1.id] }), null);
		guardarProducto(db, datos({ lado: 'hombre', tipo: 'C', catalogos: [m1.id] }), 500);
		expect(valoresDeProducto(db, 500)).toMatchObject({ lado: 'hombre', catalogos: [] });
	});

	it('no toma fotos de otra prenda ni edita una que no existe', () => {
		const db = base();
		guardarProducto(db, datos({ fotos: [F1] }), null);
		expect(guardarProducto(db, datos({ numero: '501', fotos: [F1] }), null)).toEqual({
			errores: { fotos: 'Una de las fotos es de otra prenda' }
		});
		expect(valoresDeProducto(db, 501)).toBeNull();
		expect(guardarProducto(db, datos(), 9999)).toEqual({
			errores: { general: 'Esta prenda ya no existe' }
		});
	});

	it('las tallas libres de la base vuelven como "otras"', () => {
		const db = base();
		guardarProducto(db, datos({ tallas: ['M'], tallasOtras: '28, 30' }), null);
		expect(valoresDeProducto(db, 500)).toMatchObject({ tallas: ['M'], tallasOtras: '28, 30' });
		expect(letrasDeTipo(db)).toHaveLength(12);
	});
});

describe('inventario en el formulario (#19)', () => {
	it('guarda cantidades y agotadas; sin campos de inventario conserva lo guardado (RI-01)', () => {
		const db = base();
		guardarProducto(
			db,
			datos({ tallas: ['S', 'M', 'L'], existencias: { S: '2', M: '', L: '5' }, agotadas: ['L'] }),
			null
		);
		const p = () => db.select().from(producto).where(eq(producto.numero, 500)).get()!.tallas;
		expect(p()).toEqual({ S: 2, M: null, L: 0 });
		// Modo apagado: el formulario no trae inventario y nada se borra
		guardarProducto(db, datos({ tallas: ['S', 'M', 'L', 'XL'] }), 500);
		expect(p()).toEqual({ S: 2, M: null, L: 0, XL: null });
		expect(valoresDeProducto(db, 500)).toMatchObject({
			existencias: { S: '2', M: '', L: '0', XL: '' },
			agotadas: ['L']
		});
	});

	it('rechaza cantidades que no son números de 0 a 999', () => {
		expect(errores({ existencias: { S: '-1' } }).existencias).toBeTruthy();
		expect(errores({ existencias: { S: '1000' } }).existencias).toBeTruthy();
		expect(errores({ existencias: { S: 'dos' } }).existencias).toBeTruthy();
		expect(errores({ existencias: { S: '0', M: '' } }).existencias).toBeUndefined();
	});

	it('lee el formulario: sin la marca "inventario" no hay existencias', () => {
		const fd = new FormData();
		fd.append('existencia:S', '3');
		expect(valoresDe(fd).existencias).toBeNull();
		fd.append('inventario', '1');
		fd.append('agotada', 'M');
		expect(valoresDe(fd)).toMatchObject({ existencias: { S: '3' }, agotadas: ['M'] });
	});
});

describe('estado de la prenda (#38)', () => {
	it('apartada pide la fecha; el nombre es opcional y por encargo pide los días', () => {
		expect(errores({ estado: 'apartado' }).apartadoHasta).toBeTruthy();
		expect(errores({ estado: 'apartado', apartadoHasta: '2026-13-40' }).apartadoHasta).toBeTruthy();
		expect(
			errores({ estado: 'apartado', apartadoHasta: '2026-12-29', apartadoPara: 'x'.repeat(61) })
				.apartadoPara
		).toBeTruthy();
		expect(errores({ estado: 'encargo' }).encargoDias).toBeTruthy();
		expect(errores({ estado: 'encargo', encargoDias: 'días' }).encargoDias).toBeTruthy();
	});

	it('cada estado guarda solo lo suyo y "3 a 5 días" queda "3 a 5"', () => {
		expect(
			datos({
				estado: 'apartado',
				apartadoHasta: '2026-12-29',
				apartadoPara: ' ',
				encargoDias: '3'
			})
		).toMatchObject({
			estado: 'apartado',
			apartadoHasta: '2026-12-29',
			apartadoPara: null,
			encargoDias: null
		});
		expect(
			datos({
				estado: 'encargo',
				encargoDias: '3 a 5 días',
				apartadoHasta: '2026-12-29',
				apartadoPara: 'Karla'
			})
		).toMatchObject({
			estado: 'encargo',
			apartadoHasta: null,
			apartadoPara: null,
			encargoDias: '3 a 5'
		});
		expect(
			datos({ estado: 'disponible', apartadoHasta: '2026-12-29', encargoDias: '3' })
		).toMatchObject({
			apartadoHasta: null,
			encargoDias: null
		});
	});

	it('se guarda y vuelve al formulario igual; un estado raro del navegador queda disponible', () => {
		const db = base();
		const r = guardarProducto(
			db,
			datos({ estado: 'apartado', apartadoHasta: '2026-12-29', apartadoPara: 'Karla M.' }),
			null
		);
		expect(valoresDeProducto(db, r.numero!)).toMatchObject({
			estado: 'apartado',
			apartadoHasta: '2026-12-29',
			apartadoPara: 'Karla M.',
			encargoDias: ''
		});
		const fd = new FormData();
		fd.set('estado', 'vendido');
		expect(valoresDe(fd).estado).toBe('disponible');
	});

	describe('encuadre de fotos (#39)', () => {
		const fotosDe = (db: ReturnType<typeof base>) =>
			db
				.select()
				.from(foto)
				.orderBy(foto.orden)
				.all()
				.filter(
					(f) =>
						f.productoId === db.select().from(producto).where(eq(producto.numero, 500)).get()!.id
				);

		it('volver a encuadrar borra la horneada anterior, y "Original" vuelve a la foto subida', () => {
			const db = base();
			guardarProducto(db, datos({ fotos: [F1] }), null);
			const id = fotosDe(db)[0].id;

			let r = guardarProducto(db, datos({ fotos: [F4], encuadres: { [F4]: enc(F1) } }), 500);
			expect(r.quitadas).toEqual([]);
			r = guardarProducto(db, datos({ fotos: [F5], encuadres: { [F5]: enc(F1, 90) } }), 500);
			expect(r.quitadas).toEqual([F4, mini(F4)]);
			expect(fotosDe(db).map((f) => [f.id, f.url, f.urlMini, f.encuadre?.giro])).toEqual([
				[id, F5, mini(F5), 90]
			]);

			r = guardarProducto(db, datos({ fotos: [F1] }), 500);
			expect(r.quitadas).toEqual([F5, mini(F5)]);
			expect(fotosDe(db).map((f) => [f.id, f.url, f.encuadre])).toEqual([[id, F1, null]]);
			expect(valoresDeProducto(db, 500)!.encuadres).toEqual({});
		});

		it('quitar una foto encuadrada borra la horneada y el original; el formulario la trae de vuelta', () => {
			const db = base();
			guardarProducto(db, datos({ fotos: [F4, F2], encuadres: { [F4]: enc(F1) } }), null);
			expect(JSON.parse(valoresDeProducto(db, 500)!.encuadres[F4])).toMatchObject({ original: F1 });
			const r = guardarProducto(db, datos({ fotos: [F2] }), 500);
			expect(r.quitadas?.sort()).toEqual([F1, F4, mini(F1), mini(F4)].sort());
		});

		it('rechaza encuadres inválidos, originales repetidos y el original de otra prenda', () => {
			expect(errores({ fotos: [F4], encuadres: { [F4]: '{"x":9}' } }).fotos).toBeTruthy();
			expect(errores({ fotos: [F4], encuadres: { [F4]: enc(F4) } }).fotos).toBeTruthy();
			expect(errores({ fotos: [F4, F1], encuadres: { [F4]: enc(F1) } }).fotos).toMatch(/repetida/);

			const db = base();
			guardarProducto(db, datos({ fotos: [F4], encuadres: { [F4]: enc(F1) } }), null);
			const otra = guardarProducto(db, datos({ numero: '501', fotos: [F1] }), null);
			expect(otra.errores?.fotos).toMatch(/otra prenda/);
		});
	});
});
