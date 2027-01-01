# Visión del proyecto

## Objetivo

Reemplazar los catálogos en PDF (Canva + Heyzine) de **Ortiiz Ink Tatto · Moda Studio** por un sitio web propio, pensado para celular, donde:

- las clientas y clientes ven la ropa organizada en catálogos de Mujer y Hombre y piden por WhatsApp, y
- la dueña agrega, edita, oculta y organiza productos desde su celular en segundos, sin diseñar páginas.

## El problema que resolvemos

| Hoy (flipbook PDF) | Con el sitio |
|---|---|
| Cada cambio (precio, talla, foto, quitar algo vendido) obliga a rediseñar en Canva y republicar el PDF | Se edita el producto y el cambio sale al instante |
| En el celular hay que hacer zoom para leer | Interfaz hecha para el celular |
| Pedir es escribir a mano por WhatsApp qué se quiere | Bolsa que arma el mensaje de WhatsApp sola |
| No se sabe en qué página/catálogo se está | Barra de ubicación fija: `Mujer › Invierno › Blusa` |

## Para quién

- **Clienta/cliente** (público): llega desde un link compartido por WhatsApp o redes, casi siempre en el celular. Quiere ver rápido, elegir talla y pedir.
- **La dueña** (única administradora): no es técnica. Usa el panel desde su celular. Necesita que agregar un producto sea tan fácil como publicar una historia.

## Criterios de éxito

1. La dueña crea un producto con 3 fotos desde su celular en menos de 2 minutos, sin ayuda.
2. Una clienta encuentra un producto, elige talla y envía el pedido por WhatsApp en menos de 1 minuto.
3. La tienda carga en menos de 2,5 s en un celular con 4G (LCP) y saca 90+ en Lighthouse móvil.
4. Costo de operación: droplet de $6/mes + dominio. Nada más.
5. Nunca más se usa Canva para publicar el catálogo.
6. Registrar una venta en el panel toma menos de 20 segundos, y el resumen dice qué se vende más sin hacer cuentas a mano.

## Alcance v1

Tienda pública (Mujer, Hombre, catálogos, catálogo "Todo", producto, bolsa → WhatsApp) y panel admin privado (productos, catálogos, fotos, visibilidad, inventario opcional, ajustes), más referencias y etiquetas, promociones, registro manual de ventas, un resumen de ventas (D-016 a D-018), una galería de fotos de los tatuajes del estudio (D-094, sin tope desde D-101) y una agenda de citas de tatuaje (D-102): la dueña abre espacios, la gente los pide desde la tienda y ella confirma el adelanto por SINPE a mano. Detalle en [requisitos.md](requisitos.md).

## Fuera de alcance (v1)

No se hace, y si alguien lo pide se anota como idea para v2 en [decisiones.md](decisiones.md):

- Pasarela de pago o cobro en línea (se cobra por SINPE fuera del sitio).
- Cuentas de clientes, historial de pedidos, envíos.
- Más de un usuario administrador o roles.
- Inglés u otros idiomas.
- Analítica de visitas (qué se ve más en la tienda).
- Descuento automático de inventario al pedir (el pedido no se confirma en el sitio).

## Principios

1. **Celular primero.** Cada pantalla se diseña y prueba primero a 375 px.
2. **Lo más simple que funcione.** Menos piezas = menos que mantener en un droplet de 1 GB.
3. **Si la dueña no lo va a usar, que no estorbe.** Lo opcional viene apagado (ej. inventario).
4. **Nada de secretos en el repo.** El repo es público (portafolio).
5. **La documentación manda.** Si algo cambia, se actualiza el doc en el mismo PR.
