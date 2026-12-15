# Requisitos

Cada requisito tiene un ID. Los issues de GitHub y los PR citan estos IDs. Si un requisito cambia, se edita aquí y se anota el motivo en [decisiones.md](decisiones.md).

## Tienda pública (RT)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RT-01 | **Inicio** con logo y tres accesos: Mujer, Hombre, Todo | Los tres accesos caben en la primera pantalla a 375 px sin hacer scroll. Hecho (#21): caben desde 600 px de alto, porque los bloques de lado se achican con la altura visible |
| RT-02 | **Página de lado** (Mujer u Hombre) con sus catálogos visibles, en el orden definido en el panel | Catálogos ocultos o vacíos no aparecen. Hecho (#21): "vacío" es sin prendas visibles |
| RT-03 | **Catálogo**: cuadrícula de productos visibles (2 columnas en celular) con foto, nombre, precio y promo | Orden igual al definido en el panel; imágenes con carga diferida. Hecho (#22): miniatura en la cuadrícula; las 4 primeras cargan ya y el resto al acercarse; portada con cantidad y tallas, pestañas fijas con los otros catálogos y "Sigue explorando" al final. De a 24 con "Ver más" (`?ver=`, #112, D-058); la cantidad y las tallas de la portada son de todas |
| RT-04 | **Catálogo "Todo"** automático con todos los productos visibles y filtro Mujer / Hombre / Todos | No se administra a mano; un producto que está en ambos lados sale en los dos filtros. Hecho (#22): de lo más nuevo a lo más viejo, de a 24 con "Ver más"; con un lado elegido, también por catálogo; todo va en la URL (`/todo?lado=mujer&catalogo=navidad`). Hoy una prenda es de un solo lado (el panel no deja ponerla en catálogos del otro), así que no hay prendas en los dos |
| RT-05 | **Detalle de producto**: galería deslizable, referencia, nombre, tela, tallas, colores, precio, promo, descripción | Se puede deslizar entre fotos con el dedo; foto ampliable. Hecho (#23) en `/p/MV-130` ("mv130" o "130" redirigen ahí): contador y puntos, foto ampliada al tocarla (sin JavaScript abre la foto grande), colores separados para elegir si hay varios, "También está en" y "Completa el look". La promo por prenda llega con #45 |
| RT-06 | **Barra de ubicación** fija arriba con migas (`Mujer › Invierno › Blusa`) | Cada tramo navega a su nivel; visible en todas las páginas de la tienda. En la prenda, como en la maqueta, la miga llega hasta el catálogo de donde vino (`?de=`) o hasta Todo; el nombre ya es el título (#23) |
| RT-07 | **Bolsa**: agregar producto con talla (y color si tiene varios), cambiar cantidad, quitar | Persiste en el navegador al cerrar y abrir; contador visible en la barra. Hecho (#23, #24): agregar desde la prenda (pide talla y color si faltan), localStorage, contador en la barra y en el Inicio; en la bolsa, −/+ hasta lo que queda de la talla y quitar. Al abrirla se revisa contra la tienda: lo oculto o agotado se marca y no va en el pedido (D-042) |
| RT-08 | **Pedir por WhatsApp**: botón que abre WhatsApp con el mensaje armado (referencia, nombre, talla, color, cantidad, precio, subtotal) | El mensaje se arma igual en Android e iPhone; número tomado de Ajustes. Hecho (#24): `lib/whatsapp.ts` arma el texto que la bolsa muestra antes de enviar; `wa.me` con el número de Ajustes (en computadora, directo a WhatsApp Web, #87); nota de SINPE y promo vigente. Falta probarlo en celulares reales (#33) |
| RT-09 | **Pie** con SINPE, WhatsApp, redes y texto de promo vigente | Datos tomados de Ajustes. Hecho (#21): lo que no está configurado no aparece |
| RT-10 | **Inventario en tienda** según modo (ver RI) | Modo apagado: no aparece nada de stock. Hecho en catálogo, Todo y prenda (#22, #23): "Agotado", tallas tachadas y "Quedan N" |
| RT-11 | **Vista previa al compartir**: cada catálogo y producto tiene título, descripción e imagen Open Graph | Al pegar el link en WhatsApp se ve la foto y el nombre. Hecho (#25) en Inicio, lados, catálogo, Todo y prenda: la foto de la prenda o del catálogo y, si no hay, la imagen de la marca (`static/og.png`). Falta probarlo en WhatsApp con fotos reales |
| RT-12 | **No hay acceso visible al panel** desde la tienda | Ningún enlace, botón ni texto lleva al panel. Comprobado en Inicio y en las páginas de lado (#21) |
| RT-13 | *(Propuesto)* **Ordenar y filtrar** en catálogo y en Todo: orden (nuevo, precio ↑, precio ↓) y talla, en una hoja inferior | El botón muestra cuántas prendas quedan antes de aplicar |
| RT-15 | **Estado de la prenda en la tienda**: "Apartada" (no se puede agregar a la bolsa) y "Por encargo · 3 a 5 días" (sí se agrega; el mensaje de WhatsApp lo dice) | Hecho (#38): la tarjeta apartada se ve atenuada con "Apartada" y su botón queda desactivado; en la bolsa una apartada no va en el pedido. Por encargo lleva los días en la tarjeta, el detalle, la bolsa y la línea del mensaje |
| RT-16 | **Promos en la tienda** (ver RP-03) | Hecho (#45) |
| RT-14 | **Estados sin huecos**: esqueletos al cargar; monograma si una foto falta o no carga; portada automática (collage de 3 prendas, o tipográfica) si un catálogo no tiene portada; páginas de prenda o catálogo no disponible, bolsa vacía y sin conexión | Ninguna pantalla muestra un ícono de imagen rota ni un error técnico. Hecho en parte (#21, #22): monograma, portadas automáticas y página de "no está" (también para el panel, sin decir nada de él); faltan los esqueletos, la bolsa vacía y sin conexión |

## Panel admin (RA)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RA-01 | **Entrada oculta**: el panel vive en una ruta definida por `ADMIN_PATH` y pide contraseña | Sin sesión, toda ruta bajo `ADMIN_PATH` lleva al login; rutas como `/admin` o `/login`, y cualquier ruta del panel con otra dirección (páginas y endpoints, con cualquier método), dan el mismo 404 que cualquier página inexistente |
| RA-02 | **Seguridad de login**: hash scrypt, máximo 5 intentos por 15 min por IP, sesión de 30 días en cookie `HttpOnly; Secure; SameSite=Lax` | Probado con tests |
| RA-03 | **Lista de productos** con búsqueda por nombre/referencia, foto miniatura, precio, catálogos y switch visible/oculto | El switch guarda al tocar, sin abrir el producto. La búsqueda ignora tildes y acepta `130`, `0130` o `MV-130`. De a 24 con "Ver más" (`?ver=`, #112): la búsqueda y los filtros valen sobre todas y los conteos de los filtros son de todas (D-058) |
| RA-04 | **Crear/editar producto**: fotos (ver RIM), nombre, lado, tipo de prenda, referencia, tela, tallas (botones XS-XXL + libre), colores, precio en colones, descripción, catálogos (selección múltiple), estado, visible | Se puede crear un producto completo con una mano en el celular. El número se propone solo y solo se edita al crear. Fotos: hasta 8, la primera es la principal. Estado (apartada, por encargo) llega con #38 |
| RA-05 | **Duplicar producto** | Copia todo menos fotos y referencia (nueva referencia). La copia queda oculta y al final de los mismos catálogos |
| RA-06 | **Borrar producto** con confirmación | Borra también sus fotos en R2 |
| RA-07 | **Catálogos**: crear, editar (nombre, lado, descripción, portada alusiva), prender/apagar, ordenar arrastrando | Cambios se reflejan en la tienda al instante; al subir la portada se ve cómo queda en tarjeta (4:5) y destacado (4:3). "Todo" va fijo arriba de cada lado. Se ordena arrastrando, con las flechas del teclado o con Subir/Bajar (estos funcionan sin JavaScript). Un catálogo con prendas no cambia de lado. Se ocultan, no se borran (D-031) |
| RA-08 | **Orden de productos dentro de un catálogo** arrastrando | El orden es por catálogo (un producto puede ir 1º en uno y 5º en otro). Se ordena arrastrando (la página se desplaza sola en listas largas), con las flechas del teclado o con el menú de cada fila (Subir, Bajar, Al principio, Al final), que funciona sin JavaScript. Desde ahí se agregan prendas del mismo lado (entran al final) y se quitan, sin borrarlas. Las prendas del catálogo y las de Agregar se ven de a 24 con "Ver más" (#112): arrastrar ordena las que se ven y el menú mueve sobre todo el catálogo; en Agregar, lo marcado no se pierde con "Ver más" ni al buscar, también sin JavaScript (D-058) |
| RA-09 | **Ajustes**: SINPE, WhatsApp, Instagram, Facebook, TikTok, texto de promo, modo de inventario, cambiar contraseña | Validación del número de WhatsApp (formato internacional, Costa Rica +506 por defecto). Las redes aceptan el usuario con o sin @ o el link del perfil. Cambiar la contraseña pide la actual y cierra las demás sesiones (D-032). Cerrar sesión está en Ajustes |
| RA-10 | **Instalable como app** (PWA) en el celular de la dueña | Ícono en pantalla de inicio abre directo el panel. Hecho (#20): manifest dentro de la ruta del panel (`start_url` en Productos), ícono 192/512/maskable y `apple-touch-icon` para iPhone; instrucciones en [guia-admin.md](guia-admin.md). Falta instalarlo en Android e iPhone reales (#33) |
| RA-11 | **Referencia** con el estándar de [etiquetado.md](etiquetado.md): lado + tipo + número único (`MV-130`). El panel propone el siguiente número; editable al crear, fija después | Nunca hay dos productos con el mismo número; buscar `130` encuentra `MV-130`. Hecho (#10, #15, #37): número único que no se reutiliza, referencia en vivo en el formulario, búsqueda por `130`, `MV-130` o `mv130`; cuadrícula y referencia grande en #92 |
| RA-12 | **Tipos de prenda** (letra + nombre) editables en Ajustes; vienen cargados los 12 de etiquetado.md | Una letra en uso no se puede borrar. Hecho (#37): Ajustes → Tipos de prenda cambia nombres, agrega con una letra libre (A a Z) y borra solo las que ninguna prenda usa. La letra no se cambia después (D-016: ya está en las etiquetas) |
| RA-13 | **Estado de la prenda**: disponible, apartada (con fecha límite, por defecto 15 días) o por encargo (con días de entrega, ej. "3 a 5 días") | Al vencer un apartado, el panel lo avisa; no se libera solo. Hecho (#38): selector en el formulario con "Hasta" (15 días por defecto) y "Para" opcional (solo se ve en el panel), o los días del encargo ("3 a 5"); la lista tiene el filtro "Apartadas" y avisa arriba de las vencidas, que siguen apartadas en la tienda hasta que la dueña las cambie |
| RA-14 | **Imprimir etiquetas** de 4 × 6 cm (12 por hoja carta): marcar productos y cuántas por talla | Sale con referencia grande, nombre, talla y precio de lista; se imprime desde el navegador. Hecho en #40: "Etiquetas" en Productos marca prendas (también con búsqueda o filtro), `productos/etiquetas` propone según el modo de inventario y se cambia por talla; medidas en un PDF de Edge (4 × 6 cm). La prueba en la impresora de la dueña queda para #33 Reverso (#105): después de cada hoja, otra con el logo detrás de cada etiqueta, con las filas espejadas para imprimir a doble cara; se puede elegir "Nada". Con la lista de a 24 (#112), lo marcado sigue al tocar "Ver más" y, con JavaScript, al buscar o filtrar (D-058) |
| RA-15 | **Espacio de R2**: en Ajustes, cuánto ocupan las fotos y los respaldos y cuánto queda de los 10 GB gratis de Cloudflare, con la fecha de la medición | Se mide cada hora. Desde el 80 % todas las pantallas del panel avisan; desde el 95 % no se aceptan fotos nuevas y se explica por qué (borrar sigue funcionando). Hecho en #64 |

## Inventario (RI)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RI-01 | Ajuste global `inventario_modo` con tres valores: `apagado` (por defecto), `agotados`, `cantidades` | Cambiarlo no borra cantidades guardadas (con modo `apagado` el formulario no manda cantidades y se conservan las guardadas) |
| RI-02 | Con modo ≠ `apagado`, cada talla de un producto tiene una cantidad opcional | Cantidad vacía = disponible (no se trata como 0). En modo `cantidades` se escribe por talla (0 a 999); en modo `agotados` solo se marca cuál está agotada (D-033) |
| RI-03 | Botones − / + por talla en la lista de productos | Un toque guarda. En modo `agotados` es un switch "disponible" por talla (D-033). Funciona sin JavaScript |
| RI-04 | Modo `agotados`: tallas en 0 se ven tachadas y no se pueden elegir; si todas están en 0 el producto muestra "Agotado" y no se puede agregar a la bolsa | Reglas en `lib/inventario.ts` (#19); la tienda las usa en #22-#24 |
| RI-05 | Modo `cantidades`: además muestra "Quedan N" cuando N ≤ 3 | |
| RI-06 | Con modo `apagado` nada de inventario aparece ni en tienda ni en panel | |
| RI-07 | **Movimientos de inventario**: ingreso (llegó mercadería), ajuste − / + con motivo (dañada, regalo, conteo), devolución. Cada uno queda con fecha, talla, cantidad y nota | Desde la ficha del producto en ≤ 3 toques. Hecho (#41): pestaña Existencias de la prenda (A12) con − / + por talla y la hoja de movimiento (A13): Llegó, Ajuste (quitar o sumar, con Dañada, Regalo o Conteo) y Devolución; el botón dice cómo queda la talla antes de guardar. Llegó mercadería, talla y Guardar son 3 toques |
| RI-08 | Las existencias de cada talla son la suma de sus movimientos; el panel muestra el historial | Anular una venta devuelve las unidades. Hecho (#41) para lo que no es venta: tabla `movimiento`, historial en la pestaña Existencias y todo cambio de `tallas` (hoja, − / + de la lista y de la ficha, formulario, duplicar) deja su movimiento en la misma transacción (D-050). Venta y anulación los anota #42 con `mover()`. El historial se ve de a 24 con "Ver más movimientos" (#112) |

## Imágenes (RIM)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RIM-01 | Compresión en el navegador antes de subir: WebP, lado mayor 1600 px + miniatura 600 px | Foto de celular de ~4 MB queda en < 400 KB |
| RIM-02 | Subida directa del navegador a R2 con URL firmada (el archivo no pasa por el servidor) | URL firmada vence en 5 min y solo permite `image/webp` |
| RIM-03 | Imágenes servidas desde `img.<dominio>` con caché larga | `img.ortiiz.com` con la caché de Cloudflare (#29) |
| RIM-04 | **Subir varias fotos a la vez** desde la galería (o una con la cámara), con progreso por foto | Si una falla, se reintenta solo esa. Hecho en #12 y #15 |
| RIM-05 | **Cambiar la foto principal** con un toque ("Hacer principal") o arrastrándola al primer lugar | La tienda usa la principal en tarjetas, portadas automáticas y vista previa al compartir. Hecho (#39): al tocar una foto, "Hacer principal" (sin arrastrar, como en A17) |
| RIM-06 | **Encuadre sencillo**: recortar a 4:5 moviendo con el dedo y con zoom, centrar y girar 90°. Se guarda como encuadre (x, y, zoom, giro), sin perder la foto original | Se puede volver a encuadrar las veces que se quiera sin perder calidad; la miniatura se regenera. Hecho (#39): editor A18 (arrastrar, pellizcar o barra de zoom, flechas del teclado, Girar, Centrar, Original) y "Girar" directo en las opciones. La foto 4:5 se hornea en el navegador desde el original, que se conserva (D-051) |

## Ventas y resumen (RV)

Las compras no pasan por la tienda (se piden por WhatsApp y se pagan por SINPE o efectivo), así que **las ventas se registran a mano** en el panel (D-017).

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RV-01 | **Registrar una venta**: buscar la prenda por número, referencia o nombre; elegir talla y cantidad; el precio sale solo (con la promo vigente) y se puede cambiar; método de pago (SINPE, efectivo, otro); clienta (opcional); fecha (hoy por defecto) | Una venta de una prenda se registra en menos de 20 segundos. Hecho (#42): Ventas → "+ Venta" (A11). Número y Enter eligen la prenda; un precio cambiado a mano no entra en promos (D-052) |
| RV-02 | Una venta puede tener varias prendas; muestra el total y permite un descuento manual | Hecho (#42): las promos salen como líneas de descuento, igual que en la bolsa; el descuento a mano no pasa del total |
| RV-03 | Efecto en inventario según el modo: `cantidades` descuenta la talla; `agotados` pregunta si marcarla agotada; `apagado` no toca nada | Hecho (#42): en `cantidades` no deja vender más de lo que hay y una talla sin contar no cambia; en `agotados` la pregunta es una casilla por prenda, "Ya no quedan: marcar talla M agotada" |
| RV-04 | **Anular una venta** con confirmación; devuelve las unidades (RI-08) y deja rastro | Las ventas anuladas no suman en el resumen. Hecho (#42): en la venta, "Anular venta" con confirmación; devuelve con movimientos "Venta anulada" lo que bajó |
| RV-05 | **Historial de ventas** por día, con total del día y búsqueda | Hecho (#42): Ventas agrupa por día con el total; busca por clienta, nombre o referencia |
| RV-06 | **Resumen** (semana / mes / año): total vendido, prendas, venta promedio y comparación con el periodo anterior; ventas por día; 5 prendas más vendidas; por lado y por catálogo; por método de pago; tallas por acabarse (si hay inventario) | Carga en < 1 s con 2 años de ventas en el droplet. Hecho (#43): Ventas abre en el resumen; con 2 años de prueba (7.310 ventas, 15.462 filas) tarda 5 ms la semana, 6 ms el mes y 32 ms el año en una computadora |
| RV-07 | **Ficha de ventas por artículo**: unidades vendidas, ingresos, última venta, existencias por talla y movimientos | Hecho (#43): pestaña Ventas y existencias en cada prenda; existencias y movimientos solo con el inventario en cantidades |
| RV-08 | **Clientas cerca del regalo**: si se anota el nombre en la venta, el resumen muestra quién va cerca de la promo "4 prendas en el mes" (ej. 3 de 4) | Los nombres solo viven en la base de datos del droplet, nunca en el repo. Hecho (#43): con una promo de regalo vigente, las que llevan una menos o ya llegaron este mes |

## Promociones (RP)

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| RP-01 | **Tipos**: rebaja (precio nuevo o %), lleva N paga M (3×2), combo (N por ₡X, ej. 2 × ₡11.000) y regalo por cantidad (4 en el mes = tatuaje, solo informativo) | Panel y cálculo en #44; la tienda en #45. Rebaja: precio nuevo o 1 a 90 %, uno solo; N×M: N de 2 a 10 y M menor que N; combo: N de 2 a 10 por un precio; regalo: de 1 a 20 prendas y qué se regala (el mes lo dan las fechas de la promo) |
| RP-02 | **Alcance**: productos elegidos, uno o varios catálogos, o toda la tienda; fechas desde / hasta opcionales; interruptor | Una promo vencida se apaga sola. Panel y cálculo en #44; la tienda en #45: vale si está activa y hoy (día de Costa Rica) está entre desde y hasta; al vencer deja de valer sin tocar la base ni tareas programadas, y las promos no se borran, se apagan (D-049) |
| RP-03 | **En la tienda**: rebaja = precio anterior tachado + precio nuevo; 3×2 y combo = etiqueta en la tarjeta y en el producto; la bolsa calcula el descuento y lo muestra como línea ("Promo 3×2 −₡3.500"); el mensaje de WhatsApp lo incluye | El total de la bolsa y el del mensaje coinciden siempre. Hecho (#45): rebaja con "−20 %" sobre la foto y el precio de lista tachado; N×M y combo con su etiqueta en la tarjeta, la prenda y la línea de la bolsa; la bolsa, el botón y el mensaje salen de la misma cuenta (`calcular`); el regalo es un aviso en la bolsa. Una E2E lo comprueba |
| RP-04 | **No se acumulan**: si a una prenda le aplican varias, se usa la que más le ahorra a la clienta | Probado con tests. Panel y cálculo en #44 (`lib/promos.ts`); la tienda en #45. Cada unidad se usa en una sola promo: se aplica lo que más ahorra (una unidad en rebaja, un grupo en N×M y combo) y se repite con las libres (D-049) |
| RP-05 | La venta registrada guarda el precio de lista, el precio pagado y la promo usada | El resumen muestra cuánto se vendió con cada promo. Hecho (#42): cada fila de venta guarda su promo; la lista de promos dice "Vendido con la promo: ₡…" |

## No funcionales (RNF)

| ID | Requisito |
|---|---|
| RNF-01 | Celular primero: diseñado y probado a 375 px; funciona de 320 px a escritorio |
| RNF-02 | Lighthouse móvil ≥ 90 en rendimiento, accesibilidad, buenas prácticas y SEO en inicio, catálogo y producto | Medido (#26, 2026-12-14) con PageSpeed Insights en ortiiz.com: 100 en las cuatro en Inicio, `/mujer/otono-invierno` y `/p/MV-001`, LCP 0,9 s en 4G lento. Sin fotos todavía: medir otra vez cuando estén (#33) |
| RNF-03 | Accesibilidad WCAG 2.2 AA: contraste, foco visible, áreas táctiles ≥ 44 px, textos alternativos | Revisado (#26) en las 10 páginas de la tienda a 375 px: contraste AA en claro y oscuro, área tocable real ≥ 44 px (medida con `elementFromPoint`), foco visible y no tapado por las barras fijas, sin imágenes sin `alt`, movimiento reducido también en la galería. Falta lector de pantalla real (VoiceOver/TalkBack, #33) |
| RNF-04 | Corre en un droplet de 1 vCPU / 1 GB RAM con al menos 50 % de RAM libre en uso normal | Medido al publicar (#30): 56 % libre |
| RNF-05 | Respaldo diario de la base de datos a R2, con 30 días de retención y restauración probada | Hecho (#31): primer respaldo real comprobado en R2; restauración probada en local |
| RNF-06 | Ningún secreto en el repositorio (repo público) |
| RNF-07 | Mismo entorno de desarrollo para todo el equipo vía Docker |
| RNF-08 | Solo español (es-CR), precios en colones con formato `₡3.500` |
| RNF-09 | Tienda y panel no indexan el panel (`robots.txt` + `noindex`) | Hecho (#25): `robots.txt` no nombra el panel y deja fuera `/bolsa`; el panel manda `x-robots-tag: noindex`; `sitemap.xml` solo trae la tienda |
| RNF-10 | Modo claro y oscuro (D-013): sigue `prefers-color-scheme` del celular, con interruptor manual guardado en el navegador; sin parpadeo al cargar; contraste AA en ambos modos |
