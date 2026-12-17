# Ortiiz Moda Studio: catálogo web

Tienda-catálogo de ropa pensada para el celular, con un panel donde la dueña administra todo sin diseñar páginas. Reemplaza los catálogos PDF que se rehacían a mano en Canva para **Ortiiz Ink Tatto · Moda Studio**, en Costa Rica.

**Estado:** en producción en **https://ortiiz.com** con el catálogo real (160 prendas). Falta compartir el link con las clientas (#35).

<table>
  <tr>
    <td><img src="docs/capturas/tienda-inicio.png" width="190" alt="Inicio de la tienda con los bloques de Mujer y Hombre"></td>
    <td><img src="docs/capturas/tienda-catalogo.png" width="190" alt="Catálogo Otoño / Invierno con su portada y la cuadrícula de prendas"></td>
    <td><img src="docs/capturas/tienda-prenda.png" width="190" alt="Detalle de una prenda con referencia, precio y tallas"></td>
    <td><img src="docs/capturas/tienda-bolsa.png" width="190" alt="Bolsa con dos prendas y el mensaje de WhatsApp que se va a enviar"></td>
  </tr>
  <tr>
    <td align="center">Inicio</td>
    <td align="center">Catálogo</td>
    <td align="center">Prenda</td>
    <td align="center">Bolsa y pedido</td>
  </tr>
</table>

<table>
  <tr>
    <td><img src="docs/guia-admin/productos-lista.png" width="190" alt="Panel: lista de productos con buscador, filtros y estados"></td>
    <td><img src="docs/guia-admin/foto-encuadre.png" width="190" alt="Panel: editor de encuadre de una foto"></td>
    <td><img src="docs/guia-admin/ventas-nueva.png" width="190" alt="Panel: anotar una venta con descuento y forma de pago"></td>
  </tr>
  <tr>
    <td align="center">Panel: productos</td>
    <td align="center">Encuadre de fotos</td>
    <td align="center">Anotar una venta</td>
  </tr>
</table>

<table>
  <tr>
    <td><img src="docs/capturas/tienda-computadora.png" width="400" alt="La tienda en computadora"></td>
    <td><img src="docs/guia-admin/productos-computadora.png" width="400" alt="El panel en computadora: Productos como tabla con menú lateral"></td>
  </tr>
  <tr>
    <td align="center">La tienda en computadora</td>
    <td align="center">El panel en computadora</td>
  </tr>
</table>

Las prendas todavía salen con "Foto pendiente" porque las fotos originales de la marca están por llegar (#1). Las portadas de los catálogos ya son las definitivas.

## El problema

La tienda publicaba su ropa en flipbooks PDF hechos en Canva. Cada cambio de precio o talla, o una prenda vendida, obligaba a rediseñar y volver a publicar el PDF. En el celular había que hacer zoom para leer, y pedir era escribir a mano por WhatsApp qué se quería. Más detalle en [docs/vision.md](docs/vision.md).

## Qué hace

**Tienda** (pública, sin cuentas):

- Catálogos de Mujer y Hombre, más un catálogo "Todo" con filtros.
- Detalle de cada prenda con su referencia (`MV-130`), tallas y colores.
- Bolsa que se guarda en el navegador y arma el mensaje de WhatsApp sola; el pago se coordina por SINPE fuera del sitio.
- Promos calculadas: rebajas con el precio tachado, 3×2, combos y regalos, con el mismo total en la bolsa y en el mensaje.
- Modo claro y oscuro, vista previa al compartir y 100 en Lighthouse móvil.

**Panel** (privado, para la dueña):

- Productos con referencias, estados (apartada, por encargo, oculta) y fotos con encuadre.
- Catálogos con portada y orden de las prendas arrastrando.
- Ventas anotadas a mano y un [resumen](docs/guia-admin/ventas-resumen.png) por semana, mes o año: lo más vendido, por catálogo, por forma de pago y tallas por acabarse.
- Promos con vigencia, inventario opcional (apagado por defecto) y etiquetas de 4 × 6 cm para imprimir.
- Instalable en el celular y con versión de computadora (menú lateral y tabla de productos).

## Decisiones técnicas

Cada una está explicada, con lo que se descartó, en [docs/decisiones.md](docs/decisiones.md).

- **SvelteKit + SQLite en un droplet de $6** (D-002). Un proceso y un archivo de base de datos, unos 100 MB de RAM. Se descartaron Next.js + Postgres, WordPress y PocketBase.
- **Migraciones en SQL a mano, sin drizzle-kit** (D-026). Drizzle ORM solo para consultas tipadas; un aplicador corto y un test que compara el SQL con `schema.ts`.
- **El panel no se ve desde la tienda** (D-007, D-057). Vive en una dirección secreta con contraseña. Con otra dirección, toda ruta del panel, también los endpoints y con cualquier método, responde el mismo 404 que una página que no existe.
- **Fotos directo del navegador a Cloudflare R2** (D-003, D-029, D-051). El servidor solo firma la subida (SigV4 propio con `node:crypto`, sin `@aws-sdk`). El encuadre se hornea en el navegador en una foto 4:5 nueva y el original se conserva.
- **Dependencias contadas** (D-024). Versiones exactas, nada publicado hace menos de 72 horas y npm sin scripts de instalación.
- **Sin CI: pruebas en local antes de cada PR** (D-009, D-045). Vitest y Playwright con el Edge instalado, contra una base temporal.
- **Celular primero, con modo claro y oscuro** (D-012, D-013). Dirección visual "boutique editorial": Cormorant Garamond + DM Sans y las fotos como protagonistas.

## Stack

SvelteKit 3 · Svelte 5 · TypeScript · SQLite (better-sqlite3 + Drizzle ORM) · Cloudflare R2 · Docker Compose · Caddy · DigitalOcean · Vitest · Playwright

## Correrlo en local

Requisitos: Docker Desktop y git.

```
git clone https://github.com/Allan2612/ortiiz-moda.git
cd ortiiz-moda
cp .env.example .env
docker compose up
```

- Tienda: http://localhost:5173, con recarga al guardar (también en Windows).
- Panel: en la dirección de `ADMIN_PATH` de `.env`; la primera vez se entra con `ADMIN_PASSWORD`.
- S3 local (RustFS, hace de R2): consola en http://localhost:9001 con las claves de `.env`. El bucket se crea solo.
- La primera vez tarda un poco más porque instala las dependencias dentro del contenedor.

Para cargar las 160 prendas del catálogo actual: `docker compose exec app npm run seed`. Las pruebas, dentro del contenedor: `docker compose exec app npm test`.

Sin Docker, con Node 24:

```
npm ci
npm run dev      # http://localhost:5173
npm test         # pruebas (Vitest)
npm run test:e2e # tienda y panel en el navegador (Playwright con Edge, a 375 px)
npm run check    # tipos (svelte-check)
npm run build    # compila para producción; se arranca con npm start
npm run format   # da formato (Prettier)
```

## Documentación

| Doc | Para qué |
|---|---|
| [docs/vision.md](docs/vision.md) | Objetivo, problema, alcance, qué no se hace |
| [docs/requisitos.md](docs/requisitos.md) | Requisitos con ID y criterios de aceptación |
| [docs/arquitectura.md](docs/arquitectura.md) | Stack, droplet, Docker, modelo de datos, seguridad |
| [docs/diseno.md](docs/diseno.md) | Dirección visual, reglas de interfaz, pantallas |
| [docs/etiquetado.md](docs/etiquetado.md) | Referencias `MV-130` y etiquetas |
| [docs/decisiones.md](docs/decisiones.md) | Por qué se decidió cada cosa |
| [docs/roadmap.md](docs/roadmap.md) | Fases, issues y estado actual |
| [docs/guia-admin.md](docs/guia-admin.md) | Guía del panel para la dueña, con capturas |
| [CLAUDE.md](CLAUDE.md) | Cómo trabajamos (personas y agentes) |

## Créditos

Hecho por [Allan2612](https://github.com/Allan2612) y [esteban-jgs](https://github.com/esteban-jgs).
