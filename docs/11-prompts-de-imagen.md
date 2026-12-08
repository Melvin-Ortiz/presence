# Prompts de imágenes (ilustraciones, logo e iconos)

Cada prompt de este documento es **completo por sí solo**: lleva la escena con medidas y colores,
el estilo, las especificaciones técnicas y la lista de lo que no debe aparecer. No hay que añadir
nada ni combinar bloques. Están en inglés porque los generadores de imágenes siguen mejor las
instrucciones así. Donde corresponde hay **una versión por tema** (claro y oscuro), con los colores
exactos de la paleta de la app (`src/ui/theme.ts`).

## Cómo usarlos

1. Copia el contenido del bloque `text` completo, sin recortar ni reordenar.
2. Pega en un generador gratuito (Microsoft Designer o Bing Image Creator, Ideogram o Leonardo en sus planes gratuitos).
3. Pide el tamaño indicado. Si el generador solo ofrece relaciones fijas, usa la más cercana y recorta al tamaño exacto sin deformar.
4. **Fondo transparente.** Todas las ilustraciones se piden en PNG con canal alfa y sin fondo, y cada prompt lo especifica con detalle (alfa 0 fuera del dibujo, sombras y brillos que se desvanecen hasta transparente, bordes sin halo). Comprueba el resultado: abre el PNG en un visor que muestre el damero de transparencia o súbelo a un fondo del color de la pantalla. Si el generador no entrega transparencia real (verás un fondo blanco, gris o un damero pintado), usa el **plan B** de más abajo.
5. Guarda con el nombre del archivo indicado en `assets/images/illustrations/` y avísame: la conecto en su pantalla, eligiendo la versión según el tema del teléfono.

### Plan B: el generador no da transparencia

Pega el prompt completo y **sustituye** todo el texto desde `Background: fully transparent` hasta
`...clearly visible against #F7F7FB.` (tema claro) o `...clearly visible against #0B1020.` (tema
oscuro) por este párrafo, tal cual, y cambia además `PNG-32 with transparency` por `PNG`:

```text
Background: one perfectly flat, uniform, solid pure magenta #FF00FF filling every pixel that is not part of the illustration, with no gradient, no vignette, no shadow cast onto the background, no glow bleeding into the background, no texture, no noise and no floor plane. No object in the illustration may use magenta or any pink close to #FF00FF, and the edges of every object are crisp with no magenta spill or fringe on them.
```

Después quita el magenta: en remove.bg (gratis) sube el PNG y descarga el resultado, o en
cualquier editor usa «varita mágica» con tolerancia 0 sobre `#FF00FF`, bórralo y exporta como
PNG-32. Si usas Plan B, las sombras y brillos suaves del prompt quedan fuera: se pierde el
resplandor del tema oscuro, que es esperable.

Colores de referencia: tema claro, fondo `#F7F7FB`, tarjeta `#FFFFFF`, degradado `#4F46E5` → `#7C3AED`.
Tema oscuro, fondo `#0B1020`, tarjeta `#141A2E`, degradado `#6366F1` → `#8B5CF6`.

Hoy las ilustraciones de la presentación se dibujan con código, así que la app funciona sin estas imágenes.

Resumen de fondos: ilustraciones (secciones 1 a 3) → **transparente**, 20 archivos. Iconos 4.3, 4.5 y 4.6 → **transparente**. Iconos 4.2 y 4.4 → **opaco** a propósito (el sistema lo exige). 4.1 → blanco plano, solo como referencia.

---

## 1. Presentación (onboarding), 3 pantallas × 2 temas

### 1.1 «Mira dónde está tu gente»

- **Dónde va:** Onboarding, pantalla 1
- **Archivo:** onboarding-1.png
- **Tamaño:** 1200 × 1000 px

**Tema claro** → `onboarding-1.png`

```text
Illustration for the welcome screen of a private location-sharing app. Center: one isometric map
tile, a rounded-square slab drawn in true isometric projection (30 degree axes), 62 percent of the
canvas width, slab thickness 6 percent of the canvas width, corner radius 8 percent of the slab
width. Top surface color #EEF0F6. Slab sides use a vertical gradient from #4F46E5 to #3730A3. On the
top surface: two main roads crossing diagonally in #FFFFFF, each 4 percent of the slab width wide,
plus six thin minor streets in #FFFFFF at 1.5 percent width forming a loose grid, one rounded park
patch in #BBF7D0 at the back-left of the tile (about 18 percent of the slab width), and one small
oval pond in #BAE6FD at the front-right. Four round avatar pins stand on the tile, positioned at the
back-left, back-right, front-left and front-right of the tile. Each pin is a circular disc of 9
percent of the canvas width in diameter, with a 6 px ring in the pin color, a small triangular tail
pointing down to the street, and a short soft shadow. Inside each disc is a flat, simplified,
minimal flat cartoon person bust: round head, solid-color hair shape, two small dark dot eyes, a
tiny smile, no nose detail. Pin colors and people: back-left coral #F97316 ring, medium-brown skin,
short black hair; back-right emerald #10B981 ring, light skin, long auburn hair; front-left sky
#0EA5E9 ring, dark-brown skin, curly black hair; front-right pink #EC4899 ring, tan skin, blonde bob
hair. In the exact center of the tile stands one larger location pin, 18 percent of the canvas width
tall, filled with the primary gradient #4F46E5 to #7C3AED, with a white circular hole in its head, a
gloss highlight at the top-left, and three concentric flat pulse rings on the tile surface around
its base in #7C3AED at 22, 12 and 6 percent opacity, ring radii 8, 13 and 18 percent of the slab
width. Four thin dotted arcs, 3 px dashes in #A5B4FC, connect the base of the central pin to the
base of each avatar pin, each arc rising about 6 percent of the canvas height above the tile. Three
tiny sparkle stars (four-point, 2 percent of the canvas width) float above the tile at the top-left,
top-right and upper-center. Rendering style: modern soft 3D illustration, clay-like matte material,
rounded geometry with generous corner radii, smooth gradients, no outlines, no strokes, no textures,
no noise, no film grain. Primary gradient on key objects: linear from #4F46E5 (top-left) to #7C3AED
(bottom-right). Secondary tints: #EEF2FF for soft surfaces, #A5B4FC for highlights, #3730A3 for
shaded sides. Accent colors, used sparingly and only on small elements: coral #F97316, emerald
#10B981, sky #0EA5E9, pink #EC4899. Soft daylight coming from the top-left at about 45 degrees,
gentle and diffuse; cast shadows are short, cool indigo-tinted (#4F46E5 at 12 percent opacity) and
very soft-edged; no hard black shadows. Bright, airy, clean, friendly. Technical: exactly 1200 x
1000 pixels, PNG-32 with transparency. Background: fully transparent, an alpha channel with alpha 0
(0 percent opacity) in every pixel that is not part of the illustration. The file must be a PNG-32
with an alpha channel (RGBA), not a PNG with a painted background. There must be no background
color, no white or black or grey fill, no checkerboard pattern drawn into the pixels, no gradient,
no vignette, no floor plane, no horizon, no sky, no backdrop panel and no frame. Soft shadows under
objects and soft glows around objects are part of the illustration: render them as semi-transparent
pixels that fade smoothly to alpha 0 at their outer edge, so that no halo, fringe, outline or
colored box remains when the image is placed on any flat color. The edges of every object are
cleanly anti-aliased with no white, black or #F7F7FB fringe. The image will be placed on a screen
whose background is #F7F7FB, so every object must stay clearly visible against #F7F7FB. Composition:
single subject group centered horizontally, optical center at 50 percent of the width and 47 percent
of the height, at least 12 percent empty transparent margin on every side, nothing cropped by the
canvas edge. Do not include: any text, letters, numbers, words, captions, logos, brand marks,
watermarks, signatures, user-interface chrome, phone status bars, buttons, device screenshots,
photographs, realistic human faces, hands, fingers, extra limbs, duplicated objects beyond the
counts stated, cut-off objects, harsh black outlines, neon colors, any opaque background, any
backdrop shape behind the subject, stock-photo look.
```

**Tema oscuro** → `onboarding-1-dark.png`

```text
Illustration for the welcome screen of a private location-sharing app. Center: one isometric map
tile, a rounded-square slab drawn in true isometric projection (30 degree axes), 62 percent of the
canvas width, slab thickness 6 percent of the canvas width, corner radius 8 percent of the slab
width. Top surface color #1C2340. Slab sides use a vertical gradient from #6366F1 to #4338CA. On the
top surface: two main roads crossing diagonally in #2A3352, each 4 percent of the slab width wide,
plus six thin minor streets in #2A3352 at 1.5 percent width forming a loose grid, one rounded park
patch in #14532D at the back-left of the tile (about 18 percent of the slab width), and one small
oval pond in #1E3A5F at the front-right. Four round avatar pins stand on the tile, positioned at the
back-left, back-right, front-left and front-right of the tile. Each pin is a circular disc of 9
percent of the canvas width in diameter, with a 6 px ring in the pin color, a small triangular tail
pointing down to the street, and a short soft shadow. Inside each disc is a flat, simplified,
minimal flat cartoon person bust: round head, solid-color hair shape, two small dark dot eyes, a
tiny smile, no nose detail. Pin colors and people: back-left coral #F97316 ring, medium-brown skin,
short black hair; back-right emerald #10B981 ring, light skin, long auburn hair; front-left sky
#0EA5E9 ring, dark-brown skin, curly black hair; front-right pink #EC4899 ring, tan skin, blonde bob
hair. In the exact center of the tile stands one larger location pin, 18 percent of the canvas width
tall, filled with the primary gradient #6366F1 to #8B5CF6, with a white circular hole in its head, a
gloss highlight at the top-left, and three concentric flat pulse rings on the tile surface around
its base in #8B5CF6 at 22, 12 and 6 percent opacity, ring radii 8, 13 and 18 percent of the slab
width. Four thin dotted arcs, 3 px dashes in #C4B5FD, connect the base of the central pin to the
base of each avatar pin, each arc rising about 6 percent of the canvas height above the tile. Three
tiny sparkle stars (four-point, 2 percent of the canvas width) float above the tile at the top-left,
top-right and upper-center. Rendering style: modern soft 3D illustration, clay-like matte material,
rounded geometry with generous corner radii, smooth gradients, no outlines, no strokes, no textures,
no noise, no film grain. Primary gradient on key objects: linear from #6366F1 (top-left) to #8B5CF6
(bottom-right). Secondary tints: #232B55 for soft surfaces, #C4B5FD for highlights, #4338CA for
shaded sides. Accent colors, used sparingly and only on small elements: coral #F97316, emerald
#10B981, sky #0EA5E9, pink #EC4899. Night-time lighting: a soft violet rim light (#8B5CF6) from the
top-left edges every object, plus a faint violet glow (#8B5CF6 at 35 percent opacity, 60 px blur)
behind the main object; cast shadows are deep and soft (#000000 at 40 percent opacity). Calm,
premium, softly glowing, never neon. Technical: exactly 1200 x 1000 pixels, PNG-32 with
transparency. Background: fully transparent, an alpha channel with alpha 0 (0 percent opacity) in
every pixel that is not part of the illustration. The file must be a PNG-32 with an alpha channel
(RGBA), not a PNG with a painted background. There must be no background color, no white or black or
grey fill, no checkerboard pattern drawn into the pixels, no gradient, no vignette, no floor plane,
no horizon, no sky, no backdrop panel and no frame. Soft shadows under objects and soft glows around
objects are part of the illustration: render them as semi-transparent pixels that fade smoothly to
alpha 0 at their outer edge, so that no halo, fringe, outline or colored box remains when the image
is placed on any flat color. The edges of every object are cleanly anti-aliased with no white, black
or #0B1020 fringe. The image will be placed on a screen whose background is #0B1020, so every object
must stay clearly visible against #0B1020. Composition: single subject group centered horizontally,
optical center at 50 percent of the width and 47 percent of the height, at least 12 percent empty
transparent margin on every side, nothing cropped by the canvas edge. Do not include: any text,
letters, numbers, words, captions, logos, brand marks, watermarks, signatures, user-interface
chrome, phone status bars, buttons, device screenshots, photographs, realistic human faces, hands,
fingers, extra limbs, duplicated objects beyond the counts stated, cut-off objects, harsh black
outlines, neon colors, any opaque background, any backdrop shape behind the subject, stock-photo
look.
```

### 1.2 «Conversa sin salir del mapa»

- **Dónde va:** Onboarding, pantalla 2
- **Archivo:** onboarding-2.png
- **Tamaño:** 1200 × 1000 px

**Tema claro** → `onboarding-2.png`

```text
Illustration for the chat introduction screen of a private location-sharing app. Lower half: a
smaller isometric map tile (true isometric, 30 degree axes), 46 percent of the canvas width, slab
thickness 5 percent, top surface #EEF0F6, sides gradient #4F46E5 to #3730A3, two crossing roads in
#FFFFFF, one park patch in #BBF7D0. A single location pin, 12 percent of the canvas width tall,
primary gradient #4F46E5 to #7C3AED with a white hole, stands at the center of the tile. Upper half:
two large rounded chat bubbles overlapping slightly, floating 14 percent of the canvas height above
the tile. Bubble A, back and to the left, 34 percent of the canvas width wide, filled with the
primary gradient #4F46E5 to #7C3AED, tail at the bottom-left, containing three white dots of 2.4
percent width in a horizontal row (typing indicator). Bubble B, front and to the right, 30 percent
of the canvas width wide, solid #FFFFFF with a 2 px #E2E8F0 edge, tail at the bottom-right,
containing a small location-pin icon in #4F46E5 and two short horizontal bars in #A5B4FC (no
letters). Two small reaction bubbles pop out of Bubble B at its top-right: a round 7 percent-width
white disc with a red heart #EF4444, and a round 7 percent-width white disc with a golden thumbs-up
#F59E0B, each with a tiny soft shadow. A short dotted arc in #A5B4FC links the tile pin to the
bottom of Bubble A. Three tiny four-point sparkle stars float around the bubbles. Rendering style:
modern soft 3D illustration, clay-like matte material, rounded geometry with generous corner radii,
smooth gradients, no outlines, no strokes, no textures, no noise, no film grain. Primary gradient on
key objects: linear from #4F46E5 (top-left) to #7C3AED (bottom-right). Secondary tints: #EEF2FF for
soft surfaces, #A5B4FC for highlights, #3730A3 for shaded sides. Accent colors, used sparingly and
only on small elements: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight
coming from the top-left at about 45 degrees, gentle and diffuse; cast shadows are short, cool
indigo-tinted (#4F46E5 at 12 percent opacity) and very soft-edged; no hard black shadows. Bright,
airy, clean, friendly. Technical: exactly 1200 x 1000 pixels, PNG-32 with transparency. Background:
fully transparent, an alpha channel with alpha 0 (0 percent opacity) in every pixel that is not part
of the illustration. The file must be a PNG-32 with an alpha channel (RGBA), not a PNG with a
painted background. There must be no background color, no white or black or grey fill, no
checkerboard pattern drawn into the pixels, no gradient, no vignette, no floor plane, no horizon, no
sky, no backdrop panel and no frame. Soft shadows under objects and soft glows around objects are
part of the illustration: render them as semi-transparent pixels that fade smoothly to alpha 0 at
their outer edge, so that no halo, fringe, outline or colored box remains when the image is placed
on any flat color. The edges of every object are cleanly anti-aliased with no white, black or
#F7F7FB fringe. The image will be placed on a screen whose background is #F7F7FB, so every object
must stay clearly visible against #F7F7FB. Composition: single subject group centered horizontally,
optical center at 50 percent of the width and 47 percent of the height, at least 12 percent empty
transparent margin on every side, nothing cropped by the canvas edge. Do not include: any text,
letters, numbers, words, captions, logos, brand marks, watermarks, signatures, user-interface
chrome, phone status bars, buttons, device screenshots, photographs, realistic human faces, hands,
fingers, extra limbs, duplicated objects beyond the counts stated, cut-off objects, harsh black
outlines, neon colors, any opaque background, any backdrop shape behind the subject, stock-photo
look.
```

**Tema oscuro** → `onboarding-2-dark.png`

```text
Illustration for the chat introduction screen of a private location-sharing app. Lower half: a
smaller isometric map tile (true isometric, 30 degree axes), 46 percent of the canvas width, slab
thickness 5 percent, top surface #1C2340, sides gradient #6366F1 to #4338CA, two crossing roads in
#2A3352, one park patch in #14532D. A single location pin, 12 percent of the canvas width tall,
primary gradient #6366F1 to #8B5CF6 with a white hole, stands at the center of the tile. Upper half:
two large rounded chat bubbles overlapping slightly, floating 14 percent of the canvas height above
the tile. Bubble A, back and to the left, 34 percent of the canvas width wide, filled with the
primary gradient #6366F1 to #8B5CF6, tail at the bottom-left, containing three white dots of 2.4
percent width in a horizontal row (typing indicator). Bubble B, front and to the right, 30 percent
of the canvas width wide, solid #141A2E with a 2 px #2A3352 edge, tail at the bottom-right,
containing a small location-pin icon in #6366F1 and two short horizontal bars in #C4B5FD (no
letters). Two small reaction bubbles pop out of Bubble B at its top-right: a round 7 percent-width
white disc with a red heart #EF4444, and a round 7 percent-width white disc with a golden thumbs-up
#F59E0B, each with a tiny soft shadow. A short dotted arc in #C4B5FD links the tile pin to the
bottom of Bubble A. Three tiny four-point sparkle stars float around the bubbles. Rendering style:
modern soft 3D illustration, clay-like matte material, rounded geometry with generous corner radii,
smooth gradients, no outlines, no strokes, no textures, no noise, no film grain. Primary gradient on
key objects: linear from #6366F1 (top-left) to #8B5CF6 (bottom-right). Secondary tints: #232B55 for
soft surfaces, #C4B5FD for highlights, #4338CA for shaded sides. Accent colors, used sparingly and
only on small elements: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time
lighting: a soft violet rim light (#8B5CF6) from the top-left edges every object, plus a faint
violet glow (#8B5CF6 at 35 percent opacity, 60 px blur) behind the main object; cast shadows are
deep and soft (#000000 at 40 percent opacity). Calm, premium, softly glowing, never neon. Technical:
exactly 1200 x 1000 pixels, PNG-32 with transparency. Background: fully transparent, an alpha
channel with alpha 0 (0 percent opacity) in every pixel that is not part of the illustration. The
file must be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted background. There must
be no background color, no white or black or grey fill, no checkerboard pattern drawn into the
pixels, no gradient, no vignette, no floor plane, no horizon, no sky, no backdrop panel and no
frame. Soft shadows under objects and soft glows around objects are part of the illustration: render
them as semi-transparent pixels that fade smoothly to alpha 0 at their outer edge, so that no halo,
fringe, outline or colored box remains when the image is placed on any flat color. The edges of
every object are cleanly anti-aliased with no white, black or #0B1020 fringe. The image will be
placed on a screen whose background is #0B1020, so every object must stay clearly visible against
#0B1020. Composition: single subject group centered horizontally, optical center at 50 percent of
the width and 47 percent of the height, at least 12 percent empty transparent margin on every side,
nothing cropped by the canvas edge. Do not include: any text, letters, numbers, words, captions,
logos, brand marks, watermarks, signatures, user-interface chrome, phone status bars, buttons,
device screenshots, photographs, realistic human faces, hands, fingers, extra limbs, duplicated
objects beyond the counts stated, cut-off objects, harsh black outlines, neon colors, any opaque
background, any backdrop shape behind the subject, stock-photo look.
```

### 1.3 «Tú tienes el control»

- **Dónde va:** Onboarding, pantalla 3
- **Archivo:** onboarding-3.png
- **Tamaño:** 1200 × 1000 px

**Tema claro** → `onboarding-3.png`

```text
Illustration for the privacy and control screen of a private location-sharing app. Center: one large
rounded shield, 40 percent of the canvas width wide and 46 percent of the canvas height tall, softly
rounded top corners and a gently pointed bottom, filled with the primary gradient #4F46E5 to
#7C3AED, with a 3 percent inner bevel highlight along the top-left edge in #A5B4FC. A bold white
checkmark, thick rounded strokes, 18 percent of the canvas width wide, sits in the middle of the
shield. A thin concentric protective halo ring, 3 px, #A5B4FC at 55 percent opacity, surrounds the
shield at a distance of 5 percent of the canvas width. Left of the shield, overlapping its lower-
left edge: a pause toggle switch, 22 percent of the canvas width wide, 11 percent tall, pill-shaped,
track #FFFFFF with a 2 px #E2E8F0 edge, a #4F46E5 circular knob on the right side containing two
small white vertical pause bars. Right of the shield, overlapping its lower-right edge: one location
pin, 14 percent of the canvas width tall, primary gradient with a white hole, resting on a small
round base disc of #EEF2FF. Behind the shield, at the upper-left and upper-right, two small padlock
icons (7 percent of the canvas width), solid #4F46E5 with a white keyhole. Three tiny four-point
sparkle stars float around the shield. Rendering style: modern soft 3D illustration, clay-like matte
material, rounded geometry with generous corner radii, smooth gradients, no outlines, no strokes, no
textures, no noise, no film grain. Primary gradient on key objects: linear from #4F46E5 (top-left)
to #7C3AED (bottom-right). Secondary tints: #EEF2FF for soft surfaces, #A5B4FC for highlights,
#3730A3 for shaded sides. Accent colors, used sparingly and only on small elements: coral #F97316,
emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight coming from the top-left at about 45
degrees, gentle and diffuse; cast shadows are short, cool indigo-tinted (#4F46E5 at 12 percent
opacity) and very soft-edged; no hard black shadows. Bright, airy, clean, friendly. Technical:
exactly 1200 x 1000 pixels, PNG-32 with transparency. Background: fully transparent, an alpha
channel with alpha 0 (0 percent opacity) in every pixel that is not part of the illustration. The
file must be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted background. There must
be no background color, no white or black or grey fill, no checkerboard pattern drawn into the
pixels, no gradient, no vignette, no floor plane, no horizon, no sky, no backdrop panel and no
frame. Soft shadows under objects and soft glows around objects are part of the illustration: render
them as semi-transparent pixels that fade smoothly to alpha 0 at their outer edge, so that no halo,
fringe, outline or colored box remains when the image is placed on any flat color. The edges of
every object are cleanly anti-aliased with no white, black or #F7F7FB fringe. The image will be
placed on a screen whose background is #F7F7FB, so every object must stay clearly visible against
#F7F7FB. Composition: single subject group centered horizontally, optical center at 50 percent of
the width and 47 percent of the height, at least 12 percent empty transparent margin on every side,
nothing cropped by the canvas edge. Do not include: any text, letters, numbers, words, captions,
logos, brand marks, watermarks, signatures, user-interface chrome, phone status bars, buttons,
device screenshots, photographs, realistic human faces, hands, fingers, extra limbs, duplicated
objects beyond the counts stated, cut-off objects, harsh black outlines, neon colors, any opaque
background, any backdrop shape behind the subject, stock-photo look.
```

**Tema oscuro** → `onboarding-3-dark.png`

```text
Illustration for the privacy and control screen of a private location-sharing app. Center: one large
rounded shield, 40 percent of the canvas width wide and 46 percent of the canvas height tall, softly
rounded top corners and a gently pointed bottom, filled with the primary gradient #6366F1 to
#8B5CF6, with a 3 percent inner bevel highlight along the top-left edge in #C4B5FD. A bold white
checkmark, thick rounded strokes, 18 percent of the canvas width wide, sits in the middle of the
shield. A thin concentric protective halo ring, 3 px, #C4B5FD at 55 percent opacity, surrounds the
shield at a distance of 5 percent of the canvas width. Left of the shield, overlapping its lower-
left edge: a pause toggle switch, 22 percent of the canvas width wide, 11 percent tall, pill-shaped,
track #141A2E with a 2 px #2A3352 edge, a #6366F1 circular knob on the right side containing two
small white vertical pause bars. Right of the shield, overlapping its lower-right edge: one location
pin, 14 percent of the canvas width tall, primary gradient with a white hole, resting on a small
round base disc of #232B55. Behind the shield, at the upper-left and upper-right, two small padlock
icons (7 percent of the canvas width), solid #6366F1 with a white keyhole. Three tiny four-point
sparkle stars float around the shield. Rendering style: modern soft 3D illustration, clay-like matte
material, rounded geometry with generous corner radii, smooth gradients, no outlines, no strokes, no
textures, no noise, no film grain. Primary gradient on key objects: linear from #6366F1 (top-left)
to #8B5CF6 (bottom-right). Secondary tints: #232B55 for soft surfaces, #C4B5FD for highlights,
#4338CA for shaded sides. Accent colors, used sparingly and only on small elements: coral #F97316,
emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time lighting: a soft violet rim light (#8B5CF6)
from the top-left edges every object, plus a faint violet glow (#8B5CF6 at 35 percent opacity, 60 px
blur) behind the main object; cast shadows are deep and soft (#000000 at 40 percent opacity). Calm,
premium, softly glowing, never neon. Technical: exactly 1200 x 1000 pixels, PNG-32 with
transparency. Background: fully transparent, an alpha channel with alpha 0 (0 percent opacity) in
every pixel that is not part of the illustration. The file must be a PNG-32 with an alpha channel
(RGBA), not a PNG with a painted background. There must be no background color, no white or black or
grey fill, no checkerboard pattern drawn into the pixels, no gradient, no vignette, no floor plane,
no horizon, no sky, no backdrop panel and no frame. Soft shadows under objects and soft glows around
objects are part of the illustration: render them as semi-transparent pixels that fade smoothly to
alpha 0 at their outer edge, so that no halo, fringe, outline or colored box remains when the image
is placed on any flat color. The edges of every object are cleanly anti-aliased with no white, black
or #0B1020 fringe. The image will be placed on a screen whose background is #0B1020, so every object
must stay clearly visible against #0B1020. Composition: single subject group centered horizontally,
optical center at 50 percent of the width and 47 percent of the height, at least 12 percent empty
transparent margin on every side, nothing cropped by the canvas edge. Do not include: any text,
letters, numbers, words, captions, logos, brand marks, watermarks, signatures, user-interface
chrome, phone status bars, buttons, device screenshots, photographs, realistic human faces, hands,
fingers, extra limbs, duplicated objects beyond the counts stated, cut-off objects, harsh black
outlines, neon colors, any opaque background, any backdrop shape behind the subject, stock-photo
look.
```

---

## 2. Estados vacíos, 5 pantallas × 2 temas

### 2.1 Mis círculos sin círculos

- **Dónde va:** Círculos, cuando no perteneces a ninguno
- **Archivo:** empty-circles.png
- **Tamaño:** 800 × 640 px

**Tema claro** → `empty-circles.png`

```text
Empty-state illustration for a screen that lists the user's private groups, which has none yet.
Center: one location pin, 16 percent of the canvas width tall, primary gradient #4F46E5 to #7C3AED,
white hole, standing on a round disc platform #EEF2FF of 30 percent of the canvas width. Around the
pin, on a thin ring path of #A5B4FC (3 px, dashed) with a radius of 30 percent of the canvas width,
exactly four seat circles are evenly spaced at the top, right, bottom and left: three are empty
circles filled with #FFFFFF with a 3 px dashed #A5B4FC edge and a 40 percent opacity person
silhouette icon in #A5B4FC; the fourth, at the top, is filled with the primary gradient and holds a
white plus sign. Each seat circle is 11 percent of the canvas width in diameter. Two tiny four-point
sparkle stars float at the upper-left and lower-right. Rendering style: modern soft 3D illustration,
clay-like matte material, rounded geometry with generous corner radii, smooth gradients, no
outlines, no strokes, no textures, no noise, no film grain. Primary gradient on key objects: linear
from #4F46E5 (top-left) to #7C3AED (bottom-right). Secondary tints: #EEF2FF for soft surfaces,
#A5B4FC for highlights, #3730A3 for shaded sides. Accent colors, used sparingly and only on small
elements: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight coming from the
top-left at about 45 degrees, gentle and diffuse; cast shadows are short, cool indigo-tinted
(#4F46E5 at 12 percent opacity) and very soft-edged; no hard black shadows. Bright, airy, clean,
friendly. Technical: exactly 800 x 640 pixels, PNG-32 with transparency. Background: fully
transparent, an alpha channel with alpha 0 (0 percent opacity) in every pixel that is not part of
the illustration. The file must be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted
background. There must be no background color, no white or black or grey fill, no checkerboard
pattern drawn into the pixels, no gradient, no vignette, no floor plane, no horizon, no sky, no
backdrop panel and no frame. Soft shadows under objects and soft glows around objects are part of
the illustration: render them as semi-transparent pixels that fade smoothly to alpha 0 at their
outer edge, so that no halo, fringe, outline or colored box remains when the image is placed on any
flat color. The edges of every object are cleanly anti-aliased with no white, black or #F7F7FB
fringe. The image will be placed on a screen whose background is #F7F7FB, so every object must stay
clearly visible against #F7F7FB. Composition: single subject group centered horizontally, optical
center at 50 percent of the width and 47 percent of the height, at least 12 percent empty
transparent margin on every side, nothing cropped by the canvas edge. Do not include: any text,
letters, numbers, words, captions, logos, brand marks, watermarks, signatures, user-interface
chrome, phone status bars, buttons, device screenshots, photographs, realistic human faces, hands,
fingers, extra limbs, duplicated objects beyond the counts stated, cut-off objects, harsh black
outlines, neon colors, any opaque background, any backdrop shape behind the subject, stock-photo
look.
```

**Tema oscuro** → `empty-circles-dark.png`

```text
Empty-state illustration for a screen that lists the user's private groups, which has none yet.
Center: one location pin, 16 percent of the canvas width tall, primary gradient #6366F1 to #8B5CF6,
white hole, standing on a round disc platform #232B55 of 30 percent of the canvas width. Around the
pin, on a thin ring path of #C4B5FD (3 px, dashed) with a radius of 30 percent of the canvas width,
exactly four seat circles are evenly spaced at the top, right, bottom and left: three are empty
circles filled with #141A2E with a 3 px dashed #C4B5FD edge and a 40 percent opacity person
silhouette icon in #C4B5FD; the fourth, at the top, is filled with the primary gradient and holds a
white plus sign. Each seat circle is 11 percent of the canvas width in diameter. Two tiny four-point
sparkle stars float at the upper-left and lower-right. Rendering style: modern soft 3D illustration,
clay-like matte material, rounded geometry with generous corner radii, smooth gradients, no
outlines, no strokes, no textures, no noise, no film grain. Primary gradient on key objects: linear
from #6366F1 (top-left) to #8B5CF6 (bottom-right). Secondary tints: #232B55 for soft surfaces,
#C4B5FD for highlights, #4338CA for shaded sides. Accent colors, used sparingly and only on small
elements: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time lighting: a soft
violet rim light (#8B5CF6) from the top-left edges every object, plus a faint violet glow (#8B5CF6
at 35 percent opacity, 60 px blur) behind the main object; cast shadows are deep and soft (#000000
at 40 percent opacity). Calm, premium, softly glowing, never neon. Technical: exactly 800 x 640
pixels, PNG-32 with transparency. Background: fully transparent, an alpha channel with alpha 0 (0
percent opacity) in every pixel that is not part of the illustration. The file must be a PNG-32 with
an alpha channel (RGBA), not a PNG with a painted background. There must be no background color, no
white or black or grey fill, no checkerboard pattern drawn into the pixels, no gradient, no
vignette, no floor plane, no horizon, no sky, no backdrop panel and no frame. Soft shadows under
objects and soft glows around objects are part of the illustration: render them as semi-transparent
pixels that fade smoothly to alpha 0 at their outer edge, so that no halo, fringe, outline or
colored box remains when the image is placed on any flat color. The edges of every object are
cleanly anti-aliased with no white, black or #0B1020 fringe. The image will be placed on a screen
whose background is #0B1020, so every object must stay clearly visible against #0B1020. Composition:
single subject group centered horizontally, optical center at 50 percent of the width and 47 percent
of the height, at least 12 percent empty transparent margin on every side, nothing cropped by the
canvas edge. Do not include: any text, letters, numbers, words, captions, logos, brand marks,
watermarks, signatures, user-interface chrome, phone status bars, buttons, device screenshots,
photographs, realistic human faces, hands, fingers, extra limbs, duplicated objects beyond the
counts stated, cut-off objects, harsh black outlines, neon colors, any opaque background, any
backdrop shape behind the subject, stock-photo look.
```

### 2.2 Chats sin conversaciones

- **Dónde va:** Chats, lista vacía
- **Archivo:** empty-chats.png
- **Tamaño:** 800 × 640 px

**Tema claro** → `empty-chats.png`

```text
Empty-state illustration for a screen that lists chat conversations, which has none yet. Center: one
large rounded chat bubble, 40 percent of the canvas width wide and 26 percent tall, solid #FFFFFF
with a 2 px #E2E8F0 edge, a tail at the bottom-left, containing exactly three round dots of 3.5
percent width in a horizontal row, the first in #4F46E5, the second #A5B4FC, the third #E2E8F0.
Under it: a small isometric map tile (true isometric, 30 degree axes), 36 percent of the canvas
width, top #EEF0F6, sides gradient #4F46E5 to #3730A3, one road in #FFFFFF, with one small primary-
gradient location pin on it. A paper plane, 10 percent of the canvas width, primary gradient, glides
at the right of the bubble on a dotted curved trail of #A5B4FC that starts at the map pin. Two tiny
four-point sparkle stars float near the bubble. Rendering style: modern soft 3D illustration, clay-
like matte material, rounded geometry with generous corner radii, smooth gradients, no outlines, no
strokes, no textures, no noise, no film grain. Primary gradient on key objects: linear from #4F46E5
(top-left) to #7C3AED (bottom-right). Secondary tints: #EEF2FF for soft surfaces, #A5B4FC for
highlights, #3730A3 for shaded sides. Accent colors, used sparingly and only on small elements:
coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight coming from the top-left at
about 45 degrees, gentle and diffuse; cast shadows are short, cool indigo-tinted (#4F46E5 at 12
percent opacity) and very soft-edged; no hard black shadows. Bright, airy, clean, friendly.
Technical: exactly 800 x 640 pixels, PNG-32 with transparency. Background: fully transparent, an
alpha channel with alpha 0 (0 percent opacity) in every pixel that is not part of the illustration.
The file must be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted background. There
must be no background color, no white or black or grey fill, no checkerboard pattern drawn into the
pixels, no gradient, no vignette, no floor plane, no horizon, no sky, no backdrop panel and no
frame. Soft shadows under objects and soft glows around objects are part of the illustration: render
them as semi-transparent pixels that fade smoothly to alpha 0 at their outer edge, so that no halo,
fringe, outline or colored box remains when the image is placed on any flat color. The edges of
every object are cleanly anti-aliased with no white, black or #F7F7FB fringe. The image will be
placed on a screen whose background is #F7F7FB, so every object must stay clearly visible against
#F7F7FB. Composition: single subject group centered horizontally, optical center at 50 percent of
the width and 47 percent of the height, at least 12 percent empty transparent margin on every side,
nothing cropped by the canvas edge. Do not include: any text, letters, numbers, words, captions,
logos, brand marks, watermarks, signatures, user-interface chrome, phone status bars, buttons,
device screenshots, photographs, realistic human faces, hands, fingers, extra limbs, duplicated
objects beyond the counts stated, cut-off objects, harsh black outlines, neon colors, any opaque
background, any backdrop shape behind the subject, stock-photo look.
```

**Tema oscuro** → `empty-chats-dark.png`

```text
Empty-state illustration for a screen that lists chat conversations, which has none yet. Center: one
large rounded chat bubble, 40 percent of the canvas width wide and 26 percent tall, solid #141A2E
with a 2 px #2A3352 edge, a tail at the bottom-left, containing exactly three round dots of 3.5
percent width in a horizontal row, the first in #6366F1, the second #C4B5FD, the third #2A3352.
Under it: a small isometric map tile (true isometric, 30 degree axes), 36 percent of the canvas
width, top #1C2340, sides gradient #6366F1 to #4338CA, one road in #2A3352, with one small primary-
gradient location pin on it. A paper plane, 10 percent of the canvas width, primary gradient, glides
at the right of the bubble on a dotted curved trail of #C4B5FD that starts at the map pin. Two tiny
four-point sparkle stars float near the bubble. Rendering style: modern soft 3D illustration, clay-
like matte material, rounded geometry with generous corner radii, smooth gradients, no outlines, no
strokes, no textures, no noise, no film grain. Primary gradient on key objects: linear from #6366F1
(top-left) to #8B5CF6 (bottom-right). Secondary tints: #232B55 for soft surfaces, #C4B5FD for
highlights, #4338CA for shaded sides. Accent colors, used sparingly and only on small elements:
coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time lighting: a soft violet rim
light (#8B5CF6) from the top-left edges every object, plus a faint violet glow (#8B5CF6 at 35
percent opacity, 60 px blur) behind the main object; cast shadows are deep and soft (#000000 at 40
percent opacity). Calm, premium, softly glowing, never neon. Technical: exactly 800 x 640 pixels,
PNG-32 with transparency. Background: fully transparent, an alpha channel with alpha 0 (0 percent
opacity) in every pixel that is not part of the illustration. The file must be a PNG-32 with an
alpha channel (RGBA), not a PNG with a painted background. There must be no background color, no
white or black or grey fill, no checkerboard pattern drawn into the pixels, no gradient, no
vignette, no floor plane, no horizon, no sky, no backdrop panel and no frame. Soft shadows under
objects and soft glows around objects are part of the illustration: render them as semi-transparent
pixels that fade smoothly to alpha 0 at their outer edge, so that no halo, fringe, outline or
colored box remains when the image is placed on any flat color. The edges of every object are
cleanly anti-aliased with no white, black or #0B1020 fringe. The image will be placed on a screen
whose background is #0B1020, so every object must stay clearly visible against #0B1020. Composition:
single subject group centered horizontally, optical center at 50 percent of the width and 47 percent
of the height, at least 12 percent empty transparent margin on every side, nothing cropped by the
canvas edge. Do not include: any text, letters, numbers, words, captions, logos, brand marks,
watermarks, signatures, user-interface chrome, phone status bars, buttons, device screenshots,
photographs, realistic human faces, hands, fingers, extra limbs, duplicated objects beyond the
counts stated, cut-off objects, harsh black outlines, neon colors, any opaque background, any
backdrop shape behind the subject, stock-photo look.
```

### 2.3 Búsqueda sin resultados

- **Dónde va:** Chats, búsqueda sin coincidencias
- **Archivo:** empty-search.png
- **Tamaño:** 800 × 640 px

**Tema claro** → `empty-search.png`

```text
Empty-state illustration for a search that found no results. Center: one friendly magnifying glass,
34 percent of the canvas width, lens ring thick (7 percent of its size) in the primary gradient
#4F46E5 to #7C3AED, lens glass filled with #EEF2FF at 70 percent opacity and a white gloss streak at
the top-left, handle at the lower-right in #3730A3 with a rounded end. Inside the lens: a simplified
face made of two small dark dot eyes and a small neutral curved mouth, expression curious and calm.
Behind it, to the lower-left, one empty rounded card, 30 percent of the canvas width, solid #FFFFFF
with a 2 px #E2E8F0 edge, containing three short horizontal placeholder bars in #E2E8F0 of
decreasing length and no letters. Four tiny four-point sparkle stars and two small round dots in
#A5B4FC float around the magnifier. Rendering style: modern soft 3D illustration, clay-like matte
material, rounded geometry with generous corner radii, smooth gradients, no outlines, no strokes, no
textures, no noise, no film grain. Primary gradient on key objects: linear from #4F46E5 (top-left)
to #7C3AED (bottom-right). Secondary tints: #EEF2FF for soft surfaces, #A5B4FC for highlights,
#3730A3 for shaded sides. Accent colors, used sparingly and only on small elements: coral #F97316,
emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight coming from the top-left at about 45
degrees, gentle and diffuse; cast shadows are short, cool indigo-tinted (#4F46E5 at 12 percent
opacity) and very soft-edged; no hard black shadows. Bright, airy, clean, friendly. Technical:
exactly 800 x 640 pixels, PNG-32 with transparency. Background: fully transparent, an alpha channel
with alpha 0 (0 percent opacity) in every pixel that is not part of the illustration. The file must
be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted background. There must be no
background color, no white or black or grey fill, no checkerboard pattern drawn into the pixels, no
gradient, no vignette, no floor plane, no horizon, no sky, no backdrop panel and no frame. Soft
shadows under objects and soft glows around objects are part of the illustration: render them as
semi-transparent pixels that fade smoothly to alpha 0 at their outer edge, so that no halo, fringe,
outline or colored box remains when the image is placed on any flat color. The edges of every object
are cleanly anti-aliased with no white, black or #F7F7FB fringe. The image will be placed on a
screen whose background is #F7F7FB, so every object must stay clearly visible against #F7F7FB.
Composition: single subject group centered horizontally, optical center at 50 percent of the width
and 47 percent of the height, at least 12 percent empty transparent margin on every side, nothing
cropped by the canvas edge. Do not include: any text, letters, numbers, words, captions, logos,
brand marks, watermarks, signatures, user-interface chrome, phone status bars, buttons, device
screenshots, photographs, realistic human faces, hands, fingers, extra limbs, duplicated objects
beyond the counts stated, cut-off objects, harsh black outlines, neon colors, any opaque background,
any backdrop shape behind the subject, stock-photo look.
```

**Tema oscuro** → `empty-search-dark.png`

```text
Empty-state illustration for a search that found no results. Center: one friendly magnifying glass,
34 percent of the canvas width, lens ring thick (7 percent of its size) in the primary gradient
#6366F1 to #8B5CF6, lens glass filled with #232B55 at 70 percent opacity and a white gloss streak at
the top-left, handle at the lower-right in #4338CA with a rounded end. Inside the lens: a simplified
face made of two small dark dot eyes and a small neutral curved mouth, expression curious and calm.
Behind it, to the lower-left, one empty rounded card, 30 percent of the canvas width, solid #141A2E
with a 2 px #2A3352 edge, containing three short horizontal placeholder bars in #2A3352 of
decreasing length and no letters. Four tiny four-point sparkle stars and two small round dots in
#C4B5FD float around the magnifier. Rendering style: modern soft 3D illustration, clay-like matte
material, rounded geometry with generous corner radii, smooth gradients, no outlines, no strokes, no
textures, no noise, no film grain. Primary gradient on key objects: linear from #6366F1 (top-left)
to #8B5CF6 (bottom-right). Secondary tints: #232B55 for soft surfaces, #C4B5FD for highlights,
#4338CA for shaded sides. Accent colors, used sparingly and only on small elements: coral #F97316,
emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time lighting: a soft violet rim light (#8B5CF6)
from the top-left edges every object, plus a faint violet glow (#8B5CF6 at 35 percent opacity, 60 px
blur) behind the main object; cast shadows are deep and soft (#000000 at 40 percent opacity). Calm,
premium, softly glowing, never neon. Technical: exactly 800 x 640 pixels, PNG-32 with transparency.
Background: fully transparent, an alpha channel with alpha 0 (0 percent opacity) in every pixel that
is not part of the illustration. The file must be a PNG-32 with an alpha channel (RGBA), not a PNG
with a painted background. There must be no background color, no white or black or grey fill, no
checkerboard pattern drawn into the pixels, no gradient, no vignette, no floor plane, no horizon, no
sky, no backdrop panel and no frame. Soft shadows under objects and soft glows around objects are
part of the illustration: render them as semi-transparent pixels that fade smoothly to alpha 0 at
their outer edge, so that no halo, fringe, outline or colored box remains when the image is placed
on any flat color. The edges of every object are cleanly anti-aliased with no white, black or
#0B1020 fringe. The image will be placed on a screen whose background is #0B1020, so every object
must stay clearly visible against #0B1020. Composition: single subject group centered horizontally,
optical center at 50 percent of the width and 47 percent of the height, at least 12 percent empty
transparent margin on every side, nothing cropped by the canvas edge. Do not include: any text,
letters, numbers, words, captions, logos, brand marks, watermarks, signatures, user-interface
chrome, phone status bars, buttons, device screenshots, photographs, realistic human faces, hands,
fingers, extra limbs, duplicated objects beyond the counts stated, cut-off objects, harsh black
outlines, neon colors, any opaque background, any backdrop shape behind the subject, stock-photo
look.
```

### 2.4 Nuevo grupo sin personas

- **Dónde va:** Nuevo grupo, cuando no compartes círculo con nadie
- **Archivo:** empty-group-people.png
- **Tamaño:** 800 × 640 px

**Tema claro** → `empty-group-people.png`

```text
Empty-state illustration for a screen where the user has not shared a group with anyone yet. Left:
one round avatar disc, 18 percent of the canvas width, primary gradient #4F46E5 to #7C3AED,
containing a white simplified person bust (round head and shoulders). Right: one second avatar disc
of 18 percent width, identical in size, with a 3 px dashed #A5B4FC edge, filled #FFFFFF, containing
a 40 percent opacity #A5B4FC person bust. A dotted line, 3 px dashes in #A5B4FC, connects the two
discs along a gentle upward arc. Below the arc and centered between the discs: one circular badge,
10 percent of the canvas width, primary gradient, with a white plus sign. Three tiny four-point
sparkle stars float around the group. Rendering style: modern soft 3D illustration, clay-like matte
material, rounded geometry with generous corner radii, smooth gradients, no outlines, no strokes, no
textures, no noise, no film grain. Primary gradient on key objects: linear from #4F46E5 (top-left)
to #7C3AED (bottom-right). Secondary tints: #EEF2FF for soft surfaces, #A5B4FC for highlights,
#3730A3 for shaded sides. Accent colors, used sparingly and only on small elements: coral #F97316,
emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight coming from the top-left at about 45
degrees, gentle and diffuse; cast shadows are short, cool indigo-tinted (#4F46E5 at 12 percent
opacity) and very soft-edged; no hard black shadows. Bright, airy, clean, friendly. Technical:
exactly 800 x 640 pixels, PNG-32 with transparency. Background: fully transparent, an alpha channel
with alpha 0 (0 percent opacity) in every pixel that is not part of the illustration. The file must
be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted background. There must be no
background color, no white or black or grey fill, no checkerboard pattern drawn into the pixels, no
gradient, no vignette, no floor plane, no horizon, no sky, no backdrop panel and no frame. Soft
shadows under objects and soft glows around objects are part of the illustration: render them as
semi-transparent pixels that fade smoothly to alpha 0 at their outer edge, so that no halo, fringe,
outline or colored box remains when the image is placed on any flat color. The edges of every object
are cleanly anti-aliased with no white, black or #F7F7FB fringe. The image will be placed on a
screen whose background is #F7F7FB, so every object must stay clearly visible against #F7F7FB.
Composition: single subject group centered horizontally, optical center at 50 percent of the width
and 47 percent of the height, at least 14 percent empty transparent margin on every side, nothing
cropped by the canvas edge. Do not include: any text, letters, numbers, words, captions, logos,
brand marks, watermarks, signatures, user-interface chrome, phone status bars, buttons, device
screenshots, photographs, realistic human faces, hands, fingers, extra limbs, duplicated objects
beyond the counts stated, cut-off objects, harsh black outlines, neon colors, any opaque background,
any backdrop shape behind the subject, stock-photo look.
```

**Tema oscuro** → `empty-group-people-dark.png`

```text
Empty-state illustration for a screen where the user has not shared a group with anyone yet. Left:
one round avatar disc, 18 percent of the canvas width, primary gradient #6366F1 to #8B5CF6,
containing a white simplified person bust (round head and shoulders). Right: one second avatar disc
of 18 percent width, identical in size, with a 3 px dashed #C4B5FD edge, filled #141A2E, containing
a 40 percent opacity #C4B5FD person bust. A dotted line, 3 px dashes in #C4B5FD, connects the two
discs along a gentle upward arc. Below the arc and centered between the discs: one circular badge,
10 percent of the canvas width, primary gradient, with a white plus sign. Three tiny four-point
sparkle stars float around the group. Rendering style: modern soft 3D illustration, clay-like matte
material, rounded geometry with generous corner radii, smooth gradients, no outlines, no strokes, no
textures, no noise, no film grain. Primary gradient on key objects: linear from #6366F1 (top-left)
to #8B5CF6 (bottom-right). Secondary tints: #232B55 for soft surfaces, #C4B5FD for highlights,
#4338CA for shaded sides. Accent colors, used sparingly and only on small elements: coral #F97316,
emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time lighting: a soft violet rim light (#8B5CF6)
from the top-left edges every object, plus a faint violet glow (#8B5CF6 at 35 percent opacity, 60 px
blur) behind the main object; cast shadows are deep and soft (#000000 at 40 percent opacity). Calm,
premium, softly glowing, never neon. Technical: exactly 800 x 640 pixels, PNG-32 with transparency.
Background: fully transparent, an alpha channel with alpha 0 (0 percent opacity) in every pixel that
is not part of the illustration. The file must be a PNG-32 with an alpha channel (RGBA), not a PNG
with a painted background. There must be no background color, no white or black or grey fill, no
checkerboard pattern drawn into the pixels, no gradient, no vignette, no floor plane, no horizon, no
sky, no backdrop panel and no frame. Soft shadows under objects and soft glows around objects are
part of the illustration: render them as semi-transparent pixels that fade smoothly to alpha 0 at
their outer edge, so that no halo, fringe, outline or colored box remains when the image is placed
on any flat color. The edges of every object are cleanly anti-aliased with no white, black or
#0B1020 fringe. The image will be placed on a screen whose background is #0B1020, so every object
must stay clearly visible against #0B1020. Composition: single subject group centered horizontally,
optical center at 50 percent of the width and 47 percent of the height, at least 14 percent empty
transparent margin on every side, nothing cropped by the canvas edge. Do not include: any text,
letters, numbers, words, captions, logos, brand marks, watermarks, signatures, user-interface
chrome, phone status bars, buttons, device screenshots, photographs, realistic human faces, hands,
fingers, extra limbs, duplicated objects beyond the counts stated, cut-off objects, harsh black
outlines, neon colors, any opaque background, any backdrop shape behind the subject, stock-photo
look.
```

### 2.5 Mapa sin nadie más

- **Dónde va:** Mapa, «Tu mapa está listo»
- **Archivo:** empty-map.png
- **Tamaño:** 800 × 640 px

**Tema claro** → `empty-map.png`

```text
Empty-state illustration for a map screen when the user has just created a group and nobody else has
joined. Center: one isometric map tile (true isometric, 30 degree axes), 58 percent of the canvas
width, slab thickness 6 percent, top #EEF0F6, sides gradient #4F46E5 to #3730A3, two crossing roads
in #FFFFFF, six thin streets, one park patch in #BBF7D0, one pond in #BAE6FD. At the center of the
tile: one location pin, 16 percent of the canvas width tall, primary gradient #4F46E5 to #7C3AED,
white hole. A dashed circle, 3 px dashes in #A5B4FC, radius 16 percent of the slab width, surrounds
the pin base; at its right edge an empty dashed pin outline (11 percent tall, #A5B4FC, no fill)
waits for someone. Floating above the tile at the upper-right: one paper invitation card, 20 percent
of the canvas width, tilted 8 degrees, solid #FFFFFF with a 2 px #E2E8F0 edge, with a small primary-
gradient key icon and two short placeholder bars (no letters), and a dotted arc from the card to the
empty pin. Two tiny four-point sparkle stars float near the card. Rendering style: modern soft 3D
illustration, clay-like matte material, rounded geometry with generous corner radii, smooth
gradients, no outlines, no strokes, no textures, no noise, no film grain. Primary gradient on key
objects: linear from #4F46E5 (top-left) to #7C3AED (bottom-right). Secondary tints: #EEF2FF for soft
surfaces, #A5B4FC for highlights, #3730A3 for shaded sides. Accent colors, used sparingly and only
on small elements: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight coming
from the top-left at about 45 degrees, gentle and diffuse; cast shadows are short, cool indigo-
tinted (#4F46E5 at 12 percent opacity) and very soft-edged; no hard black shadows. Bright, airy,
clean, friendly. Technical: exactly 800 x 640 pixels, PNG-32 with transparency. Background: fully
transparent, an alpha channel with alpha 0 (0 percent opacity) in every pixel that is not part of
the illustration. The file must be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted
background. There must be no background color, no white or black or grey fill, no checkerboard
pattern drawn into the pixels, no gradient, no vignette, no floor plane, no horizon, no sky, no
backdrop panel and no frame. Soft shadows under objects and soft glows around objects are part of
the illustration: render them as semi-transparent pixels that fade smoothly to alpha 0 at their
outer edge, so that no halo, fringe, outline or colored box remains when the image is placed on any
flat color. The edges of every object are cleanly anti-aliased with no white, black or #F7F7FB
fringe. The image will be placed on a screen whose background is #F7F7FB, so every object must stay
clearly visible against #F7F7FB. Composition: single subject group centered horizontally, optical
center at 50 percent of the width and 47 percent of the height, at least 10 percent empty
transparent margin on every side, nothing cropped by the canvas edge. Do not include: any text,
letters, numbers, words, captions, logos, brand marks, watermarks, signatures, user-interface
chrome, phone status bars, buttons, device screenshots, photographs, realistic human faces, hands,
fingers, extra limbs, duplicated objects beyond the counts stated, cut-off objects, harsh black
outlines, neon colors, any opaque background, any backdrop shape behind the subject, stock-photo
look.
```

**Tema oscuro** → `empty-map-dark.png`

```text
Empty-state illustration for a map screen when the user has just created a group and nobody else has
joined. Center: one isometric map tile (true isometric, 30 degree axes), 58 percent of the canvas
width, slab thickness 6 percent, top #1C2340, sides gradient #6366F1 to #4338CA, two crossing roads
in #2A3352, six thin streets, one park patch in #14532D, one pond in #1E3A5F. At the center of the
tile: one location pin, 16 percent of the canvas width tall, primary gradient #6366F1 to #8B5CF6,
white hole. A dashed circle, 3 px dashes in #C4B5FD, radius 16 percent of the slab width, surrounds
the pin base; at its right edge an empty dashed pin outline (11 percent tall, #C4B5FD, no fill)
waits for someone. Floating above the tile at the upper-right: one paper invitation card, 20 percent
of the canvas width, tilted 8 degrees, solid #141A2E with a 2 px #2A3352 edge, with a small primary-
gradient key icon and two short placeholder bars (no letters), and a dotted arc from the card to the
empty pin. Two tiny four-point sparkle stars float near the card. Rendering style: modern soft 3D
illustration, clay-like matte material, rounded geometry with generous corner radii, smooth
gradients, no outlines, no strokes, no textures, no noise, no film grain. Primary gradient on key
objects: linear from #6366F1 (top-left) to #8B5CF6 (bottom-right). Secondary tints: #232B55 for soft
surfaces, #C4B5FD for highlights, #4338CA for shaded sides. Accent colors, used sparingly and only
on small elements: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time lighting: a
soft violet rim light (#8B5CF6) from the top-left edges every object, plus a faint violet glow
(#8B5CF6 at 35 percent opacity, 60 px blur) behind the main object; cast shadows are deep and soft
(#000000 at 40 percent opacity). Calm, premium, softly glowing, never neon. Technical: exactly 800 x
640 pixels, PNG-32 with transparency. Background: fully transparent, an alpha channel with alpha 0
(0 percent opacity) in every pixel that is not part of the illustration. The file must be a PNG-32
with an alpha channel (RGBA), not a PNG with a painted background. There must be no background
color, no white or black or grey fill, no checkerboard pattern drawn into the pixels, no gradient,
no vignette, no floor plane, no horizon, no sky, no backdrop panel and no frame. Soft shadows under
objects and soft glows around objects are part of the illustration: render them as semi-transparent
pixels that fade smoothly to alpha 0 at their outer edge, so that no halo, fringe, outline or
colored box remains when the image is placed on any flat color. The edges of every object are
cleanly anti-aliased with no white, black or #0B1020 fringe. The image will be placed on a screen
whose background is #0B1020, so every object must stay clearly visible against #0B1020. Composition:
single subject group centered horizontally, optical center at 50 percent of the width and 47 percent
of the height, at least 10 percent empty transparent margin on every side, nothing cropped by the
canvas edge. Do not include: any text, letters, numbers, words, captions, logos, brand marks,
watermarks, signatures, user-interface chrome, phone status bars, buttons, device screenshots,
photographs, realistic human faces, hands, fingers, extra limbs, duplicated objects beyond the
counts stated, cut-off objects, harsh black outlines, neon colors, any opaque background, any
backdrop shape behind the subject, stock-photo look.
```

---

## 3. Encabezados

### 3.1 Inicio de sesión y registro

- **Dónde va:** Parte superior de las pantallas de acceso
- **Archivo:** auth-header.png
- **Tamaño:** 1200 × 700 px

**Tema claro** → `auth-header.png`

```text
Wide header illustration for the sign-in and sign-up screens of a private location-sharing app. A
gentle curved landscape band across the lower half: a stylized isometric city map strip in #EEF0F6
with soft streets in #FFFFFF, one park patch in #BBF7D0, one pond in #BAE6FD, and rounded block
shapes (low, flat-topped, clay-like, heights 2 to 5 percent of the canvas height) in #FFFFFF and
#EEF2FF. In the center of the strip: one large location pin, 30 percent of the canvas height,
primary gradient #4F46E5 to #7C3AED, white hole, soft glow behind it. Left and right of it, at
distances of 22 and 24 percent of the canvas width: two smaller pins, 20 percent of the canvas
height, one coral #F97316 and one sky #0EA5E9, each with a white hole. Thin dotted arcs, 3 px dashes
in #A5B4FC, rise from the base of each small pin to the base of the central pin. Three simple flat
clouds in #FFFFFF (with a 2 px #E2E8F0 edge) drift in the upper area at heights of 18, 28 and 14
percent of the canvas height, of widths 14, 18 and 10 percent of the canvas width. Four tiny four-
point sparkle stars float in the upper area. Rendering style: modern soft 3D illustration, clay-like
matte material, rounded geometry with generous corner radii, smooth gradients, no outlines, no
strokes, no textures, no noise, no film grain. Primary gradient on key objects: linear from #4F46E5
(top-left) to #7C3AED (bottom-right). Secondary tints: #EEF2FF for soft surfaces, #A5B4FC for
highlights, #3730A3 for shaded sides. Accent colors, used sparingly and only on small elements:
coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight coming from the top-left at
about 45 degrees, gentle and diffuse; cast shadows are short, cool indigo-tinted (#4F46E5 at 12
percent opacity) and very soft-edged; no hard black shadows. Bright, airy, clean, friendly.
Technical: exactly 1200 x 700 pixels, PNG-32 with transparency. Background: fully transparent, an
alpha channel with alpha 0 (0 percent opacity) in every pixel that is not part of the illustration.
The file must be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted background. There
must be no background color, no white or black or grey fill, no checkerboard pattern drawn into the
pixels, no gradient, no vignette, no floor plane, no horizon, no sky, no backdrop panel and no
frame. Soft shadows under objects and soft glows around objects are part of the illustration: render
them as semi-transparent pixels that fade smoothly to alpha 0 at their outer edge, so that no halo,
fringe, outline or colored box remains when the image is placed on any flat color. The edges of
every object are cleanly anti-aliased with no white, black or #F7F7FB fringe. The image will be
placed on a screen whose background is #F7F7FB, so every object must stay clearly visible against
#F7F7FB. Composition: single subject group centered horizontally, optical center at 50 percent of
the width and 47 percent of the height, at least 6 percent empty transparent margin on every side,
nothing cropped by the canvas edge. Do not include: any text, letters, numbers, words, captions,
logos, brand marks, watermarks, signatures, user-interface chrome, phone status bars, buttons,
device screenshots, photographs, realistic human faces, hands, fingers, extra limbs, duplicated
objects beyond the counts stated, cut-off objects, harsh black outlines, neon colors, any opaque
background, any backdrop shape behind the subject, stock-photo look.
```

**Tema oscuro** → `auth-header-dark.png`

```text
Wide header illustration for the sign-in and sign-up screens of a private location-sharing app. A
gentle curved landscape band across the lower half: a stylized isometric city map strip in #1C2340
with soft streets in #2A3352, one park patch in #14532D, one pond in #1E3A5F, and rounded block
shapes (low, flat-topped, clay-like, heights 2 to 5 percent of the canvas height) in #141A2E and
#232B55. In the center of the strip: one large location pin, 30 percent of the canvas height,
primary gradient #6366F1 to #8B5CF6, white hole, soft glow behind it. Left and right of it, at
distances of 22 and 24 percent of the canvas width: two smaller pins, 20 percent of the canvas
height, one coral #F97316 and one sky #0EA5E9, each with a white hole. Thin dotted arcs, 3 px dashes
in #C4B5FD, rise from the base of each small pin to the base of the central pin. Three simple flat
clouds in #141A2E (with a 2 px #2A3352 edge) drift in the upper area at heights of 18, 28 and 14
percent of the canvas height, of widths 14, 18 and 10 percent of the canvas width. Four tiny four-
point sparkle stars float in the upper area. Rendering style: modern soft 3D illustration, clay-like
matte material, rounded geometry with generous corner radii, smooth gradients, no outlines, no
strokes, no textures, no noise, no film grain. Primary gradient on key objects: linear from #6366F1
(top-left) to #8B5CF6 (bottom-right). Secondary tints: #232B55 for soft surfaces, #C4B5FD for
highlights, #4338CA for shaded sides. Accent colors, used sparingly and only on small elements:
coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time lighting: a soft violet rim
light (#8B5CF6) from the top-left edges every object, plus a faint violet glow (#8B5CF6 at 35
percent opacity, 60 px blur) behind the main object; cast shadows are deep and soft (#000000 at 40
percent opacity). Calm, premium, softly glowing, never neon. Technical: exactly 1200 x 700 pixels,
PNG-32 with transparency. Background: fully transparent, an alpha channel with alpha 0 (0 percent
opacity) in every pixel that is not part of the illustration. The file must be a PNG-32 with an
alpha channel (RGBA), not a PNG with a painted background. There must be no background color, no
white or black or grey fill, no checkerboard pattern drawn into the pixels, no gradient, no
vignette, no floor plane, no horizon, no sky, no backdrop panel and no frame. Soft shadows under
objects and soft glows around objects are part of the illustration: render them as semi-transparent
pixels that fade smoothly to alpha 0 at their outer edge, so that no halo, fringe, outline or
colored box remains when the image is placed on any flat color. The edges of every object are
cleanly anti-aliased with no white, black or #0B1020 fringe. The image will be placed on a screen
whose background is #0B1020, so every object must stay clearly visible against #0B1020. Composition:
single subject group centered horizontally, optical center at 50 percent of the width and 47 percent
of the height, at least 6 percent empty transparent margin on every side, nothing cropped by the
canvas edge. Do not include: any text, letters, numbers, words, captions, logos, brand marks,
watermarks, signatures, user-interface chrome, phone status bars, buttons, device screenshots,
photographs, realistic human faces, hands, fingers, extra limbs, duplicated objects beyond the
counts stated, cut-off objects, harsh black outlines, neon colors, any opaque background, any
backdrop shape behind the subject, stock-photo look.
```

### 3.2 Guía de avisos (ntfy)

- **Dónde va:** Ajustes › Avisos de mensajes
- **Archivo:** ntfy-guide.png
- **Tamaño:** 800 × 640 px

**Tema claro** → `ntfy-guide.png`

```text
Illustration for the screen that explains how to enable message notifications through a free
notification app. Center: one modern smartphone, no brand, tilted 8 degrees clockwise, 34 percent of
the canvas width wide and 66 percent tall, rounded corners of 14 percent of its width, body #EEF0F6
with a 3 percent bezel in #3730A3, screen #FFFFFF, a small pill-shaped camera cutout at the top-
center of the screen. On the screen: three rounded horizontal placeholder bars in #E2E8F0 of
different lengths (no letters) and one small round avatar disc in primary gradient. One notification
card slides down from the top of the screen and overhangs it by 6 percent of the canvas height: 30
percent of the canvas width wide, solid #FFFFFF with a 2 px #E2E8F0 edge and a soft shadow,
containing at its left a rounded square 3.5 percent of the canvas width in primary gradient with a
white location-pin icon, and at its right two short horizontal placeholder bars in #A5B4FC (no
letters). To the upper-right of the phone: one bell, 15 percent of the canvas width tall, primary
gradient #4F46E5 to #7C3AED, with a small round clapper, and two curved sound-wave arcs of 4 px in
#A5B4FC on each side. Three tiny four-point sparkle stars float around the phone. Rendering style:
modern soft 3D illustration, clay-like matte material, rounded geometry with generous corner radii,
smooth gradients, no outlines, no strokes, no textures, no noise, no film grain. Primary gradient on
key objects: linear from #4F46E5 (top-left) to #7C3AED (bottom-right). Secondary tints: #EEF2FF for
soft surfaces, #A5B4FC for highlights, #3730A3 for shaded sides. Accent colors, used sparingly and
only on small elements: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Soft daylight
coming from the top-left at about 45 degrees, gentle and diffuse; cast shadows are short, cool
indigo-tinted (#4F46E5 at 12 percent opacity) and very soft-edged; no hard black shadows. Bright,
airy, clean, friendly. Technical: exactly 800 x 640 pixels, PNG-32 with transparency. Background:
fully transparent, an alpha channel with alpha 0 (0 percent opacity) in every pixel that is not part
of the illustration. The file must be a PNG-32 with an alpha channel (RGBA), not a PNG with a
painted background. There must be no background color, no white or black or grey fill, no
checkerboard pattern drawn into the pixels, no gradient, no vignette, no floor plane, no horizon, no
sky, no backdrop panel and no frame. Soft shadows under objects and soft glows around objects are
part of the illustration: render them as semi-transparent pixels that fade smoothly to alpha 0 at
their outer edge, so that no halo, fringe, outline or colored box remains when the image is placed
on any flat color. The edges of every object are cleanly anti-aliased with no white, black or
#F7F7FB fringe. The image will be placed on a screen whose background is #F7F7FB, so every object
must stay clearly visible against #F7F7FB. Composition: single subject group centered horizontally,
optical center at 50 percent of the width and 47 percent of the height, at least 10 percent empty
transparent margin on every side, nothing cropped by the canvas edge. Do not include: any text,
letters, numbers, words, captions, logos, brand marks, watermarks, signatures, user-interface
chrome, phone status bars, buttons, device screenshots, photographs, realistic human faces, hands,
fingers, extra limbs, duplicated objects beyond the counts stated, cut-off objects, harsh black
outlines, neon colors, any opaque background, any backdrop shape behind the subject, stock-photo
look.
```

**Tema oscuro** → `ntfy-guide-dark.png`

```text
Illustration for the screen that explains how to enable message notifications through a free
notification app. Center: one modern smartphone, no brand, tilted 8 degrees clockwise, 34 percent of
the canvas width wide and 66 percent tall, rounded corners of 14 percent of its width, body #1C2340
with a 3 percent bezel in #4338CA, screen #141A2E, a small pill-shaped camera cutout at the top-
center of the screen. On the screen: three rounded horizontal placeholder bars in #2A3352 of
different lengths (no letters) and one small round avatar disc in primary gradient. One notification
card slides down from the top of the screen and overhangs it by 6 percent of the canvas height: 30
percent of the canvas width wide, solid #141A2E with a 2 px #2A3352 edge and a soft shadow,
containing at its left a rounded square 3.5 percent of the canvas width in primary gradient with a
white location-pin icon, and at its right two short horizontal placeholder bars in #C4B5FD (no
letters). To the upper-right of the phone: one bell, 15 percent of the canvas width tall, primary
gradient #6366F1 to #8B5CF6, with a small round clapper, and two curved sound-wave arcs of 4 px in
#C4B5FD on each side. Three tiny four-point sparkle stars float around the phone. Rendering style:
modern soft 3D illustration, clay-like matte material, rounded geometry with generous corner radii,
smooth gradients, no outlines, no strokes, no textures, no noise, no film grain. Primary gradient on
key objects: linear from #6366F1 (top-left) to #8B5CF6 (bottom-right). Secondary tints: #232B55 for
soft surfaces, #C4B5FD for highlights, #4338CA for shaded sides. Accent colors, used sparingly and
only on small elements: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Night-time
lighting: a soft violet rim light (#8B5CF6) from the top-left edges every object, plus a faint
violet glow (#8B5CF6 at 35 percent opacity, 60 px blur) behind the main object; cast shadows are
deep and soft (#000000 at 40 percent opacity). Calm, premium, softly glowing, never neon. Technical:
exactly 800 x 640 pixels, PNG-32 with transparency. Background: fully transparent, an alpha channel
with alpha 0 (0 percent opacity) in every pixel that is not part of the illustration. The file must
be a PNG-32 with an alpha channel (RGBA), not a PNG with a painted background. There must be no
background color, no white or black or grey fill, no checkerboard pattern drawn into the pixels, no
gradient, no vignette, no floor plane, no horizon, no sky, no backdrop panel and no frame. Soft
shadows under objects and soft glows around objects are part of the illustration: render them as
semi-transparent pixels that fade smoothly to alpha 0 at their outer edge, so that no halo, fringe,
outline or colored box remains when the image is placed on any flat color. The edges of every object
are cleanly anti-aliased with no white, black or #0B1020 fringe. The image will be placed on a
screen whose background is #0B1020, so every object must stay clearly visible against #0B1020.
Composition: single subject group centered horizontally, optical center at 50 percent of the width
and 47 percent of the height, at least 10 percent empty transparent margin on every side, nothing
cropped by the canvas edge. Do not include: any text, letters, numbers, words, captions, logos,
brand marks, watermarks, signatures, user-interface chrome, phone status bars, buttons, device
screenshots, photographs, realistic human faces, hands, fingers, extra limbs, duplicated objects
beyond the counts stated, cut-off objects, harsh black outlines, neon colors, any opaque background,
any backdrop shape behind the subject, stock-photo look.
```

---

## 4. Logo e icono de la app

El icono es un **cambio nativo**: hay que subir `version` en `package.json` y generar un APK o
IPA nuevo, porque EAS Update no cambia el icono de una app ya instalada. Los iconos no tienen
versión clara y oscura: son los mismos en ambos temas. Genera primero 4.1 para fijar el símbolo y
usa **esa misma imagen** como referencia en los demás.

Nota para las piezas 4.2 a 4.6: si el generador permite subir una imagen de referencia, sube la
4.1 y añade al principio del prompt: `Use the attached image as the exact symbol reference.`

### 4.1 Símbolo base

- **Dónde va:** Referencia para todos los iconos
- **Archivo:** `logo-symbol.png`
- **Tamaño:** 1024 × 1024 px

```text
Logo symbol for a private location-sharing app: a bold, simple, perfectly symmetrical location pin
(teardrop pointing down, round head, 70 percent of the canvas height tall, 52 percent of the canvas
width wide) whose inner hole is formed by two equal overlapping circles side by side (a symbol for
two people together), each circle 20 percent of the canvas width in diameter with 6 percent overlap,
cut out of the pin so the background shows through. The symbol is filled with a smooth linear
gradient from #4F46E5 (top-left) to #7C3AED (bottom-right), with a very subtle soft inner highlight
along the top-left edge in #C4B5FD at 35 percent opacity. Rendering style: flat vector look with the
gradient and highlight only, geometric, minimal, crisp edges, recognizable at 48 pixels. Technical:
exactly 1024 x 1024 pixels, PNG, perfectly flat solid white #FFFFFF background filling the whole
canvas, symbol centered at 50 percent width and 50 percent height with at least 16 percent empty
margin on every side, nothing cropped.  Do not include: any text, letters, numbers, words, wordmark,
tagline, watermark, device frame, phone mockup, drop shadow outside the symbol, rounded-corner mask,
border, outline stroke, photographic texture, noise, extra symbols, faces, hands, more than two
circles in the hole.
```

### 4.2 Icono completo (iOS y general)

- **Dónde va:** icon.png: icono de iOS, tiendas y web
- **Archivo:** `icon.png`
- **Tamaño:** 1024 × 1024 px

```text
Logo symbol for a private location-sharing app: a bold, simple, perfectly symmetrical location pin
(teardrop pointing down, round head, 70 percent of the canvas height tall, 52 percent of the canvas
width wide) whose inner hole is formed by two equal overlapping circles side by side (a symbol for
two people together), each circle 20 percent of the canvas width in diameter with 6 percent overlap,
cut out of the pin so the background shows through. Place the symbol in pure white #FFFFFF, centered
at 50 percent width and 50 percent height, occupying 60 percent of the canvas height, with a very
soft glow behind it (#FFFFFF at 18 percent opacity, 40 px blur). The background is a full-bleed
smooth diagonal linear gradient from #4F46E5 at the top-left corner to #7C3AED at the bottom-right
corner, filling the entire square edge to edge. Rendering style: flat vector look, geometric,
minimal, crisp edges. Technical: exactly 1024 x 1024 pixels, PNG, fully opaque, square corners (no
rounding, the system rounds them), no transparency.  Do not include: any text, letters, numbers,
words, wordmark, tagline, watermark, device frame, phone mockup, drop shadow outside the symbol,
rounded-corner mask, border, outline stroke, photographic texture, noise, extra symbols, faces,
hands, more than two circles in the hole.
```

### 4.3 Primer plano del icono adaptable de Android

- **Dónde va:** android-icon-foreground.png
- **Archivo:** `android-icon-foreground.png`
- **Tamaño:** 1024 × 1024 px

```text
Logo symbol for a private location-sharing app: a bold, simple, perfectly symmetrical location pin
(teardrop pointing down, round head, 70 percent of the canvas height tall, 52 percent of the canvas
width wide) whose inner hole is formed by two equal overlapping circles side by side (a symbol for
two people together), each circle 20 percent of the canvas width in diameter with 6 percent overlap,
cut out of the pin so the background shows through. Color the symbol pure white #FFFFFF, flat, no
gradient, no shadow, no glow. It must fit entirely inside a centered circle whose diameter is 66
percent of the canvas width (the Android safe zone), so the pin occupies at most 58 percent of the
canvas height, centered at 50 percent width and 50 percent height. Rendering style: flat vector,
geometric, crisp edges. Technical: exactly 1024 x 1024 pixels. Background: fully transparent, an
alpha channel with alpha 0 (0 percent opacity) in every pixel that is not part of the symbol, in a
PNG-32 file with an RGBA alpha channel. There must be no background color, no white, black or grey
fill, no checkerboard pattern drawn into the pixels, no gradient, no shadow, no glow and no frame,
and the symbol edges are cleanly anti-aliased with no fringe of any other color. If the generator
cannot produce real transparency, instead use one perfectly flat, uniform, solid pure magenta
#FF00FF background in every pixel outside the symbol, with no gradient, shadow, glow or texture and
crisp symbol edges with no magenta spill, so it can be removed afterwards with a color-range
selection.  Do not include: any text, letters, numbers, words, wordmark, tagline, watermark, device
frame, phone mockup, drop shadow outside the symbol, rounded-corner mask, border, outline stroke,
photographic texture, noise, extra symbols, faces, hands, more than two circles in the hole.
```

### 4.4 Fondo del icono adaptable de Android

- **Dónde va:** android-icon-background.png
- **Archivo:** `android-icon-background.png`
- **Tamaño:** 1024 × 1024 px

```text
A plain square background image with no objects at all: a smooth full-bleed diagonal linear gradient
from #4F46E5 at the top-left corner to #7C3AED at the bottom-right corner, with a very subtle large
soft radial light of #A5B4FC at 20 percent opacity centered at 30 percent width and 25 percent
height with a radius of 60 percent of the canvas. Nothing else: no symbol, no pattern, no lines, no
text, no noise. Technical: exactly 1024 x 1024 pixels, PNG, fully opaque, square corners. Do not
include: any object, shape, symbol, text, letters, texture, noise, border, vignette.
```

### 4.5 Icono monocromo de Android (13+)

- **Dónde va:** android-icon-monochrome.png
- **Archivo:** `android-icon-monochrome.png`
- **Tamaño:** 1024 × 1024 px

```text
Logo symbol for a private location-sharing app: a bold, simple, perfectly symmetrical location pin
(teardrop pointing down, round head, 70 percent of the canvas height tall, 52 percent of the canvas
width wide) whose inner hole is formed by two equal overlapping circles side by side (a symbol for
two people together), each circle 20 percent of the canvas width in diameter with 6 percent overlap,
cut out of the pin so the background shows through. Render the symbol in one single flat color, pure
black #000000, with no gradient, no highlight, no glow, no shadow and no anti-aliasing halo of any
other color. It must fit entirely inside a centered circle whose diameter is 66 percent of the
canvas width, occupying at most 58 percent of the canvas height, centered at 50 percent width and 50
percent height. Technical: exactly 1024 x 1024 pixels. Background: fully transparent, an alpha
channel with alpha 0 (0 percent opacity) in every pixel that is not part of the symbol, in a PNG-32
file with an RGBA alpha channel. There must be no background color, no white, black or grey fill, no
checkerboard pattern drawn into the pixels, no gradient, no shadow, no glow and no frame, and the
symbol edges are cleanly anti-aliased with no fringe of any other color. If the generator cannot
produce real transparency, instead use one perfectly flat, uniform, solid pure magenta #FF00FF
background in every pixel outside the symbol, with no gradient, shadow, glow or texture and crisp
symbol edges with no magenta spill, so it can be removed afterwards with a color-range selection.
Do not include: any text, letters, numbers, words, wordmark, tagline, watermark, device frame, phone
mockup, drop shadow outside the symbol, rounded-corner mask, border, outline stroke, photographic
texture, noise, extra symbols, faces, hands, more than two circles in the hole.
```

### 4.6 Imagen del splash

- **Dónde va:** splash-icon.png (el fondo del splash lo pone la app: #4F46E5)
- **Archivo:** `splash-icon.png`
- **Tamaño:** 1024 × 1024 px

```text
Logo symbol for a private location-sharing app: a bold, simple, perfectly symmetrical location pin
(teardrop pointing down, round head, 70 percent of the canvas height tall, 52 percent of the canvas
width wide) whose inner hole is formed by two equal overlapping circles side by side (a symbol for
two people together), each circle 20 percent of the canvas width in diameter with 6 percent overlap,
cut out of the pin so the background shows through. Color the symbol pure white #FFFFFF, flat, no
gradient, no shadow, no glow, centered at 50 percent width and 50 percent height, occupying 56
percent of the canvas height, so it stays crisp when displayed at 76 points wide. Technical: exactly
1024 x 1024 pixels. Background: fully transparent, an alpha channel with alpha 0 (0 percent opacity)
in every pixel that is not part of the symbol, in a PNG-32 file with an RGBA alpha channel. There
must be no background color, no white, black or grey fill, no checkerboard pattern drawn into the
pixels, no gradient, no shadow, no glow and no frame, and the symbol edges are cleanly anti-aliased
with no fringe of any other color. If the generator cannot produce real transparency, instead use
one perfectly flat, uniform, solid pure magenta #FF00FF background in every pixel outside the
symbol, with no gradient, shadow, glow or texture and crisp symbol edges with no magenta spill, so
it can be removed afterwards with a color-range selection.  Do not include: any text, letters,
numbers, words, wordmark, tagline, watermark, device frame, phone mockup, drop shadow outside the
symbol, rounded-corner mask, border, outline stroke, photographic texture, noise, extra symbols,
faces, hands, more than two circles in the hole.
```

### 4.7 Favicon

No se genera con IA: se obtiene reduciendo `icon.png` (4.2) a **48 × 48 px** (por ejemplo con
`npx sharp-cli` o cualquier editor), guardado como `favicon.png`.
