# 19. Prompts de arte para la web

Piezas para generar con Nano Banana Pro y subir a la web pública (`site/`). Cada pieza tiene un hueco
(`data-art`) en `site/index.html`. Mientras no exista la imagen, la web usa sus dibujos en SVG; al
subirla y listarla en `site/art.json`, la reemplaza sola, con variante clara y oscura. No hay que tocar
el código.

Estilo y reglas heredados de [11-prompts-de-imagen.md](11-prompts-de-imagen.md): 3D suave tipo arcilla,
sin texto, sin logos, sin rostros realistas, colores de `src/ui/theme.ts`.

## Cómo subir una pieza

1. Genera la imagen y conviértela a WebP (calidad 85). Nombre: `<hueco>.webp` y `<hueco>-dark.webp`.
2. Guárdala en `site/img/art/`. Las capturas de la app **no** van al repositorio, pero este arte sí.
3. Añade la entrada en `site/art.json`:

```json
{
  "version": 1,
  "slots": {
    "hero-backdrop": {
      "light": "img/art/hero-backdrop.webp",
      "dark": "img/art/hero-backdrop-dark.webp",
      "alt": "",
      "width": 2400,
      "height": 1400
    }
  }
}
```

4. `alt` vacío si es decorativa. `width` y `height` son los reales del archivo.
5. Comprueba claro, oscuro y móvil de 390 px, y que el texto siga legible encima.

## Bloque común de estilo (pégalo al inicio de cada prompt)

```text
Modern soft 3D illustration, clay-like matte material, rounded geometry with generous corner radii,
smooth gradients, no outlines, no strokes, no textures, no film grain. Primary gradient on key
objects: linear from #4F46E5 (top-left) to #7C3AED (bottom-right). Soft tints: #EEF2FF, #A5B4FC,
shaded sides #3730A3. Small accents only: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899.
Round avatar pins: circular disc with a colored ring, small triangular tail, flat minimal cartoon
person bust inside (round head, solid hair, two dot eyes, tiny smile). Soft daylight from the top-left,
cool indigo-tinted soft shadows, never hard black. Bright, airy, premium, friendly.
Do not include: any text, letters, numbers, logos, watermarks, user-interface chrome, status bars,
photographs, realistic human faces, hands, neon colors, stock-photo look.
```

Para la variante oscura añade al final: `Night version: deep navy #0B1020 mood, surfaces #131A2E and #1B2340,
primary glow #8B93FF, soft cool rim light instead of daylight, same objects and composition.`

## 1. `hero-backdrop` · fondo del hero

Archivo `hero-backdrop(.webp|-dark.webp)` · 2400 × 1400 · **fondo opaco** · dónde: detrás de todo el hero,
a pantalla completa, con el borde inferior desvanecido por código.

```text
[bloque común] Wide atmospheric background for a website hero: a calm floating archipelago of
translucent isometric map tiles (rounded slabs with soft roads, tiny parks and ponds) drifting at
different depths, soft indigo-to-pink light bloom in the upper right, a few out-of-focus glass
spheres, thin dotted routes arcing between tiles. Keep the left 45 percent of the canvas almost empty
and low contrast (a smooth #F7F7FB to #E9E7FF gradient) because a headline sits there; put the visual
interest in the right 55 percent. Soft depth of field, subtle. Exactly 2400 x 1400, opaque background,
no transparency.
```

## 2. `chapter-1` a `chapter-5` · láminas de los capítulos

Archivos `chapter-N(.webp|-dark.webp)` · 800 × 800 · **PNG con transparencia** · dónde: encima del
número de cada capítulo de la historia, se muestran a unos 190 px (800 es para pantallas retina).

```text
[bloque común] Single floating object group, centered, 14 percent empty transparent margin, fully
transparent background with alpha 0 outside the illustration, soft shadows rendered as semi-transparent
pixels fading to alpha 0, clean anti-aliased edges, no floor plane, no backdrop. Exactly 800 x 800 PNG-32.
Subject: <ver abajo>.
```

- **chapter-1 (círculo):** a glowing ring of four small avatar pins (coral, emerald, sky, pink) floating
  around one larger purple gradient pin, thin dotted arcs joining them, a soft translucent circle on the
  ground under all of them.
- **chapter-2 (ruta):** one isometric map tile with a glowing dotted route that bends along the streets,
  a single avatar pin halfway along it with a short motion trail behind, small sparkle stars.
- **chapter-3 (chat):** three floating chat bubbles of different sizes, one with three typing dots, one
  with a small abstract sound-wave bar, one with a tiny photo thumbnail made of a sun and hills; a small
  location pin tucked under the biggest bubble; a round sticker with a smiling sun.
- **chapter-4 (pausa):** a rounded shield with a big pause symbol (two bars), an avatar pin desaturated to
  grey leaning against it, a soft glow ring, tiny sparkle stars.
- **chapter-5 (siete días):** a row of seven rounded calendar tiles fading in opacity from solid on the
  right to almost glass on the left, the two oldest dissolving into small floating particles, a thin
  dotted route running across them. No numbers or letters on the tiles.

## 3. `install-device` · teléfono de la instalación

Archivo `install-device(.webp|-dark.webp)` · 1200 × 2400 (1:2) · **PNG con transparencia** · dónde:
columna derecha de «Llévala en tu teléfono», a unos 300 px de ancho. Sustituye al teléfono dibujado.

```text
[bloque común] A modern smartphone floating upright with a slight 8 degree tilt, thin dark frame, the
screen filled with an abstract isometric city map (soft blocks, roads, park, pond) and three avatar pins
with a faint pulse ring under one of them, brand gradient glow behind the device. The screen shows no
text, no icons, no status bar, no notch details. No device brand marks. Fully transparent background
(alpha 0) outside the phone and its soft glow, soft shadow below as semi-transparent pixels. Exactly
1200 x 2400 PNG-32.
```

Nota: es arte, no una captura. Cuando haya capturas reales y limpias de la app, pueden sustituirla.

## 4. `final-backdrop` · fondo del cierre

Archivo `final-backdrop(.webp|-dark.webp)` · 2400 × 1000 · **fondo opaco** · dónde: detrás del cierre
«Tu gente, siempre a la vista», a todo el ancho, con el borde inferior desvanecido.

```text
[bloque común] Wide closing scene: a vast soft isometric map plain seen from a low angle, many thin
dotted routes in #A5B4FC converging from the left and right edges toward one large glowing purple
gradient pin in the horizontal center, with five small avatar pins following the routes, concentric
soft pulse rings on the ground around the big pin, warm pink dusk glow on the horizon. Keep the top
40 percent of the canvas calm and low contrast (smooth #F7F7FB to #EDE9FE gradient) for a headline, and
leave the exact center of the lower area free of detail where a button sits. Exactly 2400 x 1000,
opaque background.
```

## Estado

Ninguna pieza subida todavía: la web usa los dibujos SVG. La imagen para compartir (`site/img/og.png`,
1200 × 630) ya está hecha con los mismos dibujos; se puede sustituir por una generada.
