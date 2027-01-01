// Tablas de la base (docs/arquitectura.md · Modelo de datos). El SQL vive en migraciones.ts;
// un test comprueba que los dos digan lo mismo.
import { sql } from 'drizzle-orm';
import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { Encuadre } from '../../encuadre.ts';

const creado = () =>
	text('creado')
		.notNull()
		.default(sql`(datetime('now'))`);

export const catalogo = sqliteTable('catalogo', {
	id: integer('id').primaryKey(),
	lado: text('lado', { enum: ['mujer', 'hombre'] }).notNull(),
	nombre: text('nombre').notNull(),
	slug: text('slug').notNull(),
	descripcion: text('descripcion'),
	portadaUrl: text('portada_url'),
	/** Portada 4:5 horneada (#151): portadaUrl es la foto encuadrada y encuadre.original, la que se subió */
	portadaEncuadre: text('portada_encuadre', { mode: 'json' }).$type<Encuadre>(),
	visible: integer('visible', { mode: 'boolean' }).notNull().default(true),
	orden: integer('orden').notNull().default(0),
	creado: creado()
});

export const tipoPrenda = sqliteTable('tipo_prenda', {
	letra: text('letra').primaryKey(),
	nombre: text('nombre').notNull()
});

/** Talla → unidades en existencia; null = sin contar (inventario apagado). */
export type Tallas = Record<string, number | null>;

export const producto = sqliteTable('producto', {
	id: integer('id').primaryKey(),
	numero: integer('numero').notNull().unique(),
	lado: text('lado', { enum: ['mujer', 'hombre'] }).notNull(),
	tipo: text('tipo')
		.notNull()
		.references(() => tipoPrenda.letra),
	nombre: text('nombre').notNull(),
	descripcion: text('descripcion'),
	tela: text('tela'),
	colores: text('colores'),
	precio: integer('precio'),
	tallas: text('tallas', { mode: 'json' }).$type<Tallas>().notNull().default({}),
	estado: text('estado', { enum: ['disponible', 'apartado', 'encargo'] })
		.notNull()
		.default('disponible'),
	apartadoHasta: text('apartado_hasta'),
	apartadoPara: text('apartado_para'),
	encargoDias: text('encargo_dias'),
	visible: integer('visible', { mode: 'boolean' }).notNull().default(true),
	creado: creado()
});

export const productoCatalogo = sqliteTable(
	'producto_catalogo',
	{
		productoId: integer('producto_id')
			.notNull()
			.references(() => producto.id, { onDelete: 'cascade' }),
		catalogoId: integer('catalogo_id')
			.notNull()
			.references(() => catalogo.id, { onDelete: 'cascade' }),
		orden: integer('orden').notNull().default(0)
	},
	(t) => [primaryKey({ columns: [t.productoId, t.catalogoId] })]
);

/** Encuadre de la foto (#39): url es la foto 4:5 horneada y encuadre.original, la que se subió. */
export type { Encuadre };

export const foto = sqliteTable('foto', {
	id: integer('id').primaryKey(),
	productoId: integer('producto_id')
		.notNull()
		.references(() => producto.id, { onDelete: 'cascade' }),
	url: text('url').notNull(),
	urlMini: text('url_mini').notNull(),
	orden: integer('orden').notNull().default(0),
	encuadre: text('encuadre', { mode: 'json' }).$type<Encuadre>()
});

/** Galería de tatuajes (#228, D-094): como una foto de prenda, sin prenda; con encuadre, url es la horneada. */
export const tatuaje = sqliteTable('tatuaje', {
	id: integer('id').primaryKey(),
	url: text('url').notNull(),
	urlMini: text('url_mini').notNull(),
	orden: integer('orden').notNull().default(0),
	visible: integer('visible', { mode: 'boolean' }).notNull().default(true),
	encuadre: text('encuadre', { mode: 'json' }).$type<Encuadre>(),
	creado: creado()
});

/** #44: los números de cada tipo van en sus columnas (ver migración 0003_promos y lib/promos.ts). */
export const promo = sqliteTable('promo', {
	id: integer('id').primaryKey(),
	nombre: text('nombre').notNull(),
	tipo: text('tipo', { enum: ['rebaja', 'nxm', 'combo', 'regalo'] }).notNull(),
	activa: integer('activa', { mode: 'boolean' }).notNull().default(true),
	desde: text('desde'),
	hasta: text('hasta'),
	alcance: text('alcance', { enum: ['todo', 'prendas', 'catalogos'] }).notNull(),
	precio: integer('precio'),
	porcentaje: integer('porcentaje'),
	cantidad: integer('cantidad'),
	paga: integer('paga'),
	regalo: text('regalo'),
	creada: text('creada')
		.notNull()
		.default(sql`(datetime('now'))`)
});

/** Una prenda o un catálogo de la promo. Borrar la prenda borra la fila. */
export const promoObjetivo = sqliteTable('promo_objetivo', {
	promoId: integer('promo_id')
		.notNull()
		.references(() => promo.id, { onDelete: 'cascade' }),
	productoId: integer('producto_id').references(() => producto.id, { onDelete: 'cascade' }),
	catalogoId: integer('catalogo_id').references(() => catalogo.id, { onDelete: 'cascade' })
});

/** #41: cada subida o bajada de una talla (RI-07). cantidad lleva el signo; fecha en UTC. */
export const movimiento = sqliteTable('movimiento', {
	id: integer('id').primaryKey(),
	productoId: integer('producto_id')
		.notNull()
		.references(() => producto.id, { onDelete: 'cascade' }),
	talla: text('talla').notNull(),
	cantidad: integer('cantidad').notNull(),
	motivo: text('motivo', {
		enum: ['venta', 'ingreso', 'ajuste', 'devolucion', 'anulacion']
	}).notNull(),
	nota: text('nota'),
	fecha: text('fecha')
		.notNull()
		.default(sql`(datetime('now'))`),
	/** #42: la venta que bajó (o la anulación que devolvió) esta talla */
	ventaId: integer('venta_id').references(() => venta.id)
});

/** #42: una venta (RV-01). fecha es el día de Costa Rica; se anulan, no se borran. */
export const venta = sqliteTable('venta', {
	id: integer('id').primaryKey(),
	fecha: text('fecha').notNull(),
	clienta: text('clienta'),
	pago: text('pago', { enum: ['sinpe', 'efectivo', 'otro'] }).notNull(),
	descuento: integer('descuento').notNull().default(0),
	total: integer('total').notNull(),
	anulada: integer('anulada', { mode: 'boolean' }).notNull().default(false),
	creada: text('creada')
		.notNull()
		.default(sql`(datetime('now'))`)
});

/** Una fila por prenda, talla y promo; referencia y nombre como eran al vender (RP-05). */
export const ventaItem = sqliteTable('venta_item', {
	id: integer('id').primaryKey(),
	ventaId: integer('venta_id')
		.notNull()
		.references(() => venta.id, { onDelete: 'cascade' }),
	productoId: integer('producto_id').references(() => producto.id, { onDelete: 'set null' }),
	referencia: text('referencia').notNull(),
	nombre: text('nombre').notNull(),
	talla: text('talla'),
	cantidad: integer('cantidad').notNull(),
	precioLista: integer('precio_lista'),
	pagado: integer('pagado').notNull(),
	promoId: integer('promo_id').references(() => promo.id, { onDelete: 'set null' })
});

export const ajuste = sqliteTable('ajuste', {
	clave: text('clave').primaryKey(),
	valor: text('valor').notNull()
});

export const sesion = sqliteTable('sesion', {
	id: text('id').primaryKey(),
	expira: integer('expira').notNull()
});

export const intentoLogin = sqliteTable('intento_login', {
	ip: text('ip').notNull(),
	momento: integer('momento').notNull()
});

/** #262: espacios que abre la dueña y las citas que se piden en ellos (migración 0009_agenda). */
export const espacio = sqliteTable('espacio', {
	id: integer('id').primaryKey(),
	dia: text('dia').notNull(),
	inicio: text('inicio').notNull(),
	fin: text('fin').notNull(),
	adelanto: integer('adelanto').notNull(),
	creado: creado()
});

export const ESTADOS_CITA = [
	'solicitada',
	'reservada',
	'hecha',
	'descartada',
	'cancelada'
] as const;
export type EstadoCita = (typeof ESTADOS_CITA)[number];

export const cita = sqliteTable('cita', {
	id: integer('id').primaryKey(),
	referencia: text('referencia').notNull(),
	espacioId: integer('espacio_id').references(() => espacio.id, { onDelete: 'set null' }),
	dia: text('dia').notNull(),
	inicio: text('inicio').notNull(),
	fin: text('fin').notNull(),
	adelanto: integer('adelanto').notNull(),
	nombre: text('nombre').notNull(),
	whatsapp: text('whatsapp').notNull(),
	idea: text('idea'),
	estado: text('estado', { enum: ESTADOS_CITA }).notNull(),
	creada: text('creada')
		.notNull()
		.default(sql`(datetime('now'))`),
	confirmada: text('confirmada'),
	cerrada: text('cerrada'),
	/** Clave del formulario que la pidió: el mismo pedido dos veces es la misma cita (D-104) */
	pedido: text('pedido'),
	/** Lo que se cobró en total por el tatuaje, al marcarla hecha (D-107) */
	cobrado: integer('cobrado')
});
