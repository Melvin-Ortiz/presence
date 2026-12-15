# 19. Prompts de arte para la web

Piezas para generar con Nano Banana Pro (Gemini) y subir a la web pública (`site/`). Cada pieza tiene un
hueco (`data-art`) en `site/index.html`: mientras no exista la imagen, la web usa sus dibujos en SVG; al
subirla y listarla en `site/art.json`, la reemplaza sola, con variante clara y oscura.

## Cómo usarlos

- **Cada prompt es completo y se pega solo**, sin bloques comunes. Hay uno claro y uno oscuro por pieza.
  Son prosa natural: primero la escena, después el formato y el nombre del archivo, que van al final.
- **Consistencia:** adjunta la primera imagen aprobada como referencia y añade al inicio «Use the attached
  image as the style reference.». Para la versión oscura, lo más fiel es adjuntar la clara y pedir
  «Make a night version of this exact image» antes del prompt oscuro.
- **Retoques en el mismo chat**, con frases cortas: «Keep everything, but make the background fully
  transparent», «Make the left side emptier», «Remove the chat bubbles», «Make the pins slightly larger».
- **Tamaño:** se pide por proporción y calidad (2K), no por píxeles. El archivo real puede salir con otras
  medidas: `width` y `height` de `site/art.json` deben ser las del archivo, y yo las ajusto al integrarlo.
- **Nivel de detalle:** el hero nuevo (mapa con vidrio, ventanas, casas, arbustos) marca el estándar. Para las demás piezas, adjunta `hero-main.png` como referencia y añade «Match the level of detail and style of the attached image.».
- Las piezas con transparencia usan PNG con canal alpha; los fondos van opacos.

Prompt del tema claro: página `#F6F6FB`. Tema oscuro: página `#0F1429`.

## 1. `hero-main` · Arte principal del hero

Proporción 4:3 · PNG con transparencia · dónde: a la derecha del titular del hero; sustituye al mapa animado (conserva las etiquetas flotantes). Archivos: `hero-main.png` y `hero-main-dark.png`.

**Claro** (adjunta la imagen de referencia del hero nuevo)

```text
Use the attached image as the exact design reference: recreate ONLY the isometric map illustration from
it (not the website, text or buttons around it), with the same composition, pins, colors and level of
detail, and make it a little sharper and richer. Floating isometric map scene. One rounded isometric
map tile fills about 80 percent of the width and is seen from above at a 35 degree angle. The tile is a
thick glassy slab: a soft translucent lavender edge with a bright rim highlight and a subtle inner
glow, resting on a faint soft shadow. On top, a stylized city: rounded blocks in pale lavender
(#E4E7FA), cream roads (#FFF8EE) with a faint dashed center line, a small green park with three round
trees and a tiny bush, a small pond with a lighter rim, and several low rounded buildings and houses
with small windows, doors and tiny rooftop details (a few taller towers with rows of windows, a house
with a pitched roof, a little shop). Four avatar pins stand on the tile with glossy rings in coral,
emerald, sky blue and pink, each with a different skin tone and hairstyle, a friendly flat cartoon
face (round head, simple hair, dot eyes, small smile), and a small tail pointing down with a soft
colored glow on the ground. In the center stands one larger glossy violet location pin with a round
hole in its head and a soft highlight, with three concentric thin pulse rings on the ground around its
base. A thin dotted route in #A5B4FC links the center pin to the others. Two glassy chat bubbles (one
with two lines of text-like bars, one with typing dots) and a small rounded heart badge float above
the tile, and three tiny four-point sparkles in coral, pink and sky blue float around it. Everything is
centered with at least 10 percent empty margin on every side. Soft clay-like 3D illustration with
rounded geometry, glossy and matte pastel materials, gentle global illumination, calm, premium and
friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft
lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft daylight from
the top-left, soft indigo-tinted shadows. The image has no text, letters, numbers or logos. Output: a
PNG with a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on
a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the file hero-main.png.
```

**Oscuro** (adjunta el hero claro ya generado)

```text
Make a night version of the attached image and keep EVERYTHING else identical: same tile, same
buildings, same pins, same bubbles, same composition. If no image is attached, recreate the scene from
this description. Floating isometric map scene. One rounded isometric map tile fills about 80 percent
of the width. The tile is a thick glassy slab with a luminous indigo rim and a faint inner glow. On
top, a stylized city: rounded blocks in deep navy (#262F63), softly glowing blue-grey roads (#3A4785)
with a faint dashed center line, a small park in deep teal with three round trees and a tiny bush, a
small pond in deep blue with a lighter rim, and several low rounded buildings and houses with small
lit windows (warm yellow dots), doors and tiny rooftop details. Four avatar pins stand on the tile
with glossy rings in coral, emerald, sky blue and pink and a soft colored glow on the ground, each
with a different skin tone and hairstyle and a friendly flat cartoon face. In the center stands one
larger glossy violet location pin with a round hole in its head, with three concentric glowing pulse
rings on the ground around its base. A thin dotted route in #A5B4FC links the center pin to the others.
Two glassy chat bubbles (one with text-like bars, one with typing dots) and a small rounded heart
badge float above the tile, and three tiny four-point sparkles float around it. Everything is
centered with at least 10 percent empty margin on every side. Same soft clay-like 3D illustration, but
a calm night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet
gradient (#8B93FF to #A78BFA) on the main objects, cool moonlight from the top-left, a soft indigo
rim light on the edges and gentle glows from the pins and routes. Shadows are deep navy. The image has
no text, letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel):
only the illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows and
glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name
the file hero-main-dark.png.
```

## 2. `hero-backdrop` · Fondo del hero (opcional)

Proporción 16:9 · PNG opaco · dónde: detrás de todo el hero, a pantalla completa; el borde inferior se desvanece por código. Archivos: `hero-backdrop.png` y `hero-backdrop-dark.png`.

**Claro**

```text
Create a wide, calm website background. Composition first: the LEFT 45 percent of the image is empty, a
smooth soft gradient from #F6F6FB to #E9E7FF with nothing in it, because a headline will sit there. All
the content lives on the right 55 percent: a floating archipelago of translucent isometric map tiles
(rounded slabs with white roads, tiny parks and ponds) drifting at different depths, thin dotted routes
in #A5B4FC arcing between them, a soft violet light bloom in the upper-right corner, and four or five
out-of-focus glass spheres. Very shallow depth of field, subtle and quiet. No avatar pins larger than a
thumbnail. Soft clay-like 3D illustration with rounded geometry, matte pastel materials and gentle
global illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5
to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue
and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG, fully opaque, edge to edge. Aspect ratio 16:9, 2K. Name the file hero-
backdrop.png.
```

**Oscuro**

```text
Create a wide, calm website background. Composition first: the LEFT 45 percent of the image is empty, a
smooth gradient from #0F1429 to #151C3A with nothing in it, because a headline will sit there. All the
content lives on the right 55 percent: a floating archipelago of translucent isometric map tiles
(rounded slabs with softly glowing roads, tiny parks and ponds) drifting at different depths, thin
glowing dotted routes in #8B93FF arcing between them, a soft indigo light bloom in the upper-right
corner, and four or five out-of-focus glass spheres. Very shallow depth of field, subtle and quiet. No
avatar pins larger than a thumbnail. Same soft clay-like 3D illustration, but a calm night version: deep
navy mood (#0F1429), surfaces in #1B2340 and #2B3560, a brighter violet gradient (#8B93FF to #A78BFA) on
the main objects, cool moonlight from the top-left, a soft indigo rim light on the edges and gentle
glows from the pins and routes. Shadows are deep navy. The image has no text, letters, numbers or logos.
Output: a PNG, fully opaque, edge to edge. Aspect ratio 16:9, 2K. Name the file hero-backdrop-dark.png.
```

## 3. `chapter-1` · Capítulo 1: círculo

Proporción 1:1 · PNG con transparencia · dónde: encima del número «01» de la historia (se ve a unos 190 px). Archivos: `chapter-1.png` y `chapter-1-dark.png`.

**Claro**

```text
Create one floating object group, centered: a ring of four avatar pins (coral, emerald, sky blue, pink;
different skin tones and hairstyles) placed evenly around one larger violet gradient location pin with a
round hole in its head. Avatar pins are round discs with a colored ring and a small tail pointing down,
with a friendly flat cartoon person inside (round head, simple hair, dot eyes, small smile). Thin dotted
arcs in #A5B4FC connect the base of the center pin to each avatar pin. Under everything sits one soft
translucent round platform with two concentric flat pulse rings around the center pin. Three tiny four-
point sparkles float nearby. Keep at least 14 percent empty margin on every side. Soft clay-like 3D
illustration with rounded geometry, matte pastel materials and gentle global illumination, calm, premium
and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft
lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft daylight from
the top-left, soft indigo-tinted shadows. The image has no text, letters, numbers or logos. Output: a
PNG with a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on
a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the file chapter-1.png.
```

**Oscuro**

```text
Night version of this scene. Create one floating object group, centered: a ring of four avatar pins
(coral, emerald, sky blue, pink; different skin tones and hairstyles) placed evenly around one larger
violet gradient location pin with a round hole in its head. Avatar pins are round discs with a colored
ring and a small tail pointing down, with a friendly flat cartoon person inside (round head, simple
hair, dot eyes, small smile). Thin dotted arcs in #A5B4FC connect the base of the center pin to each
avatar pin. Under everything sits one soft translucent round platform with two concentric flat pulse
rings around the center pin. Three tiny four-point sparkles float nearby. Keep at least 14 percent empty
margin on every side. Same soft clay-like 3D illustration, but a calm night version: deep navy mood
(#0F1429), surfaces in #1B2340 and #2B3560, a brighter violet gradient (#8B93FF to #A78BFA) on the main
objects, cool moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from
the pins and routes. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a
PNG with a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on
a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file chapter-1-dark.png.
```

## 4. `chapter-2` · Capítulo 2: ruta en vivo

Proporción 1:1 · PNG con transparencia · dónde: encima del número «02». Archivos: `chapter-2.png` y `chapter-2-dark.png`.

**Claro**

```text
Create one floating object group, centered: a small isometric map tile (a rounded slab with visible
thickness, rounded blocks, white roads with a faint dashed center line, a small park with round trees, a
small pond and a few low rounded buildings.) filling about 70 percent of the width, with a glowing
dotted route in #A5B4FC winding along the roads in an S shape from the front-left corner to the back-
right corner. One avatar pin with an emerald ring stands a little past the middle of the route, followed
by a short fading trail of three translucent rings, and a small round destination marker with a violet
center sits at the end. Three tiny four-point sparkles float above. Keep at least 12 percent empty
margin on every side. Soft clay-like 3D illustration with rounded geometry, matte pastel materials and
gentle global illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient
(#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald,
sky blue and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text,
letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading
to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the file
chapter-2.png.
```

**Oscuro**

```text
Night version of this scene. Create one floating object group, centered: a small isometric map tile (a
rounded slab with visible thickness, rounded blocks, softly glowing blue-grey roads (#2B3560) with a
faint dashed center line, a small park with round trees, a small pond and a few low rounded buildings.)
filling about 70 percent of the width, with a glowing dotted route in #A5B4FC winding along the roads in
an S shape from the front- left corner to the back-right corner. One avatar pin with an emerald ring
stands a little past the middle of the route, followed by a short fading trail of three translucent
rings, and a small round destination marker with a violet center sits at the end. Three tiny four-point
sparkles float above. Keep at least 12 percent empty margin on every side. Same soft clay-like 3D
illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #1B2340 and #2B3560, a
brighter violet gradient (#8B93FF to #A78BFA) on the main objects, cool moonlight from the top-left, a
soft indigo rim light on the edges and gentle glows from the pins and routes. Shadows are deep navy. The
image has no text, letters, numbers or logos. Output: a PNG with a real transparent background (alpha
channel): only the illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows
and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio 1:1, 2K. Name
the file chapter-2-dark.png.
```

## 5. `chapter-3` · Capítulo 3: chat

Proporción 1:1 · PNG con transparencia · dónde: encima del número «03». Archivos: `chapter-3.png` y `chapter-3-dark.png`.

**Claro**

```text
Create one floating object group, centered: three soft 3D chat bubbles of different sizes in a loose
cascade, tails pointing down-left. The big bubble is violet gradient with three white typing dots. The
medium bubble is plain white and holds seven rounded vertical bars of different heights, like a voice-
note waveform. The small bubble holds a tiny photo made of a sun and two hills. A small coral heart
badge and a small round smiling sticker overlap the corners, and a small violet location pin tucks under
the big bubble. Three tiny four-point sparkles float nearby. Keep at least 14 percent empty margin on
every side. Soft clay-like 3D illustration with rounded geometry, matte pastel materials and gentle
global illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5
to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue
and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading
to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the file
chapter-3.png.
```

**Oscuro**

```text
Night version of this scene. Create one floating object group, centered: three soft 3D chat bubbles of
different sizes in a loose cascade, tails pointing down-left. The big bubble is violet gradient with
three white typing dots. The medium bubble is dark slate (#2A3560) and holds seven rounded vertical bars
of different heights, like a voice-note waveform. The small bubble holds a tiny photo made of a sun and
two hills. A small coral heart badge and a small round smiling sticker overlap the corners, and a small
violet location pin tucks under the big bubble. Three tiny four-point sparkles float nearby. Keep at
least 14 percent empty margin on every side. Same soft clay-like 3D illustration, but a calm night
version: deep navy mood (#0F1429), surfaces in #1B2340 and #2B3560, a brighter violet gradient (#8B93FF
to #A78BFA) on the main objects, cool moonlight from the top-left, a soft indigo rim light on the edges
and gentle glows from the pins and routes. Shadows are deep navy. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading
to fully transparent. It will sit on a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file
chapter-3-dark.png.
```

## 6. `chapter-4` · Capítulo 4: pausa

Proporción 1:1 · PNG con transparencia · dónde: encima del número «04». Archivos: `chapter-4.png` y `chapter-4-dark.png`.

**Claro**

```text
Create one floating object group, centered: a large rounded violet-gradient shield standing upright on a
small round platform, with a big white pause symbol (two thick rounded bars) softly embossed on its
face. Leaning against it on the left is one avatar pin rendered fully in soft grey tones, to show it is
paused, with a tiny violet pause badge on its disc. A soft glow ring and two flat translucent concentric
rings surround the base, and a small pill-shaped toggle switch in the off position rests at the front
right. Three tiny four-point sparkles float nearby. The shield is about 55 percent of the height, with
at least 14 percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry,
matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use an
indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny
accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB.
Aspect ratio 1:1, 2K. Name the file chapter-4.png.
```

**Oscuro**

```text
Night version of this scene. Create one floating object group, centered: a large rounded violet-gradient
shield standing upright on a small round platform, with a big white pause symbol (two thick rounded
bars) softly embossed on its face. Leaning against it on the left is one avatar pin rendered fully in
soft grey tones, to show it is paused, with a tiny violet pause badge on its disc. A soft glow ring and
two flat translucent concentric rings surround the base, and a small pill-shaped toggle switch in the
off position rests at the front right. Three tiny four-point sparkles float nearby. The shield is about
55 percent of the height, with at least 14 percent empty margin on every side. Same soft clay-like 3D
illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #1B2340 and #2B3560, a
brighter violet gradient (#8B93FF to #A78BFA) on the main objects, cool moonlight from the top-left, a
soft indigo rim light on the edges and gentle glows from the pins and routes. Shadows are deep navy. The
image has no text, letters, numbers or logos. Output: a PNG with a real transparent background (alpha
channel): only the illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows
and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio 1:1, 2K. Name
the file chapter-4-dark.png.
```

## 7. `chapter-5` · Capítulo 5: siete días

Proporción 1:1 · PNG con transparencia · dónde: encima del número «05». Archivos: `chapter-5.png` y `chapter-5-dark.png`.

**Claro**

```text
Create one floating object group, centered: a row of seven rounded blank calendar tiles in a gentle
diagonal, from the nearest at the front-right to the farthest at the back-left. They fade step by step:
the first three are solid violet gradient, the next two are semi-transparent frosted glass, and the last
two are almost invisible and dissolve into small floating particles drifting up and away. Each tile has
only a small rounded dot at the top, no numbers. A thin dotted route in #A5B4FC runs across them like a
thread and fades out with them, and one tiny avatar pin sits on the nearest tile. Three tiny four-point
sparkles float nearby. The row spans about 80 percent of the width. Soft clay-like 3D illustration with
rounded geometry, matte pastel materials and gentle global illumination, calm, premium and friendly.
Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF
and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft
indigo-tinted shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real
transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard, no
floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored
#F6F6FB. Aspect ratio 1:1, 2K. Name the file chapter-5.png.
```

**Oscuro**

```text
Night version of this scene. Create one floating object group, centered: a row of seven rounded blank
calendar tiles in a gentle diagonal, from the nearest at the front-right to the farthest at the back-
left. They fade step by step: the first three are solid violet gradient, the next two are semi-
transparent frosted glass, and the last two are almost invisible and dissolve into small floating
particles drifting up and away. Each tile has only a small rounded dot at the top, no numbers. A thin
dotted route in #A5B4FC runs across them like a thread and fades out with them, and one tiny avatar pin
sits on the nearest tile. Three tiny four-point sparkles float nearby. The row spans about 80 percent of
the width. Same soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429),
surfaces in #1B2340 and #2B3560, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects,
cool moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from the pins
and routes. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG with
a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on
a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file chapter-5-dark.png.
```

## 8. `install-device` · Teléfono de la instalación

Proporción 9:16 · PNG con transparencia · dónde: columna derecha de «Llévala en tu teléfono», a unos 300 px de ancho. Archivos: `install-device.png` y `install-device-dark.png`.

**Claro**

```text
Create one smartphone floating upright, centered, with a slight 8 degree tilt. It is a generic modern
phone with a thin dark frame, no brand and no recognizable model. Its lit screen shows only an abstract
isometric city map full-bleed (a rounded slab with visible thickness, rounded blocks, white roads with a
faint dashed center line, a small park with round trees, a small pond and a few low rounded buildings.)
with three avatar pins in coral, emerald and pink and one larger violet gradient pin with a pulse ring
under it. Avatar pins are round discs with a colored ring and a small tail pointing down, with a
friendly flat cartoon person inside (round head, simple hair, dot eyes, small smile). The screen shows
no interface: no icons, no status bar, no buttons. A soft violet aura surrounds the phone, and two small
avatar pins (sky blue and coral) hover outside it at the upper right and lower left. Three tiny four-
point sparkles float nearby. The phone is about 82 percent of the height, with at least 8 percent empty
margin on every side. Soft clay-like 3D illustration with rounded geometry, matte pastel materials and
gentle global illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient
(#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald,
sky blue and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text,
letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading
to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio 9:16, 2K. Name the file
install-device.png.
```

**Oscuro**

```text
Night version of this scene. Create one smartphone floating upright, centered, with a slight 8 degree
tilt. It is a generic modern phone with a thin dark frame, no brand and no recognizable model. Its lit
screen shows only an abstract isometric city map full-bleed (a rounded slab with visible thickness,
rounded blocks, softly glowing blue-grey roads (#2B3560) with a faint dashed center line, a small park
with round trees, a small pond and a few low rounded buildings.) with three avatar pins in coral,
emerald and pink and one larger violet gradient pin with a pulse ring under it. Avatar pins are round
discs with a colored ring and a small tail pointing down, with a friendly flat cartoon person inside
(round head, simple hair, dot eyes, small smile). The screen shows no interface: no icons, no status
bar, no buttons. A soft violet aura surrounds the phone, and two small avatar pins (sky blue and coral)
hover outside it at the upper right and lower left. Three tiny four-point sparkles float nearby. The
phone is about 82 percent of the height, with at least 8 percent empty margin on every side. Same soft
clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #1B2340 and
#2B3560, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, cool moonlight from the
top-left, a soft indigo rim light on the edges and gentle glows from the pins and routes. Shadows are
deep navy. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429.
Aspect ratio 9:16, 2K. Name the file install-device-dark.png.
```

## 9. `final-backdrop` · Fondo del cierre

Proporción 21:9 · PNG opaco · dónde: detrás del cierre «Tu gente, siempre a la vista», a todo el ancho; el borde inferior se desvanece por código. Archivos: `final-backdrop.png` y `final-backdrop-dark.png`.

**Claro**

```text
Create an ultra-wide closing scene for the bottom of a website. Composition first: the TOP 40 percent of
the image is calm and almost empty, a smooth gradient from #F6F6FB to #EDE9FE, because a headline will
sit there. Below it, a vast soft isometric map plain seen from a low angle fades into a hazy horizon
with a warm pink glow (#FBCFE8). Rounded miniature buildings with tiny lit windows, small round park trees, a river that curves toward the horizon and a few low houses dot the plain, getting smaller and hazier with distance (more detail up close, soft depth of field far away). Many thin glowing dotted routes in #A5B4FC converge from the far left
and far right toward one large glowing violet-gradient location pin in the exact horizontal center,
about 26 percent of the image height, with three concentric flat pulse rings on the ground around its
base. Five small glossy avatar pins (coral, emerald, sky blue, pink, coral), each with a different skin tone, hairstyle and friendly flat cartoon face, plus a few tiny floating chat bubbles and sparkles, travel along the routes at
different distances. Keep the area just under the big pin free of detail, because a button will sit
there. Soft clay-like 3D illustration with rounded geometry, matte pastel materials and gentle global
illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to
#7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and
pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG, fully opaque, edge to edge. Aspect ratio 21:9, 2K. Name the file final-
backdrop.png.
```

**Oscuro**

```text
Create an ultra-wide closing scene for the bottom of a website. Composition first: the TOP 40 percent of
the image is calm and almost empty, a smooth gradient from #0F1429 to #1A2142, because a headline will
sit there. Below it, a vast soft isometric map plain seen from a low angle fades into a hazy horizon
with a soft magenta glow. Rounded miniature buildings with tiny warm lit windows, small round park trees, a softly glowing river that curves toward the horizon and a few low houses dot the plain, getting smaller and hazier with distance (more detail up close, soft depth of field far away). Many thin glowing dotted routes in #8B93FF converge from the far left and far
right toward one large glowing violet-gradient location pin in the exact horizontal center, about 26
percent of the image height, with three concentric flat pulse rings of light on the ground around its
base. Five small glossy avatar pins (coral, emerald, sky blue, pink, coral), each with a different skin tone, hairstyle and friendly flat cartoon face, plus a few tiny floating chat bubbles and sparkles, travel along the routes at
different distances. Keep the area just under the big pin free of detail, because a button will sit
there. Same soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces
in #1B2340 and #2B3560, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, cool
moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from the pins and
routes. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG, fully
opaque, edge to edge. Aspect ratio 21:9, 2K. Name the file final-backdrop-dark.png.
```

## Cómo subir una pieza

1. Guarda el PNG con su nombre exacto en `site/img/art/` (este arte sí va al repositorio; las capturas de
   la app, no). Si prefieres, súbemelo por el chat y yo lo integro y lo ajusto.
2. Añade la entrada en `site/art.json`, con `light` y `dark`, y el tamaño real del archivo:

```json
{
  "version": 1,
  "slots": {
    "hero-main": {
      "light": "img/art/hero-main.png",
      "dark": "img/art/hero-main-dark.png",
      "alt": "Un mapa con cuatro personas y un pin morado en el centro",
      "width": 2048,
      "height": 1536
    }
  }
}
```

3. `alt` vacío si es decorativa. Comprueba claro, oscuro y móvil de 390 px, y que el titular siga legible.
4. Más adelante, opcional: convertir a WebP (calidad 85) para que pesen menos y cambiar las rutas.

## Estado

Ninguna pieza subida todavía: la web usa los dibujos SVG. La imagen para compartir (`site/img/og.png`,
1200 × 630) está hecha con esos dibujos y puede sustituirse por una generada.
