// Servidor de las pruebas E2E (#27; lo arranca playwright.config.ts): base nueva con las prendas reales
// y un WhatsApp de prueba, y después la app ya construida. Nunca toca la base de desarrollo.
import { readFileSync, rmSync } from 'node:fs';
import { abrir } from '../src/lib/server/db/conexion.ts';
import { ajuste } from '../src/lib/server/db/schema.ts';
import { sembrar, type DatosCatalogo } from '../src/lib/server/db/seed.ts';

const ruta = process.env.DATABASE_PATH;
if (!ruta || !process.env.E2E_WHATSAPP) throw new Error('Se arranca desde playwright.config.ts');
for (const f of [ruta, `${ruta}-wal`, `${ruta}-shm`]) rmSync(f, { force: true });

const db = abrir(ruta);
const datos: DatosCatalogo = JSON.parse(readFileSync('datos/catalogo-actual.json', 'utf8'));
sembrar(db, datos);
db.insert(ajuste).values({ clave: 'whatsapp', valor: process.env.E2E_WHATSAPP }).run();
db.$client.close();

// Con URL armada: así svelte-check no sigue el import y revisa el código ya construido
await import(new URL('../build/index.js', import.meta.url).href);
