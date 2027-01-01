import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { eq, is, sql } from 'drizzle-orm';
import { getTableConfig, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { describe, expect, it } from 'vitest';
import { referencia } from '../../referencia';
import { abrir, migrar } from './conexion';
import { migraciones } from './migraciones';
import { registrarNumero, siguienteNumero } from './numeros';
import * as schema from './schema';
import { sembrar, slug, type DatosCatalogo } from './seed';

const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));
const tablas = Object.values(schema).filter((t) => is(t, SQLiteTable)) as SQLiteTable[];

describe('migraciones', () => {
	it('el SQL y schema.ts tienen las mismas tablas y columnas', () => {
		const db = abrir(':memory:');
		expect(tablas).toHaveLength(16);
		for (const tabla of tablas) {
			const { name, columns } = getTableConfig(tabla);
			const enSql = db
				.all<{ name: string; notnull: number }>(sql.raw(`PRAGMA table_info(${name})`))
				.map((c) => `${c.name}${c.notnull ? '!' : ''}`)
				.sort();
			const enSchema = columns.map((c) => `${c.name}${c.notNull && !c.primary ? '!' : ''}`).sort();
			expect(enSql, name).toEqual(enSchema);
		}
	});

	it('0011 rehace la tabla de citas sin perder las que ya había (D-107)', () => {
		const sqlite = new Database(':memory:');
		sqlite.pragma('foreign_keys = ON');
		const hasta = migraciones.findIndex((m) => m.nombre === '0011_cita_hecha');
		sqlite.exec('CREATE TABLE migracion (nombre TEXT PRIMARY KEY, aplicada TEXT)');
		for (const m of migraciones.slice(0, hasta)) {
			sqlite.exec(m.sql);
			sqlite.prepare('INSERT INTO migracion (nombre) VALUES (?)').run(m.nombre);
		}
		sqlite.exec(`INSERT INTO espacio (id, dia, inicio, fin, adelanto) VALUES (1, '2027-01-05', '14:00', '16:00', 20000);
INSERT INTO cita (referencia, espacio_id, dia, inicio, fin, adelanto, nombre, whatsapp, estado, pedido)
VALUES ('4827', 1, '2027-01-05', '14:00', '16:00', 20000, 'Ana', '50688887777', 'reservada', 'p-1');`);
		migrar(sqlite);
		expect(
			sqlite.prepare('SELECT referencia, espacio_id, estado, pedido, cobrado FROM cita').get()
		).toEqual({
			referencia: '4827',
			espacio_id: 1,
			estado: 'reservada',
			pedido: 'p-1',
			cobrado: null
		});
		sqlite.prepare("UPDATE cita SET estado = 'hecha', cobrado = 60000").run();
		// El índice de un espacio con una sola cita activa sigue en su lugar
		const indices = sqlite
			.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'cita'")
			.pluck()
			.all();
		expect(indices).toEqual(
			expect.arrayContaining(['cita_espacio_activa', 'cita_pedido', 'cita_estado', 'cita_dia'])
		);
	});

	it('se pueden correr dos veces sin romper nada', () => {
		const db = abrir(':memory:');
		migrar(db.$client);
		const aplicadas = db.all<{ nombre: string }>(sql`SELECT nombre FROM migracion`);
		expect(aplicadas).toEqual(migraciones.map(({ nombre }) => ({ nombre })));
	});

	it('borrar una prenda borra sus fotos y su lugar en los catálogos', () => {
		const db = abrir(':memory:');
		sembrar(db, datos);
		const p = db.select().from(schema.producto).where(eq(schema.producto.numero, 1)).get()!;
		db.insert(schema.foto).values({ productoId: p.id, url: 'a.webp', urlMini: 'a-m.webp' }).run();
		db.delete(schema.producto).where(eq(schema.producto.id, p.id)).run();
		expect(db.select().from(schema.foto).all()).toEqual([]);
		expect(
			db
				.select()
				.from(schema.productoCatalogo)
				.where(eq(schema.productoCatalogo.productoId, p.id))
				.all()
		).toEqual([]);
	});
});

describe('números de referencia', () => {
	it('el siguiente número sigue al más alto y no reutiliza los borrados', () => {
		const db = abrir(':memory:');
		expect(siguienteNumero(db)).toBe(1);
		sembrar(db, datos);
		expect(siguienteNumero(db)).toBe(162);
		db.delete(schema.producto).where(eq(schema.producto.numero, 161)).run();
		expect(siguienteNumero(db)).toBe(162);
		registrarNumero(db, 170);
		expect(siguienteNumero(db)).toBe(171);
	});

	it('la base no acepta dos prendas con el mismo número', () => {
		const db = abrir(':memory:');
		sembrar(db, datos);
		expect(() =>
			db
				.insert(schema.producto)
				.values({ numero: 1, lado: 'mujer', tipo: 'V', nombre: 'Otra' })
				.run()
		).toThrow(/UNIQUE/);
	});
});

describe('seed con los datos reales', () => {
	it('carga las 161 prendas, sus catálogos y referencias', () => {
		const db = abrir(':memory:');
		expect(sembrar(db, datos)).toEqual({ tipos: 12, catalogos: 11, productos: 161 });

		const productos = db.select().from(schema.producto).all();
		expect(productos).toHaveLength(161);
		const refs = productos.map((p) => referencia(p.lado, p.tipo, p.numero));
		expect(refs).toEqual(datos.productos.map((p) => p.referencia));

		const vestido = productos.find((p) => p.numero === 1)!;
		expect(vestido).toMatchObject({
			nombre: 'Vestido color café',
			precio: 3500,
			tallas: { M: null, L: null, XL: null },
			visible: true
		});
		// Las que tienen el cartel de apartado en el catálogo original (#205)
		expect(productos.filter((p) => p.estado === 'apartado').map((p) => p.numero)).toEqual([
			46, 55, 84, 85, 96, 99
		]);
		// Las 8 sin precio quedan ocultas hasta completarlas
		expect(productos.filter((p) => !p.visible)).toHaveLength(8);
		expect(db.select().from(schema.productoCatalogo).all().length).toBeGreaterThanOrEqual(161);
	});

	it('no carga nada si la base ya tiene prendas', () => {
		const db = abrir(':memory:');
		sembrar(db, datos);
		expect(sembrar(db, datos)).toBeNull();
		expect(
			db
				.select({ n: sql<number>`count(*)` })
				.from(schema.producto)
				.get()?.n
		).toBe(161);
	});

	it('los catálogos con el mismo nombre en cada lado no chocan', () => {
		const db = abrir(':memory:');
		sembrar(db, datos);
		const encargo = db
			.select()
			.from(schema.catalogo)
			.where(eq(schema.catalogo.slug, 'por-encargo'))
			.all();
		expect(encargo.map((c) => c.lado).sort()).toEqual(['hombre', 'mujer']);
		expect(slug('Otoño / Invierno')).toBe('otono-invierno');
	});
});
