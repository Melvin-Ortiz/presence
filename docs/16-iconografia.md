# Iconografía

Dos familias de íconos, dibujadas en código (vectores con `react-native-svg`), sin imágenes. Una
sola geometría por ícono en `src/ui/icons/shapes.ts`; la dibujan dos componentes.

| Familia | Componente | Cuándo | Look |
| --- | --- | --- | --- |
| Principal | `GlassIcon` | 36 px o más; filas de listas, tarjetas, encabezados | Cristal facetado: cuatro tonos, luz de rebote, faceta, brillo curvo, borde de luz y gema ámbar. Sin sombras proyectadas. |
| Secundaria | `LineIcon` | Menos de 36 px; botones, campos, insignias, controles | Cristal lineal: trazo en degradado índigo a violeta, relleno de vidrio y gema ámbar. Con un `color` que no es el de marca (blanco en un botón, rojo en lo destructivo) conserva el dibujo en ese color. |

## Cómo se usa

- `Icon` (en `src/ui/components.tsx`) elige la familia por tamaño. Si el nombre de Ionicons no
  tiene dibujo, dibuja el glifo de Ionicons de siempre (flechas, chevrons, cerrar, añadir...).
- `GlyphIcon` reemplaza el patrón "disco de color suave + ícono": con dibujo, muestra el cristal
  solo; sin dibujo, conserva el disco.
- `shapeFor` (`src/ui/icons/map.ts`) traduce nombres de Ionicons a dibujos; `-outline` y `-sharp`
  comparten el dibujo.
- Tonos del cristal: `brand`, `danger`, `ok`, `warn`, `neutral` (`palette.ts`).

## Añadir un ícono

1. Dibújalo en la cuadrícula de 48 en `shapes.ts` con las partes `b` (cuerpo), `a` (gema),
   `w` (blanco), `m` (trazos interiores) y `n` (trazos que salen del cuerpo).
2. Los dos destellos blancos (`s`) solo van en íconos con una superficie amplia y lisa arriba a la
   izquierda; ambos puntos deben quedar dentro del cuerpo.
3. Añade el nombre de Ionicons al mapa en `map.ts`.
4. Míralo en la galería de la vista previa (`npm run preview:web`, ruta `/icons`) en claro y
   oscuro, y en 20 px.

Nada usa filtros SVG ni modos de mezcla: todo son degradados y recortes, para que se vea igual en
Android, iPhone y web.

## Regla: un icono no se repite en una pantalla

En una misma pantalla no puede haber dos dibujos iguales. Si dos conceptos comparten dibujo, a uno se le da otro nombre de Ionicons (hay dibujos alternos: `grupo`, `estrella`, `arena`, `objetivo`, `contraste`, `escudoLlave`, `chatDoble`, `carpeta`, `cubo`).

Excepción: los glifos que se repiten por datos (uno por fila: batería de cada miembro, estado de cada permiso, enlace externo de cada licencia, chips de audiencia, vista previa del chat) usan el glifo simple con `<Icon plain />`. Así la pantalla no repite ningún dibujo.

Para revisar: en la vista previa web cada icono lleva `data-testid="icon-<dibujo>:<nombre Ionicons>"`.
