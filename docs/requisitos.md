# Requisitos

Cada requisito tiene un ID. Los issues de GitHub y los PR citan estos IDs. Si un requisito cambia, se edita aquí y se anota el motivo en [decisiones.md](decisiones.md).

## Tienda pública (RT)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RT-01 | **Inicio** con logo y tres accesos: Mujer, Hombre, Todo | Los tres accesos caben en la primera pantalla a 375 px sin hacer scroll |
| RT-02 | **Página de lado** (Mujer u Hombre) con sus catálogos visibles, en el orden definido en el panel | Catálogos ocultos o vacíos no aparecen |
| RT-03 | **Catálogo**: cuadrícula de productos visibles (2 columnas en celular) con foto, nombre, precio y promo | Orden igual al definido en el panel; imágenes con carga diferida |
| RT-04 | **Catálogo "Todo"** automático con todos los productos visibles y filtro Mujer / Hombre / Todos | No se administra a mano; un producto que está en ambos lados sale en los dos filtros |
| RT-05 | **Detalle de producto**: galería deslizable, referencia, nombre, tela, tallas, colores, precio, promo, descripción | Se puede deslizar entre fotos con el dedo; foto ampliable |
| RT-06 | **Barra de ubicación** fija arriba con migas (`Mujer › Invierno › Blusa`) | Cada tramo navega a su nivel; visible en todas las páginas de la tienda |
| RT-07 | **Bolsa**: agregar producto con talla (y color si tiene varios), cambiar cantidad, quitar | Persiste en el navegador al cerrar y abrir; contador visible en la barra |
| RT-08 | **Pedir por WhatsApp**: botón que abre WhatsApp con el mensaje armado (referencia, nombre, talla, color, cantidad, precio, subtotal) | El mensaje se arma igual en Android e iPhone; número tomado de Ajustes |
| RT-09 | **Pie** con SINPE, WhatsApp, redes y texto de promo vigente | Datos tomados de Ajustes |
| RT-10 | **Inventario en tienda** según modo (ver RI) | Modo apagado: no aparece nada de stock |
| RT-11 | **Vista previa al compartir**: cada catálogo y producto tiene título, descripción e imagen Open Graph | Al pegar el link en WhatsApp se ve la foto y el nombre |
| RT-12 | **No hay acceso visible al panel** desde la tienda | Ningún enlace, botón ni texto lleva al panel |

## Panel admin (RA)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RA-01 | **Entrada oculta**: el panel vive en una ruta definida por `ADMIN_PATH` y pide contraseña | Sin sesión, toda ruta bajo `ADMIN_PATH` lleva al login; rutas como `/admin` o `/login` dan 404 igual que cualquier página inexistente |
| RA-02 | **Seguridad de login**: hash scrypt, máximo 5 intentos por 15 min por IP, sesión de 30 días en cookie `HttpOnly; Secure; SameSite=Lax` | Probado con tests |
| RA-03 | **Lista de productos** con búsqueda por nombre/referencia, foto miniatura, precio, catálogos y switch visible/oculto | El switch guarda al tocar, sin abrir el producto |
| RA-04 | **Crear/editar producto**: fotos (varias, desde cámara o galería, reordenar, borrar), nombre, referencia automática editable, tela, tallas (botones XS-XXL + libre), colores, precio en colones, promo, descripción, catálogos (selección múltiple), visible | Se puede crear un producto completo con una mano en el celular |
| RA-05 | **Duplicar producto** | Copia todo menos fotos y referencia (nueva referencia) |
| RA-06 | **Borrar producto** con confirmación | Borra también sus fotos en R2 |
| RA-07 | **Catálogos**: crear, editar (nombre, lado, descripción, portada), prender/apagar, ordenar arrastrando | Cambios se reflejan en la tienda al instante |
| RA-08 | **Orden de productos dentro de un catálogo** arrastrando | El orden es por catálogo (un producto puede ir 1º en uno y 5º en otro) |
| RA-09 | **Ajustes**: SINPE, WhatsApp, Instagram, Facebook, TikTok, texto de promo, modo de inventario, cambiar contraseña | Validación del número de WhatsApp (formato internacional, Costa Rica +506 por defecto) |
| RA-10 | **Instalable como app** (PWA) en el celular de la dueña | Ícono en pantalla de inicio abre directo el panel |

## Inventario (RI)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RI-01 | Ajuste global `inventario_modo` con tres valores: `apagado` (por defecto), `agotados`, `cantidades` | Cambiarlo no borra cantidades guardadas |
| RI-02 | Con modo ≠ `apagado`, cada talla de un producto tiene una cantidad opcional | Cantidad vacía = disponible (no se trata como 0) |
| RI-03 | Botones − / + por talla en la lista de productos | Un toque guarda |
| RI-04 | Modo `agotados`: tallas en 0 se ven tachadas y no se pueden elegir; si todas están en 0 el producto muestra "Agotado" y no se puede agregar a la bolsa | |
| RI-05 | Modo `cantidades`: además muestra "Quedan N" cuando N ≤ 3 | |
| RI-06 | Con modo `apagado` nada de inventario aparece ni en tienda ni en panel | |

## Imágenes (RIM)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RIM-01 | Compresión en el navegador antes de subir: WebP, lado mayor 1600 px + miniatura 600 px | Foto de celular de ~4 MB queda en < 400 KB |
| RIM-02 | Subida directa del navegador a R2 con URL firmada (el archivo no pasa por el servidor) | URL firmada vence en 5 min y solo permite `image/webp` |
| RIM-03 | Imágenes servidas desde `img.<dominio>` con caché larga | |

## No funcionales (RNF)

| ID | Requisito |
|---|---|
| RNF-01 | Celular primero: diseñado y probado a 375 px; funciona de 320 px a escritorio |
| RNF-02 | Lighthouse móvil ≥ 90 en rendimiento, accesibilidad, buenas prácticas y SEO en inicio, catálogo y producto |
| RNF-03 | Accesibilidad WCAG 2.2 AA: contraste, foco visible, áreas táctiles ≥ 44 px, textos alternativos |
| RNF-04 | Corre en un droplet de 1 vCPU / 1 GB RAM con al menos 50 % de RAM libre en uso normal |
| RNF-05 | Respaldo diario de la base de datos a R2, con 30 días de retención y restauración probada |
| RNF-06 | Ningún secreto en el repositorio (repo público) |
| RNF-07 | Mismo entorno de desarrollo para todo el equipo vía Docker |
| RNF-08 | Solo español (es-CR), precios en colones con formato `₡3.500` |
| RNF-09 | Tienda y panel no indexan el panel (`robots.txt` + `noindex`) |
