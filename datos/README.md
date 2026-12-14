# Datos reales del catálogo

`catalogo-actual.json` reúne los productos que la dueña publica hoy en sus dos catálogos (flipbooks de Heyzine). Sirve para dos cosas: como datos de prueba realistas y como carga inicial de la tienda.

- **De dónde salen.** El catálogo de Mujer se extrajo del texto del PDF (79 páginas). El de Hombre se leyó de las páginas, porque su PDF es solo imagen.
- **Qué contiene.** Son 160 productos: 126 de Mujer y 34 de Hombre, en 11 catálogos. Cada producto trae lado, tipo, nombre, catálogo, precio en colones, promo, tallas, colores, tela, estado (`disponible`, `apartado` o `encargo`) y la página de origen.
- **Referencias nuevas.** Cada producto tiene la referencia del estándar de [docs/etiquetado.md](../docs/etiquetado.md): lado + tipo + número único.
- **Datos incompletos.** 8 productos no traen precio en el catálogo actual (no tienen campo `precio`). Algunos nombres son genéricos ("Conjunto para dama (modelo 2)") porque en el PDF solo había una foto y un precio. La dueña los completa en el panel.
- **Sin datos personales.** No se copió el nombre de la dueña, el número de SINPE, la ubicación ni las redes que aparecen en los PDF. Esos datos se cargan en Ajustes del panel, nunca en el repo.
- **Sin fotos.** Solo se extrajo el texto. Las fotos se suben desde el panel con las originales (#1).
