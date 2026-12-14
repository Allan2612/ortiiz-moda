# Diseño

## Dirección

Inspirado en los catálogos actuales, **no una copia**. Se toma el tono de cada lado y se lleva a una interfaz moderna, limpia y cómoda con el pulgar.

| | Mujer | Hombre |
|---|---|---|
| Fondo | Crema / hueso | Negro carbón |
| Acento | Café / caramelo | Dorado |
| Títulos | Serif elegante | Serif o display con dorado |
| Sensación | Boutique cálida | Urbano, nocturno, neón suave (guiño al logo) |

El inicio y la bolsa usan una base neutra que convive con los dos lados. El logo de neón del estudio es el punto de color más fuerte; la interfaz no compite con él.

Las paletas exactas, las fuentes (Google Fonts, máximo 2 familias) y los componentes se definen en Figma y se pasan a variables CSS en `src/app.css`. Este documento se actualiza con los valores finales cuando el diseño se apruebe.

## Reglas de interfaz

1. **Pantalla de referencia: 375 × 812.** Luego 320 (mínimo) y escritorio.
2. **Siempre se sabe dónde está**: barra superior fija con migas (`Inicio › Mujer › Invierno › Blusa`), botón atrás y bolsa con contador.
3. **Zona del pulgar**: acciones principales (Agregar a la bolsa, Pedir por WhatsApp, Guardar en el panel) abajo, fijas, de ancho completo.
4. **Áreas táctiles ≥ 44 px**, contraste AA, foco visible.
5. **Fotos protagonistas**: formato 4:5 en tarjetas, galería a pantalla completa con swipe.
6. **Un precio se ve siempre igual**: `₡3.500`. Promo como etiqueta aparte (`2 × ₡11.000`).
7. **Movimiento discreto**: transiciones cortas entre niveles para reforzar la sensación de avanzar/retroceder; respetar `prefers-reduced-motion`.
8. **Panel**: mismo lenguaje visual pero neutro; formularios de una columna, switches grandes, fotos con arrastrar para ordenar.

## Pantallas

### Tienda

| Pantalla | Contenido clave | Req. |
|---|---|---|
| Inicio | Logo, Mujer / Hombre (grandes, con foto), "Ver todo", promo vigente | RT-01, RT-09 |
| Lado | Encabezado del lado, tarjetas de catálogos con portada | RT-02 |
| Catálogo | Migas, título, cuadrícula 2 col, tarjeta: foto, nombre, precio, promo | RT-03, RT-06 |
| Todo | Igual a catálogo + chips Mujer / Hombre / Todos | RT-04 |
| Producto | Galería, ref, nombre, precio, promo, tallas como botones, colores, tela, botón fijo "Agregar a la bolsa" | RT-05, RT-10 |
| Bolsa | Lista, cantidades, subtotal, nota de promo y SINPE, botón fijo "Pedir por WhatsApp" | RT-07, RT-08 |

### Panel

| Pantalla | Contenido clave | Req. |
|---|---|---|
| Login | Logo, contraseña, botón | RA-01 |
| Productos | Búsqueda, lista con miniatura, precio, switch visible, stock −/+ (si aplica), botón flotante "+" | RA-03, RI-03 |
| Producto (editar) | Fotos arriba (agregar, arrastrar, borrar), campos en una columna, catálogos como chips, guardar fijo abajo | RA-04 |
| Catálogos | Lista por lado, switch visible, arrastrar para ordenar | RA-07 |
| Catálogo (editar) | Portada, nombre, lado, descripción, productos ordenables | RA-07, RA-08 |
| Ajustes | Contacto, promo, modo de inventario, contraseña | RA-09 |

## Figma

- Archivo: *pendiente de crear* (enlace aquí cuando exista).
- Páginas: `1 · Sistema` (colores, tipografía, componentes), `2 · Tienda`, `3 · Panel`, `4 · Exploraciones`.
- Se presentan **2-3 direcciones visuales** del inicio, del catálogo y del producto para elegir, y luego se completa el resto con la elegida.
- **Límite conocido**: la cuenta de Figma está en plan Starter, que limita los archivos y las llamadas que Claude puede hacer a Figma por mes. Si el límite no alcanza, las maquetas se hacen en HTML dentro de `design/` (se ven en el navegador del celular tal cual) y en Figma solo se sube la versión final.

## Recursos de la marca (pendientes)

- Logo Mujer (neón, chica) y logo Hombre (neón, perezoso) en PNG transparente de alta resolución.
- Fotos originales de productos, sin recortes ni texto encima.
