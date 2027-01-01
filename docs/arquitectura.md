# Arquitectura

## Vista general

```
 Celular (tienda / panel PWA)
        │  HTTPS
        ▼
 ┌──────────────── Droplet $6 (1 vCPU · 1 GB RAM · 25 GB) ────────────────┐
 │  Docker Compose                                                        │
 │   ┌─────────┐     ┌───────────────────────────┐                        │
 │   │  Caddy  │ ──▶ │ app: SvelteKit (Node 22)  │ ── SQLite (volumen)    │
 │   │ (HTTPS) │     │ tienda + panel + API      │                        │
 │   └─────────┘     └───────────────────────────┘                        │
 │                    cron diario: copia SQLite ──────────────┐           │
 └────────────────────────────────────────────────────────────┼───────────┘
                                                              ▼
 Navegador ── sube WebP con URL firmada ──▶  Cloudflare R2  (img.ortiiz.com)
 Navegador ◀── lee fotos con caché de Cloudflare ──┘
```

Las fotos nunca pasan por el droplet: se suben directo a R2 y se sirven desde Cloudflare. El droplet solo sirve HTML/JSON y la base de datos.

## Stack

| Pieza | Elección | Motivo |
|---|---|---|
| Lenguaje | TypeScript | Un lenguaje en front y back |
| Framework | **SvelteKit** + adapter-node | Tienda, panel y API en un solo proceso; HTML desde el servidor; poco JS en el celular |
| Base de datos | **SQLite** (better-sqlite3) + **Drizzle ORM** | Un archivo, sin servidor de BD; sobra para miles de productos |
| Imágenes | **Cloudflare R2** (API S3; URLs firmadas con SigV4 propio, sin `@aws-sdk`, D-029) | 10 GB gratis, sin cobro por tráfico |
| R2 en desarrollo | **RustFS** en Docker (D-025) | Misma API S3; no hace falta cuenta de Cloudflare para programar |
| Estilos | CSS propio con variables (tokens del diseño) | Sin framework CSS; el diseño es a medida |
| Tests | Vitest (lógica) + Playwright (flujos clave) | Ver "Pruebas" |
| Proxy / HTTPS | **Caddy** | Certificados automáticos, config de 5 líneas |
| Contenedores | **Docker Compose** (dev y prod) | Mismo entorno para todos y para el servidor |

Toda dependencia nueva se revisa antes de instalar (versión fijada en `package-lock.json`).

Versiones al arrancar (#8): SvelteKit 3.5, Svelte 5.60, Vite 8.4, Vitest 5.1, TypeScript 6.0 (SvelteKit y svelte-check todavía no aceptan TypeScript 7.0), Node 24. La configuración de SvelteKit va en `vite.config.ts` y `src/lib` se importa como `#lib/...` (subpath imports de Node, en `package.json`). `.npmrc` fija versiones exactas y no corre scripts de instalación (D-024).

Versiones al día (#215, D-090): SvelteKit 3.5.3, Svelte 5.61.1, Vite 8.4.4, svelte-check 4.8.1, Prettier 3.10.3 y Playwright 1.66.1. Cada una se revisa antes de instalarla y se deja pasar 72 horas desde que sale.

## Valoración del droplet de $6

DigitalOcean Basic $6: **1 vCPU, 1 GB RAM, 25 GB SSD, 1 TB de transferencia/mes**.

| Proceso | RAM aprox. |
|---|---|
| Sistema (Ubuntu) | ~150 MB |
| Docker daemon | ~60 MB |
| Caddy | ~20-30 MB |
| App SvelteKit + SQLite | ~80-150 MB |
| **Total** | **~310-390 MB de 1 GB** |

- Sobra memoria en uso normal (cumple RNF-04).
- **Punto justo: compilar.** `npm run build` dentro de Docker puede pasar de 1 GB. Se crean 2 GB de swap una vez y el build tarda 1-3 min. Si molesta, se compila la imagen en una compu del equipo y se sube a GitHub Container Registry (gratis para repos públicos) y el droplet solo la descarga.
- Disco: app + imagen Docker + BD < 2 GB. Las fotos están en R2.
- Tráfico: casi nulo, las fotos salen de Cloudflare.

Alternativas descartadas en [decisiones.md](decisiones.md) (D-002).

## Servidor (#28, D-034)

- DigitalOcean Basic Regular de $6 en **NYC3**, Ubuntu 24.04 LTS. Latencia medida desde Costa Rica: 84 ms a NYC3 y 127 ms a San Francisco. Atlanta (ATL1) midió 64 ms; vale la pena si algún día se cambia de droplet.
- Acceso: solo el usuario `ortiiz` y solo con llave SSH. Root y contraseñas están apagados en `/etc/ssh/sshd_config.d/00-ortiiz.conf` (`AllowUsers ortiiz`, `MaxAuthTries 3`). `sudo` no pide contraseña: el usuario no tiene ninguna que se pueda adivinar por SSH.
- Dos firewalls con los mismos puertos de entrada (22 y 80 TCP, 443 TCP y UDP para HTTP/3):
  - el **Cloud Firewall** de DigitalOcean (`ortiiz-moda`), que filtra antes de llegar al droplet y además deja pasar ICMP. El 22 solo acepta el rango del proveedor de internet de Allan (#130, D-085);
  - `ufw` dentro del servidor, con límite de intentos en el 22.
  Si SSH o el deploy dejan de entrar, lo primero es revisar la IP: se agrega la nueva en la regla del 22, en el panel de DigitalOcean, que no depende del droplet (la Droplet Console no sirve: también entra por SSH). La IP que muestran páginas como ifconfig.me puede no ser la que ve el servidor, porque el proveedor reparte las salidas entre varias; la buena sale con `echo $SSH_CONNECTION` dentro del servidor. El rango no va en el repo.
  Docker se salta `ufw` en los puertos que publica: `compose.prod.yaml` solo debe publicar 80 y 443 de Caddy, y el Cloud Firewall cubre cualquier error.
- **Alertas por correo** de DigitalOcean (#130): CPU, memoria y disco a más de 80 % por 10 min; página caída en todas las regiones por 5 min y certificado a menos de 14 días (Uptime revisa `https://ortiiz.com` cada minuto desde 4 regiones).
- 2 GB de swap (`vm.swappiness=10`) para compilar. Zona horaria `America/Costa_Rica`.
- Docker Engine y el plugin Compose desde el repositorio oficial de Docker (huella de la llave verificada). Los logs de los contenedores tienen tope de 10 MB × 3 (`/etc/docker/daemon.json`).
- `unattended-upgrades` instala las actualizaciones de seguridad cada día y, si piden reinicio, reinicia a las 04:00.
- **Endurecido** (#127, D-064, 2026-12-17). Todo en archivos propios, fáciles de ver y de quitar:
  - SSH (`/etc/ssh/sshd_config.d/10-ortiiz-endurecer.conf`): sin reenvíos (X11, agente, TCP), 30 s para autenticar, hasta 4 sesiones por conexión, las sesiones muertas se cortan a los ~10 min y solo algoritmos modernos (KEX `sntrup761x25519` y `curve25519`, cifrados `chacha20-poly1305` y AES-GCM, MAC `-etm`). Se prueba con `sudo sshd -t` y se recarga con `sudo systemctl reload ssh`, sin cortar la sesión abierta; antes de cerrarla, comprobar que entra una nueva.
  - fail2ban (`/etc/fail2ban/jail.local`, paquete de Ubuntu): 5 fallos de SSH en 10 min bloquean la IP 1 hora, y el doble cada vez que vuelve, hasta una semana. Ver y desbloquear: `sudo fail2ban-client status sshd`, `sudo fail2ban-client set sshd unbanip <ip>`.
  - Kernel (`/etc/sysctl.d/90-ortiiz-endurecer.conf`): sin redirecciones ICMP, `kptr_restrict=2`, `bpf_jit_harden=2`, `tcp_rfc1337`, `protected_fifos=2`. No toca `ip_forward` ni `rp_filter`: Docker los necesita.
  - Apagados ModemManager, udisks2, multipathd y fwupd (enmascarado): un droplet no tiene módem, discos externos ni firmware que actualizar. Liberan ~87 MB de RAM.
  - Docker con `"live-restore": true` en `/etc/docker/daemon.json` (copia del anterior en `daemon.json.antes-2026-12-17`): si el daemon se reinicia o se actualiza, los contenedores siguen.
  - Contenedores (`compose.prod.yaml`): sistema de archivos de solo lectura (la app escribe solo en `/data` y en un `/tmp` en memoria de 64 MB para la copia del respaldo; Caddy, en sus volúmenes), `cap_drop: [ALL]` (Caddy recupera solo `NET_BIND_SERVICE` para el 80 y el 443), `no-new-privileges`, tope de 384 MB y 256 procesos para la app (usa ~70 MB) y de 192 MB para Caddy.
- En reposo, sin la app: ~330 MB de RAM y 4,7 GB de disco ocupados.

## Dominio y Cloudflare (#29, D-035)

`ortiiz.com` usa los nameservers de Cloudflare. Registros:

| Registro | Apunta a | Proxy |
|---|---|---|
| `A` y `AAAA` de `ortiiz.com` | el droplet (IPv4 e IPv6) | DNS only (gris) |
| `CNAME` de `www` | `ortiiz.com` (Caddy redirigirá `www` a la raíz, #30) | DNS only (gris) |
| `img.ortiiz.com` | bucket R2 `ortiiz-img` (dominio propio del bucket, lo crea R2) | Proxied (naranja) |
| `TXT` de `ortiiz.com` | `v=spf1 -all` | — |
| `TXT` de `_dmarc` | `v=DMARC1; p=reject;` | — |
| `CAA` de `ortiiz.com` | `0 issue "letsencrypt.org"` | — |

- La tienda va en gris: Caddy saca el certificado directo con Let's Encrypt y la app ve la IP real de cada visita (límite de intentos del panel). Las fotos sí pasan por la caché de Cloudflare.
- CAA: `ortiiz.com` y `www` usan Let's Encrypt (Caddy), pero el certificado de `img` lo saca Cloudflare con Google Trust Services, y el CAA de la raíz también vale para los subdominios. Según su documentación, Cloudflare agrega solo los registros de sus autoridades cuando la zona tiene Universal SSL y algún CAA; no salen en el panel, pero se ven en `https://dns.google/resolve?name=ortiiz.com&type=CAA` (el `nslookup` de Windows no conoce CAA). Comprobado el 2026-12-18: están `letsencrypt.org` y `pki.goog`.
- SPF y DMARC estrictos porque el dominio no manda correo: nadie puede mandar correos falsos como `@ortiiz.com`. Si un día se usa correo con el dominio, hay que cambiarlos.
- Bucket `ortiiz-img`, clase Standard. CORS: solo `PUT` desde `https://ortiiz.com` con los encabezados `content-type` y `cache-control` (igual que `s3-init` en desarrollo). Para ver las fotos no hace falta CORS. La caché larga sale del `cache-control` de un año con que se sube cada foto.
- Token de R2 con permiso Object Read & Write solo sobre `ortiiz-img`. Lo guarda la dueña y va al `.env` del droplet en #30; nunca al repo.
- **Que no cobre** (#64, RA-15, D-038): R2 regala por mes 10 GB de almacenamiento Standard, 1 millón de escrituras y listados y 10 millones de lecturas; la salida de datos no se cobra. La app mide cada hora lo que ocupan `ortiiz-img` y `ortiiz-respaldos` (`src/lib/server/espacio.ts`, listado ListObjectsV2) y lo guarda en `ajuste` (clave `espacio_r2`) como `{ fotos, respaldos, fecha }`, cada bucket por separado (#115). Hasta #115 se guardaba `{ bytes, fecha }`: `leerEspacio` sigue leyendo ese formato (total sin partir) y cualquier valor que no entienda cuenta como sin medir. Cuántas fotos sale de la tabla `foto`, no de R2, porque cada foto deja tres objetos (original, 4:5 y miniatura, D-051). `partes()` calcula el gráfico de Ajustes en el servidor (HTML y CSS, sin JavaScript), con un ancho mínimo para que lo usado no desaparezca (D-059). Ajustes lo muestra, las demás pantallas avisan desde el 80 % y desde el 95 % `/fotos` responde 507 en vez de firmar la subida. Medir así cuesta unos 1.500 listados al mes. Las escrituras y lecturas no se pueden medir con la API de S3: se ven en Cloudflare → R2 → Métricas.

## Docker

**Sí usamos Docker**, en dos formas:

| Archivo | Uso |
|---|---|
| `compose.yaml` | **Desarrollo**: `app` (Vite dev con recarga) + `s3` (RustFS, hace de R2) + `s3-init` (crea el bucket con lectura pública) |
| `Dockerfile` | Etapa `dev` para `compose.yaml` y etapa final de producción: `node:24-bookworm-slim`, usuario `node` (no root), base de datos en el volumen `/data` |
| `compose.prod.yaml` + `Caddyfile` | **Producción** (#30): `app` + `caddy` (2.11.9), volúmenes para SQLite (`datos`) y certificados (`caddy_data`). Ver Despliegue |

**Producción sale de `main`** (D-022): el droplet tiene un clon del repo en `~/ortiiz-moda` y se publica con `scripts/deploy.sh` (ver Despliegue). El trabajo se integra en `develop` (D-028) y llega a `main` solo con un PR `develop` → `main` cuando se quiere publicar.

## Despliegue (#30, D-036)

- **Publicar** (desde la compu, en Git Bash o WSL): `bash scripts/deploy.sh`. También sirve dentro del droplet como `ortiiz` (`cd ~/ortiiz-moda && bash scripts/deploy.sh`): ahí publica sin SSH. Si el `Caddyfile` cambió, el script también recrea Caddy: está montado como archivo y, cuando git lo reemplaza, el contenedor seguiría leyendo el viejo. Entra por SSH a `ortiiz@ortiiz.com`, trae `main`, reconstruye y levanta (`docker compose -f compose.prod.yaml up -d --build`), borra las imágenes viejas y muestra el estado y la RAM. El build tarda ~80 s en el droplet.
- **SSH**: en `~/.ssh/config` de la compu, `Host ortiiz.com` con `User ortiiz` e `IdentityFile ~/.ssh/ortiiz_droplet`.
- **`.env` de producción**: solo existe en el droplet (permiso 600). Se crea una vez con `ssh -t ortiiz@ortiiz.com 'cd ~/ortiiz-moda && sh scripts/env-produccion.sh'`, que pide la contraseña del panel y las claves de R2 sin mostrarlas e inventa la dirección del panel (`/panel-` + 12 letras y números al azar). Ni las claves ni la dirección pasan por el repo.
- **Caddy** (`Caddyfile`): las fuentes (`/fonts/*`) van con un año de caché (#26; los archivos de `/_app/immutable/` ya los marca SvelteKit) y el logo, los íconos y `og.png` con un día (#136), porque no cambian de nombre al cambiar. certificados de Let's Encrypt automáticos para `ortiiz.com` y `www` (se renuevan solos), `www` → raíz con la misma ruta, HTTP → HTTPS, compresión zstd/gzip, HTTP/3 y encabezados de seguridad (ver Seguridad). Para probar en local: `DOMINIO=localhost`.
- **Carga inicial en producción** (#32, hecha el 2026-12-14): la imagen no trae `scripts/` ni `datos/`, así que se corre la semilla del repo del droplet con el Node y las dependencias de la imagen. Antes se copia la base dentro del volumen:
  ```
  docker compose -f compose.prod.yaml exec -T app node -e "new (require('better-sqlite3'))('/data/ortiiz.db').backup('/data/antes-carga.db')"
  docker compose -f compose.prod.yaml run --rm --no-deps -T -v "$PWD:/app/repo:ro" -w /app/repo --entrypoint node app scripts/seed.ts
  ```
  El repo va dentro de `/app` para que encuentre `/app/node_modules`. La semilla no hace nada si ya hay prendas.
- `compose.prod.yaml` fija `DATABASE_PATH=/data/ortiiz.db` (gana al `.env`): si la base quedara fuera del volumen, cada deploy la borraría.
- Medido en el droplet con la app publicada: 415 MB de RAM usados de 961 MB (56 % libre, RNF-04), Caddy ~60 MB, app ~26 MB; 5,4 GB de disco.

Motivos: mismo entorno para el equipo (Windows/Mac/Linux), se puede trabajar sin droplet, y el día que exista el droplet se levanta con un comando. Se usa imagen Debian slim (no Alpine) porque `better-sqlite3` es nativo; la versión 13 trae los binarios compilados para Linux, Mac y Windows, así que no se compila nada al instalar.

Nota Windows: con el código en el disco de Windows, la recarga en caliente dentro de Docker necesita `usePolling` en Vite (`vite.config.ts` lo activa con `CHOKIDAR_USEPOLLING=true`, que pone `compose.yaml`). Si va lento, clonar el repo dentro de WSL2.

En desarrollo, `node_modules` vive en un volumen de Docker (no en la carpeta del proyecto), porque las dependencias nativas de Windows no sirven en Linux. Se reinstala con `npm ci` al arrancar el contenedor.

## Estructura de carpetas (prevista)

```
src/
  lib/
    server/
      db/          schema.ts (Drizzle), migraciones.ts (SQL), conexion.ts, numeros.ts, seed.ts
      auth.ts      sesiones, scrypt, límite de intentos
      s3.ts        firma SigV4 (probada con el ejemplo oficial de AWS)
      fotos.ts     URLs de subida, borrar fotos y prendas con sus archivos
      almacen.ts   configuración S3 desde las variables de entorno
      ajustes.ts   contacto, promo e inventario en la tabla `ajuste`, con sus formatos (WhatsApp, SINPE, redes)
      promos.ts    promos del panel: leer (con objetivos), guardar, apagar, la lista de A14 por día y las vigentes para la bolsa y las ventas
      ventas.ts    anotar una venta con su inventario, anular, el historial por día y lo vendido con cada promo
      resumen.ts   el resumen de ventas por periodo, las clientas cerca del regalo y lo vendido de una prenda
      tatuajes.ts  la galería de tatuajes: leer, guardar (como las fotos de una prenda) y las visibles para la tienda
      agenda.ts    citas de tatuaje (D-102): abrir y cerrar espacios, pedir, confirmar, cancelar, descartar a las 3 h y buscar
      tienda.ts    lo que lee la tienda: catálogos visibles y no vacíos, cantidades, fotos del Inicio y el pie, un catálogo con sus prendas y Todo con filtros
    whatsapp.ts    arma el mensaje del pedido con sus promos y el total (puro, con tests)
    inventario.ts  reglas de los 3 modos (puro, con tests)
    promos.ts      el cálculo único de promos (puro, con tests): vigente, etiqueta, precio con rebaja, lo que muestra la tienda de una prenda (`promoEnTienda`), descuento de una compra sin acumular (D-049), y el formulario de A15 con su validación
    ventas.ts      la cuenta de una venta (puro, con tests): promos, filas con lo pagado y descuento a mano
    tallas.ts      rango de tallas de un catálogo ("Tallas S a XL")
    tienda.ts      lo que comparten servidor y página de la tienda (prendas por tanda en Todo)
    bolsa.svelte.ts  la bolsa en localStorage: sumar y revisar líneas (puro, con tests), cantidad, quitar, vaciar y contador
    confirmar.svelte.ts  `confirmar()` abre la pregunta de `Confirmar.svelte` (puesta una vez en el layout del panel) y espera la respuesta; `preguntarAntes` para un botón que envía un formulario (D-098, con tests)
    sinGuardar.svelte.ts  aviso al salir de un formulario con cambios (#222): pregunta con `confirmar()`; al cerrar la pestaña, el navegador
    panelBolsa.ts    abre /bolsa como panel lateral con shallow routing (goto con state) en vez de cambiar de página (#168)
    colores.ts     separa "Blanca, negra y café" en colores para elegir
    imagen.ts      compresión WebP en el navegador y subida directa a S3
    ordenar.ts     arrastrar filas con el dedo o el mouse (Pointer Events, sin dependencias); desplaza la página en los bordes
    components/    UI compartida: BarraSuperior (con MenuTienda desde 1024 px: Mujer, Hombre, Todo y el buscador que lleva a `/todo?q=`, D-068; en el celular el mismo `BuscarTienda` va en la página; toda búsqueda de prendas es `buscar()` de `lib/producto.ts`, D-089), BarraInferior (`soloCelular`: desde 1024 px no se dibuja y la acción va en la página), TarjetaProducto, SelectorTalla, CambiarTema, Icono, NavPanel (Ventas · Productos · Catálogos · Promos · Ajustes: barra abajo en el celular y menú lateral desde 1024 px; va una sola vez, en `[panel]/+layout.svelte`, D-061), FilaVenta (una venta en el resumen y el historial), EstadoVacio (los vacíos del panel, A7), PortadaCatalogo (portada, collage o tipográfica), FilaCatalogos (carrusel de portadas), PieTienda (promo y pie desde Ajustes)
  params.ts        `[lado=lado]` solo acepta mujer u hombre (SvelteKit 3: un esquema por nombre)
  app.css          tokens de diseño, tipografía y clases base (docs/diseno.md); `.tienda` ensancha el contenido por tramos y `.solo-celular` / `.solo-compu` eligen qué se ve a cada lado de 1024 px
  routes/
    +page.svelte                inicio (logo, Mujer, Hombre, Todo, carrusel de catálogos y pie)
    +error.svelte               "no está" sin errores técnicos, para la tienda y el panel (RT-14)
    [lado=lado]/                catálogos de mujer | hombre (con matcher, para no chocar con [panel])
    [lado=lado]/[catalogo]/     catálogo: portada, pestañas fijas y cuadrícula; oculto o vacío da 404
    todo/                       catálogo general: ?lado=&catalogo=&ver= (sin JavaScript también)
    p/[ref]/                    detalle de producto (`?de=` es el catálogo de donde vino, para la miga)
    tatuajes/                   galería de tatuajes (#229): cuadrícula y foto grande con scroll-snap, de a 24 con "Ver más" (D-101)
      cita/                     pedir cita (#264): espacios libres, nombre y WhatsApp; muestra la referencia para el SINPE
    PanelBolsa.svelte           la misma página de la bolsa dentro de un <dialog> que se desliza desde la derecha (#168)
    bolsa/                      líneas, mensaje exacto y botón a wa.me; se arma en el navegador
    bolsa/estado/               GET ?refs=: cómo están hoy esas prendas (nombre, precio, foto y cuántas hay por talla)
    sitemap.xml/, robots.txt/   GET: lados, tatuajes (si hay), catálogos y prendas visibles; robots no nombra el panel (#25)
    [panel]/                    panel en ADMIN_PATH; entrar/ es el login (ver hooks.server.ts)
      manifest.webmanifest/     GET: manifest del panel instalable (RA-10); se ve sin sesión, con otra dirección da el 404 de siempre
      productos/                lista con búsqueda, visible, duplicar, borrar y existencias (lib/server/productos.ts)
      productos/etiquetas/      GET ?n=130&c:130:M=3: imprimir etiquetas de las prendas marcadas, con el logo atrás (?reverso=no lo quita)
      productos/[numero]/       crear (nuevo) o editar una prenda con sus fotos (lib/server/producto.ts)
      productos/[numero]/existencias/  ventas de la prenda; con cantidades, existencias, − / +, movimiento e historial
      catalogos/                lista por lado con "Todo" fijo, ordenar y visible (lib/server/catalogos.ts)
      catalogos/[id]/           crear (nuevo) o editar un catálogo con su portada; al editar, sus prendas en orden
      catalogos/[id]/agregar/   elegir prendas del mismo lado para sumarlas al final
      ventas/                   resumen (A10), el inicio del panel: semana, mes o año (lib/server/resumen.ts)
      ventas/historial/         historial por día con total y búsqueda (lib/server/ventas.ts)
      ElegirPrendas.svelte      la ventana para elegir prendas (D-099): una en Nueva venta, varias en Promos
      ventas/nueva/             anotar una venta (A11): se arma en el navegador con lib/ventas.ts
      ventas/[id]/              una venta con sus filas y promos; anular con confirmación (?anular)
      promos/                   activas, programadas y apagadas o terminadas, con interruptor y lo vendido con cada una (lib/server/promos.ts)
      promos/[id]/              crear (nueva) o editar una promo: tipo, alcance, fechas y vista previa con lib/promos.ts
      ajustes/                  contacto, promo, modo de inventario y cerrar sesión (lib/server/ajustes.ts)
      tatuajes/                 la galería de tatuajes: Fotos.svelte con `galeria`, se guarda con un botón (lib/server/tatuajes.ts)
      agenda/                   citas (#262, #263): por confirmar, calendario del mes y espacios del día; pestañas con la galería
        citas/, citas/[id]/     todas las citas (búsqueda, estado, Ver más) y una cita: confirmar pago o cancelar
      ajustes/contrasena/       cambiar la contraseña (pide la actual)
      ajustes/tipos/            tipos de prenda: nombres, agregar y borrar los que no se usan (lib/server/tipos.ts)
docs/                           esta documentación
```

## Modelo de datos

```
catalogo           id, lado ('mujer'|'hombre'), nombre, slug, descripcion,
                   portada_url, portada_encuadre (JSON {x, y, zoom, giro, original}, #151), visible, orden, creado
tipo_prenda        letra (PK), nombre                         -- A Abrigo, B Blusa, V Vestido…
producto           id, numero (único), lado, tipo → tipo_prenda, nombre, descripcion,
                   tela, colores, precio (entero, colones), tallas (JSON),
                   estado ('disponible'|'apartado'|'encargo'), apartado_hasta,
                   encargo_dias, visible, creado
producto_catalogo  producto_id, catalogo_id, orden            -- PK (producto_id, catalogo_id)
foto               id, producto_id, url, url_mini, orden, encuadre (JSON)
tatuaje            id, url, url_mini, orden, visible, encuadre (JSON), creado   -- galería (#228, D-094)
espacio            id, dia, inicio, fin ('HH:MM'), adelanto (colones), creado   -- agenda (#262, D-102)
cita               id, referencia (única, 4 cifras; 5 si ya casi no quedan), espacio_id → espacio (SET NULL), dia, inicio, fin, adelanto,
                   nombre, whatsapp, idea, estado ('solicitada'|'reservada'|'hecha'|'descartada'|'cancelada'; 'descartada' solo en citas de antes de D-109),
                   creada, confirmada, cerrada, pedido (única: clave del formulario, D-104),
                   cobrado (colones, al marcarla hecha, D-107)
promo              id, nombre, tipo ('rebaja'|'nxm'|'combo'|'regalo'), activa,
                   desde, hasta, alcance ('todo'|'prendas'|'catalogos'),
                   precio, porcentaje, cantidad, paga, regalo, creada
promo_objetivo     promo_id, producto_id | catalogo_id        -- uno de los dos, nunca ambos
venta              id, fecha (día de CR), clienta, pago ('sinpe'|'efectivo'|'otro'),
                   descuento (a mano), total, anulada, creada (UTC)
venta_item         id, venta_id, producto_id (null si se borró la prenda), referencia, nombre,
                   talla, cantidad, precio_lista (de una unidad), pagado (de la fila), promo_id
movimiento         id, producto_id, talla, cantidad (+/−), motivo ('venta'|'ingreso'|
                   'ajuste'|'devolucion'|'anulacion'), nota, fecha (UTC), venta_id
ajuste             clave (PK), valor (foto_portada / foto_mujer / foto_hombre: JSON {url, encuadre}, #151, D-097)
sesion             id (token aleatorio, guardado como hash), expira
intento_login      ip, momento
```

- **Migraciones (D-026)**: SQL escrito a mano en `src/lib/server/db/migraciones.ts`, aplicado al arrancar el servidor (hook `init`) y registrado en la tabla `migracion`. `0002_apartado_para` (#38) agrega para quién está apartada la prenda; `0003_promos` (#44), las tablas de promos; `0004_movimiento` (#41), la tabla de movimientos, y anota como "Conteo inicial" las cantidades que ya había; `0005_ventas` (#42), `venta`, `venta_item` y `movimiento.venta_id`. `schema.ts` describe las mismas tablas para las consultas tipadas de Drizzle; un test compara columnas y `NOT NULL` de los dos. En #10 están `catalogo`, `tipo_prenda`, `producto`, `producto_catalogo`, `foto`, `ajuste`, `sesion` e `intento_login`; `venta`, `venta_item` y `movimiento` llegaron con sus issues (#41, #42) en migraciones nuevas.
- **Seed**: `npm run seed` carga `datos/catalogo-actual.json` en una transacción si la base no tiene prendas (nunca pisa datos). Las 8 prendas sin precio quedan ocultas. El número más alto usado se guarda en `ajuste.ultimo_numero`, para no reutilizar números de prendas borradas.
- `tallas` es JSON: `{"S": null, "M": 2, "L": 0}`. Valor `null` = sin cantidad (disponible).
- Lado de un producto = lados de sus catálogos. "Todo" es una consulta, no una tabla.
- Un solo admin: el hash scrypt de la contraseña vive en `ajuste.admin_hash`. La primera contraseña sale de `ADMIN_PASSWORD` en `.env` al iniciar si no existe hash.
- Ajustes en `ajuste` (clave/valor): `whatsapp` (dígitos con código de país, como lo pide wa.me), `sinpe` (8 dígitos), `instagram`, `facebook`, `tiktok` (solo el usuario), `promo_activa` (`1`/`0`), `promo_texto` e `inventario_modo` (`apagado` si no existe, RI-01).
- Referencia = `lado` + `tipo` + `numero` con 3 cifras (`MV-130`), calculada, no guardada como texto; `numero` es único en toda la tienda y nunca se reutiliza (ver [etiquetado.md](etiquetado.md)).
- `orden = 0` en `foto` es la principal. Encuadre (#39, D-051): al encuadrar, el navegador hornea la foto 4:5 (1200 × 1500 y mini 480 × 600) desde el original y la sube con claves nuevas; `url` y `url_mini` pasan a ser la horneada y `encuadre` = `{"x":0.5,"y":0.4,"zoom":1.2,"giro":90,"original":"fotos/….webp"}` guarda cómo se hizo y el original, del que se vuelve a encuadrar. La tienda no cambia: siempre muestra `url`/`url_mini`. La cuenta vive en `lib/encuadre.ts` (la misma para la vista del editor y para el canvas). El editor lee el original desde `<ADMIN_PATH>/fotos/original?clave=` (mismo dominio, con sesión), porque un canvas no se puede exportar con una imagen de otro dominio sin CORS; el bucket sigue con CORS solo para `PUT`. Al guardar, una foto es la misma fila mientras venga del mismo original, y se borran de S3 los archivos que ninguna foto usa ya (`archivosDe` en `lib/server/producto.ts`).
- `tallas` guarda las existencias actuales y se actualiza en la misma transacción que cada `movimiento`, que es el historial (D-050). Todo pasa por `lib/server/movimientos.ts`: `mover(tx, { productoId, talla, cantidad, motivo, nota })` sube o baja una talla y anota el movimiento (no baja de 0 ni pasa de 999; si devuelve `{ error }` no escribió nada), y `anotarCambios` anota la diferencia cuando el cambio viene del formulario, de los − / + o de duplicar. Las ventas (#42) llaman `mover` dentro de la transacción de la venta, con motivo `venta` o `anulacion`.
- Agenda (#262, D-102): la cita copia día, horas y adelanto del espacio, así cerrar un espacio no borra su historia. Un índice único parcial deja una sola cita activa (solicitada o reservada) por espacio: si dos personas piden el mismo a la vez, entra una y la otra ve "Ese espacio ya no está libre". Pedir es idempotente (D-104): el formulario lleva una clave al azar (`pedido`) y la misma clave devuelve la cita que ya creó, si sigue activa y es del mismo espacio (D-105). La conexión registra la función SQL `normal()` (sin tildes ni mayúsculas, la misma `normal` de `lib/producto.ts`) para buscar citas por nombre. El layout del panel cuenta las citas por confirmar para el número sobre "Tatuajes" en el menú. Las solicitadas con más de 3 h se descartan al leer (`descartarVencidas` al inicio de cada lista y de cada pedido), sin tareas programadas. Nombre y WhatsApp de la persona solo salen en el panel; van en el respaldo diario como el resto de la base.
- Promos (#44, D-049): cada tipo usa sus columnas, el resto queda vacío. Rebaja: `precio` (nuevo) o `porcentaje`; nxm: `cantidad` (lleva) y `paga`; combo: `cantidad` y `precio` (del grupo); regalo: `cantidad` y `regalo` ("un tatuaje"). `desde` y `hasta` son días `YYYY-MM-DD` de Costa Rica; la vigencia se calcula, no se guarda. `promo_objetivo` guarda las prendas o los catálogos del alcance (`ON DELETE CASCADE`: borrar una prenda no deja filas sueltas; un `CHECK` exige uno de los dos). Las promos no se borran, se apagan. El cálculo vive en un solo módulo, `lib/promos.ts`, que usan la vista previa del panel, la bolsa (#45) y las ventas (#42). En la tienda (#45, D-054), las tarjetas y la prenda traen del servidor `rebaja` y la etiqueta, calculadas con las promos vigentes y todos los catálogos de la prenda; la bolsa recibe las promos vigentes y los catálogos de cada prenda (`/bolsa/estado`) y calcula en el navegador.
- Ventas (#42, D-052): `lib/ventas.ts` (puro) hace la cuenta con `calcular` de `lib/promos.ts`: las promos vigentes en la fecha de la venta, una línea con precio cambiado a mano fuera de promos, y el descuento de cada promo repartido entre sus unidades según el precio, para saber lo pagado por fila. Una prenda con parte de sus unidades en una promo se guarda en dos filas. `lib/server/ventas.ts` vuelve a calcular con los precios de la base y guarda venta, filas e inventario en una transacción: en `cantidades`, `mover(…, motivo 'venta', ventaId)` (si no alcanza, no se guarda nada); en `agotados`, la talla que se marcó; anular devuelve con `anulacion` los movimientos `venta` de esa venta. Las ventas no se borran.
- El resumen de ventas (#43, D-053) es SQL con agregados sobre `venta`/`venta_item`, sin las anuladas; con el volumen de una tienda pequeña no hace falta precalcular (2 años de prueba: 32 ms el año). Cada periodo va de su inicio a hoy y se compara con el mismo tramo del anterior.

## Variables de entorno

Plantilla en `.env.example` (sin valores reales):

```
ORIGIN=https://ejemplo.com
ADMIN_PATH=/panel-cambiar-esto
ADMIN_PASSWORD=solo-para-el-primer-arranque
DATABASE_PATH=/data/ortiiz.db
S3_ENDPOINT=https://<cuenta>.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=ortiiz-img
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
PUBLIC_IMG_URL=https://img.ejemplo.com
RESPALDO_BUCKET=          # ortiiz-respaldos en producción (#31)
RESPALDO_ACCESS_KEY_ID=
RESPALDO_SECRET_ACCESS_KEY=
```

En producción: `ORIGIN=https://ortiiz.com` y `PUBLIC_IMG_URL=https://img.ortiiz.com`.

## Seguridad

- Ruta del panel no adivinable + contraseña + límite de intentos (RA-01, RA-02), en `src/lib/server/auth.ts`:
  - contraseña con scrypt (N=16384, sal aleatoria) en `ajuste.admin_hash`; `ADMIN_PASSWORD` solo se usa si todavía no hay una guardada;
  - sesión: token aleatorio de 32 bytes en la cookie `sesion` (`HttpOnly; Secure; SameSite=Lax`, 30 días, solo bajo `ADMIN_PATH`); la base guarda solo su SHA-256;
  - 5 fallos por IP en 15 minutos bloquean esa IP hasta que el más viejo sale de la ventana;
  - cambiar la contraseña (`ajustes/contrasena`) pide la actual, que cuenta como intento si está mal, exige 10 caracteres o más y cierra todas las demás sesiones (D-032).
- El panel es la carpeta `src/routes/[panel]` (D-027). `hooks.server.ts` revisa en cada petición, incluidas las acciones POST, que el segmento sea `ADMIN_PATH` y que haya sesión. Si no es la dirección secreta, ninguna ruta del panel llega a correr: el GET de la página `/[panel]` deja que su layout responda el 404, y todo lo demás (otras páginas, los `+server.ts` y cualquier método) pide esa misma página con `event.fetch` y devuelve su respuesta tal cual (#102). Así un endpoint nuevo queda cubierto sin acordarse, y `e2e/guardia.e2e.ts` recorre la carpeta para comprobarlo. Con `paths.relative: false` (en `vite.config.ts`) el HTML de un 404 no cambia con la profundidad de la URL, y ese 404 es idéntico, cuerpo y cabeceras, al de cualquier página que no existe (D-057). Con la dirección correcta y sin sesión, todo lleva a `entrar` (303), menos `entrar` y el manifest (D-046). Las respuestas del panel llevan `X-Robots-Tag: noindex` y `Cache-Control: no-store`.
- La lista de productos funciona sin JavaScript: la búsqueda y el filtro van en la URL (`?q=…&filtro=…`), cada acción es un formulario que lleva esa misma URL (`?q=…&/visible`) para volver a la lista como estaba, y la confirmación de borrar es un `<dialog>` que se abre con `?borrar=N`. Con JavaScript, la búsqueda filtra mientras se escribe y el switch guarda sin recargar ni mover el foco. El panel abre en el resumen de ventas (#43).
- Etiquetas (RA-14, #40, D-048): "Etiquetas" en la lista abre `?marcar=1`, que guarda `q` y `filtro`; cada fila pasa a ser una casilla `name="n"` del único `<form id="etiquetas" method="GET">` (atributo `form`, sin anidar formularios). `productos/etiquetas` no guarda nada: lee `n` y las cantidades `c:<número>:<talla>` de la URL; `lib/etiquetas.ts` propone según el modo de inventario, aplica los límites (60 prendas, 320 etiquetas, 0 a 99 por talla) y arma hojas de 16 (4 × 4, #218). La hoja se mide en `cm` con `--cm`: en pantalla escala la vista previa al ancho (`cqi`) y al imprimir vale `1cm`. Reverso (#105, D-055): con `reverso` distinto de `no`, después de cada hoja va otra con `static/logo.webp` (3,4 cm) donde `reverso(n)` de `lib/etiquetas.ts` dice, cada fila espejada. El logo sin fondo a 1000 px queda en `design/logo-sin-fondo.png`.
- Logo (#107, D-056): `static/logo-128.webp` y `logo-256.webp` (encabezado del Inicio, pie y entrar), `favicon.png`, `icono-180/192/512.png` (panel instalable) y `og.png` salen de `design/logo-sin-fondo.png`; no hay script: se rehacen a mano si cambia el logo (los tamaños están en docs/diseno.md).
- Crear o editar una prenda (`productos/nuevo`, `productos/130`): las fotos suben directo a S3/R2 apenas se eligen (#12) y el formulario solo manda sus claves en `<input type="hidden" name="foto">`, en orden. Al guardar, el servidor revisa cada clave (formato y que no sea de otra prenda), conserva las filas de las fotos que siguen (con su encuadre), agrega las nuevas y borra de S3 las que se quitaron. Los catálogos que no son del lado de la prenda se ignoran; en el formulario se esconden con CSS (`:has`), así que funciona sin JavaScript. Sin JavaScript se pueden editar todos los campos, pero no subir fotos.
- Inventario (#19, RI-01 a RI-06, D-033): `producto.tallas` guarda la cantidad por talla (`{"S": null, "M": 2, "L": 0}`, null = sin contar = disponible). `lib/inventario.ts` es puro y lo comparten panel y tienda: `estadoTallas` (agotada, "Quedan N"), `productoAgotado` y `cambiarExistencia`. Con modo ≠ `apagado` el formulario manda `inventario=1` y `existencia:<talla>` (más `agotada` en modo agotados); si no viene `inventario`, se conservan las guardadas. En la lista, `?/existencia` cambia una talla de un toque (−/+ o switch disponible).
- Catálogos (`catalogos?lado=mujer`): el orden se cambia arrastrando el ⠿ (`lib/ordenar.ts`), con las flechas del teclado sobre el ⠿ o con Subir/Bajar en el menú de la fila; los dos primeros mandan el orden completo del lado (`?/ordenar`) y el servidor lo acepta solo si trae exactamente los catálogos de ese lado. La portada (#151) se encuadra 4:5 con `lib/components/Encuadre.svelte` (el mismo editor de las fotos de prendas, con la proporción como opción) y se hornea en el navegador (`hornear` de `lib/imagen.ts`); se sube también el original, que queda en `portada_encuadre` para volver a encuadrar. Al cambiarla o quitarla se borran de S3 la horneada y, si ya nadie lo usa, su original (`archivosDePortada`). Las fotos de Mujer y Hombre en Inicio salen igual, 2:1 (`VISTA_LADO`), y se guardan en `ajuste` con la acción `?/foto` de Ajustes; `clavesEnUso` cuenta las dos cosas para que la limpieza de sueltas no las toque. Las tarjetas piden la mini o la grande con `srcset` (`juego` de `lib/producto.ts`). El slug se fija al crear (D-031).
- Prendas de un catálogo (`catalogos/3`, debajo del formulario): cada catálogo guarda su propio orden en `producto_catalogo.orden`. Ordenar, mover y quitar son acciones aparte del formulario (`?/ordenar`, `?/mover`, `?/quitar`) y guardan al instante; los campos del formulario viven en estado propio para que esas recargas no borren lo que se está escribiendo. Agregar (`catalogos/3/agregar`) muestra las prendas del lado que faltan; la búsqueda esconde filas sin quitarlas, así lo marcado se conserva, y sin JavaScript filtra con `?q=`. La búsqueda por nombre o referencia es `coincide()` en `lib/producto.ts`, la misma de la lista de productos.
- Detrás de Caddy, adapter-node usa `ADDRESS_HEADER=X-Forwarded-For` y `XFF_DEPTH=1` (en `compose.prod.yaml`): sin eso todas las visitas compartirían la IP del proxy y el límite de intentos bloquearía a todos. Comprobado: los intentos guardan la IP del cliente, no la de Caddy.
- El servidor no arranca si falta `ADMIN_PATH` o si en producción `ADMIN_PASSWORD` sigue con el valor de ejemplo.
- CSRF: SvelteKit valida `Origin` en formularios; las acciones del panel son form actions.
- Fotos (#12):
  - El navegador comprime a WebP (1500 px + miniatura de 600 px; D-067) y pide a `ADMIN_PATH/fotos` (solo con sesión) dos URLs firmadas para PUT.
  - Cada URL vence en 5 min y firma `content-type: image/webp`, el tamaño exacto declarado (máx. 2 MB) y `cache-control` de un año. Cualquier otro tipo o tamaño da 403 en S3.
  - La clave (`fotos/<aleatorio>.webp`) la elige el servidor. `foto.url` y `foto.url_mini` guardan la clave; la dirección pública es `PUBLIC_IMG_URL/<clave>`.
  - Al borrar una foto o una prenda se borra primero la fila y después los archivos: si S3 falla queda un archivo suelto, nunca una foto rota.
  - Limpieza (#133): la misma revisión de cada hora que mide el espacio lista `fotos/` y borra lo que la base no usa (`clavesEnUso`: fotos, minis, originales encuadrados y portadas) si tiene más de 45 días (más que los 30 de los respaldos, D-069), de a una y nunca en la revisión del arranque: subidas que no se guardaron y borrados que fallaron. Si sobraría más de la mitad del bucket (y más de 10), no borra nada y lo deja en el log: así una base vacía o mal restaurada no se lleva las fotos.
  - Purga (#133): con `CLOUDFLARE_ZONA_ID` y `CLOUDFLARE_TOKEN_CACHE` (token solo con *Zone · Cache Purge* de la zona), `borrarObjeto` pide a Cloudflare sacar de la caché la dirección de cada archivo borrado. Si falla, solo queda en el log.
  - El bucket necesita CORS que permita `PUT` desde `ORIGIN` con los encabezados `content-type` y `cache-control`. En desarrollo lo pone `s3-init`; en R2 se configura en Cloudflare (#30).
- Validación de entradas en el servidor (precios enteros ≥ 0, textos con largo máximo).
- Encabezados (Caddy, #30, #127): `Strict-Transport-Security` (1 año, con subdominios), `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-site` (#136), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (sin cámara, micrófono, ubicación ni pagos). Sin el encabezado `Server`.
- CSP completa (#129): la arma SvelteKit (`csp` en `vite.config.ts`, modo `auto`), con un nonce nuevo en cada página para sus scripts y para el del tema en `app.html` (`%sveltekit.nonce%`). Todo `'self'`, salvo los estilos en atributos (`style-src-attr 'unsafe-inline'`, los usa Svelte), el hash de `this.__e=event` en `script-src` (`'unsafe-hashes'`: Svelte lo pone en las `<img>` con `onerror`, D-069), `data:` y `blob:` en imágenes (vistas previas del panel), `frame-ancestors 'none'` y `object-src 'none'`. `hooks.server.ts` suma el origen de `PUBLIC_IMG_URL` a `img-src` y, solo en el panel de verdad, el de `S3_ENDPOINT` a `connect-src` (`lib/server/csp.ts`; lleva el ID de la cuenta, D-069), así ninguna dirección del entorno va al repo. Caddy ya no manda CSP. La E2E de la guardia compara las respuestas sin el nonce y `csp.e2e.ts` recorre la tienda y el panel sin errores de CSP.
- `.env` fuera del repo. El repo es público.
- Caddy corta las conexiones lentas a propósito (10 s para los encabezados, 30 s para el cuerpo, 60 s para responder, 2 min de espera) y rechaza peticiones de más de 1 MB con 413: los formularios pesan unos KB y las fotos suben directo a R2 (#127). Tampoco manda `Server` ni `Via`.
- Servidor: solo SSH con llave, sin root, dos firewalls, fail2ban, actualizaciones automáticas y contenedores sin privilegios (ver Servidor).

## Respaldo

Respaldo diario de la base a R2 (#31, RNF-05, D-037):

- **Quién lo hace**: la app misma (`src/lib/server/respaldo.ts`). Al arrancar y cada hora revisa si ya respaldó hoy (hora de Costa Rica). Si no, copia la base en caliente con la API de respaldo de SQLite y la sube a `respaldos/AAAA-MM-DD.db`. Si falla, lo intenta de nuevo a la hora siguiente y lo deja en el log (`docker compose -f compose.prod.yaml logs app`). En el droplet no hay cron ni más programas.
- **Si falla varios días** (#215): `estadoRespaldo()` da el último respaldo y si está atrasado (el de ayer todavía vale). El layout del panel lo pasa a todas las pantallas, que muestran un aviso arriba, y Ajustes dice cuándo fue el último. Sin `RESPALDO_BUCKET` no avisa.
- **Dónde queda**: en el bucket privado `ortiiz-respaldos`, sin dominio ni acceso público (leer sin firma da error). Usa su propio token (*Object Read & Write* solo de ese bucket): el de fotos no puede leer los respaldos, ni el de respaldos las fotos.
- **Retención**: una regla de ciclo de vida del bucket borra lo que está bajo `respaldos/` a los 30 días. Se configura en Cloudflare, no en el código.
- **Claves**: `RESPALDO_BUCKET`, `RESPALDO_ACCESS_KEY_ID` y `RESPALDO_SECRET_ACCESS_KEY` en el `.env` (sin `RESPALDO_BUCKET` no se respalda, como en desarrollo). Se ponen o cambian con `ssh -t ortiiz@ortiiz.com 'cd ~/ortiiz-moda && sh scripts/env-claves.sh respaldos'`. Lo mismo con `fotos` para el token de `ortiiz-img`. El script revisa que las claves tengan el formato de R2 antes de guardarlas y reinicia la app.

**Restaurar** (probado con la producción en local y con un respaldo real bajado de R2):

1. En Cloudflare → R2 → `ortiiz-respaldos` → `respaldos/`, descargar el día que se quiere.
2. Copiarlo al droplet: `scp 2026-12-14.db ortiiz@ortiiz.com:/tmp/`.
3. En el droplet: `ssh ortiiz@ortiiz.com 'cd ~/ortiiz-moda && sh scripts/restaurar.sh /tmp/2026-12-14.db'`. El script para la app, guarda la base actual en el volumen como `antes-<fecha>-ortiiz.db`, pone el respaldo y vuelve a arrancar.
4. Revisar el panel. Las fotos no se tocan (viven en `ortiiz-img`): una prenda borrada después del respaldo vuelve sin las fotos que se hayan borrado con ella.

## Pruebas

- **Vitest**: referencias y números, migraciones (SQL igual a `schema.ts`), seed con los datos reales, `whatsapp.ts`, `inventario.ts`, auth (hash, límite de intentos), validaciones.
- **Playwright** (#27, `npm run test:e2e`, celular 375 px, `e2e/tienda.e2e.ts`): flujo de compra (Inicio → catálogo → prenda → bolsa → el link de WhatsApp lleva al número de la tienda con exactamente el mensaje que se ve) y flujo del panel (entrar → crear prenda → sale en la tienda → ocultarla → ya no sale, 404). `e2e/promos.e2e.ts` (#44): crear un 3×2 y apagarlo sin JavaScript, y la vista previa al escribir. Corre con el Edge de la compu (`channel: 'msedge'`, no descarga navegadores). `playwright.config.ts` construye la app y la arranca en el puerto 4173 con `scripts/e2e-servidor.ts`, que arma una base temporal nueva (en la carpeta temporal del sistema) con las 161 prendas y un WhatsApp de prueba: nunca toca la base de desarrollo. La contraseña y la ruta del panel de prueba están en `e2e/datos.ts` y solo sirven para esa base.
- Sin CI en GitHub (no gastar créditos): las pruebas se corren con `npm test` antes de cada PR, y `npm run test:e2e` cuando el cambio toca la tienda o el panel.
