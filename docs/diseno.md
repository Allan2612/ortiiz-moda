# Diseño

## Dirección elegida: A · Boutique editorial

Elegida el 2026-12-14 (D-012). Se inspira en los catálogos actuales sin copiarlos: tiene el tono de una revista de moda, es clara, con mucho aire, títulos en serif y las fotos como protagonistas.

| | Mujer | Hombre |
|---|---|---|
| Fondo (claro) | Crema | Negro carbón |
| Fondo (oscuro) | Espresso | Negro carbón (igual) |
| Acento | Café (claro) / caramelo (oscuro) | Dorado |
| Títulos | Cormorant Garamond | Cormorant Garamond |
| Sensación | Boutique cálida | Urbano, nocturno |

**Desde #145 (D-070) toda la tienda usa la base neutra** (crema en claro y carbón cálido en oscuro): Mujer, Hombre, catálogos, prenda, Todo y bolsa se ven igual y solo cambian con el modo que elija la persona. La tabla de arriba queda como historia de la dirección A; los tokens de Mujer y Hombre siguen en `app.css` solo para la página de componentes. El logo de neón es el punto de color más fuerte y la interfaz no compite con él: el neón solo se usa en detalles mínimos.

### Patrones de la dirección A

- **Inicio** (#243, D-096): una landing que reparte. Portada con foto y "Nueva colección" encima, con "Ver todo"; Mujer y Hombre con su foto; y, solo si hay fotos visibles, una entrada baja a Tatuajes. La ropa ocupa casi todo; los tatuajes van siempre en oscuro.
- **Catálogo**: migas arriba; título en serif; pestañas con los otros catálogos del mismo lado; cuadrícula de 2 columnas con fotos en 4:5; barra flotante de la bolsa ("2 prendas · ₡7.000 · Ver bolsa").
- **Producto**: foto a lo ancho con puntos, referencia, nombre en serif y el precio debajo; tela y color en una línea; tallas como botones cuadrados; botón fijo "Agregar a la bolsa".
- Esquinas casi rectas (radio 2 px); las únicas piezas redondeadas son la barra flotante, los contadores y los círculos sobre fotos.

## Modo claro y oscuro (D-013)

- **Claro** es el diseño tal como fue aprobado.
- **Oscuro**: el inicio pasa a carbón cálido y Mujer a espresso con acento caramelo. Hombre no cambia, porque ya es oscuro.
- Comportamiento: sigue la configuración del celular (`prefers-color-scheme`) y el ícono de luna/sol lo cambia a mano (en Inicio y, desde #145, en la barra de todas las páginas, junto al logo que lleva a Inicio); la elección se guarda en el navegador. Se aplica antes de pintar para que no parpadee (RNF-10).
- En código: variables CSS con los nombres de los tokens; `:root` tiene los valores claros y `[data-tema="oscuro"]` los oscuros. Las pantallas usan `.lado-base` (D-070); `.lado-mujer` y `.lado-hombre` quedan solo en la página de componentes y en `design/maquetas.html`.
- Bordes de campos de formulario: `muted`, no `line`, para llegar a 3:1 contra el fondo.

## Paleta

Tres capas de variables CSS (en `design/maquetas.html` y, después, en el código):

1. **Primitivos**: la paleta cruda. Nadie la usa directo en pantallas.
2. **Tema claro** y 3. **Tema oscuro**: tokens con **el mismo nombre** en los dos, que apuntan a primitivos. El oscuro se activa con `[data-tema="oscuro"]` en `<html>`.

### Primitivos

| Familia | Tonos |
|---|---|
| blanco | `#FFFFFF` |
| crema | 50 `#FBF7F2` · 100 `#F7F3EE` · 200 `#F4ECE3` · 300 `#EFE3D6` · 400 `#E6DDD3` · 500 `#E3D5C6` |
| taupe | 300 `#B5A08F` · 500 `#7D6656` · 600 `#6E645C` |
| cafe | 200 `#E0B48F` · 300 `#C8936E` · 500 `#8A5A3B` · 800 `#3B2A20` |
| espresso | 700 `#43342B` · 800 `#33251D` · 850 `#241B17` · 900 `#1E1612` · 950 `#1A1310` |
| carbon | 100 `#F3EEE4` · 300 `#A39D92` · 650 `#2E2A28` · 700 `#2C2B2A` · 800 `#262122` · 850 `#1C1714` · 875 `#1C191A` · 900 `#1A1A1C` · 925 `#121011` · 950 `#0E0E0F` · 975 `#141414` |
| dorado | 200 `#E6CB8A` · 400 `#D4AF5A` · 900 `#2A2416` |
| neon | rosa `#FF3EA5` · cian `#3FE0FF` |
| rojo | 200 `#F2B8B5` · 600 `#B3261E` |
| verde | 300 `#7FD1A0` · 700 `#2E7D4F` |

### Tokens

Cada lado (`base`, `mujer`, `hombre`) tiene el mismo juego de tokens:

| Token | Uso |
|---|---|
| `bg` | Fondo de pantalla |
| `surface` | Tarjetas, barras, hojas |
| `ink` | Texto principal |
| `muted` | Texto secundario |
| `line` | Bordes y divisores |
| `accent` | Botones, pestaña activa, contador |
| `on-accent` | Texto o ícono sobre `accent` |
| `accent-soft` | Fondos suaves (chips, avisos) |
| `focus` | Anillo de foco (teclado); solo `mujer` y `hombre`, `base` usa `ink` |

| Token | Claro | Oscuro |
|---|---|---|
| `base/bg` | crema/100 `#F7F3EE` | carbon/925 `#121011` |
| `base/surface` | blanco `#FFFFFF` | carbon/875 `#1C191A` |
| `base/ink` | carbon/850 `#1C1714` | carbon/100 `#F3EEE4` |
| `base/muted` | taupe/600 `#6E645C` | carbon/300 `#A39D92` |
| `base/line` | crema/400 `#E6DDD3` | carbon/650 `#2E2A28` |
| `base/accent` | carbon/850 `#1C1714` | carbon/100 `#F3EEE4` |
| `base/on-accent` | blanco `#FFFFFF` | carbon/925 `#121011` |
| `base/accent-soft` | crema/300 `#EFE3D6` | carbon/800 `#262122` |
| `mujer/bg` | crema/200 `#F4ECE3` | espresso/950 `#1A1310` |
| `mujer/surface` | crema/50 `#FBF7F2` | espresso/850 `#241B17` |
| `mujer/ink` | cafe/800 `#3B2A20` | crema/200 `#F4ECE3` |
| `mujer/muted` | taupe/500 `#7D6656` | taupe/300 `#B5A08F` |
| `mujer/line` | crema/500 `#E3D5C6` | espresso/700 `#43342B` |
| `mujer/accent` | cafe/500 `#8A5A3B` | cafe/300 `#C8936E` |
| `mujer/on-accent` | blanco `#FFFFFF` | espresso/900 `#1E1612` |
| `mujer/accent-soft` | crema/300 `#EFE3D6` | espresso/800 `#33251D` |
| `mujer/focus` | cafe/500 `#8A5A3B` | cafe/200 `#E0B48F` |
| `mujer/deep` | espresso/900 `#1E1612` | espresso/900 `#1E1612` |
| `hombre/bg` | carbon/950 `#0E0E0F` | igual |
| `hombre/surface` | carbon/900 `#1A1A1C` | igual |
| `hombre/ink` | carbon/100 `#F3EEE4` | igual |
| `hombre/muted` | carbon/300 `#A39D92` | igual |
| `hombre/line` | carbon/700 `#2C2B2A` | igual |
| `hombre/accent` | dorado/400 `#D4AF5A` | igual |
| `hombre/on-accent` | carbon/975 `#141414` | igual |
| `hombre/accent-soft` | dorado/900 `#2A2416` | igual |
| `hombre/focus` | dorado/200 `#E6CB8A` | igual |
| `estado/agotado` | rojo/600 `#B3261E` | rojo/200 `#F2B8B5` |
| `estado/ok` | verde/700 `#2E7D4F` | verde/300 `#7FD1A0` |
| `estado/pendiente` | amarillo/700 `#7A5600` (5,6:1 sobre crema) | amarillo/300 `#F2C94C` |
| `estado/pendiente-fondo` | amarillo/300 `#F2C94C` (etiqueta "Solicitada" con texto `ink`) | amarillo/300 al 40 % |
| `foto/texto` | blanco | blanco (texto encima de fotos, no cambia) |
| `neon/rosa`, `neon/cian` | detalles del logo, uso mínimo. El rosa va en el contador de la bolsa, su onda y el ✓ del aviso (D-082) | igual |
| `on-neon` | carbon/950 `#0E0E0F` (texto sobre el rosa, 5,9:1) | igual |

### Contraste (WCAG 2.2)

Se midieron 20 pares de texto en los dos modos (`ink`, `muted`, `accent` y `on-accent` sobre `bg`/`surface`/`accent` de cada lado, más `estado/agotado`). **Todos pasan AA (≥ 4.5:1).**

- El par más justo es `mujer/muted` sobre `mujer/bg` en claro: **4.6:1**. No se debe aclarar más ese texto.
- `mujer/accent` sobre `mujer/bg` en claro da 4.98:1. Sirve para texto (enlaces como "Guía de tallas").
- En oscuro, todos los pares dan 6.3:1 o más.

## Tipografía

**Cormorant Garamond** (títulos) + **DM Sans** (interfaz), las dos de Google Fonts. Estilos de texto (clases `.t1`, `.t2`, `.t3`… en las maquetas):

| Estilo | Fuente | Tamaño / interlineado |
|---|---|---|
| A/Display | Cormorant Garamond SemiBold (sin cursiva desde D-082) | 44 / 46 |
| A/Título 1 | Cormorant Garamond SemiBold | 36 / 40 |
| A/Título 2 | Cormorant Garamond SemiBold | 30 / 32 |
| A/Título 3 | DM Sans SemiBold | 16 / 22 |
| A/Cuerpo | DM Sans Regular | 15 / 22 |
| A/Cuerpo fuerte | DM Sans SemiBold | 15 / 22 |
| A/Pequeño | DM Sans Regular | 13 / 18 |
| A/Precio | DM Sans Bold | 20 / 24 |
| A/Etiqueta | DM Sans Medium, mayúsculas, +18 % (solo en el panel; la tienda no la usa, D-082) | 11 / 14 |

En la app las fuentes están autoalojadas en `static/fonts` (D-030): DM Sans variable (400-700), Cormorant Garamond 600 e itálica 500 (la itálica ya solo la usa el panel), solo el subconjunto latino (141 KB → 110 KB). DM Sans y Cormorant 600 se precargan. Las dos tienen licencia SIL Open Font License 1.1, que va dentro de cada archivo.

**`₡`**: DM Sans no trae ese signo (verificado en #13 midiendo su ancho), así que sale de la fuente del sistema. Se ve bien y del mismo tamaño; no hace falta cargar otro archivo.

## Reglas de interfaz

1. **Pantalla de referencia: 375 × 812.** Luego 320 (mínimo) y escritorio.
2. **Siempre se sabe dónde está**: barra superior con atrás, migas (`Mujer › Otoño / Invierno`) y bolsa con contador.
3. **Zona del pulgar**: las acciones principales (Agregar a la bolsa, Pedir por WhatsApp, Guardar en el panel) van abajo, fijas y de ancho completo.
4. **Áreas táctiles ≥ 44 px**, contraste AA, foco visible con el token `focus`.
5. **Fotos protagonistas**: formato 4:5 en tarjetas, galería a lo ancho con swipe en celular; en computadora, la foto grande y las demás en miniatura a la vista (D-080).
6. **Un precio se ve siempre igual**: `₡3.500`. La promo va como etiqueta aparte con borde (`2 × ₡11.000`).
7. **Movimiento discreto**: transiciones cortas entre niveles; respetar `prefers-reduced-motion`. Con mouse todo lo que se toca responde: botones que suben 1 px y se hunden al tocar, fotos de portada que se acercan (1,03), flechas que se corren 3 px, subrayado que se dibuja en el menú; la cabecera de cada página entra una vez al cargar. Nada aparece al bajar la página (D-077). Al tocar una portada o una prenda su foto vuela hasta la cabecera de la página siguiente, y la marca de los selectores (Mujer/Hombre, Todos, chips, pestañas) se desliza a la nueva (D-078). Al agregar a la bolsa, el ícono echa una onda y baja de él una burbuja con la miniatura y "✓ Agregada" que se va sola; el ícono abre la bolsa como panel lateral (D-079).
8. **Panel**: el mismo lenguaje visual pero con la base neutra; formularios de una columna, switches grandes y fotos que se ordenan arrastrando.
9. **Lo que se elige va a la vista**: en el producto, galería de 392 px de alto para que la talla y "Agregar a la bolsa" se vean sin deslizar.
10. **Letra mínima 11 px** (salvo el logo y el contador de la bolsa). Precios, cantidades y tablas con números de ancho fijo (`tabular-nums`).
11. **Texto apagado (`muted`) nunca sobre `soft`**: ahí va `ink`. Los avisos de promo van en `ink` con el monto en negrita, no solo en verde.

### Accesibilidad al pasar a código

- Acciones con `<button>`, navegación con `<a href>`; los chips, pestañas y segmentos también (las maquetas usan `<a>` sin destino solo por ser dibujo).
- Botón de solo ícono con `aria-label` (Volver, Bolsa, Cerrar, Quitar uno, Agregar uno…). El ícono lleva `aria-hidden`.
- Cada campo con su `<label>`; teléfono con `type="tel"`, precio con `inputmode="numeric"`; los errores al lado del campo.
- El switch de "Visible" es la fila completa (label + control), no solo la pastilla.
- Los enlaces de texto ("Ver todo", "Cambiar") crecen su área táctil a 44 px sin mover el diseño.
- `color-scheme` claro u oscuro según el tema, y `<meta name="theme-color">` con el fondo del lado.
- Filtros, talla elegida y pestañas del panel quedan en la URL, para compartir y para el botón atrás.
- Eliminar pide confirmación y ofrece la opción segura (Ocultar), como en A8.

## Pantallas

### Tienda

| Pantalla | Contenido clave | Req. |
|---|---|---|
| Inicio | Marca, tema y la **portada** (foto con degradado `scrim`, "Nueva colección", "Ropa de Mujer y Hombre. Pedidos por WhatsApp." y el botón "Ver todo · 153 prendas"). En el celular la foto va a todo lo ancho y debajo Mujer y Hombre lado a lado y Tatuajes en una fila de 64 px; desde 768 px, la portada a la izquierda (1,6 partes) y las entradas apiladas a la derecha (1 parte), todo a la misma altura. La portada se achica con la altura visible para que todo quepa sin bajar. Sigue "Lo nuevo" (las 8 más nuevas con foto: fila en celular, 4 por fila desde 768 px; sin ninguna, no sale), carrusel de portadas, **franja del estudio** (oscura a todo lo ancho en los dos modos, con los tokens `hombre/*`; hasta 4 fotos pegadas con 2 px entre ellas y la flecha en `neon/rosa`; sin fotos visibles no sale), promo y pie | RT-01, RT-09, RT-17 |
| Catálogos (lado) | Selector Mujer / Hombre, cuadrícula de portadas 4:5 (todas iguales, #151), "Ver todo Mujer" | RT-02 |
| Catálogo | Portada a pantalla completa con nombre, cantidad y tallas; descripción; pestañas fijas (al cambiar de pestaña la fila no se mueve: si iba pegada arriba, la lista nueva empieza debajo; solo la raya se desliza y la lista cambia sin fundido, #189); ordenar; cuadrícula 2 col; "Sigue explorando" al final; bolsa flotante. Al deslizar queda una barra compacta | RT-03, RT-06 |
| Todo | Filtros fijos: lado, catálogo (chips con miniatura), ordenar y filtrar; tarjetas con foto, nombre y precio, sin la referencia (D-082); "Ver más" de a 8 | RT-04, RT-13 |
| Ordenar y filtrar | Hoja inferior: orden, talla, "solo disponibles" (si hay inventario), "Ver N prendas" | RT-13 |
| Producto | Galería con puntos (sin contador, #184), ref, nombre y el precio debajo a 20 px, promo, tela/color, tallas, "Cómo pedir" en tres pasos (bolsa → WhatsApp → SINPE Móvil; no sale si está apartada o agotada), "También está en" con esquinas de 2 px, "Completa el look", botón fijo con la talla. Si falta elegir, un solo aviso dice todo lo que falta ("Elige un color y una talla", #155) y centra el primero en la pantalla para que la barra de abajo no lo tape. En celulares bajitos (700 px de alto o menos) la foto se acorta y los puntos van encima, para que el nombre y el precio se vean al entrar | RT-05, RT-10 |
| Bolsa | Lista: foto de 80 × 100 y, al lado, nombre (15 px), talla, color y referencia, y los días si es por encargo (13 px, en `muted`); abajo, al ras de la foto, la cantidad (32 px de alto, se toca en 44) y lo que se paga por la línea (15 px) con la promo en `estado-ok` y, si es una rebaja, el precio de lista tachado (12 px); quitar con segundo toque (la × pasa a "¿Quitar?" en `estado-agotado`, sin fondo ni ventana, y vuelve sola a los 3 s o al salir del botón; #184), aviso de promo, subtotal, vista previa del mensaje, botón fijo "Pedir por WhatsApp" | RT-07, RT-08 |

### Portadas de catálogo (D-014)

- Una **foto de ambiente** que cuente el catálogo (playa → Verano, hojas y café → Otoño, luces → Fiesta), no una prenda sola.
- Vertical, **4:5** en todos lados (D-072): se encuadra con el editor de las prendas y se hornea a 1200 × 1500. En el celular la cabecera del catálogo es la foto a lo ancho con el título encima; desde 768 px, una franja `soft` de 240 px con la foto vertical a la izquierda (192 px) y el título pegado a ella, para que la primera fila de prendas se vea sin bajar (#159). No hay recortes horizontales: estiraban la foto y se veía borrosa.
- **Portada de Inicio**: foto propia **4:5** (1200 × 1500), elegida en Ajustes (D-097); sin ella, fondo oscuro con el título.
- **Mujer y Hombre en Inicio**: foto propia de cada lado, **2:1** (1600 × 800), elegida en Ajustes; sin ella, la portada del primer catálogo del lado.
- El nombre lo pone la tienda sobre un degradado oscuro (`--scrim`) en el tercio de abajo, con texto `foto/texto`. Sin texto ni logos en la foto.
- **Sin portada**: collage con las 3 primeras prendas del catálogo. **Sin fotos**: portada tipográfica (fondo `accent-soft`, nombre en serif).
- Fuentes posibles: fotos propias, bancos gratuitos con uso comercial o IA. Los ejemplos de Otoño / Invierno, Fiesta y Camisas en las maquetas están generados con IA.

### Estados (RT-14)

| Estado | Qué se ve |
|---|---|
| Cargando | Esqueletos con la forma de la pantalla (Inicio, Catálogo, Producto); brillo suave, quieto con `prefers-reduced-motion` |
| Foto falta o no carga | Fondo `accent-soft` con monograma "O" en serif y "Foto pendiente" |
| Agotado (inventario activo) | Etiqueta "Agotado" sobre la foto atenuada; tallas tachadas con borde punteado; si se agota todo, botón "Agotado" + "Preguntar si vuelve" por WhatsApp |
| Catálogo oculto o vacío (enlace viejo) | Mensaje + botón a los catálogos del lado |
| Prenda no disponible | Mensaje + prendas parecidas del mismo catálogo |
| Bolsa vacía | Mensaje + "Ver catálogos" |
| Sin conexión | "Sin conexión" + "Intentar de nuevo"; carga sola al volver el internet y la bolsa no se pierde (#155) |
| Error | "Algo falló" + "Ver los catálogos" |
| Toast (panel) | `Toast` (D-110): tarjeta teñida del color del estado (`estado-ok` o `estado-agotado` al 14 % sobre `surface`, borde al 50 %), esquinas de 2 px y sombra doble, flotando abajo (sobre la barra de secciones o la de la acción en el celular; abajo a la derecha, 400 px, desde 1024 px). Ícono de 34 px relleno del color del estado (✓ o !) que entra con un pequeño rebote, texto en negrita y × de 44 px que gira al pasar el mouse. Lo bueno se va solo a los 6 s, con una barra de 3 px abajo que se acorta (espera con el mouse o el foco encima); un error se queda hasta cerrarlo. Sin raya al costado. Los errores de un campo siguen junto al campo |
| Agregado a la bolsa | Aviso de 3 s: burbuja con la foto que sale de la bolsa y, sobre el botón, "Agregada a la bolsa" con "Ver bolsa" (espera si el mouse o el foco está ahí). Con movimiento reducido no hay burbuja y la foto va en ese renglón (#155) |

### Panel

| Pantalla | Contenido clave | Req. |
|---|---|---|
| Entrar | Marca, contraseña con ojo, error con intentos restantes | RA-01, RA-02 |
| Productos | Búsqueda, chips Todos / Mujer / Hombre / Ocultos con cantidades, lista con miniatura, ref, precio, catálogos, switch visible, botón flotante "+ Producto", barra inferior | RA-03, RI-03 |
| Producto (crear / editar) | Fotos arriba (principal, arrastrar, quitar, progreso de subida, reintentar), campos en una columna, lado, referencia automática, promo, tallas, catálogos como chips, visible, eliminar; guardar fijo abajo | RA-04, RA-06 |
| Catálogos | Selector de lado, "Todo" fijo y bloqueado, lista con portada, cantidad, switch y arrastre | RA-07 |
| Entrada | Centrada a lo ancho y a lo alto: logo, "Hola de nuevo", contraseña con "Mostrar", Entrar y "Ir a la tienda"; en una caja desde 640 px (#207) | RA-01 |
| Catálogo (crear / editar) | Portada 4:5 encuadrada con el editor de las prendas y vista previa de la tarjeta, nombre, lado, descripción, visible, prendas ordenables, "Agregar prendas" | RA-07, RA-08 |
| Ajustes | Contacto, promo vigente, inventario en 3 tarjetas (apagado recomendado), fotos de Inicio (portada 4:5, Mujer y Hombre 2:1), contraseña, cerrar sesión | RA-09, RI-01 |
| Estados | Vacíos con `EstadoVacio` (tabla de abajo), confirmar con `Confirmar` (D-098: aviso en círculo `estado-agotado`, título con la pregunta, qué se pierde, botón rojo con lo que pasa y Cancelar enfocado; hoja abajo en el celular, al centro desde 640 px con Cancelar a la izquierda; eliminar ofrece ocultar), foto que no subió, "Guardado" | RA-04, RA-06, RV-06 |
| Ventas (A10) | Inicio del panel. Semana / mes / año, 4 cifras con comparación, ventas por día (barras de una serie, tooltip, sin leyenda), lo más vendido, clientas cerca del regalo, pago, últimas ventas, botón "+ Venta" (en el celular, un círculo con "+" y el gráfico le deja libre su franja, D-075) | RV-06, RV-08 |
| Nueva venta (A11) | Búsqueda por número, prenda elegida con tallas y cantidad, precio automático, líneas con la promo aplicada, clienta, pago, fecha; guardar con total | RV-01 a RV-03 |
| Ficha del artículo (A12, A13) | Pestaña "Ventas y existencias": cifras, existencias por talla con −/+, "Llegó mercadería", historial; hoja de movimiento con motivo y resultado | RV-07, RI-07 |
| Promos (A14, A15) | Activas, programadas y terminadas con lo vendido; crear por pasos en la misma pantalla (tipo, números, alcance, fechas, nombre) con vista previa en tarjeta y bolsa (D-088) | RP-01 a RP-05 |
| Etiquetas (A16) | Prendas marcadas con cantidad por talla y vista previa de la hoja carta | RA-14 |
| Fotos y encuadre (A17, A18) | Cuadrícula con la principal marcada, "Subir varias", hoja de opciones; editor oscuro 4:5 con arrastre, zoom, girar, centrar, original | RIM-04 a RIM-06 |
| Referencia y estado (A19) | Lado y tipo en botones, referencia con el siguiente número, estado disponible / apartada / por encargo | RA-11, RA-13 |

#### Estados vacíos del panel (#114, D-060)

Un solo componente, `EstadoVacio` (A7): ícono de la sección en un círculo `soft` de 72 px, título `t2`, una línea `muted` y una acción opcional que no se estira a todo el ancho. La variante `compacto` (círculo de 48 px, título `t3`) va dentro de una sección o del marco de un gráfico.

| Caso | Qué se ve |
|---|---|
| Ventas sin ninguna venta (resumen e historial) | `EstadoVacio` con "Todavía no hay ventas" y "Anotar la primera venta"; el resumen no muestra el selector de periodo |
| Periodo sin ventas (hay en otros) | El gráfico conserva título y eje; adentro, `compacto` con "Sin ventas esta semana / en diciembre / en 2026", "La última fue el 3 de noviembre." y "Ver el mes", "Ver el año" o "Ver el historial". Lo más vendido, Por catálogo y Pago se ocultan juntos; Tallas por acabarse y Cerca del regalo siguen igual |
| Cifras sin ventas | Sin comparación si alguno de los dos tramos está vacío; Prendas dice "sin ventas" y Venta promedio "—" |
| Prenda sin ventas (Ventas y existencias) | Las tres tarjetas; "Última" dice "Todavía no se vende" |
| Productos sin ninguna prenda | `EstadoVacio` con "Agregar la primera prenda" |
| Promos sin ninguna | `EstadoVacio` con "Crear una promo" |
| Catálogos sin ninguno en un lado | `EstadoVacio` con "Crear un catálogo". Las filas ya no dicen "sin portada": la miniatura muestra el collage o la "O" |
| Catálogo sin prendas | `compacto` con "Todavía no tiene prendas", "En la tienda no se muestra vacío." y "Agregar prendas" (el botón de abajo no se repite) |
| Búsqueda sin resultados (Productos, Nueva venta, Agregar prendas, Historial) | Una línea: `No hay prendas con "x".` o `No hay ventas con "x".` y "Borrar la búsqueda" (en Agregar prendas no pierde lo marcado) |
| Existencias sin movimientos | La línea "Todavía no hay movimientos." dentro de su sección |

La barra inferior del panel pasa a 5 secciones: **Ventas · Productos · Catálogos · Promos · Ajustes**. En la tienda se suman las etiquetas de promo en tarjetas (rebaja tachada, 3×2, combo), los estados apartada / por encargo y la bolsa con descuentos por promo (RP-03, RT-15). La etiqueta física y la tabla de tipos están en la sección "Referencias y etiquetas" de las maquetas y en [etiquetado.md](etiquetado.md).

## Escritorio

Se diseña primero para el celular, pero la tienda y el panel también se usan en computadora. Las maquetas de escritorio (sección **Escritorio**, ventanas de 1280 px) mantienen colores, letras, tarjetas y lados; con más espacio cambia esto:

| Ancho | Tienda | Panel |
|---|---|---|
| < 768 px | Lo que se ve en los teléfonos | Barra inferior de 5 secciones |
| 768-1023 px | Prendas en 3 columnas, Mujer y Hombre lado a lado | Barra inferior; listas a dos columnas |
| ≥ 1024 px | Menú arriba (Mujer, Hombre, Todo, Catálogos) con buscador (en el celular va en la página, #212); contenido hasta 1200 px; prendas en 4 columnas (5 en "Lo nuevo"); filtros fijos a la izquierda del catálogo; producto en dos columnas (galería con miniaturas + datos que no se mueven); la bolsa se abre como panel a la derecha | Menú lateral de 232 px; resumen de ventas completo sin deslizar; productos en tabla con selección múltiple (etiquetas, catálogo, ocultar); editar producto con fotos y datos lado a lado, arrastrar fotos desde la computadora; "Guardar" arriba |

Hecho en la tienda (2026-12-14): contenido hasta 1200 px centrado con el fondo del lado a lo ancho (clase `.tienda` en `app.css`; la bolsa, hasta 720 px), prendas y catálogos en 3 columnas desde 768 px y 4 desde 1024 px, Mujer y Hombre lado a lado en Inicio, selector Mujer/Hombre de 420 px como máximo y producto en dos columnas desde 1024 px (galería fija a la izquierda). Pantallas grandes (#135, D-068): desde 1024 px el menú de arriba (Mujer, Hombre, Todo y el buscador por nombre o número, que lleva a `/todo?q=`) va en la barra de ubicación y en la cabeza de Inicio; en el celular el buscador está en Todo. El contenido llega a 1360 px desde 1440 y a 1680 desde 1800, con prendas y catálogos en 6 columnas desde 1800 (24 por página llena filas de 4 y de 6). La fila de catálogos de Inicio pone 6 a lo ancho. En la prenda, "Agregar a la bolsa" va bajo las tallas y la barra de abajo no se dibuja (clases `.solo-celular` y `.solo-compu`); los datos llegan a 600 px. La bolsa con prendas pasa a dos columnas desde 1024 px: prendas y promos a la izquierda, resumen y "Pedir por WhatsApp" a la derecha, a la vista al bajar. Quedan los filtros a la izquierda, la bolsa como panel que se abre sobre la página y la portada a media pantalla: con el contenido más ancho y la bolsa en dos columnas no hacen falta por ahora.

Hecho en el panel (2026-12-15, D-061, D-062 y D-063; #113 completo): desde 1024 px, menú lateral de 232 px con la marca arriba y la sección actual en `soft`, en todas las pantallas menos la entrada y la hoja de etiquetas. El contenido va a su derecha, alineado a la izquierda: listas y resumen hasta 1040 px; formularios, Catálogos y las prendas de un catálogo (se ordenan arrastrando) hasta 640 px. El botón de crear (`.fab`) pasa junto al título y las acciones de `BarraInferior` van al final del formulario. De 768 a 1023 px la barra sigue abajo y Productos, Promos e Historial van a dos columnas. A 375 px no cambia nada. Abajo del menú, "Ver la tienda" (pestaña nueva) y "Cerrar sesión"; en el celular siguen en las cabezas y en Ajustes. Sin barra ni botón flotante, desde 1024 px el layout quita el relleno de abajo de las páginas (D-062). EP1 y EP3 (D-062): el resumen de Ventas va en una cuadrícula de 12 columnas, solo con CSS (el orden del DOM no cambia): título, periodo y "+ Venta" en una fila; las 4 cifras en otra; el gráfico a todo el ancho y de 180 px; "Últimas ventas" (filas `FilaVenta`, no la tabla de la maqueta) a la izquierda y "Lo más vendido" a la derecha; regalo, catálogo, pago y tallas por acabarse llenan lo que quede, de 2 en 2 hasta 1279 px y de 4 en 4 desde 1280. Sin ventas en el periodo, el marco del gráfico sigue igual y las cajas ocupan el lugar de "Lo más vendido". Editar y crear producto llegan a 1040 px: fotos a la izquierda (cuadrícula de 3, se quedan a la vista al bajar) y datos a la derecha; la cabeza no se mueve y lleva el nombre de la prenda y "Guardar cambios" o "Crear producto" (el mismo formulario, con el mismo aviso de espera); la barra de abajo se oculta. Se pueden soltar varias fotos sobre la zona: siguen el camino de "Agregar fotos" y la zona dice "Arrastre fotos aquí o elija varias". EP2 (D-063): desde 1024 px Productos es una tabla con foto de 40 × 50, ref., nombre, catálogos, precio, existencias (solo con "Cantidades"; las − / + se abren encima, como el menú de la fila), estado ("Disponible" o la etiqueta de siempre) y visible; a 1024 px el nombre y los catálogos usan hasta dos renglones. En modo Etiquetas, la barra va arriba de la tabla en `surface` con borde `line`: "N seleccionadas", Cancelar, Imprimir etiquetas (la única en `accent`), el catálogo, Agregar a catálogo y Ocultar; en la maqueta la barra es `accent`, pero así el botón principal sigue siendo uno.

Panel en pantallas grandes (#200, D-086): desde 1440 px el contenido va centrado en el espacio a la derecha del menú. Solo CSS: el orden del DOM, el celular y 1280 px no cambian.

| Pantalla | Desde 1440 px | Desde 1800 px |
|---|---|---|
| Ventas | Gráfico de 260 px y listas a la izquierda; a la derecha, catálogo, pago y tallas por acabarse | |
| Historial | Un día por bloque, en 2 columnas | 3 columnas |
| Nueva venta | Buscar a la izquierda; la venta en su recuadro, a la vista al bajar (hasta 1200 px) | |
| Productos | La tabla con fotos de 52 × 65 y letra de 14 px | |
| Editar producto | Fotos y datos | Fotos, datos, y tallas, estado y catálogos en una tercera columna |
| Existencias | Existencias y movimientos lado a lado | |
| Catálogos | Tarjetas con la portada 4:5, el ⠿ sobre la foto y abajo el interruptor y el menú | |
| Editar catálogo | Portada, datos y "Guardar" a la izquierda (400 px); las prendas en tarjetas a la derecha | |
| Agregar prendas | Casillas en columnas de 320 px o más, "Agregar" a la vista al bajar | |
| Promos | Tarjetas de 400 px o más; al editar, la tarjeta de muestra mide 220 px | |
| Ajustes | Formulario a la izquierda; fotos de Inicio, espacio y cuenta a la derecha | Tres columnas |
| Tipos de prenda | 3 columnas (hasta 1200 px) | |
| Detalle de venta y contraseña | 720 px, centrados | |

Desde 2200 px todo el panel crece 25 %. La hoja de etiquetas, desde 1024 px, pone las cantidades a la izquierda y la hoja (hasta 720 px) a la derecha.

Reglas que no cambian: los mismos colores en toda la tienda (D-070), botones de 44 px como mínimo, foto 4:5 en tarjetas. Las acciones fijas abajo (zona del pulgar) son solo del celular; en computadora van junto al contenido. Desde 768 px un botón suelto mide lo que su texto (`.btn.corto`), alineado con lo que tiene arriba: a la izquierda en formularios, centrado bajo una cuadrícula, junto al título en la cabeza ("Pedir cita" en Tatuajes); "Agregar una prenda" de Nueva venta sigue al ancho de los campos porque hace de campo. Las portadas de catálogo en escritorio van a media pantalla junto al nombre, para no estirar fotos de poca resolución.

| Pantalla | Qué tiene | Req. |
|---|---|---|
| E1 Inicio | Menú arriba, portada con foto y, al lado, Mujer, Hombre y Tatuajes apilados (#243); catálogos en 4, "Lo nuevo" en 5, pie en 3 columnas | RT-01 |
| E2 Catálogo | Portada a media pantalla con el nombre, filtros a la izquierda, 4 columnas, "Sigue explorando" | RT-03, RT-13 |
| E3 Producto | Galería con miniaturas, datos y botones fijos, "Del mismo catálogo" | RT-05, RT-06 |
| E4 Bolsa | Panel lateral de 440 px sobre el catálogo, con promos, total y mensaje | RT-08, RP-03 |
| E5 Catálogos de Hombre | Destacado grande + los demás al lado, todas las prendas del lado | RT-02 |
| EP1 Ventas | Cifras, ventas por día, lo más vendido, últimas ventas, regalo, pago, por acabarse | RV-06, RV-08 |
| EP2 Productos | Tabla con foto, ref., catálogo, precio, existencias, estado, visible; barra de selección | RA-03, RA-14 |
| EP3 Editar producto | Fotos (arrastrar varias) y datos lado a lado, referencia, estado, guardar arriba | RA-04, RIM-04 |

## En código (#13)

- `src/app.css`: fuentes, primitivos, tokens claro/oscuro, juego por lado (`.lado-base`, `.lado-mujer`, `.lado-hombre`), tipografía (`.display`, `.t1`… `.price`), botones (`.btn`, `.btn.sec`, `.btn.peq`, `.btn.corto`), campos (`.campo`, `.entrada`, `.error`) y `.promo`.
- El tema se pone en `src/app.html` antes de pintar; `CambiarTema.svelte` es la luna/sol.
- Componentes en `src/lib/components/`: `BarraSuperior` (atrás, migas y bolsa), `BarraInferior` (acción fija abajo, respeta la zona segura del iPhone; con `panel`, desde 1024 px va al final del formulario), `TarjetaProducto` (foto 4:5, monograma si falta o no carga, agotado), `SelectorTalla` (radios reales, las agotadas tachadas y punteadas), `CambiarTema` e `Icono`.
- Campos de texto: siempre con un ejemplo en `placeholder`, en `muted` para que no parezca algo ya escrito: "Ej.: …", o solo el número si el campo ya lleva ₡ o % (#210, D-088). No reemplaza la etiqueta.
- Formulario por pasos (promo nueva, D-088): cada paso es un `grupo` con su número en un círculo, ✓ al terminarlo; los que faltan se ven solo con su título en `muted`. Se avanza con el botón fijo de abajo.
- Botón desactivado: fondo transparente con borde punteado y texto `muted`, como las tallas agotadas. No va `muted` sobre `soft` (regla 11).
- `/componentes` muestra todo en los tres lados, solo con `npm run dev` (en producción da 404).

## Maquetas HTML

`design/maquetas.html` tiene todas las pantallas anteriores en teléfonos de 375 × 812 que se pueden deslizar, con interruptor claro / oscuro. Abrirlas con un servidor local (las fuentes vienen de Google Fonts):

```
python -m http.server 5180 --directory design
```

y entrar a `http://localhost:5180/maquetas.html` (agregar `?tema=oscuro` para forzar el tema). Las imágenes están en `design/img/`.

Además de las pantallas, `maquetas.html` tiene:

- **Sistema** (`#sistema`): primitivos, tokens por lado, contraste calculado en vivo y tipografía. Se genera desde las variables CSS de la página, así que siempre coincide con lo que se dibuja.
- **Portadas**, **Estados**, **Referencias** y **Ventas y promos**.

Las fotos de `design/img/` son recortes en baja resolución de los PDF actuales, solo para maquetar. Se reemplazan con las originales (#1).

## Sin Figma (D-023)

Todo el diseño vive en el repo: `design/maquetas.html`, `design/img/` y `design/direcciones/`. Al principio se usó Figma (archivo con sistema, 3 direcciones y 4 pantallas en claro y oscuro), pero el plan gratuito cortó a mitad de trabajo. Lo que había se pasó a local: la paleta, los tokens y la tipografía a la sección Sistema, las imágenes a `design/img/` y las capturas de las direcciones a `design/direcciones/`. El archivo de Figma queda solo como recuerdo y ya no se actualiza.

### Direcciones evaluadas (issue #4)

Capturas en `design/direcciones/` y en la sección Sistema de las maquetas.

| | A · Boutique editorial ✓ | B · Guiada tipo app | C · Lookbook nocturno |
|---|---|---|---|
| Idea | Revista de moda, claro, fotos protagonistas | Indicador de pasos, barra inferior | Oscuro, neón, una prenda por fila |
| Fuentes | Cormorant Garamond + DM Sans | Fraunces + Figtree | Bodoni Moda + Jost |

## Logo (D-055, D-056)

Un solo logo, el que eligió la dueña: círculo de neón con la chica y "Ortiiz - Ink - Tatto · Moda Studio". El original sin fondo está en `design/logo-sin-fondo.png` (1000 px); todo lo demás sale de ahí.

| Dónde | Archivo | Tamaño en pantalla |
|---|---|---|
| Encabezado del Inicio, junto a "Ortiiz / Moda Studio" | `static/logo-128.webp` y `logo-256.webp` (srcset) | 48 px |
| Pie de la tienda | igual | 88 px |
| Entrar al panel | igual | 72 px |
| Pestaña del navegador | `static/favicon.png` (transparente) | 64 px |
| Ícono del panel instalable y del iPhone | `static/icono-180/192/512.png`, fondo `--p-carbon-850`, logo al 80 % (zona segura) | — |
| Vista previa al compartir sin foto | `static/og.png` (1200 × 630), logo a la izquierda y el nombre en serif | — |
| Reverso de las etiquetas | `static/logo.webp` | 3,4 cm |

El nombre "Ortiiz" sigue escrito en serif al lado: el texto del logo no se lee a 48 px. El monograma "O" se queda para las fotos que faltan. Las barras de los catálogos no llevan logo: ahí manda la foto.

## Recursos de la marca (pendientes)

- Fotos originales de productos, sin recortes ni texto encima.
