# Roadmap y estado

Fuente de verdad del avance: los **issues y milestones de GitHub**. Este doc da el mapa y el estado actual; se actualiza al terminar cada tarea (ver CLAUDE.md).

## Estado actual

**Fecha:** 2026-12-14
**Fase:** 1 · Diseño
**Hecho:** dirección A con modo claro y oscuro (D-012, D-013). Todo el diseño está en local (D-023): sistema visual, tienda completa (#5), estados y panel (#6) en `design/maquetas.html`, también en escritorio y revisadas en accesibilidad (áreas de 44 px, contraste AA, nombres en botones de ícono), más la guía de portadas (D-014) y el nuevo "Todo" (D-015). Extraídas las 160 prendas de los catálogos actuales (`datos/catalogo-actual.json`, D-021). Estándar de referencias y etiquetas `MV-130` (D-016, docs/etiquetado.md). Definidos y maquetados ventas manuales con resumen, movimientos de inventario, promos, fotos con encuadre y estados de prenda (D-017 a D-020); hito nuevo 3b con #37-#45.
**En curso:** revisión de las maquetas con la dueña (#5, #6), incluido el formato de referencia. Fase 2 Base arrancada: esqueleto SvelteKit 3 + TypeScript + Vitest + Prettier (#8) Docker de desarrollo con S3 local en RustFS (#9, D-025) base de datos con migraciones, referencias MV-130 y seed de las 160 prendas reales (#10, D-026), entrada al panel en la ruta oculta con contraseña, sesiones y límite de intentos (#11, D-027), subida de fotos: WebP en el navegador y directo a S3/R2 con URL firmada (#12, D-029), y tokens de diseño con componentes base (#13, D-030). La fase 2 · Base queda completa. Fase 3 · Panel arrancada: lista de productos con búsqueda, filtros, switch visible, duplicar y borrar (#14). Crear y editar producto con fotos, tallas y catálogos (#15). Catálogos por lado con "Todo" fijo, orden arrastrando o con botones, portada con vista previa y barra Productos · Catálogos (#16, D-031). Prendas dentro de cada catálogo: orden propio arrastrando, con teclado o menú, agregar y quitar (#17). Ajustes: contacto con WhatsApp validado, promo vigente, modo de inventario, cambiar contraseña y cerrar sesión (#18, D-032). Inventario opcional: cantidades o agotadas por talla en el producto, −/+ o switch en la lista y reglas de la tienda en `lib/inventario.ts` (#19, D-033). Fase 5 · Despliegue arrancada: droplet en NYC3 con acceso solo por llave, dos firewalls, swap, Docker y actualizaciones automáticas (#28, D-034). Dominio `ortiiz.com` apuntando al droplet y fotos en R2 con `img.ortiiz.com` y CORS (#29, D-035). Publicado en https://ortiiz.com con Caddy, HTTPS automático y `scripts/deploy.sh` (#30, D-036). Respaldo diario de la base en un bucket privado de R2 con 30 días de retención y restauración probada (#31, D-037). Ajustes muestra el espacio de R2 y el panel deja de aceptar fotos antes de que Cloudflare cobre (#64, RA-15, D-038). Fase 4 · Tienda arrancada: Inicio con Mujer, Hombre y Todo en la primera pantalla, carrusel de catálogos y pie desde Ajustes; páginas de Mujer y Hombre con sus catálogos (#21, D-039). Página de cada catálogo y "Todo" con filtros en la URL, "Ver más" y página de "no está" (#22, D-040). Detalle de prenda con galería, foto ampliada, talla y color, inventario y botón fijo que agrega a la bolsa (#23, D-041). Bolsa con cantidades, revisión contra la tienda al abrirla, mensaje exacto y pedido por WhatsApp (#24, D-042). Tienda completa y publicada en https://ortiiz.com (PR #75). Vista previa al compartir, `sitemap.xml` y `robots.txt` (#25). Accesibilidad y rendimiento (#26): 100 en Lighthouse móvil. Pruebas E2E de compra y panel (#27, `npm run test:e2e`). Panel instalable (#20). Cargadas en producción las 160 prendas y los 11 catálogos de los PDF (#32): 152 visibles y 8 ocultas hasta que tengan precio.
**Sigue:** cerrar #3, #5 y #6 con lo que diga la dueña; confirmar RT-13 (ordenar y filtrar). Para #32 falta lo de la dueña: llenar Ajustes en el panel (WhatsApp, SINPE, redes, promo; sin WhatsApp la bolsa no deja pedir), subir las fotos originales, poner precio a las 8 ocultas y revisar nombres y apartados. Después #33 (probar en celulares reales, también el pedido por WhatsApp en Android e iPhone) y probar una subida de fotos real en producción, también con fotos de iPhone (HEIC) y Android.
**Bloqueos:** #1 material de la marca (logos, fotos originales, portadas reales) sigue pendiente (dueña). #2 (cuentas) ya está: dominio, Cloudflare y DigitalOcean.

## Fases

Las fases 2 a 4 pueden avanzar en paralelo una vez aprobado el diseño: la base técnica (#8-#12) no depende del diseño, solo #13 lo necesita.

```
1 Diseño ─────────▶ #7 aprobado ─┐
2 Base #8-#12 (en paralelo) ─────┼─▶ #13 componentes ─▶ 3 Panel ─▶ 3b Ventas ─▶ 4 Tienda ─┐
0 Preparación ─▶ 5 Despliegue (cuando existan las cuentas) ───────────────────────────────┴─▶ 6 Lanzamiento
```

### 0 · Preparación
| # | Issue | Quién |
|---|---|---|
| #1 | Material de la marca y datos de contacto | Dueña |
| #2 | Cuentas de Cloudflare y DigitalOcean | Dueña + equipo |

### 1 · Diseño
| # | Issue | Depende de |
|---|---|---|
| #3 | Sistema visual | |
| #4 | 2-3 direcciones visuales | #3 |
| #5 | Pantallas de la tienda | #4 |
| #6 | Pantallas del panel | #3 |
| #7 | Aprobación del diseño con la dueña | #5, #6 |

### 2 · Base
| # | Issue | Depende de |
|---|---|---|
| #8 | Proyecto SvelteKit + TypeScript + Vitest | |
| #9 | Docker Compose dev + Dockerfile prod | #8 |
| #10 | Esquema de BD, migraciones y seed | #8 |
| #11 | Autenticación del panel en ruta oculta | #10 |
| #12 | Subida de imágenes WebP + URL firmada | #9, #10, #11 |
| #13 | Tokens de diseño y componentes base | #7, #8 |

### 3 · Panel admin
| # | Issue | Depende de |
|---|---|---|
| #14 | Lista de productos | #11, #13 |
| #15 | Crear y editar producto con fotos | #12, #14 |
| #16 | Catálogos | #12, #13 |
| #17 | Ordenar productos dentro de un catálogo | #15, #16 |
| #18 | Ajustes y cambio de contraseña | #11 |
| #19 | Inventario opcional (3 modos) | #14, #15, #18 |
| #20 | Panel instalable (PWA) | #11 |

### 3b · Ventas, promos y etiquetas
| # | Issue | Depende de |
|---|---|---|
| #37 | Referencias MV-130 y tipos de prenda | #10, #15 |
| #38 | Estados de prenda: apartada y por encargo | #15, #23 |
| #39 | Fotos: subir varias, principal y encuadre | #12, #15 |
| #40 | Imprimir etiquetas | #37 |
| #41 | Movimientos de inventario | #19 |
| #42 | Registrar ventas | #14, #41, #44 |
| #43 | Resumen de ventas y ficha por artículo | #42 |
| #44 | Promos en el panel | #14, #16 |
| #45 | Promos en la tienda y la bolsa | #22, #24, #44 |

### 4 · Tienda
| # | Issue | Depende de |
|---|---|---|
| #21 | Inicio y página de lado | #10, #13 |
| #22 | Catálogo y catálogo Todo | #21 |
| #23 | Detalle de producto | #22 |
| #24 | Bolsa y pedido por WhatsApp | #23 |
| #25 | Vista previa al compartir, sitemap, robots | #22, #23 |
| #26 | Accesibilidad y rendimiento en celular | #21-#25 |
| #27 | Pruebas E2E de los flujos clave | #15, #24 |

### 5 · Despliegue
| # | Issue | Depende de |
|---|---|---|
| #28 | Preparar el droplet | #2 |
| #29 | Cloudflare: dominio, DNS, R2 | #2 |
| #30 | Producción: Caddy, HTTPS, deploy | #9, #28, #29 |
| #31 | Respaldo diario de la BD | #30 |
| #64 | Espacio de R2: ver lo usado y no pasar de lo gratis | #31 |

### 6 · Lanzamiento
| # | Issue | Depende de |
|---|---|---|
| #32 | Cargar productos actuales | #1, #30 |
| #33 | Pruebas en celulares reales | #32 |
| #34 | Guía corta para la dueña | #33 |
| #35 | Lanzamiento: link y retirar flipbooks | #32-#34 |
| #36 | README de portafolio con capturas | #35 |

## Historial

| Fecha | Qué pasó |
|---|---|
| 2026-12-14 | Revisión de los flipbooks actuales; plan, documentación, repo y 36 issues creados |
| 2026-12-14 | Figma: sistema visual borrador y 3 direcciones (A editorial, B guiada, C nocturna) |
| 2026-12-14 | Elegida la dirección A; paleta definitiva con modo claro y oscuro |
| 2026-12-14 | Modo oscuro aprobado. Maquetas HTML de toda la tienda, estados y panel; portadas alusivas |
| 2026-12-14 | Datos reales de los catálogos, referencias MV-130, ventas, inventario, promos y fotos definidos y maquetados; issues #37-#45 |
| 2026-12-14 | Diseño pasado a local (D-023): sección Sistema y capturas de las direcciones; Figma ya no se usa |
| 2026-12-14 | Maquetas de escritorio (tienda y panel) y maquetas publicadas en un link para la dueña |
| 2026-12-14 | Revisión de interfaz y accesibilidad de las maquetas: áreas de 44 px, nombres en botones de ícono, letra mínima 11 px, contraste AA en claro y oscuro, tallas visibles en el producto |
| 2026-12-14 | Esqueleto del proyecto (#8): SvelteKit 3, TypeScript 6, Vitest, Prettier, `.env.example`, dependencias revisadas (D-024) |
| 2026-12-14 | Docker (#9): `docker compose up` con app, S3 local (RustFS) y bucket automático; imagen de producción con usuario no root |
| 2026-12-14 | Base de datos (#10): 8 tablas, migraciones al arrancar, referencias MV-130 con números que no se reutilizan, seed con las 160 prendas reales |
| 2026-12-14 | Entrada al panel (#11): ruta oculta con 404 idéntico, scrypt, sesiones de 30 días guardadas como hash, 5 intentos por IP cada 15 min |
| 2026-12-14 | Rama `develop` creada desde `main` y protegida; es la rama por defecto (D-028) |
| 2026-12-14 | Subida de fotos (#12): 5,3 MB → 306 KB (foto + miniatura), URL firmada de 5 min que solo acepta ese WebP y ese tamaño, borrado de archivos al borrar fotos o prendas |
| 2026-12-14 | Tokens y componentes (#13): app.css con los tres lados en claro y oscuro, fuentes autoalojadas, barra con migas, barra inferior, tarjeta, tallas y cambio de tema; revisado a 320, 375 y escritorio |
| 2026-12-14 | Lista de productos (#14): búsqueda por nombre o referencia, chips con cantidades, switch que guarda al tocar, duplicar y borrar con confirmación; funciona sin JavaScript |
| 2026-12-14 | Crear y editar producto (#15): fotos con progreso, reintento y quitar (se borran de S3 al guardar), número propuesto, tallas, catálogos del lado, validación en el servidor; funciona sin JavaScript salvo subir fotos |
| 2026-12-14 | Catálogos (#16): lista por lado con "Todo" fijo, switch visible, orden arrastrando, con teclado o con Subir/Bajar; crear y editar con portada y vista previa 4:5 y 4:3; el link no cambia al renombrar (D-031); funciona sin JavaScript salvo subir la portada |
| 2026-12-14 | Prendas del catálogo (#17): orden propio por catálogo arrastrando (con desplazamiento en listas largas), teclado o menú Subir/Bajar/Al principio/Al final; agregar del mismo lado al final y quitar sin borrar; funciona sin JavaScript |
| 2026-12-14 | Ajustes (#18): WhatsApp (+506 por defecto), SINPE, Instagram, Facebook y TikTok con sus formatos, promo vigente, modo de inventario (apagado por defecto), cambiar contraseña cerrando las otras sesiones (D-032) y cerrar sesión; funciona sin JavaScript |
| 2026-12-14 | Inventario opcional (#19): cantidad por talla (modo cantidades) o agotadas (modo agotados) en el formulario, −/+ o switch "disponible" en la lista con un toque, nada con el inventario apagado y sin perder cantidades al cambiar de modo (D-033); reglas de la tienda en `lib/inventario.ts` con pruebas; funciona sin JavaScript |
| 2026-12-14 | Droplet listo (#28): NYC3 elegido midiendo latencia desde Costa Rica, Ubuntu 24.04 actualizado, solo el usuario `ortiiz` con llave SSH, Cloud Firewall y `ufw` con 22, 80 y 443, 2 GB de swap, Docker con Compose y actualizaciones de seguridad automáticas (D-034); comprobado tras reiniciar y desde afuera |
| 2026-12-14 | Dominio y R2 (#29): `ortiiz.com` y `www` al droplet en DNS only, SPF y DMARC estrictos, bucket `ortiiz-img` en `img.ortiiz.com` con CORS solo para subir desde la tienda (D-035); comprobado desde afuera |
| 2026-12-14 | Producción (#30): `compose.prod.yaml` con Caddy (HTTPS de Let's Encrypt, www → raíz, compresión, HTTP/3, encabezados de seguridad), `.env` creado en el droplet sin que las claves pasen por el repo, `scripts/deploy.sh`; https://ortiiz.com en línea con 56 % de RAM libre (D-036) |
| 2026-12-14 | Respaldo (#31): la app sube cada día una copia de la base a `ortiiz-respaldos` (privado, token propio, 30 días por regla del bucket); `scripts/restaurar.sh` y `scripts/env-claves.sh`; primer respaldo real bajado de R2 y comprobado (D-037). Nuevo #64: control del espacio de R2 |
| 2026-12-14 | Espacio de R2 (#64): la app mide cada hora fotos y respaldos; Ajustes muestra lo usado y lo que queda de los 10 GB gratis, aviso en el panel desde el 80 % y sin subidas nuevas desde el 95 %. La firma S3 ahora incluye la consulta (listados probados en R2 con paginación) (RA-15, D-038) |
| 2026-12-14 | Tienda (#21): Inicio con Mujer, Hombre y "Ver todo" que caben sin bajar desde 600 px de alto, carrusel de catálogos, promo y pie desde Ajustes; páginas de lado con el primer catálogo destacado; portadas con collage o tipográficas si no hay foto o no carga. Reparto con el compañero anotado en los issues del panel (D-039) |
| 2026-12-14 | Tienda (#22): página de cada catálogo con portada, tallas, pestañas fijas y "Sigue explorando"; "Todo" de lo más nuevo a lo más viejo con filtros Mujer / Hombre / catálogo en la URL y "Ver más" de a 24; página de "no está". Corregida una subconsulta que ponía a todas las prendas la misma foto (D-040) |
| 2026-12-14 | Tienda (#23): detalle de prenda en `/p/MV-130` con galería deslizable y ampliable, talla y color como botones, "Quedan N" y "Agotado", "También está en" y "Completa el look"; la bolsa ya guarda en el navegador y el contador sale en la barra (D-041) |
| 2026-12-14 | Tienda (#24): bolsa con −/+ y quitar, revisión contra la tienda al abrirla (precios al día, ocultas y agotadas fuera del pedido), mensaje exacto a la vista y botón a WhatsApp con nota de SINPE y promo; contador también en el Inicio (D-042) |
| 2026-12-14 | Publicada la tienda completa (#21 a #24) en https://ortiiz.com: páginas 200, "no está" con 404, panel en su ruta, 5 encabezados de seguridad y sin errores en la consola. Producción sigue con 0 prendas hasta #32 |
| 2026-12-14 | Producción (#32): copia de la base y carga de las 160 prendas reales con la semilla (11 catálogos, 12 tipos; 152 visibles). Revisado en ortiiz.com: Inicio, catálogos, Todo, prenda y bolsa con datos reales, sin errores. Faltan fotos, Ajustes y los 8 precios (dueña) |
| 2026-12-14 | #25: Open Graph y enlace canónico en toda la tienda (foto de la prenda o del catálogo, si no la imagen de la marca 1200×630), `sitemap.xml` con lo visible y `robots.txt` sin el panel; la bolsa con `noindex`. Falta probarlo en WhatsApp con fotos reales (#33) |
| 2026-12-14 | Tienda en computadora: en pantallas anchas todo se estiraba (dos columnas de tarjetas gigantes). Ahora el contenido llega hasta 1200 px, 3 y 4 columnas, Inicio con Mujer y Hombre lado a lado y producto en dos columnas. El teléfono no cambia |
| 2026-12-14 | #26: Lighthouse móvil 100 en las cuatro categorías (Inicio, catálogo y producto; LCP 0,9 s). Arreglado: migas y "Quitar" de la bolsa con área tocable real de 44 px, selector y chips de Todo a 44 px, foco del carrusel que se recortaba, foco tapado por las barras fijas, galería con movimiento reducido y caché de las fuentes. Falta VoiceOver/TalkBack real (#33) |
| 2026-12-14 | Publicado #26. WhatsApp de la tienda cargado en Ajustes de producción (#32). #27: Playwright con Edge, dos flujos a 375 px (compra hasta el link de WhatsApp; panel crear, ver en la tienda, ocultar) contra una base temporal; se comprobó que fallan si se rompe el mensaje |
| 2026-12-14 | #20: panel instalable. Manifest dentro de la ruta del panel (sin sesión; con otra dirección, el 404 de siempre), ícono "O" 192/512/maskable y para iPhone, sin service worker; ícono también para la tienda. Instrucciones en docs/guia-admin.md. Falta instalarlo en celulares reales (#33) |
| 2026-12-14 | Publicados #27 y #20. #87: en computadora la foto fija del detalle tapaba "Completa el look" y el pie al bajar (ahora queda dentro de la ficha), y WhatsApp va directo a WhatsApp Web sin la pantalla intermedia (D-047). Dos E2E nuevas a 1454 px |
