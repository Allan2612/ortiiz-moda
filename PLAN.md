# Ortiiz Moda Studio: catálogo web

Reemplazar los flipbooks de Canva/Heyzine por un sitio propio: una tienda-catálogo pública y un panel privado donde la dueña crea catálogos y productos sin diseñar páginas.

## Qué hay hoy (lo que vimos en los flipbooks)

| | Mujer | Hombre |
|---|---|---|
| Estilo | Crema/beige, café, serif elegante + script ("Nueva Colección") | Negro + dorado, script dorado ("Camisas", "Tipo polo") |
| Datos por producto | Nombre, tela, tallas, color(es), precio | Referencia (001…), talla, precio, promo "2 x 11mil" |
| Cobro | SINPE Móvil (número fijo en cada página) | igual |
| Extra | Promo: 4 artículos en el mes = tatuaje minimalista | |

Problema: cada cambio (precio, talla, foto, quitar algo vendido) obliga a editar el diseño en Canva y volver a publicar el PDF. Además el flipbook en el celular es incómodo: hay que hacer zoom para leer.

## Decisiones tomadas

- **Celular primero.** La mayoría llega por un link compartido en WhatsApp/redes. Todo se diseña para 360-430 px y después se estira a escritorio.
- **Sin pasarela de pago.** La bolsa (carrito) junta productos y los manda por WhatsApp. El cobro sigue por SINPE fuera del sitio.
- **Diseño propio, inspirado en los PDF, no una copia.** Se toman los colores y el tono (Mujer crema/café, Hombre negro/dorado) pero con una interfaz moderna y limpia.
- **Siempre se sabe dónde está.** Barra superior fija con migas: `Mujer › Invierno › Blusa cuello tortuga`, cada tramo se toca para volver.
- **Varias fotos por producto.**
- **Producto ↔ catálogos es muchos a muchos.** Los catálogos son solo formas de agrupar. Un producto puede estar en "Invierno" y en "Casual" a la vez.
- **Catálogo general "Todo"**: automático, con todos los productos visibles y filtro Mujer/Hombre. No hay que mantenerlo a mano.
- **Inventario opcional, apagado por defecto** (ver abajo).
- **Un solo admin** (la dueña), sin botón de "Ingresar" en la tienda.
- **Solo español, un solo tema** (sin modo claro/oscuro).
- **Repo público** en GitHub (portafolio). Sin GitHub Actions ni servicios que gasten créditos. Ningún secreto en el repo: todo va en `.env` (ignorado por git).

## Qué vamos a construir (v1)

### Tienda (pública)

1. **Inicio**: logo, dos puertas grandes **Mujer** / **Hombre** y un acceso a **Todo**.
2. **Lado (Mujer u Hombre)**: tarjetas de sus catálogos visibles con portada.
3. **Catálogo**: cuadrícula de 2 columnas con foto, nombre, precio y promo. Tema visual según el lado.
4. **Producto**: galería deslizable (swipe), tela, tallas, colores, precio, referencia, botón **Agregar a la bolsa** (elige talla/color).
5. **Bolsa**: lista de lo elegido, cantidades, subtotal y botón **Pedir por WhatsApp**, que abre el chat con el mensaje armado:
   ```
   Hola! Quiero hacer este pedido:
   • Ref. M-012 Blusa cuello tortuga · Talla M · Negro · x1 · ₡3.500
   • Ref. H-001 Polo · Talla L · x2 · ₡7.500
   Subtotal: ₡18.500 (las promos se confirman por aquí)
   ```
   La bolsa vive en el navegador (localStorage), sin cuentas.
6. **Pie**: SINPE, WhatsApp, redes y el texto de la promo vigente.

### Panel admin (privado)

- **Entrada oculta**: la ruta del panel no está enlazada en ningún lado y se define en `.env` (`ADMIN_PATH`, algo como `/panel-k7q2`). Igual pide contraseña (la ruta oculta sola no es seguridad). Límite de intentos, sesión de 30 días y `noindex`.
- **Se instala como app** en el celular de la dueña (PWA, "Agregar a pantalla de inicio"): un ícono que abre directo el panel, sin recordar URL.
- **Productos**: crear/editar con fotos (cámara o galería, varias a la vez, reordenar), referencia automática, tela, tallas como botones (XS S M L XL XXL + libre), colores, precio, promo, catálogos (selección múltiple), switch visible/oculto directo en la lista, duplicar, buscar.
- **Catálogos**: crear/editar, lado (Mujer/Hombre), portada, ordenar, prender/apagar, ordenar sus productos arrastrando.
- **Ajustes**: SINPE, WhatsApp, redes, texto de promo, modo de inventario.

### Inventario (simple, para que no estorbe)

Un solo ajuste con tres posiciones:

| Modo | Panel | Tienda |
|---|---|---|
| **Apagado** (por defecto) | No aparece nada de inventario | No aparece nada |
| **Solo agotados** | Cada talla tiene cantidad, con botones − / + en la lista ("vendí uno") | Tallas en 0 se ven tachadas; producto sin stock muestra "Agotado" y no se puede agregar a la bolsa |
| **Mostrar cantidades** | Igual | Además muestra "Quedan 2" |

Si una talla no tiene cantidad puesta, se trata como disponible. Así, si lo prende y no lo usa, nada se rompe ni se ve agotado por error. Como la venta pasa por WhatsApp, el stock no baja solo: lo baja ella con el botón −.

## Tecnología y el droplet de $6

**Qué da el droplet Basic de $6 (DigitalOcean):** 1 vCPU, 1 GB RAM, 25 GB SSD, 1 TB de transferencia al mes.

| Opción | RAM en uso aprox. | Veredicto |
|---|---|---|
| **SvelteKit (Node) + SQLite** | 80-150 MB | **Elegida.** Una app, un proceso, sin servidor de BD. Deja ~700 MB libres. |
| Next.js + Postgres | 300-500 MB (Node + Postgres) | Cabe justo; el build suele pasar de 1 GB y obliga a mucho swap. Más peso sin ganancia aquí. |
| WordPress + WooCommerce | 400 MB+ (PHP + MySQL) | Panel genérico y difícil de usar, que es justo lo que queremos evitar. |
| PocketBase + front aparte | ~30 MB | Liviano, pero su panel es para programadores; igual habría que hacer el admin a mano y serían dos piezas. |

Con SvelteKit + SQLite el droplet sobra para este tráfico. Las fotos no pasan por el droplet (van directo a R2 y se sirven desde Cloudflare), así que el 1 TB de transferencia ni se toca. El disco de 25 GB solo guarda la app y la BD (pocos MB).

Único punto justo: **compilar** en 1 GB de RAM. Se resuelve con 2 GB de swap en el droplet (una vez) y el build tarda 1-2 minutos.

| Pieza | Elección |
|---|---|
| App (tienda + admin + API) | **SvelteKit** con adapter-node |
| Base de datos | **SQLite** (un archivo) + Drizzle ORM |
| Imágenes | **Cloudflare R2**, bucket público en `img.<dominio>`. Subida directa desde el navegador con URL firmada |
| Optimización de fotos | En el navegador antes de subir: WebP 1600 px + miniatura 600 px (~200 KB en vez de ~4 MB) |
| Servidor | Ubuntu + **Caddy** (HTTPS automático) + systemd |
| Dominio / DNS | Cloudflare (registrar a precio de costo + DNS + caché) |
| Respaldo | Copia diaria de la BD a R2 (cron) |
| Deploy | Script `deploy.sh` que entra por SSH, hace `git pull`, build y reinicia. Sin GitHub Actions |
| Auth admin | Contraseña con hash scrypt (crypto de Node), cookie de sesión, límite de intentos |

**Costo:** droplet $6/mes + R2 $0 (gratis hasta 10 GB) + dominio (~$10-12/año un `.com`).

## Modelo de datos

```
catalogo           id, lado (mujer|hombre), nombre, slug, descripcion, portada_url, visible, orden
producto           id, referencia, nombre, descripcion, tela, colores, precio (colones),
                   promo, tallas (JSON: {"M": 2, "L": null}), visible, creado
producto_catalogo  producto_id, catalogo_id, orden
foto               id, producto_id, url, url_mini, orden
ajuste             clave, valor   (sinpe, whatsapp, redes, promo_texto, inventario_modo,
                                   admin_hash)
sesion             id, expira
```

- Lado del producto = el de sus catálogos (un producto en catálogos de ambos lados sale en los dos).
- "Todo" no es tabla: es una consulta de todos los productos visibles.
- Un solo admin: no hay tabla de usuarios, el hash de la contraseña vive en `ajuste` (así se puede cambiar desde el panel).

## Fases

1. **Diseño**: maquetas de las pantallas clave en celular (inicio, catálogo, producto, bolsa, admin de producto) para aprobar antes de programar.
2. **Base**: SvelteKit + SQLite + esquema, login admin oculto.
3. **Panel admin**: productos, catálogos, fotos a R2, visibilidad, orden, inventario, ajustes, PWA.
4. **Tienda**: inicio, lados, catálogos, "Todo", producto, bolsa → WhatsApp, migas.
5. **Despliegue**: droplet, swap, Caddy, dominio, R2, respaldo diario, `deploy.sh`.
6. **Carga inicial**: pasar los productos de los dos PDF actuales y probar el panel desde el celular de la dueña.

## Pendiente de la dueña

- Logo en buena resolución (PNG con fondo transparente, versiones mujer y hombre).
- WhatsApp para pedidos, SINPE, redes.
- Nombre de dominio.
- Fotos originales de los productos (las de los PDF están recortadas o con texto encima).
