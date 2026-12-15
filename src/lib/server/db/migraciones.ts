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
	}
];
