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
| D-011 | 2026-12-14 | ~~Diseño en Figma con fallback a maquetas HTML~~ (reemplazada por D-023) | La cuenta Figma es Starter (límites de archivos y de llamadas de Claude). El 2026-12-14 se llegó al tope de llamadas: el resto del diseño está en `design/maquetas.html` |
| D-012 | 2026-12-14 | Dirección visual **A · Boutique editorial** (Cormorant Garamond + DM Sans, cuadrícula 2 columnas, migas, bolsa flotante) | Elegida entre A, B y C (#4); es la más fiel al tono de los catálogos y deja las fotos como protagonistas |
| D-013 | 2026-12-14 | **Modo claro y oscuro** (reemplaza "un solo tema" de D-008). Sigue al celular, con interruptor manual. Hombre igual en ambos modos | Aprobado tras ver las pantallas. Tokens del mismo nombre en claro y oscuro; todos los pares de texto pasan AA en los dos modos |
| D-014 | 2026-12-14 | **Portadas alusivas**: cada catálogo usa una foto de ambiente (no una prenda), vertical 4:5, recortada sola a 4:5, 4:3 y 1:1. Sin portada → collage de 3 prendas; sin fotos → portada tipográfica | Pedido de diseño; da identidad a cada catálogo y nunca deja un hueco |
| D-016 | 2026-12-14 | **Referencias `MV-130`**: lado + tipo de prenda + número único global (ver etiquetado.md). El catálogo no va en la referencia | Un producto puede estar en varios catálogos y los catálogos cambian por temporada; el tipo no cambia. Los catálogos actuales repiten "Referencia 001" |
| D-017 | 2026-12-14 | **Ventas registradas a mano + resumen** entran al alcance (antes "estadísticas" estaba fuera). El pedido por WhatsApp sigue sin descontar stock | La dueña quiere saber qué se vende; como no hay compra en línea, la única fuente es el registro manual |
| D-018 | 2026-12-14 | **Promos estructuradas** (rebaja, N×M, combo, regalo) que la tienda calcula; reemplazan el campo de texto `promo` del producto | Hoy usa "2 × ₡11.000", 3×2 y rebajas; calcularlas evita errores en la bolsa y permite medirlas |
| D-019 | 2026-12-14 | **Encuadre de fotos no destructivo**: se guarda x, y, zoom y giro; la foto subida no se toca | Se puede reencuadrar sin perder calidad; nada de librerías de edición, solo canvas y CSS |
| D-020 | 2026-12-14 | **Estados apartada y por encargo** en cada prenda | Los catálogos actuales ya los usan ("Apartado", "bajo pedido 3 a 5 días", apartados hasta 15 días) |
| D-021 | 2026-12-14 | **Datos reales del catálogo como semilla** (`datos/catalogo-actual.json`), sin datos personales | Pruebas con datos de verdad; el catálogo ya es público. Nombre, SINPE, ubicación y datos de clientas nunca van al repo |
| D-022 | 2026-12-14 | *(Reemplazada por D-028)* **Ramas**: `main` es producción (lo que corre en el droplet), protegida + una rama por issue + PR (GitHub flow). Solo se hace merge a `main` de lo que puede salir a producción. Sin `develop` mientras no haya un ambiente de pruebas aparte | Con 1-2 personas y deploy manual, `develop` duplica merges sin dar nada a cambio |
| D-023 | 2026-12-14 | **Todo el diseño en local, sin Figma.** Las maquetas HTML del repo son la única fuente; lo que había en Figma se pasó a `design/` | El plan gratuito de Figma cortó a mitad de trabajo. En HTML se ve igual que en el celular, usa los tokens reales y la dueña lo abre con un link |
| D-015 | 2026-12-14 | **"Todo" con bloque propio en el Inicio** y pantalla con filtros fijos (lado, catálogo, orden) | Antes era un enlace pequeño al final; es la forma más rápida de ver todo |
| D-024 | 2026-12-14 | **Dependencias**: versiones exactas, nunca una publicada hace menos de 72 h, y `npm` sin scripts de instalación (`.npmrc`). Un paquete nativo que necesite su script se reconstruye a mano tras revisarlo | Ataques a la cadena de suministro de npm: casi todos usan scripts de instalación o versiones recién publicadas |
| D-025 | 2026-12-14 | **S3 local con RustFS en vez de MinIO** (solo desarrollo; producción sigue en R2) | MinIO dejó de publicar su imagen de Docker y `minio/minio` ya no está en Docker Hub. RustFS es compatible con la API S3 de MinIO, Apache 2.0 y mantenido. El bucket lo crea `amazon/aws-cli` |
| D-026 | 2026-12-14 | **Migraciones en SQL a mano, sin drizzle-kit.** Drizzle ORM solo para consultas tipadas | drizzle-kit es un CLI de 91 mil líneas empaquetadas (drivers de otras bases, AWS, esbuild) para generar unas pocas tablas. Un aplicador de 20 líneas + un test que compara SQL y `schema.ts` cubre lo mismo sin esa superficie |
| D-027 | 2026-12-14 | **El panel es la carpeta `[panel]` y la guardia va en `hooks.server.ts`**, no en el layout ni con `reroute` | `reroute` también corre en el navegador y ahí no se puede conocer `ADMIN_PATH` sin publicarlo. El layout no basta porque las acciones POST no pasan por él. La guardia en `handle` cubre páginas, datos y acciones en un solo lugar |
| D-028 | 2026-12-14 | **Rama `develop`**: es la rama por defecto y la de trabajo; cada issue sale de `develop` y vuelve con PR. `main` sigue siendo producción y solo recibe PR desde `develop`. Las dos están protegidas igual | Lo pidió el equipo, para revisar lo integrado antes de publicar. Es la rama por defecto porque GitHub solo cierra issues con `Closes #N` al hacer merge en esa rama |
| D-029 | 2026-12-14 | **Firma de S3 propia (SigV4 con `node:crypto`), sin `@aws-sdk`** | Solo hacen falta URLs firmadas para PUT y DELETE: son ~40 líneas, probadas con el ejemplo oficial de AWS y contra RustFS. `@aws-sdk/client-s3` + presigner suman decenas de paquetes. R2 no acepta POST con política, así que el límite de tamaño se logra firmando el `content-length` exacto |
| D-030 | 2026-12-14 | **Fuentes autoalojadas** en `static/fonts`, no desde Google Fonts | Una petición bloqueante y un dominio menos (Lighthouse, RNF-02), las visitas no se comparten con Google y la CSP queda más simple. Son 3 archivos WOFF2 (110 KB), descargados de fonts.gstatic.com, con licencia OFL |
| D-031 | 2026-12-14 | **El link de un catálogo se fija al crearlo**: renombrarlo no cambia su dirección (`/mujer/navidad`). Los catálogos no se borran desde el panel, se ocultan | Los links ya compartidos por WhatsApp o Instagram siguen funcionando. Borrar no lo pide RA-07 y ocultar basta para sacarlo de la tienda sin perder el orden de sus prendas |
| D-032 | 2026-12-14 | **Cambiar la contraseña cierra todas las demás sesiones**, pide la actual (un error cuenta como intento fallido, con el mismo límite de la entrada) y exige 10 caracteres o más | Si alguien más tenía el panel abierto, cambiar la contraseña lo saca. Contar los errores impide adivinar la contraseña con una sesión robada. 10 caracteres permiten una frase fácil de recordar |

## Ideas para v2 (fuera de alcance)

- Pago en línea (SINPE automático, tarjeta).
- Descontar stock automáticamente al confirmar un pedido.
- Analítica de visitas (productos más vistos).
- Código QR en la etiqueta que abre la prenda en la tienda.
- Programar catálogos (visible desde/hasta una fecha).
