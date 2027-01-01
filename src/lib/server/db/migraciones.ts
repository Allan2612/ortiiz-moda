// Migraciones en orden. Nunca se edita una ya publicada: los cambios van en una nueva.
export const migraciones: { nombre: string; sql: string }[] = [
	{
		nombre: '0001_inicial',
		sql: `
CREATE TABLE catalogo (
	id INTEGER PRIMARY KEY,
	lado TEXT NOT NULL CHECK (lado IN ('mujer', 'hombre')),
	nombre TEXT NOT NULL,
	slug TEXT NOT NULL,
	descripcion TEXT,
	portada_url TEXT,
	visible INTEGER NOT NULL DEFAULT 1,
	orden INTEGER NOT NULL DEFAULT 0,
	creado TEXT NOT NULL DEFAULT (datetime('now')),
	UNIQUE (lado, slug)
);

CREATE TABLE tipo_prenda (
	letra TEXT PRIMARY KEY,
	nombre TEXT NOT NULL
);

CREATE TABLE producto (
	id INTEGER PRIMARY KEY,
	numero INTEGER NOT NULL UNIQUE CHECK (numero > 0),
	lado TEXT NOT NULL CHECK (lado IN ('mujer', 'hombre')),
	tipo TEXT NOT NULL REFERENCES tipo_prenda (letra),
	nombre TEXT NOT NULL,
	descripcion TEXT,
	tela TEXT,
	colores TEXT,
	precio INTEGER CHECK (precio >= 0),
	tallas TEXT NOT NULL DEFAULT '{}',
	estado TEXT NOT NULL DEFAULT 'disponible' CHECK (estado IN ('disponible', 'apartado', 'encargo')),
	apartado_hasta TEXT,
	encargo_dias TEXT,
	visible INTEGER NOT NULL DEFAULT 1,
	creado TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX producto_lado ON producto (lado);

CREATE TABLE producto_catalogo (
	producto_id INTEGER NOT NULL REFERENCES producto (id) ON DELETE CASCADE,
	catalogo_id INTEGER NOT NULL REFERENCES catalogo (id) ON DELETE CASCADE,
	orden INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (producto_id, catalogo_id)
);
CREATE INDEX producto_catalogo_orden ON producto_catalogo (catalogo_id, orden);

CREATE TABLE foto (
	id INTEGER PRIMARY KEY,
	producto_id INTEGER NOT NULL REFERENCES producto (id) ON DELETE CASCADE,
	url TEXT NOT NULL,
	url_mini TEXT NOT NULL,
	orden INTEGER NOT NULL DEFAULT 0,
	encuadre TEXT
);
CREATE INDEX foto_producto ON foto (producto_id, orden);

CREATE TABLE ajuste (
	clave TEXT PRIMARY KEY,
	valor TEXT NOT NULL
);

CREATE TABLE sesion (
	id TEXT PRIMARY KEY,
	expira INTEGER NOT NULL
);

CREATE TABLE intento_login (
	ip TEXT NOT NULL,
	momento INTEGER NOT NULL
);
CREATE INDEX intento_login_ip ON intento_login (ip, momento);
`
	},
	{
		// #38: para quién está apartada la prenda (opcional, solo se ve en el panel)
		nombre: '0002_apartado_para',
		sql: `ALTER TABLE producto ADD COLUMN apartado_para TEXT;`
	},
	{
		// #44: promos (RP-01, RP-02, D-049). No se borran, se apagan; la vigencia sale de las fechas.
		// Cada tipo usa sus columnas: rebaja precio o porcentaje; nxm cantidad y paga; combo cantidad y
		// precio; regalo cantidad y regalo. Un objetivo es una prenda o un catálogo, nunca los dos.
		nombre: '0003_promos',
		sql: `
CREATE TABLE promo (
	id INTEGER PRIMARY KEY,
	nombre TEXT NOT NULL,
	tipo TEXT NOT NULL CHECK (tipo IN ('rebaja', 'nxm', 'combo', 'regalo')),
	activa INTEGER NOT NULL DEFAULT 1,
	desde TEXT,
	hasta TEXT,
	alcance TEXT NOT NULL CHECK (alcance IN ('todo', 'prendas', 'catalogos')),
	precio INTEGER,
	porcentaje INTEGER,
	cantidad INTEGER,
	paga INTEGER,
	regalo TEXT,
	creada TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE promo_objetivo (
	promo_id INTEGER NOT NULL REFERENCES promo (id) ON DELETE CASCADE,
	producto_id INTEGER REFERENCES producto (id) ON DELETE CASCADE,
	catalogo_id INTEGER REFERENCES catalogo (id) ON DELETE CASCADE,
	CHECK ((producto_id IS NULL) <> (catalogo_id IS NULL))
);
`
	},
	{
		// #41: movimientos de inventario (RI-07, RI-08). producto.tallas guarda las existencias y se
		// cambia en la misma transacción que cada movimiento; las cantidades que ya había quedan
		// como "Conteo inicial", así las existencias son la suma de los movimientos desde el principio.
		// venta_id llega con la tabla venta (#42).
		nombre: '0004_movimiento',
		sql: `
CREATE TABLE movimiento (
	id INTEGER PRIMARY KEY,
	producto_id INTEGER NOT NULL REFERENCES producto (id) ON DELETE CASCADE,
	talla TEXT NOT NULL,
	cantidad INTEGER NOT NULL CHECK (cantidad <> 0),
	motivo TEXT NOT NULL CHECK (motivo IN ('venta', 'ingreso', 'ajuste', 'devolucion', 'anulacion')),
	nota TEXT,
	fecha TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX movimiento_producto ON movimiento (producto_id, id);

INSERT INTO movimiento (producto_id, talla, cantidad, motivo, nota)
SELECT producto.id, t.key, t.value, 'ajuste', 'Conteo inicial'
FROM producto, json_each(producto.tallas) AS t
WHERE t.type = 'integer' AND t.value > 0;
`
	},
	{
		// #42: ventas (RV-01 a RV-05, RP-05). fecha es el día de Costa Rica en que se vendió (se puede
		// anotar otro día); creada, cuándo se anotó (UTC). Las ventas no se borran: se anulan. Cada línea
		// guarda referencia y nombre de ese momento, así el historial se lee aunque la prenda cambie o se
		// borre. Una prenda con parte de sus unidades en una promo va en dos filas: con la promo y sin ella.
		// precio_lista es el de una unidad al vender; pagado, lo que se cobró por la fila con la promo.
		nombre: '0005_ventas',
		sql: `
CREATE TABLE venta (
	id INTEGER PRIMARY KEY,
	fecha TEXT NOT NULL,
	clienta TEXT,
	pago TEXT NOT NULL CHECK (pago IN ('sinpe', 'efectivo', 'otro')),
	descuento INTEGER NOT NULL DEFAULT 0 CHECK (descuento >= 0),
	total INTEGER NOT NULL CHECK (total >= 0),
	anulada INTEGER NOT NULL DEFAULT 0,
	creada TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX venta_fecha ON venta (fecha);

CREATE TABLE venta_item (
	id INTEGER PRIMARY KEY,
	venta_id INTEGER NOT NULL REFERENCES venta (id) ON DELETE CASCADE,
	producto_id INTEGER REFERENCES producto (id) ON DELETE SET NULL,
	referencia TEXT NOT NULL,
	nombre TEXT NOT NULL,
	talla TEXT,
	cantidad INTEGER NOT NULL CHECK (cantidad > 0),
	precio_lista INTEGER,
	pagado INTEGER NOT NULL CHECK (pagado >= 0),
	promo_id INTEGER REFERENCES promo (id) ON DELETE SET NULL
);
CREATE INDEX venta_item_venta ON venta_item (venta_id);
CREATE INDEX venta_item_producto ON venta_item (producto_id);

ALTER TABLE movimiento ADD COLUMN venta_id INTEGER REFERENCES venta (id);
CREATE INDEX movimiento_venta ON movimiento (venta_id);
`
	},
	{
		// Punto de interés de la portada (#134): {x, y} de 0 a 1, o null para recortar al centro
		nombre: '0006_portada_foco',
		sql: `ALTER TABLE catalogo ADD COLUMN portada_foco TEXT;`
	},
	{
		// Portada siempre vertical y horneada con el editor de encuadre (#151): el punto de interés sobra
		nombre: '0007_portada_encuadre',
		sql: `ALTER TABLE catalogo DROP COLUMN portada_foco;
ALTER TABLE catalogo ADD COLUMN portada_encuadre TEXT;`
	},
	{
		// Galería de tatuajes (#228, D-094): solo fotos, en el orden del panel; las ocultas no salen en la tienda
		nombre: '0008_tatuajes',
		sql: `CREATE TABLE tatuaje (
	id INTEGER PRIMARY KEY,
	url TEXT NOT NULL,
	url_mini TEXT NOT NULL,
	orden INTEGER NOT NULL DEFAULT 0,
	visible INTEGER NOT NULL DEFAULT 1,
	encuadre TEXT,
	creado TEXT NOT NULL DEFAULT (datetime('now'))
);`
	},
	{
		// Agenda de citas de tatuaje (#262, D-102). La dueña abre espacios (día, de qué hora a qué hora y el
		// adelanto); una persona pide uno y queda 'solicitada' hasta que la dueña confirma el pago
		// ('reservada'). Sin confirmar en 3 h se descarta sola. La cita copia día, horas y adelanto: cerrar un
		// espacio no borra la historia. Un espacio tiene a lo sumo una cita activa (índice parcial).
		nombre: '0009_agenda',
		sql: `CREATE TABLE espacio (
	id INTEGER PRIMARY KEY,
	dia TEXT NOT NULL,
	inicio TEXT NOT NULL,
	fin TEXT NOT NULL,
	adelanto INTEGER NOT NULL CHECK (adelanto >= 0),
	creado TEXT NOT NULL DEFAULT (datetime('now')),
	CHECK (inicio < fin)
);
CREATE INDEX espacio_dia ON espacio (dia);

CREATE TABLE cita (
	id INTEGER PRIMARY KEY,
	referencia TEXT NOT NULL UNIQUE,
	espacio_id INTEGER REFERENCES espacio (id) ON DELETE SET NULL,
	dia TEXT NOT NULL,
	inicio TEXT NOT NULL,
	fin TEXT NOT NULL,
	adelanto INTEGER NOT NULL CHECK (adelanto >= 0),
	nombre TEXT NOT NULL,
	whatsapp TEXT NOT NULL,
	idea TEXT,
	estado TEXT NOT NULL CHECK (estado IN ('solicitada', 'reservada', 'descartada', 'cancelada')),
	creada TEXT NOT NULL DEFAULT (datetime('now')),
	confirmada TEXT,
	cerrada TEXT
);
CREATE UNIQUE INDEX cita_espacio_activa ON cita (espacio_id) WHERE estado IN ('solicitada', 'reservada');
CREATE INDEX cita_estado ON cita (estado);
CREATE INDEX cita_dia ON cita (dia);`
	},
	{
		// Pedir cita idempotente (D-104): cada formulario lleva una clave al azar; si llega dos veces (doble
		// toque, reenviar al recargar) se devuelve la misma cita en vez de un error
		nombre: '0010_cita_pedido',
		sql: `ALTER TABLE cita ADD COLUMN pedido TEXT;
CREATE UNIQUE INDEX cita_pedido ON cita (pedido);`
	},
	{
		// Cita hecha (D-107): la dueña la marca después de la sesión y anota cuánto cobró en total, para ver lo
		// cobrado por mes. SQLite no cambia un CHECK: se rehace la tabla (nadie la referencia) con los mismos datos
		nombre: '0011_cita_hecha',
		sql: `CREATE TABLE cita_nueva (
	id INTEGER PRIMARY KEY,
	referencia TEXT NOT NULL UNIQUE,
	espacio_id INTEGER REFERENCES espacio (id) ON DELETE SET NULL,
	dia TEXT NOT NULL,
	inicio TEXT NOT NULL,
	fin TEXT NOT NULL,
	adelanto INTEGER NOT NULL CHECK (adelanto >= 0),
	nombre TEXT NOT NULL,
	whatsapp TEXT NOT NULL,
	idea TEXT,
	estado TEXT NOT NULL CHECK (estado IN ('solicitada', 'reservada', 'hecha', 'descartada', 'cancelada')),
	creada TEXT NOT NULL DEFAULT (datetime('now')),
	confirmada TEXT,
	cerrada TEXT,
	pedido TEXT,
	cobrado INTEGER CHECK (cobrado >= 0)
);
INSERT INTO cita_nueva (id, referencia, espacio_id, dia, inicio, fin, adelanto, nombre, whatsapp, idea, estado,
	creada, confirmada, cerrada, pedido)
SELECT id, referencia, espacio_id, dia, inicio, fin, adelanto, nombre, whatsapp, idea, estado, creada, confirmada,
	cerrada, pedido FROM cita;
DROP TABLE cita;
ALTER TABLE cita_nueva RENAME TO cita;
CREATE UNIQUE INDEX cita_espacio_activa ON cita (espacio_id) WHERE estado IN ('solicitada', 'reservada');
CREATE INDEX cita_estado ON cita (estado);
CREATE INDEX cita_dia ON cita (dia);
CREATE UNIQUE INDEX cita_pedido ON cita (pedido);`
	}
];
