# Datos reales del catálogo

`catalogo-actual.json` reúne los productos que la dueña publica hoy en sus dos catálogos (flipbooks de Heyzine). Sirve para dos cosas: como datos de prueba realistas y como carga inicial de la tienda.

- **De dónde salen.** El catálogo de Mujer se extrajo del texto del PDF (79 páginas). El de Hombre se leyó de las páginas, porque su PDF es solo imagen.
- **Qué contiene.** Son 161 productos: 127 de Mujer y 34 de Hombre, en 11 catálogos. Cada producto trae lado, tipo, nombre, catálogo, precio en colones, promo, tallas, colores, tela, estado (`disponible`, `apartado` o `encargo`) y la página de origen.
- **Referencias nuevas.** Cada producto tiene la referencia del estándar de [docs/etiquetado.md](../docs/etiquetado.md): lado + tipo + número único.
- **Datos incompletos.** 8 productos no traen precio en el catálogo actual (no tienen campo `precio`). Algunos nombres son genéricos ("Conjunto para dama (modelo 2)") porque en el PDF solo había una foto y un precio. La dueña los completa en el panel.
- **Revisado contra los originales** (#205, 2026-12-18): cada prenda se comparó con su página del catálogo, texto y foto. `MB-161` se agregó en esa revisión, por eso su número no sigue el orden de las páginas. Siete prendas por encargo no tienen talla porque en la foto no se lee: `MJ-101`, `MJ-102`, `MJ-103`, `MJ-108`, `MJ-109`, `MV-114` y `MV-115`.
- **Sin datos personales.** No se copió el nombre de la dueña, el número de SINPE, la ubicación ni las redes que aparecen en los PDF. Esos datos se cargan en Ajustes del panel, nunca en el repo.
- **Sin fotos.** Solo se extrajo el texto. Las fotos se suben desde el panel con las originales (#1).
