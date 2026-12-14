# Registro de decisiones

Cada decisión importante queda aquí con fecha y motivo. No se borra: si cambia, se agrega una nueva que la reemplace. Las ideas fuera de alcance van al final.

| ID | Fecha | Decisión | Motivo |
|---|---|---|---|
| D-001 | 2026-12-14 | Sitio propio (tienda + panel) en lugar de flipbooks PDF | Editar en Canva y republicar es lento; el flipbook es incómodo en el celular |
| D-002 | 2026-12-14 | SvelteKit + SQLite en un droplet de $6 | Un proceso y un archivo de BD; usa ~100 MB. Descartados: Next.js + Postgres (build > 1 GB de RAM, más piezas), WordPress + WooCommerce (pesado y panel difícil de usar), PocketBase (su panel es para programadores; habría que hacer el admin igual) |
| D-003 | 2026-12-14 | Fotos en Cloudflare R2 con subida directa desde el navegador | 10 GB gratis, sin cobro de tráfico; el droplet no carga fotos |
| D-004 | 2026-12-14 | Sin pasarela de pago: la bolsa arma un mensaje de WhatsApp | Así venden hoy (WhatsApp + SINPE); cero costo y cero trámites |
| D-005 | 2026-12-14 | Producto ↔ catálogo muchos a muchos; catálogo "Todo" automático | Los catálogos son solo formas de agrupar; un producto puede estar en varios |
| D-006 | 2026-12-14 | Inventario opcional con 3 modos, apagado por defecto; talla sin cantidad = disponible | La dueña lo pidió pero probablemente no lo use; así no estorba ni marca agotado por error |
| D-007 | 2026-12-14 | Un solo admin, panel en ruta oculta (`ADMIN_PATH`) + contraseña, instalable como PWA | No debe haber botón de ingresar en la tienda; la ruta oculta sola no es seguridad |
| D-008 | 2026-12-14 | Solo español, un solo tema, celular primero | La mayoría entra desde un link compartido en el celular |
| D-009 | 2026-12-14 | Repo público, sin GitHub Actions | Portafolio; no gastar créditos. Pruebas se corren local antes de cada PR |
| D-010 | 2026-12-14 | Docker Compose para desarrollo (app + MinIO) y producción (app + Caddy) | Mismo entorno para el equipo, trabajar sin droplet, desplegar con un comando |
| D-011 | 2026-12-14 | Diseño en Figma con fallback a maquetas HTML | La cuenta Figma es Starter (límites de archivos y de llamadas de Claude) |

## Ideas para v2 (fuera de alcance)

- Pago en línea (SINPE automático, tarjeta).
- Descontar stock automáticamente al confirmar un pedido.
- Estadísticas simples (productos más vistos / más pedidos).
- Programar catálogos (visible desde/hasta una fecha).
