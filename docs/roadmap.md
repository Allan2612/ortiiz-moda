# Roadmap y estado

Fuente de verdad del avance: los **issues y milestones de GitHub**. Este doc da el mapa y el estado actual; se actualiza al terminar cada tarea (ver CLAUDE.md).

## Estado actual

**Fecha:** 2026-12-14
**Fase:** 0 · Preparación → 1 · Diseño
**Hecho:** plan, documentación base, repo público, issues de todo el proyecto.
**En curso:** nada.
**Sigue:** #3 Figma: sistema visual, y #4 direcciones visuales.
**Bloqueos:** #1 material de la marca (logos, contacto) y #2 cuentas: ambos dependen de la dueña. El diseño puede empezar con el logo de los PDF como referencia.

## Fases

Las fases 2 a 4 pueden avanzar en paralelo una vez aprobado el diseño: la base técnica (#8-#12) no depende del diseño, solo #13 lo necesita.

```
1 Diseño ─────────▶ #7 aprobado ─┐
2 Base #8-#12 (en paralelo) ─────┼─▶ #13 componentes ─▶ 3 Panel ─▶ 4 Tienda ─┐
0 Preparación ─▶ 5 Despliegue (cuando existan las cuentas) ──────────────────┴─▶ 6 Lanzamiento
```

### 0 · Preparación
| # | Issue | Quién |
|---|---|---|
| #1 | Material de la marca y datos de contacto | Dueña |
| #2 | Cuentas de Cloudflare y DigitalOcean | Dueña + equipo |

### 1 · Diseño
| # | Issue | Depende de |
|---|---|---|
| #3 | Figma: archivo y sistema visual | |
| #4 | Figma: 2-3 direcciones visuales | #3 |
| #5 | Figma: pantallas de la tienda | #4 |
| #6 | Figma: pantallas del panel | #3 |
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

### 6 · Lanzamiento
| # | Issue | Depende de |
|---|---|---|
| #32 | Cargar productos actuales | #1, #30 |
| #33 | Pruebas en celulares reales | #32 |
| #34 | Guía corta para la dueña | #33 |
| #35 | Lanzamiento: link y retirar flipbooks | #32-#34 |
| #36 | README de portafolio con capturas | #35 |

## Historial

| Fecha | Qué pasó |
|---|---|
| 2026-12-14 | Revisión de los flipbooks actuales; plan, documentación, repo y 36 issues creados |
