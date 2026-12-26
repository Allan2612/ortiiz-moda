# Referencias y etiquetas

El estándar para identificar cada prenda: en la tienda, en el panel, en WhatsApp y en la etiqueta física. Decisión D-016.

## Formato

```
M V - 130
│ │   └── número único de la prenda (nunca se repite ni se reutiliza)
│ └────── tipo de prenda
└──────── lado: M = Mujer, H = Hombre
```

**MV-130** se lee "Mujer, vestido, número 130".

- **El número es la llave.** Es único en toda la tienda, no solo dentro de un tipo o catálogo. Una clienta puede escribir "quiero la 130" y no hay confusión. En el panel se busca escribiendo solo `130`.
- **Las letras son una ayuda a la vista.** Con solo mirar la etiqueta, la dueña sabe qué prenda es y de qué lado.
- El número tiene 3 cifras (`001`…`999`) y pasa solo a 4 (`1000`) cuando haga falta.
- La referencia **no cambia nunca**. Si la prenda cambia de catálogo, se pasa a otra temporada o se corrige el tipo, la etiqueta ya impresa sigue sirviendo. Si la prenda se borra, su número no se vuelve a usar.

## Tipos de prenda

La misma letra significa lo mismo en Mujer y en Hombre.

| Letra | Tipo | Ejemplos |
|---|---|---|
| A | Abrigo / suéter | abrigo, cárdigan, sudadera |
| B | Blusa / top / body | blusa, crop top, body, corset |
| C | Camisa de botones | camisa de botones, camisa a cuadros |
| E | Enterizo / mono | enterizo, mono, jumpsuit |
| F | Falda | falda, short enagua |
| J | Conjunto (juego) | conjunto de 2 piezas, conjunto deportivo |
| P | Pantalón / jogger | pantalón, cuerina, palazo, jogger |
| R | Baño y playa | bikini, salida de baño, bata |
| S | Short | short, bermuda |
| T | Camiseta / polo | camiseta estampada, tipo polo |
| V | Vestido | vestido casual, de gala, largo |
| X | Accesorio | sombrero, faja, medias, joyería, bolso |

Agregar un tipo nuevo es un ajuste del panel, no un cambio de código: se elige una letra libre y se le pone nombre.

## Por qué no va el catálogo en la referencia

La idea inicial era que la letra fuera el catálogo, por ejemplo **MV = Mujer Verano**. No se hace así por tres razones:

1. **Una prenda puede estar en varios catálogos** (Verano y Básicos, por ejemplo). Con el catálogo en el código no se sabría qué letra ponerle.
2. **Los catálogos cambian cada temporada.** "Navidad" desaparece en enero y la prenda que sobra pasa a "Básicos". La etiqueta ya cosida tendría una letra equivocada.
3. **Los catálogos actuales ya muestran el problema.** En el de Hombre hay varias "Referencia 001": una en Camisas, una en Tipo polo, una en Joggers y una en Shorts. Además, dentro de Tipo polo, tres prendas distintas tienen todas "Referencia 001".

El tipo de prenda, en cambio, no cambia nunca: un vestido sigue siendo un vestido.

## Talla y color

No van en la referencia. **Una referencia = un modelo.** Si el mismo modelo viene en M y en L, es una sola referencia con dos tallas, y la talla va aparte en la etiqueta y en la venta (`MV-130 · M`).

Si un mismo modelo viene en colores que se venden por separado y se quiere llevar la cuenta por color, se crea una referencia por color. Por ejemplo, `HS-120` es el short cargo negro y `HS-121` el short cargo beige.

## Cómo se asigna

1. Al crear un producto se elige el lado y el tipo. El panel propone la referencia con el siguiente número libre, por ejemplo `MV-161`.
2. Se puede editar al crear, por si la prenda ya tenía una etiqueta escrita. El panel avisa si el número ya está usado.
3. Una vez guardada, la referencia queda fija. Cambiarla pide confirmación y avisa que hay que reimprimir la etiqueta.

## Etiqueta física

La etiqueta colgante mide 4 × 6 cm y se imprime desde el panel en hojas carta (16 por hoja, 4 × 4). Se imprime una por unidad, con su talla:

```
┌──────────────────────┐
│ ORTIIZ · MODA STUDIO │
│                      │
│      MV-130          │  ← grande, se lee a un metro
│                      │
│ Vestido color café   │
│ TALLA                │
│ M           ₡3.500   │  ← la talla también grande
└──────────────────────┘
```

- **Talla:** en grande abajo a la izquierda, porque es lo primero que busca la clienta en el colgador. "Única" va un poco más chica para que quepa junto al precio. El nombre siempre reserva dos líneas, así el código queda a la misma altura en todas las etiquetas (#218).
- **Precio:** el de lista. Las promociones (3×2, rebajas) no se imprimen, porque cambian.
- **Elegir qué imprimir:** el panel deja marcar productos y cantidad de etiquetas por talla. Si el inventario está activo, propone una etiqueta por unidad en existencia.
- **Idea para más adelante:** un código QR que abra la prenda en la tienda. No va en v1 porque exige una librería nueva.

## Datos actuales con su referencia propuesta

[`datos/catalogo-actual.json`](../datos/catalogo-actual.json) tiene los 161 productos de los dos catálogos actuales con su referencia asignada (`MV-001`…`MB-161`). Cuando el catálogo anterior traía una referencia, aparece en `ref_anterior`.
