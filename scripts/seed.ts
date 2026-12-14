// npm run seed: carga datos/catalogo-actual.json en la base de DATABASE_PATH.
import { readFileSync } from 'node:fs';
import { abrir } from '../src/lib/server/db/conexion.ts';
import { sembrar, type DatosCatalogo } from '../src/lib/server/db/seed.ts';

const ruta = process.env.DATABASE_PATH || './data/ortiiz.db';
const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));
const r = sembrar(abrir(ruta), datos);

console.log(
	r
		? `Listo en ${ruta}: ${r.productos} prendas, ${r.catalogos} catálogos, ${r.tipos} tipos.`
		: `${ruta} ya tiene prendas; no se cargó nada.`
);
