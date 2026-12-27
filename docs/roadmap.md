# Roadmap y estado

Fuente de verdad del avance: los **issues y milestones de GitHub**. Este doc da el mapa y el estado actual; se actualiza al terminar cada tarea (ver CLAUDE.md).

## Estado actual

**Fecha:** 2026-12-26
**Fase:** 6 · Lanzamiento (en curso). Las fases 2 a 5 están completas y publicadas en https://ortiiz.com. La 3b está completa y publicada (PR #131). #129, #133, #134, #135, #136, la revisión #142, el tema fijo #145 y la UX #146 y las portadas verticales con fotos propias de Inicio #151 están publicados (2026-12-17, PR #157). La cabecera compacta del catálogo en computadora (#159) también, PR #161. También publicados (2026-12-17, PR #178): los arreglos del panel de Esteban (#153, #154), la cabecera con más movimiento (#164), la foto que vuela con los indicadores que se deslizan (#166), la bolsa como panel lateral con un aviso al agregar (#168), en computadora las fotos de la prenda a la vista (#174) y el Inicio con "Lo nuevo" y fotos de lado altas en computadora (#176). También publicado (2026-12-18, PR #182): la tienda sin lo que la hacía ver de plantilla, tarjetas sin referencia, "Ver todo" como botón y "Lo nuevo" solo con prendas con foto (#180, D-082); como en producción todavía ninguna prenda tiene foto, "Lo nuevo" no sale hasta que se suban. También publicado (2026-12-18, PR #188 y #191): la prenda con el precio debajo del nombre y "Cómo pedir", quitar de la bolsa con un segundo toque (#184, D-083), el aviso de mover en Editar catálogo (#186) y las pestañas de un catálogo que no se mueven al cambiar, con solo la raya deslizándose (#189, D-084). También publicado (2026-12-18, PR #209): los detalles de la tienda de la prueba en celular (#155), el panel en pantallas grandes (#200), la fila de la bolsa (#202), el catálogo corregido (#205) y la entrada al panel (#207). También publicado (2026-12-19, PR #214): promos por pasos y ejemplos en todos los campos (#210), y la búsqueda por palabras con listas sin cortar (#212). También publicado (2026-12-23): lo de la auditoría (#215): tallas inventadas rechazadas, aviso si falla el respaldo y paquetes al día. También publicado (2026-12-25): etiquetas con 16 por hoja y la talla en grande (#218). Fase 7 (milestone "7 · Mejoras del panel y tatuajes", #221-#230): lo que salió de usar el panel; el orden está en el milestone. Hecho: el buscador del panel ya no borra lo que se sigue escribiendo y muestra que busca (#221); los formularios del panel avisan al salir sin guardar, dicen qué falta y el teclado no tapa el campo (#222). Promo nueva en 3 pasos: a qué aplica antes de cuánto, con los precios reales y el nombre propuesto (#223); de paso se arregló que "o porcentaje" de la rebaja no se veía. Las fotos de una prenda se ordenan moviéndolas o arrastrándolas (#224). Productos tiene los filtros Visibles y, con inventario, Agotadas (#225). El resumen de Ventas tiene un bloque Inventario con enlaces a esos filtros (#226). La galería de tatuajes es solo de fotos (#227 decidido); dejar de guardar el original de las fotos (#230) está por decidir.
**Hecho:** diseño local con dirección A, modo claro y oscuro (D-012, D-013, D-023). Base: SvelteKit 3, Docker, SQLite con migraciones, referencias `MV-130`, entrada al panel, fotos a R2 y componentes (#8-#13). Panel: productos, catálogos, orden, Ajustes e inventario opcional (#14-#19), instalable en el celular (#20). Tienda: Inicio, Mujer y Hombre, catálogos, Todo, detalle, bolsa y pedido por WhatsApp (#21-#24), vista previa al compartir (#25), 100 en Lighthouse móvil (#26), pruebas E2E (#27) y arreglos de computadora (#79, #87). Despliegue: droplet, dominio, HTTPS, R2, respaldo diario y espacio de R2 (#28-#31, #64). Producción con las 160 prendas y los 11 catálogos (#32: 152 visibles, 8 ocultas sin precio) y el WhatsApp de la tienda en Ajustes. Fase 3b: tipos de prenda editables en Ajustes (#37) estados apartada y por encargo en el panel y la tienda (#38) imprimir etiquetas de 4 × 6 cm desde Productos (#40) y, en el formulario de producto, el tipo en cuadrícula (letra grande y nombre corto) con la referencia en grande (#92, A19). Promos en el panel (#44): crear, programar y apagar rebajas, N×M, combos y regalos por prendas, catálogos o toda la tienda, con vista previa; `lib/promos.ts` es el cálculo único de la bolsa y las ventas. Movimientos de inventario (#41): pestaña Existencias en cada prenda con − / +, llegó mercadería, ajuste y devolución, e historial; todo cambio de existencias deja su movimiento. Fotos (#39): al tocar una foto, hacer principal, encuadrar (editor 4:5), girar o quitar; el encuadre se hornea en el navegador y el original se conserva. Ventas (#42): sección Ventas en el panel con el historial por día, anotar una venta con promo y descuento (A11), anular con confirmación; el inventario cambia según el modo y la lista de promos dice cuánto se vendió con cada una. Guía de la dueña (#34): `docs/guia-admin.md` con capturas a 375 px (entrar, productos y estados, fotos y encuadre, existencias, referencias y etiquetas, catálogos, promos, Ajustes y qué hacer si algo falla), ahora también con Ventas: anotar, inventario por modo, historial, anular y el resumen. Resumen de ventas (#43): el panel abre en Ventas con semana, mes o año comparado con el mismo tramo anterior, ventas por día, lo más vendido, por lado, catálogo y pago, tallas por acabarse, clientas cerca del regalo y las últimas ventas; cada prenda tiene la pestaña Ventas y existencias. Promos en la tienda (#45): rebaja con el precio tachado, etiqueta de 3×2 y combo sobre la foto y en la prenda; la bolsa aplica las promos sola, avisa del regalo y el mensaje de WhatsApp lleva el mismo total. Logo de la dueña en las etiquetas (#105), la tienda, el panel, los íconos y la vista previa al compartir (#107). Guardia del panel (#102): con otra dirección, toda ruta del panel, también los endpoints y con cualquier método, responde el mismo 404 que una página que no existe (D-057). Listas largas de a 24 con "Ver más" y "Mostrando 24 de 52" (#112, D-058): Productos (busca y filtra sobre todas), las prendas de un catálogo (arrastrar ordena las que se ven; el menú mueve sobre todo el catálogo), Agregar prendas y Etiquetas (lo marcado no se pierde), los movimientos y el catálogo de la tienda. Espacio de fotos (#115): en Ajustes, barra de fotos, respaldos y libre contra los 10 GB con sus números; la medición guarda fotos y respaldos por separado y lee el formato viejo (D-059). Estados vacíos del panel (#114, D-060): un solo componente `EstadoVacio` en Ventas, Historial, Productos, Promos y Catálogos; un periodo sin ventas lo dice en el marco del gráfico con la última venta y un enlace al mes, al año o al historial, sin comparar contra tramos vacíos; las búsquedas sin resultados son una línea con "Borrar la búsqueda". Panel en computadora, primera mitad (#113, D-061): un solo `NavPanel` en el layout, barra abajo en el celular y menú lateral de 232 px desde 1024 px en todas las pantallas (menos la entrada y la hoja de etiquetas); listas y resumen hasta 1040 px, formularios y listas que se ordenan arrastrando hasta 640; el botón de crear junto al título y las acciones al final del formulario (prop `panel` de `BarraInferior`); Productos, Promos e Historial a dos columnas desde 768 px. A 375 px las capturas son iguales a las de antes. Segunda mitad de #113 (D-062): desde 1024 px el resumen de Ventas se ve sin deslizar (cifras en una fila, gráfico ancho, últimas ventas y lo más vendido lado a lado); editar y crear producto con fotos a la izquierda, datos a la derecha y "Guardar" en la cabeza fija; soltar fotos desde la computadora; "Ver la tienda" y "Cerrar sesión" abajo del menú lateral, y sin el relleno de abajo. Productos en tabla, EP2 de #113 (D-063): desde 1024 px la lista se ve como tabla (la misma lista, con subgrillas) y en modo Etiquetas la barra va arriba con "N seleccionadas", Imprimir etiquetas, Agregar a catálogo y Ocultar, que funcionan sin JavaScript; el servidor valida lo marcado. A 375 y 800 px las capturas de Productos y Etiquetas son iguales a las de antes; la guía tiene la sección "En la computadora". Pulido del panel (#123): desde 1024 px el ícono "Ver la tienda" de las cabezas de Productos, Catálogos y Promos se oculta y queda solo el del menú lateral; el editor de encuadre habla de usted, con una ayuda para pantalla táctil (pellizcar) y otra para mouse (la barra o + y −). Pruebas públicas (#136, D-065): A+ en SSL Labs, PageSpeed 99-100; Caddy agrega CORP y caché de un día para logos e íconos. CSP completa (#129): la arma SvelteKit con nonces, sin `unsafe-inline` en scripts. Punto de interés de la portada (#134, D-066): "Ajustar" en el catálogo elige qué parte de la foto se ve en la tarjeta, la cabeza y la vista previa. Fotos (#133, D-067): 1500 px con la misma calidad medida (~10 % más livianas), lo que queda suelto en R2 se borra en la revisión de cada hora (después de 72 h y con freno) y, si se configura, se purga la caché de Cloudflare al borrar. Portadas (#151, D-072): siempre verticales 4:5, encuadradas con el editor de las prendas y horneadas; cabecera del catálogo con la foto al lado del título en computadora; foto propia 2:1 para Mujer y Hombre en Inicio (Ajustes); tarjetas con srcset para que no se vean borrosas; etiqueta "Apartada" arreglada. Tema fijo (#145, D-070): la tienda usa los mismos colores en Mujer, Hombre y todas las páginas, y el logo y el botón de tema van arriba en todas. Movimiento (#146, D-071): agregar a la bolsa confirma con ✓ y el contador salta; la bolsa anima lo que se quita y marca cantidad y total; tarjetas, cambio de página y de tema con transiciones cortas; avisos del panel con ✓ o !. Pantallas grandes (#135, D-068): tienda hasta 1680 px con 6 columnas, menú arriba con buscador, acción de la prenda junto a las tallas y bolsa en dos columnas; formularios largos del panel en dos columnas desde 1440. README de portafolio (#36): qué es, capturas de la tienda tomadas de producción a 375 y 1280 px (`docs/capturas/`) y del panel (las de la guía), el problema, qué hace, siete decisiones con su D-xxx, stack, cómo correrlo en local y créditos. Arreglos de la prueba en celular (#153, parte de #33): el resumen y lo vendido por promo restan el descuento a mano repartido entre las líneas (D-073); Etiquetas imprime lo escrito sin "Actualizar" (D-074); el menú de la última prenda de un catálogo queda encima de "Guardar cambios" y en el celular "+ Venta" es un círculo que no tapa el gráfico (D-075). Detalles del panel de la misma prueba (#154): todo el panel habla de usted; Nueva venta dice "Elija la talla"; Existencias dice "antes sin contar" cuando la talla no tenía número; Editar catálogo anuncia dónde quedó la prenda al moverla y "Se agregaron" deja de verse al primer cambio; Entrar dice cuántos intentos quedan; una × propia con los tokens en los cinco buscadores del panel; el lector ya no lee "Por encargoPor encargo" en Productos; pestañas, "Quitar" de la portada, barra del zoom y barras de Ventas por día de 44 px para tocar (D-076); a 320 px los nombres de Productos y del catálogo en Agregar bajan de renglón. En Editar catálogo, el aviso del lugar al mover con el menú sale después de recargar la lista, no antes (#186): la prueba E2E del aviso fallaba 1 de cada 4 veces. La × propia de los buscadores del panel solo aparece con JavaScript (#170); sin él queda la del navegador.
**Sigue:** subir una portada real desde el panel para confirmar #151 en producción, y que la dueña encuadre las portadas y elija las fotos de Inicio. Para subir fotos, la CSP del panel ya incluye R2 y el CORS del bucket acepta el PUT desde ortiiz.com (revisado el 2026-12-23); falta una subida real (borrar ya se probó). Allan hizo la prueba en celular y #33 quedó cerrado; con la dueña falta instalar el panel en su celular e imprimir etiquetas en su impresora. Lanzamiento: compartir el link (#35). Cuando lleguen las fotos de las prendas (#1), repetir las capturas de la tienda del README.
**Bloqueos:** lo de la dueña: material de la marca, sobre todo las fotos originales (#1; el logo ya llegó y está en la tienda, el panel y las etiquetas, #105 y #107); en Ajustes, SINPE y redes, y precio para las 8 ocultas (#32); las tallas de 7 prendas por encargo que no se leen en el catálogo y confirmar si los apartados siguen vigentes (#205); aprobar el diseño (#7; #3, #5 y #6 se cerraron porque el sistema visual y las pantallas ya están hechos en la app).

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
| #129 | CSP completa | |
| #133 | Fotos más livianas y borrado completo | |
| #134 | Elegir qué parte de la portada se ve | |
| #135 | Pantallas grandes en la tienda y el panel | |
| #136 | Mejoras de SSL Labs, Observatory y PageSpeed | |
| #142 | Arreglos de la revisión | #129-#136 |
| #145 | Tema fijo, logo y botón de tema en toda la tienda | |
| #146 | UX: animaciones, íconos y respuesta a cada acción | |
| #151 | Portadas nítidas: catálogos solo verticales y foto propia para Mujer y Hombre | #134 |
| #159 | Cabecera del catálogo compacta en computadora | #151 |
| #164 | Cabecera con aire en computadora y más movimiento en la tienda | #146 |
| #166 | Foto que vuela, indicadores que se deslizan y más vida en prenda, bolsa y tarjetas | #164 |
| #168 | Aviso de agregada que sale de la bolsa y la bolsa como panel lateral | #166 |
| #174 | En computadora, las fotos de la prenda a la vista en vez de carrusel | #168 |
| #176 | Inicio con "Lo nuevo" y fotos de lado altas en computadora | #174 |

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
| 2026-12-14 | Publicado #87. #37: lo de referencias ya estaba (#10, #15); lo que faltaba y se agregó: Ajustes → Tipos de prenda (cambiar nombres, agregar con letra libre, borrar solo los que no se usan). Estado actual puesto al día |
| 2026-12-15 | Publicado #37. #38: estados de la prenda. Panel: Disponible / Apartada (hasta, para) / Por encargo (días), filtro "Apartadas" y aviso de vencidas. Tienda: apartada atenuada y sin agregar; por encargo con los días en tarjeta, detalle, bolsa y mensaje. Migración `0002_apartado_para` |
| 2026-12-15 | #92: en el formulario de producto el tipo se elige en una cuadrícula de 4 columnas (letra grande y nombre corto, ordenada por letra; radios, funciona con teclado y sin JavaScript) y la referencia sale en grande sobre `soft` con "Siguiente número libre" (A19). Trae lo del PR #71 que no se integró. Las dos E2E que crean prendas eligen con la cuadrícula |
| 2026-12-15 | #44: promos en el panel. Lista por día de Costa Rica (activas, programadas, apagadas o terminadas) con interruptor; crear y editar con tipo, alcance, fechas y vista previa, todo sin JavaScript. `lib/promos.ts` calcula sin acumular: cada unidad en una sola promo, lo que más ahorra primero (D-049). Migración `0003_promos`. Falta en la lista lo vendido con cada promo (RP-05, con #42) |
| 2026-12-15 | Publicado #37, #38 y #40. #41: movimientos de inventario. Tabla `movimiento` (migración `0004_movimiento`, con las cantidades que había como "Conteo inicial"); pestaña Existencias en la prenda (A12) con − / +, hoja de movimiento (A13) e historial; el formulario, los − / + de la lista y duplicar también anotan. `mover()` queda listo para las ventas (#42) |
| 2026-12-15 | #39: fotos. Al tocar una foto, hoja de opciones (A17): hacer principal, encuadrar y centrar, girar, quitar. Editor de encuadre (A18) sin librerías. La foto 4:5 se hornea en el navegador desde el original, que se conserva para volver a encuadrar sin perder calidad (D-051); la tienda no cambia y el encuadre sale en tarjetas, detalle, portadas y vista previa al compartir |
| 2026-12-15 | #42: ventas. Sección Ventas en el panel: historial por día con total y búsqueda; Nueva venta (A11) por número de etiqueta, talla, cantidad y precio, con las promos como en la bolsa, descuento, clienta, pago y fecha; anular con confirmación. Inventario según el modo, con movimientos `venta` y `anulacion`. "Vendido con la promo" en la lista de promos (RP-05). Migración `0005_ventas`; D-052 |
| 2026-12-15 | #34: guía de la dueña en `docs/guia-admin.md`, solo con lo que el panel hace hoy y 14 capturas en `docs/guia-admin/`; incluye las opciones y el encuadre de las fotos (#39) y la pestaña Existencias con sus movimientos (#41). Todavía no explica Ventas (#42) ni el resumen (#43) |
| 2026-12-15 | #42 y #43: la guía de la dueña explica Ventas (anotar una venta, el inventario en cada modo, historial, anular) y el resumen con cada cifra, y la pestaña Ventas y existencias; 4 capturas nuevas y `existencias.png` al día, con "Clienta de ejemplo" como único nombre |
| 2026-12-15 | #43: resumen de ventas (A10) como inicio del panel: semana, mes o año contra el mismo tramo anterior (D-053), barras por día con el monto al tocar, lo más vendido, por lado, catálogo y pago, tallas por acabarse y clientas cerca del regalo. El historial pasa a Ventas → Historial. Pestaña Ventas y existencias en cada prenda (RV-07). 2 años de prueba: 32 ms el año. En la guía, el panel abre en Ventas y la pestaña se llama Ventas y existencias |
| 2026-12-15 | #45: promos en la tienda. Tarjeta con la etiqueta sobre la foto y, con rebaja, el precio de lista tachado; la prenda con su promo; la bolsa con una línea por promo, total, ahorro y aviso del regalo; el mensaje de WhatsApp con los descuentos y el mismo total (D-054). E2E: total de la bolsa = total del mensaje |
| 2026-12-15 | #105: reverso de las etiquetas con el logo de la dueña (sin fondo, borde de arriba rehecho, círculo exacto). Después de cada hoja, su reverso con las filas espejadas para doble cara; "Nada" lo quita (D-055) |
| 2026-12-15 | #107: el logo en el Inicio, el pie, la entrada al panel, el favicon, los íconos del panel instalable y la vista previa al compartir, en WebP y PNG livianos (D-056) |
| 2026-12-15 | Publicados #92, #44, #41, #39, #42, #43, #45, #34, #105 y #107 (PR #109). Migraciones `0003_promos`, `0004_movimiento` y `0005_ventas` aplicadas en producción |
| 2026-12-15 | #102: guardia del panel también para los `+server.ts`. Con otra dirección, toda ruta del panel (página o endpoint, cualquier método) responde el 404 idéntico al de una página que no existe; `fotos/original` ya no sirve originales sin sesión y `fotos` ya no responde 405. Rutas absolutas a `/_app` (D-057). `e2e/guardia.e2e.ts` recorre los `+server.ts` del panel |
| 2026-12-15 | #112: Productos, catálogos, Agregar prendas, movimientos y el catálogo de la tienda de a 24 con "Ver más" (`?ver=`) y el conteo, sin JavaScript también; lo marcado viaja en la URL; el catálogo del panel ordena las que se ven y el menú, todas (D-058) |
| 2026-12-15 | #115: gráfico del espacio de fotos en Ajustes. Barra apilada de fotos, respaldos y libre con mínimo visible y leyenda (MB, cuántas fotos, GB libre, %, fecha); avisos del 80 % y 95 % con texto. `espacio_r2` pasa a `{ fotos, respaldos, fecha }` y el formato viejo se sigue leyendo (D-059). Guía y capturas `ajustes-inventario.png` y `entrar.png` al día |
| 2026-12-15 | #114: estados vacíos del panel con un solo componente, `EstadoVacio` (A7, variante `compacto`). Resumen: un periodo sin ventas muestra el marco del gráfico con "Sin ventas en <mes>", la última venta y un enlace (`ultimaVenta`, `haciaUltima()`); la comparación solo con ventas en los dos tramos; "sin ventas" y "—" en las cifras (D-060). Promos, Productos, Catálogos, catálogo sin prendas e Historial con `EstadoVacio`; búsquedas sin resultados en una línea con "Borrar la búsqueda"; "Última" sin ventas dice "Todavía no se vende"; fuera "sin portada". E2E `resumen-vacio.e2e.ts` |
| 2026-12-15 | #113, segunda mitad (EP1 y EP3, D-062): desde 1024 px, resumen de Ventas en cuadrícula sin deslizar; editar y crear producto a 1040 px con fotos y datos lado a lado y "Guardar" en la cabeza fija (la barra de abajo se oculta); soltar varias fotos sobre la zona; "Ver la tienda" y "Cerrar sesión" en el menú lateral; el layout quita el relleno de abajo. Capturas a 375 px y tablet iguales píxel a píxel. E2E `ventas-producto-computadora.e2e.ts`; en `panel-computadora.e2e.ts` la prueba del formulario de 640 px pasa a Cambiar contraseña |
| 2026-12-15 | #113, EP2: Productos en tabla desde 1024 px (misma lista con `subgrid`, encabezados solo visuales) y, en modo Etiquetas, la barra arriba con Agregar a catálogo (`agregarPorNumero`, reusa `agregarPrendas`) y Ocultar (`ocultarPrendas`, una transacción); vuelve con lo marcado, sin JavaScript también (D-063). E2E `productos-tabla.e2e.ts` a 1280 px y guía con "En la computadora" |
| 2026-12-16 | #123: desde 1024 px el ícono "Ver la tienda" de las cabezas de Productos, Catálogos y Promos se oculta con CSS (sigue en el DOM y a 375 px no cambia); la ayuda del encuadre pasa a usted, en el mismo `#encuadre-ayuda`: "pellizque para acercar" con dedo y "use la barra o + y −" con `pointer: fine`. E2E en `panel-computadora.e2e.ts` |
| 2026-12-16 | #36: README de portafolio. Capturas de la tienda desde https://ortiiz.com en `docs/capturas/` (Inicio, catálogo, prenda y bolsa a 375 px; Inicio a 1280), PNG de 256 colores de menos de 300 KB, sin el pie (lleva el SINPE) ni el número de WhatsApp; las del panel enlazan a `docs/guia-admin/`. Decisiones citadas: D-002, D-003, D-007, D-009, D-012, D-013, D-024, D-026, D-029, D-045, D-051 y D-057 |
| 2026-12-17 | #127: servidor endurecido. En el droplet: SSH sin reenvíos y con algoritmos modernos, fail2ban, sysctl de red, ModemManager, udisks2, multipathd y fwupd apagados (87 MB de RAM), Docker con `live-restore`. En el repo: contenedores de solo lectura, sin capacidades y con topes; Caddy con tiempos máximos, tope de 1 MB, HSTS con subdominios, COOP y sin `Via` (D-064). Revisado el trabajo de Esteban (#102, #112 a #115, #123, #36): 264 unitarias y 40 E2E en verde |
| 2026-12-17 | Publicados #102, #112, #113, #114, #115, #123, #36 y #127 (PR #131). En producción: contenedores de solo lectura y sin capacidades (app 36 MB de 384, Caddy 10 MB de 192), HSTS con subdominios, COOP y `X-Frame-Options`, 413 con más de 1 MB |
| 2026-12-17 | #136 (CORP, caché de logos, D-065), #129 (CSP de SvelteKit con nonces), #134 (punto de interés de la portada, migración `0006_portada_foco`, D-066), #133 (fotos de 1500 px, limpieza de sueltas cada hora, purga de Cloudflare, D-067) y #135 (pantallas grandes y buscador de la tienda, D-068), en develop. Revisión con agentes de código, seguridad y accesibilidad (#142) |
| 2026-12-17 | Revisión con agentes (#142, D-069): limpieza de fotos a los 45 días y nunca al arrancar, CSP más estricta con el S3 solo en el panel, punto de interés con barras nativas y buscador accesible. #145 (D-070): mismos colores en toda la tienda, logo y tema en todas las páginas. #146 (D-071): animaciones cortas y respuesta a cada acción |
| 2026-12-17 | Publicados #129, #133, #134, #135, #136, #142, #145 y #146. `deploy.sh` se corre desde la computadora (entra por SSH al droplet); dentro del droplet, como `ortiiz`, publica ahí mismo sin SSH |
| 2026-12-17 | #151 (D-072): sin portadas horizontales; la portada se encuadra 4:5 con el editor de las prendas (movido a `lib/components`, con proporción) y se hornea, guardando el original (migración `0007_portada_encuadre`, se va `portada_foco` y `lib/foco.ts`); fotos propias de Mujer y Hombre en Ajustes; srcset en tarjetas; la etiqueta "Apartada" chocaba con la clase global `.aviso` del panel |
| 2026-12-17 | #159: la cabecera del catálogo en computadora dejaba un hueco entre el título y la foto; ahora es una franja de 240 px con la foto a la izquierda |
| 2026-12-17 | #153 (parte de #33): `lineasNetas()` reparte el descuento a mano al leer (mayor resto, sin migración) y lo usan Por lado, Por catálogo, Más vendidas, los ingresos de la prenda y lo vendido por promo (D-073). Etiquetas arma vista previa, resumen y botón con lo escrito y reemplaza la URL; sin JavaScript sigue "Actualizar" (D-074). Espacio bajo el menú abierto de Editar catálogo y "+ Venta" redondo con franja libre en el gráfico (D-075). E2E nueva `barras-fijas.e2e.ts` |
| 2026-12-17 | #154 (parte de #33): detalles del panel de la prueba en celular. `entrar()` devuelve `quedan` con la misma cuenta por IP y ventana; los avisos de Existencias y del orden del catálogo dicen lo que pasó; `BorrarBusqueda.svelte` (en `routes/[panel]`) reemplaza la × del navegador; separadores para el lector en las etiquetas de Productos (había un catálogo llamado "Por encargo"); áreas táctiles de 44 px; reglas solo debajo de 360 px. Capturas `ventas-resumen`, `ventas-nueva` y `ajustes-inventario` al día. D-076 |
| 2026-12-17 | #164 (D-077): barra de 64 px en computadora con el buscador de 44, y movimiento con mouse en botones, portadas, flechas, menú y pestañas; la cabecera de cada página entra al cargar |
| 2026-12-17 | #166 (D-078): la foto de una portada o prenda vuela a la página siguiente, las marcas de los selectores se deslizan, tarjetas que suben, talla que late, datos y bolsa que entran escalonados |
| 2026-12-17 | #168 (D-079): al agregar, la foto viaja y la bolsa se la traga; el ícono abre la bolsa como panel lateral (misma página con shallow routing) |
| 2026-12-17 | #170 (sigue a #154, comentario de Allan en #163): `sinMoverFoco` pone el aviso después de `refreshAll()` (la E2E del catálogo fallaba 1 de 28; ahora 20 de 20); `BorrarBusqueda` se monta solo con JavaScript, con prueba sin JavaScript |
| 2026-12-17 | #168: se quita la foto que viajaba a la bolsa; ahora la bolsa echa una onda y muestra una burbuja con la miniatura y "Agregada" |
| 2026-12-17 | #174 (D-080): en computadora, la prenda muestra la foto grande y las demás en miniatura en vez del carrusel |
| 2026-12-17 | #176 (D-081): el Inicio muestra "Lo nuevo" con las 8 prendas más nuevas; en computadora, Mujer y Hombre altos |
| 2026-12-17 | Publicado en ortiiz.com (PR #178): #153, #154, #164, #166, #168, #174 y #176 |
| 2026-12-17 | #180 (D-082): la tienda sin etiquetas en mayúsculas, sin cursiva, sin círculos con flecha, sin la referencia en las tarjetas y con textos con datos; "Ver todo" como botón; el rosa del logo en el contador de la bolsa; "Lo nuevo" solo con prendas con foto |
| 2026-12-18 | Publicado en ortiiz.com (PR #182): #180 |
| 2026-12-18 | #184 (D-083): prenda con el precio debajo del nombre, sin contador de fotos y con "Cómo pedir"; el aviso de talla centra las tallas; quitar de la bolsa pide un segundo toque ("¿Quitar?" en rojo, sin ventana) |
| 2026-12-18 | #186: el aviso "quedó en el lugar N" de Editar catálogo sale después de recargar la lista; arregla la prueba E2E que fallaba 1 de cada 4 veces |
| 2026-12-18 | #189 (D-084): al cambiar de pestaña en un catálogo la fila se queda en su lugar, solo se desliza la raya y la página no se funde |
| 2026-12-18 | Publicado en ortiiz.com (PR #188 y #191): #184, #186 y #189. Prueba E2E de las pestañas con la página bajada (#189) |
| 2026-12-18 | #155: sin internet la tienda lo dice y carga sola al volver; "Agregada" dura 3 s; color y talla en un solo aviso; Mujer y Hombre con su nombre en el título; − y + nombran la prenda; puntos, chips y nombre en la bolsa con 44 px para tocar; en celulares bajitos el precio se ve al entrar. Fusionado también el PR #172 de Esteban (#170) |
| 2026-12-18 | En Cloudflare, registro CAA (#130) y token solo con Cache Purge; las dos variables de la purga (#133) ya están en el droplet |
| 2026-12-18 | #130 cerrado: SSH solo desde el rango de internet de Allan (comprobado: 8 minutos sin una conexión ajena al 22), cinco alertas por correo y revisión de la página cada minuto; al servidor solo entra Allan (D-085) |
| 2026-12-18 | #198: si falta el color o la talla, el propio selector lo dice en rojo y se mueve; en la bolsa, − y + son un solo control con la cantidad en medio |
| 2026-12-18 | #200 (D-086): el panel aprovecha las pantallas grandes (centrado hasta 1680 px, columnas y tarjetas; 25 % más grande desde 2200 px). Arrastrar con el mouse avanzaba un lugar y no se guardaba: arreglado, con prueba E2E en tarjetas y en lista |
| 2026-12-18 | #202: la fila de cada prenda en la bolsa: todas miden igual, con la cantidad y el precio al ras de la foto; con una rebaja se ve lo que se paga y el precio de lista tachado |
| 2026-12-18 | #205 (D-087): las 160 prendas revisadas una a una contra los catálogos originales y corregidas en ortiiz.com (con respaldo) y en `datos/`: 8 apartados que estaban en la prenda de al lado, 3 nombres (`MJ-012` pasa a `MB-012`), 19 prendas por encargo con sus tallas, `MB-161` que faltaba y las dos promos. Quedan para la dueña 7 tallas que no se leen |
| 2026-12-18 | #207: la entrada al panel va centrada a lo ancho y a lo alto, en una caja desde 640 px; sin la marca repetida debajo del logo, con "Mostrar" en la contraseña y un link a la tienda. Los campos que llena el navegador conservan los colores de la tienda (`.entrada:autofill`) |
| 2026-12-18 | #210 (D-088), de la prueba de Allan en el celular (#33): la promo nueva va en cinco pasos que se abren hacia abajo, las prendas salen de a 24 con "Ver más" y filtros Mujer, Hombre y Elegidas, y todos los campos de texto de la app tienen un ejemplo (una E2E lo revisa). El texto de las áreas grandes ya no queda pegado al borde. Se cierran #33, #3, #5 y #6 |
| 2026-12-19 | #212 (D-089), revisión antes de publicar #210: búsqueda por palabras en toda la app (nombre, color, tela, lado y tipo, sin importar plural ni género); Nueva venta ya no corta en 8 sin decirlo y puede mostrar todas; buscador dentro de cada catálogo del panel; promos terminadas de a 24; en el celular la tienda tiene el buscador en Inicio, en cada lado y en cada catálogo |
| 2026-12-19 | Publicado en ortiiz.com (PR #214): #210 y #212 |
| 2026-12-23 | Auditoría completa (#215, D-090): pruebas, tipos, formato y paquetes en verde; producción sana (respaldo diario, base íntegra, HTTPS hasta marzo, cabeceras, CSP y CORS para subir fotos). Arreglado: una talla que la prenda no tiene ya no se acepta en ventas ni en existencias; si el respaldo se atrasa, el panel lo avisa en todas las pantallas; paquetes al día (Svelte se queda en 5.61); capturas `productos-lista` y `ventas-nueva` al día |
| 2026-12-25 | #218 (D-091): etiquetas con 16 por hoja carta en vez de 12, la talla en grande junto al precio y el código a la misma altura en todas, aunque el nombre ocupe dos líneas o no haya talla |
| 2026-12-26 | Fase 7 planeada (#221-#230: buscador, formularios, promos, orden de fotos, filtros, inventario en Ventas, galería de tatuajes y fotos sin original). #221: los buscadores de Productos, un catálogo e Historial ya no borran lo que se sigue escribiendo cuando la red está lenta (un solo `CampoBusqueda`); la lupa gira mientras busca y el lector oye cuántas hay |
| 2026-12-26 | #222 (D-092, RNF-11): aviso al salir con cambios sin guardar (`avisarSinGuardar`), "Revise:" con los campos marcados (`ResumenErrores`) y el campo a la vista sobre el teclado y la barra fija (layout del panel). #227: la dueña quiere solo una galería de fotos de tatuajes; #230: sin el original de cada foto, los respaldos de la base se quedan |
| 2026-12-26 | #223 (D-093): promo nueva en 3 pasos (tipo, a qué aplica, de cuánto), con los precios de lo elegido, cada precio de una rebaja con el nuevo y aviso si no baja; vista previa con una prenda de verdad; nombre propuesto; fechas en "Fechas". Arreglado: el campo "o porcentaje" de la rebaja estaba escondido desde #210 (la clase `.despues` de los pasos lo ocultaba). Captura `promo-3x2` al día |
| 2026-12-26 | #224 (RIM-05): las fotos de una prenda se ordenan desde su menú ("Mover a la izquierda / derecha") o arrastrándolas, con `arrastrar` de `lib/ordenar.ts`; con el dedo empieza tras dejarlo quieto 350 ms, para no chocar con desplazar la página. El orden es el de los `input name="foto"`, sin cambios en el servidor |
| 2026-12-26 | #225 (RA-03): filtros Visibles y Agotadas en Productos con su cuenta; los filtros y las cuentas salen de una sola regla (`enFiltro`); agotada = todas las tallas en 0, como en la tienda (`productoAgotado`), y sin inventario el filtro no sale |
| 2026-12-26 | #226 (RV-06, RI-01): bloque Inventario en el resumen de Ventas; `inventario()` de `lib/server/productos.ts` toma las cuentas de `contar` (las de los filtros) y suma tallas en 0, unidades y valor según el modo. Nuevo filtro Por encargo para que cada número tenga su enlace. Se ve también sin ventas |
