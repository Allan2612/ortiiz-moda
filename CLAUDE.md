# CLAUDE.md: guía para agentes y para el equipo

Catálogo web de ropa (tienda pública + panel admin) para **Ortiiz Ink Tatto · Moda Studio**, Costa Rica. Reemplaza catálogos PDF hechos en Canva.

## Al empezar cada sesión (siempre)

1. Leer [docs/roadmap.md](docs/roadmap.md): fase actual, qué está en curso, qué sigue.
2. Ver los issues abiertos de la fase actual:
   `gh issue list --milestone "<fase actual>" --state open`
3. Si la tarea toca algo nuevo, leer el doc que corresponde:
   - qué y por qué → [docs/vision.md](docs/vision.md)
   - qué debe hacer exactamente (IDs RT/RA/RI/RIM/RNF) → [docs/requisitos.md](docs/requisitos.md)
   - cómo está armado → [docs/arquitectura.md](docs/arquitectura.md)
   - cómo se ve → [docs/diseno.md](docs/diseno.md) (maquetas en `design/maquetas.html`)
   - referencias y etiquetas → [docs/etiquetado.md](docs/etiquetado.md)
   - por qué se decidió algo → [docs/decisiones.md](docs/decisiones.md)
4. Si lo que se pide **contradice** un doc o está **fuera de alcance** (vision.md), decirlo antes de hacerlo.

## Al terminar cada tarea (siempre)

1. Correr `npm test` (y `npm run check`) si hay código; `npm run test:e2e` si toca la tienda o el panel.
2. Actualizar en el mismo cambio los docs afectados:
   - cambió un requisito → `requisitos.md`
   - se tomó una decisión → nueva fila en `decisiones.md`
   - cambió la estructura, el stack o el entorno → `arquitectura.md`
3. Actualizar la sección **Estado actual** de `docs/roadmap.md` (fecha, qué se hizo, qué sigue, bloqueos).
4. Cerrar el issue desde el PR con `Closes #N`.

## Flujo de trabajo

- Ramas (D-028): `develop` es la rama de trabajo y la de por defecto; `main` es producción.
- Una rama por issue: `issue-<N>-descripcion-corta` desde `develop`, con PR a `develop`.
- A `main` solo se pasa con un PR `develop` → `main` cuando se quiere publicar.
- PR pequeño que cita el issue y los IDs de requisito (`RT-07`, `RA-04`…).
- Sin GitHub Actions (decisión D-009): las pruebas se corren en local antes del PR.
- Commits en español, en imperativo, sin co-autores ni firmas de IA.

## Reglas del proyecto

- **Celular primero**: toda pantalla se prueba a 375 px antes que en escritorio.
- **Solo español**. Dirección visual A (D-012) con modo claro y oscuro (D-013). Colores solo vía tokens de docs/diseno.md, nunca hex sueltos.
- **Repo público**: nunca subir `.env`, claves, contraseñas, ni datos personales (de la dueña o de clientas). Los productos reales del catálogo sí pueden ir (`datos/`, D-021).
- **Referencias** con el estándar de docs/etiquetado.md (`MV-130`).
- **Lo más simple que funcione**: nada de dependencias, opciones o abstracciones que no pida un requisito. Toda dependencia nueva se revisa antes de instalarla.
- **Precios** en colones, enteros, formato `₡3.500`.
- Lo que la dueña probablemente no use viene **apagado por defecto** (ej. inventario).

## Comandos

```
docker compose up              # desarrollo: app en http://localhost:5173 + S3 local (RustFS) en :9001
docker compose exec app npm test
docker compose down -v         # apaga y borra volúmenes (node_modules y S3 local)
bash scripts/deploy.sh         # publica main en https://ortiiz.com (droplet, ver docs/arquitectura.md)
```

Sin Docker: `npm ci`, `npm run dev`, `npm test`, `npm run test:e2e`, `npm run check`, `npm run build`, `npm run lint`.

- SvelteKit 3: la configuración va en `vite.config.ts` (ya no existe `svelte.config.js`) y `src/lib` se importa como `#lib/archivo.ts`.
- `.npmrc` instala con `ignore-scripts`: si un paquete nativo lo necesita, se revisa y se corre `npm rebuild <paquete>` solo para ese (`better-sqlite3` 13 ya trae sus binarios y no lo necesita).
- Variables de entorno: se declaran en `src/env.ts` (`defineEnvVars`) y se importan de `$app/env/private`.
- Base de datos: `npm run seed` (o `docker compose exec app npm run seed`) carga las 160 prendas reales si la base está vacía. Las migraciones son SQL en `src/lib/server/db/migraciones.ts` y se aplican al arrancar; una migración ya publicada no se edita, se agrega otra, y se actualiza `schema.ts` (un test compara los dos).
