# Ortiiz Moda Studio: catálogo web

Tienda-catálogo de ropa para celular con panel de administración, hecha para reemplazar catálogos PDF de Canva. Las clientas navegan por catálogos de Mujer y Hombre, arman una bolsa y piden por WhatsApp; la dueña administra productos, fotos y catálogos desde su celular.

**Estado:** diseño en revisión con la dueña y esqueleto del proyecto listo (fase Base). Ver [docs/roadmap.md](docs/roadmap.md).

## Stack

SvelteKit · TypeScript · SQLite (Drizzle) · Cloudflare R2 · Docker Compose · Caddy · DigitalOcean ($6/mes)

## Documentación

| Doc | Para qué |
|---|---|
| [docs/vision.md](docs/vision.md) | Objetivo, problema, alcance, qué no se hace |
| [docs/requisitos.md](docs/requisitos.md) | Requisitos con ID y criterios de aceptación |
| [docs/arquitectura.md](docs/arquitectura.md) | Stack, droplet, Docker, modelo de datos, seguridad |
| [docs/diseno.md](docs/diseno.md) | Dirección visual, reglas de interfaz, pantallas |
| [docs/decisiones.md](docs/decisiones.md) | Por qué se decidió cada cosa |
| [docs/roadmap.md](docs/roadmap.md) | Fases, issues y estado actual |
| [CLAUDE.md](CLAUDE.md) | Cómo trabajamos (personas y agentes) |

## Desarrollo

Requisitos: Docker Desktop y git.

```
git clone https://github.com/Allan2612/ortiiz-moda.git
cd ortiiz-moda
cp .env.example .env
docker compose up
```

- App: http://localhost:5173, con recarga al guardar (también en Windows).
- S3 local (RustFS, hace de R2): http://localhost:9001, con las claves de `.env`. El bucket se crea solo.
- La primera vez tarda un poco más porque instala dependencias dentro del contenedor.

Para cargar las 160 prendas del catálogo actual: `docker compose exec app npm run seed`. Para correr comandos dentro del contenedor: `docker compose exec app npm test`. Sin Docker, con Node 24:

```
npm ci
npm run dev      # http://localhost:5173
npm test         # pruebas (Vitest)
npm run test:e2e # compra y panel en el navegador (Playwright con Edge, a 375 px)
npm run check    # tipos (svelte-check)
npm run build    # compila para producción; se arranca con npm start
npm run format   # da formato (Prettier)
```
