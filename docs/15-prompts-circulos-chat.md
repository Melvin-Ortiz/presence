# Prompts de arte: perfil, círculos, fondos de chat y stickers

Arte que piden los ajustes de diciembre. Mismo estilo que `13-prompts-estados-vacios.md` (3D suave, mate, sin contornos, **sin resplandor violeta**). Cada prompt de este archivo es **completo e independiente**: se pega tal cual, sin mezclar con otro, y ya incluye el tamaño, el formato, el fondo y el nombre con el que debe quedar descargable el archivo.

Cuando la herramienta entregue la imagen, pídele que la deje **descargable** con el nombre exacto indicado (los prompts ya lo piden). Si no puede darte el tamaño grande, usa el tamaño menor que indica cada prompt.

## Estado

| Grupo | Estado |
|---|---|
| 1. Cabecera del perfil (claro y oscuro) | Generada: `header-profile.png` y `header-profile-dark.png` |
| 2. Imágenes de círculo (30 en 5 hojas) | Hoja 1 generada con fondo de color; faltan 4 hojas (y regenerar la 1 si quieres fondo transparente) |
| 3. Fondos de chat (4 temas, claro y oscuro) | Pendientes: 8 prompts |
| 4. Stickers (12) | Pendientes: 12 prompts |

---

## 1. Fondo de la cabecera del perfil (Ajustes)

Listo. Va detrás de tu foto, tu nombre y "En vivo / Editar". Clave: `headerProfile`. Archivos: `header-profile.png` (claro) y `header-profile-dark.png` (oscuro).

---

## 2. Imágenes de círculo (30 en 5 hojas de 6)

Se eligen al crear o editar un círculo, como los avatares: se generan por hojas de 6 (3 columnas × 2 filas) y yo las recorto en 512 × 512 con el nombre de cada tema. El fondo es **transparente**: la persona elige debajo un color, un degradado o una foto. Al mostrarse recortadas en círculo, cada objeto queda dentro del 80 % central de su celda.

Las 30 claves: `circle-casa`, `circle-balon`, `circle-mochila`, `circle-maleta`, `circle-cafe`, `circle-maletin`, `circle-biberon`, `circle-huellas`, `circle-pastel`, `circle-regalo`, `circle-auto`, `circle-llaves`, `circle-pizza`, `circle-videojuegos`, `circle-auriculares`, `circle-guitarra`, `circle-camara`, `circle-palomitas`, `circle-beisbol`, `circle-bicicleta`, `circle-tienda`, `circle-surf`, `circle-palmera`, `circle-pesas`, `circle-libro`, `circle-laptop`, `circle-graduacion`, `circle-avion`, `circle-brujula`, `circle-mapa`.

### 2.1 Hoja 1 de 5: Vida diaria (ya generada con fondo de color)

Archivos, en orden de lectura: `circle-casa.png`, `circle-balon.png`, `circle-mochila.png`, `circle-maleta.png`, `circle-cafe.png`, `circle-maletin.png`.

Esta hoja ya existe, pero con losetas de color de fondo. Para que quede igual que las otras 24 (fondo transparente, se elige color o degradado al crear el círculo) conviene regenerarla con este prompt; si prefieres no hacerlo, la recorto tal cual.

```text
A sheet of 6 separate square icon illustrations for group badges in a location-sharing app,
arranged on an invisible grid of 3 columns by 2 rows. The subjects, in reading order: top-left: a
small cozy house with a rounded orange roof #F97316 and a small chimney, cream walls #FFEDD5, a
round blue window #0EA5E9 with a white cross frame, an orange arched door #EA580C, two round green
bushes #22C55E at the base; top-center: a classic soccer ball with white panels #FFFFFF and
rounded navy pentagons #1E3A8A, soft puffy panel edges; top-right: a school backpack in royal blue
#2563EB with a darker blue #1D4ED8 front pocket, a yellow #FBBF24 top handle and zipper pull,
rounded shoulder straps; bottom-left: a hard-shell rolling suitcase in turquoise #22D3EE with
three vertical ribs, a navy #1E3A8A telescopic handle and two navy round wheels; bottom-center: a
cream #FFEDD5 coffee mug with a rounded handle, dark brown #78350F coffee on top and two soft
curls of white steam; bottom-right: a navy #1E3A8A business briefcase with a rounded handle, a
flap and a small golden #FBBF24 clasp. Rendering style: modern soft 3D icon illustration,
clay-like matte material with a very subtle satin sheen, generous rounded corner radii, smooth
two-tint gradients on every surface, simple friendly shapes, no outlines, no strokes, no textures,
no noise, no film grain. Colors are clean, saturated but friendly and precisely defined (use the
hex values given; no muddy or grey-washed tones, no color banding). Soft key light from the
top-left, a faint rim light from the right and small white specular highlights; shading stays
inside each object, never a cast shadow on a floor or anywhere outside the silhouette. All six
subjects share exactly the same camera (front view, tilted 20 degrees from above), scale,
lighting, material and level of detail, so they look like one family. Each subject is a single
object, centered in its cell and small enough to fit inside a circle that is 80 percent of the
cell width (the app crops it to a circle); leave at least 10 percent of empty transparent space
between neighbouring subjects and between any subject and the canvas edge; nothing touches another
subject or the edge and nothing is cropped. Technical: one image of exactly 3072 x 2048 pixels (if
the tool cannot make that size, use 1536 x 1024 with the same layout), PNG-32 with an alpha
channel (RGBA), laid out as an invisible grid of 3 columns by 2 rows, each cell 1024 x 1024
pixels. Background: fully transparent, alpha 0 in every pixel that is not part of a subject; no
tile, no badge, no rounded square, no circle, no gradient backdrop, no floor, no glow that turns
into a colored box, no checkerboard pattern drawn into the pixels, no white or grey fill. Edges
cleanly anti-aliased, no white or black fringe. Each subject will later be cut out and placed on a
solid color, gradient or photo chosen by the user, so it must stay clearly visible on light and
dark backgrounds. Do not include: any text, letters, numbers, logos, watermarks, user-interface
elements, faces on the objects, photographs, duplicated subjects, harsh outlines, neon colors, any
opaque background. Deliver the result as a downloadable PNG file named `circle-hoja-1.png` (not
only an inline preview) at the highest quality and resolution available, without compression
artifacts.
```

### 2.2 Hoja 2 de 5: Familia y hogar

Archivos, en orden de lectura: `circle-biberon.png`, `circle-huellas.png`, `circle-pastel.png`, `circle-regalo.png`, `circle-auto.png`, `circle-llaves.png`.

```text
A sheet of 6 separate square icon illustrations for group badges in a location-sharing app,
arranged on an invisible grid of 3 columns by 2 rows. The subjects, in reading order: top-left: a
baby bottle with a translucent light-blue #BAE6FD body, white milk inside, a pink #F9A8D4 rounded
nipple and ring; top-center: a pet paw print made of one large rounded pad and four rounded toe
pads, warm brown #B45309 to #D97706 gradient, simple and chubby; top-right: a two-layer birthday
cake, cream frosting #FFF7ED, pink #F472B6 drip border, a strawberry #EF4444 on top and one small
lit candle with a tiny yellow #FBBF24 flame; bottom-left: a gift box in coral #F97316 with a wide
white #FFFFFF ribbon and a puffy bow on top; bottom-center: a friendly family hatchback car seen
from the front three-quarter, sky blue #38BDF8 body, white #FFFFFF round headlights, dark #1E3A8A
tires with light hubs; bottom-right: a bunch of two house keys on a round golden #FBBF24 ring, one
key with a heart-shaped head in coral #F97316, the other in indigo #4F46E5. Rendering style:
modern soft 3D icon illustration, clay-like matte material with a very subtle satin sheen,
generous rounded corner radii, smooth two-tint gradients on every surface, simple friendly shapes,
no outlines, no strokes, no textures, no noise, no film grain. Colors are clean, saturated but
friendly and precisely defined (use the hex values given; no muddy or grey-washed tones, no color
banding). Soft key light from the top-left, a faint rim light from the right and small white
specular highlights; shading stays inside each object, never a cast shadow on a floor or anywhere
outside the silhouette. All six subjects share exactly the same camera (front view, tilted 20
degrees from above), scale, lighting, material and level of detail, so they look like one family.
Each subject is a single object, centered in its cell and small enough to fit inside a circle that
is 80 percent of the cell width (the app crops it to a circle); leave at least 10 percent of empty
transparent space between neighbouring subjects and between any subject and the canvas edge;
nothing touches another subject or the edge and nothing is cropped. Technical: one image of
exactly 3072 x 2048 pixels (if the tool cannot make that size, use 1536 x 1024 with the same
layout), PNG-32 with an alpha channel (RGBA), laid out as an invisible grid of 3 columns by 2
rows, each cell 1024 x 1024 pixels. Background: fully transparent, alpha 0 in every pixel that is
not part of a subject; no tile, no badge, no rounded square, no circle, no gradient backdrop, no
floor, no glow that turns into a colored box, no checkerboard pattern drawn into the pixels, no
white or grey fill. Edges cleanly anti-aliased, no white or black fringe. Each subject will later
be cut out and placed on a solid color, gradient or photo chosen by the user, so it must stay
clearly visible on light and dark backgrounds. Do not include: any text, letters, numbers, logos,
watermarks, user-interface elements, faces on the objects, photographs, duplicated subjects, harsh
outlines, neon colors, any opaque background. Deliver the result as a downloadable PNG file named
`circle-hoja-2.png` (not only an inline preview) at the highest quality and resolution available,
without compression artifacts.
```

### 2.3 Hoja 3 de 5: Amigos y ocio

Archivos, en orden de lectura: `circle-pizza.png`, `circle-videojuegos.png`, `circle-auriculares.png`, `circle-guitarra.png`, `circle-camara.png`, `circle-palomitas.png`.

```text
A sheet of 6 separate square icon illustrations for group badges in a location-sharing app,
arranged on an invisible grid of 3 columns by 2 rows. The subjects, in reading order: top-left: a
single pizza slice with golden #FBBF24 crust, red #EF4444 sauce, cream #FEF3C7 cheese with soft
melted drips and three round pepperoni #DC2626; top-center: a game controller in violet #7C3AED
with a darker #5B21B6 grip, a white d-pad, and four small round buttons in coral, emerald, sky and
yellow; top-right: over-ear headphones in pink #EC4899 with soft rounded cushions in lighter pink
#F9A8D4 and a smooth curved band; bottom-left: an acoustic guitar in warm wood tones #D97706 to
#F59E0B with a dark brown #78350F fretboard, six thin silver strings and a round sound hole;
bottom-center: a retro compact camera with a body in mint #6EE7B7 and a white #FFFFFF top, a big
round lens in navy #1E3A8A with a sky-blue #7DD3FC reflection, a small yellow flash; bottom-right:
a striped popcorn bucket with red #EF4444 and white #FFFFFF vertical stripes overflowing with
fluffy cream #FEF3C7 popcorn pieces. Rendering style: modern soft 3D icon illustration, clay-like
matte material with a very subtle satin sheen, generous rounded corner radii, smooth two-tint
gradients on every surface, simple friendly shapes, no outlines, no strokes, no textures, no
noise, no film grain. Colors are clean, saturated but friendly and precisely defined (use the hex
values given; no muddy or grey-washed tones, no color banding). Soft key light from the top-left,
a faint rim light from the right and small white specular highlights; shading stays inside each
object, never a cast shadow on a floor or anywhere outside the silhouette. All six subjects share
exactly the same camera (front view, tilted 20 degrees from above), scale, lighting, material and
level of detail, so they look like one family. Each subject is a single object, centered in its
cell and small enough to fit inside a circle that is 80 percent of the cell width (the app crops
it to a circle); leave at least 10 percent of empty transparent space between neighbouring
subjects and between any subject and the canvas edge; nothing touches another subject or the edge
and nothing is cropped. Technical: one image of exactly 3072 x 2048 pixels (if the tool cannot
make that size, use 1536 x 1024 with the same layout), PNG-32 with an alpha channel (RGBA), laid
out as an invisible grid of 3 columns by 2 rows, each cell 1024 x 1024 pixels. Background: fully
transparent, alpha 0 in every pixel that is not part of a subject; no tile, no badge, no rounded
square, no circle, no gradient backdrop, no floor, no glow that turns into a colored box, no
checkerboard pattern drawn into the pixels, no white or grey fill. Edges cleanly anti-aliased, no
white or black fringe. Each subject will later be cut out and placed on a solid color, gradient or
photo chosen by the user, so it must stay clearly visible on light and dark backgrounds. Do not
include: any text, letters, numbers, logos, watermarks, user-interface elements, faces on the
objects, photographs, duplicated subjects, harsh outlines, neon colors, any opaque background.
Deliver the result as a downloadable PNG file named `circle-hoja-3.png` (not only an inline
preview) at the highest quality and resolution available, without compression artifacts.
```

### 2.4 Hoja 4 de 5: Deporte y aire libre

Archivos, en orden de lectura: `circle-beisbol.png`, `circle-bicicleta.png`, `circle-tienda.png`, `circle-surf.png`, `circle-palmera.png`, `circle-pesas.png`.

```text
A sheet of 6 separate square icon illustrations for group badges in a location-sharing app,
arranged on an invisible grid of 3 columns by 2 rows. The subjects, in reading order: top-left: a
baseball glove in tan leather #B45309 to #D97706 with rounded fingers, lighter stitched lacing
#FDE68A and a white baseball with red #EF4444 stitching resting in the pocket; top-center: a city
bicycle in emerald #10B981 with two round wheels with white #FFFFFF tires and thin spokes, a dark
#1E3A8A seat and handlebars, simplified chubby frame; top-right: a camping tent in coral #F97316
with a cream #FFEDD5 triangular entrance and a small yellow #FBBF24 flag on top, rounded fabric
folds; bottom-left: a surfboard standing upright in sky blue #0EA5E9 with a white #FFFFFF center
stripe and a small rounded fin at the bottom; bottom-center: a palm tree with a slim curved trunk
in warm brown #B45309 and five broad rounded leaves in green #22C55E to #16A34A, two small
coconuts; bottom-right: a dumbbell in indigo #4F46E5 with chunky rounded weight plates in #6366F1
and a smooth silver #CBD5E1 bar. Rendering style: modern soft 3D icon illustration, clay-like
matte material with a very subtle satin sheen, generous rounded corner radii, smooth two-tint
gradients on every surface, simple friendly shapes, no outlines, no strokes, no textures, no
noise, no film grain. Colors are clean, saturated but friendly and precisely defined (use the hex
values given; no muddy or grey-washed tones, no color banding). Soft key light from the top-left,
a faint rim light from the right and small white specular highlights; shading stays inside each
object, never a cast shadow on a floor or anywhere outside the silhouette. All six subjects share
exactly the same camera (front view, tilted 20 degrees from above), scale, lighting, material and
level of detail, so they look like one family. Each subject is a single object, centered in its
cell and small enough to fit inside a circle that is 80 percent of the cell width (the app crops
it to a circle); leave at least 10 percent of empty transparent space between neighbouring
subjects and between any subject and the canvas edge; nothing touches another subject or the edge
and nothing is cropped. Technical: one image of exactly 3072 x 2048 pixels (if the tool cannot
make that size, use 1536 x 1024 with the same layout), PNG-32 with an alpha channel (RGBA), laid
out as an invisible grid of 3 columns by 2 rows, each cell 1024 x 1024 pixels. Background: fully
transparent, alpha 0 in every pixel that is not part of a subject; no tile, no badge, no rounded
square, no circle, no gradient backdrop, no floor, no glow that turns into a colored box, no
checkerboard pattern drawn into the pixels, no white or grey fill. Edges cleanly anti-aliased, no
white or black fringe. Each subject will later be cut out and placed on a solid color, gradient or
photo chosen by the user, so it must stay clearly visible on light and dark backgrounds. Do not
include: any text, letters, numbers, logos, watermarks, user-interface elements, faces on the
objects, photographs, duplicated subjects, harsh outlines, neon colors, any opaque background.
Deliver the result as a downloadable PNG file named `circle-hoja-4.png` (not only an inline
preview) at the highest quality and resolution available, without compression artifacts.
```

### 2.5 Hoja 5 de 5: Estudio, trabajo y viaje

Archivos, en orden de lectura: `circle-libro.png`, `circle-laptop.png`, `circle-graduacion.png`, `circle-avion.png`, `circle-brujula.png`, `circle-mapa.png`.

```text
A sheet of 6 separate square icon illustrations for group badges in a location-sharing app,
arranged on an invisible grid of 3 columns by 2 rows. The subjects, in reading order: top-left: a
closed hardcover book in emerald #10B981 with a cream #FEF3C7 page block, a golden #FBBF24 ribbon
bookmark hanging at the bottom and a plain cover without text; top-center: an open laptop in
silver #E2E8F0 with a light blue #7DD3FC screen showing only a soft white rounded rectangle,
rounded corners and a thin keyboard deck; top-right: a graduation cap in navy #1E3A8A with a flat
square top, a golden #FBBF24 tassel hanging on the right and a round button on top; bottom-left: a
passenger airplane seen from the top-front, white #FFFFFF body with soft sky-blue #38BDF8 wings
and tail, rounded and chubby, pointing up and to the right; bottom-center: a round compass with a
golden #FBBF24 rim, a cream #FFFBEB face, a red #EF4444 and white needle and no letters or
numbers; bottom-right: a folded paper map in light green #BBF7D0 and sky blue #BAE6FD panels with
a dotted indigo #4F46E5 route and a coral #F97316 map pin standing on the top fold, no text.
Rendering style: modern soft 3D icon illustration, clay-like matte material with a very subtle
satin sheen, generous rounded corner radii, smooth two-tint gradients on every surface, simple
friendly shapes, no outlines, no strokes, no textures, no noise, no film grain. Colors are clean,
saturated but friendly and precisely defined (use the hex values given; no muddy or grey-washed
tones, no color banding). Soft key light from the top-left, a faint rim light from the right and
small white specular highlights; shading stays inside each object, never a cast shadow on a floor
or anywhere outside the silhouette. All six subjects share exactly the same camera (front view,
tilted 20 degrees from above), scale, lighting, material and level of detail, so they look like
one family. Each subject is a single object, centered in its cell and small enough to fit inside a
circle that is 80 percent of the cell width (the app crops it to a circle); leave at least 10
percent of empty transparent space between neighbouring subjects and between any subject and the
canvas edge; nothing touches another subject or the edge and nothing is cropped. Technical: one
image of exactly 3072 x 2048 pixels (if the tool cannot make that size, use 1536 x 1024 with the
same layout), PNG-32 with an alpha channel (RGBA), laid out as an invisible grid of 3 columns by 2
rows, each cell 1024 x 1024 pixels. Background: fully transparent, alpha 0 in every pixel that is
not part of a subject; no tile, no badge, no rounded square, no circle, no gradient backdrop, no
floor, no glow that turns into a colored box, no checkerboard pattern drawn into the pixels, no
white or grey fill. Edges cleanly anti-aliased, no white or black fringe. Each subject will later
be cut out and placed on a solid color, gradient or photo chosen by the user, so it must stay
clearly visible on light and dark backgrounds. Do not include: any text, letters, numbers, logos,
watermarks, user-interface elements, faces on the objects, photographs, duplicated subjects, harsh
outlines, neon colors, any opaque background. Deliver the result as a downloadable PNG file named
`circle-hoja-5.png` (not only an inline preview) at the highest quality and resolution available,
without compression artifacts.
```

---

## 3. Fondos de chat (4 temas × claro y oscuro)

Se suman a Colores, Degradados y Animados en **Fondo del chat**. Las burbujas van encima: bajo contraste, sin foco. Se entregan 8 archivos (un prompt por archivo).

### 3.1 `chat-bg-mapa.png` · claro: mapa

```text
Seamless, low-contrast wallpaper for the background of a chat screen, light theme. Pattern: a soft
abstract city street map: rounded city blocks, thin roads that curve gently, a small river in a
lighter tint, and a few tiny map pins and tiny round park patches scattered evenly. The pattern is
spread evenly over the whole image with no focal point and no empty hole, drawn as flat rounded
shapes. Base color #EEF0F6. Pattern colors #E3E7F2 and #DCE1EE; at most one in twelve elements
uses a pale accent (#D1FAE5, #E0F2FE or #FCE7F3). Contrast between pattern and base is only two to
six percent, so the pattern stays quiet behind chat bubbles. Flat 2D, no 3D, no shadows, no
outlines, no gradients, no noise, no texture, no text, no letters, no faces, no logos. The pattern
must tile seamlessly: elements that leave the right edge re-enter at the same height on the left
edge, and the same for top and bottom. Technical: exactly 1080 x 1920 pixels, PNG-24, opaque,
filled edge to edge, no border, no frame, no vignette. Deliver the result as a downloadable PNG
file named `chat-bg-mapa.png` (not only an inline preview), at the highest quality available.
```

### 3.2 `chat-bg-mapa-dark.png` · oscuro: mapa

```text
Seamless, low-contrast wallpaper for the background of a chat screen, dark theme. Pattern: a soft
abstract city street map: rounded city blocks, thin roads that curve gently, a small river in a
lighter tint, and a few tiny map pins and tiny round park patches scattered evenly. The pattern is
spread evenly over the whole image with no focal point and no empty hole, drawn as flat rounded
shapes. Base color #0B1020. Pattern colors #121933 and #172040; at most one in twelve elements
uses a pale accent (#1E293B, #1B2A4A or #2A1F3D). Contrast between pattern and base is only two to
six percent, so the pattern stays quiet behind chat bubbles. Flat 2D, no 3D, no shadows, no
outlines, no gradients, no noise, no texture, no text, no letters, no faces, no logos. The pattern
must tile seamlessly: elements that leave the right edge re-enter at the same height on the left
edge, and the same for top and bottom. Technical: exactly 1080 x 1920 pixels, PNG-24, opaque,
filled edge to edge, no border, no frame, no vignette. Deliver the result as a downloadable PNG
file named `chat-bg-mapa-dark.png` (not only an inline preview), at the highest quality available.
```

### 3.3 `chat-bg-lugares.png` · claro: lugares

```text
Seamless, low-contrast wallpaper for the background of a chat screen, light theme. Pattern: evenly
scattered tiny line-free doodle icons of places, drawn as flat rounded silhouettes: a house, a
coffee cup, a tree, a map pin, a shopping bag, a bicycle, a school building, a heart; every icon
about 90 pixels tall, rotated randomly between -15 and 15 degrees. The pattern is spread evenly
over the whole image with no focal point and no empty hole, drawn as flat rounded shapes. Base
color #EEF0F6. Pattern colors #E3E7F2 and #DCE1EE; at most one in twelve elements uses a pale
accent (#D1FAE5, #E0F2FE or #FCE7F3). Contrast between pattern and base is only two to six
percent, so the pattern stays quiet behind chat bubbles. Flat 2D, no 3D, no shadows, no outlines,
no gradients, no noise, no texture, no text, no letters, no faces, no logos. The pattern must tile
seamlessly: elements that leave the right edge re-enter at the same height on the left edge, and
the same for top and bottom. Technical: exactly 1080 x 1920 pixels, PNG-24, opaque, filled edge to
edge, no border, no frame, no vignette. Deliver the result as a downloadable PNG file named
`chat-bg-lugares.png` (not only an inline preview), at the highest quality available.
```

### 3.4 `chat-bg-lugares-dark.png` · oscuro: lugares

```text
Seamless, low-contrast wallpaper for the background of a chat screen, dark theme. Pattern: evenly
scattered tiny line-free doodle icons of places, drawn as flat rounded silhouettes: a house, a
coffee cup, a tree, a map pin, a shopping bag, a bicycle, a school building, a heart; every icon
about 90 pixels tall, rotated randomly between -15 and 15 degrees. The pattern is spread evenly
over the whole image with no focal point and no empty hole, drawn as flat rounded shapes. Base
color #0B1020. Pattern colors #121933 and #172040; at most one in twelve elements uses a pale
accent (#1E293B, #1B2A4A or #2A1F3D). Contrast between pattern and base is only two to six
percent, so the pattern stays quiet behind chat bubbles. Flat 2D, no 3D, no shadows, no outlines,
no gradients, no noise, no texture, no text, no letters, no faces, no logos. The pattern must tile
seamlessly: elements that leave the right edge re-enter at the same height on the left edge, and
the same for top and bottom. Technical: exactly 1080 x 1920 pixels, PNG-24, opaque, filled edge to
edge, no border, no frame, no vignette. Deliver the result as a downloadable PNG file named
`chat-bg-lugares-dark.png` (not only an inline preview), at the highest quality available.
```

### 3.5 `chat-bg-ondas.png` · claro: ondas

```text
Seamless, low-contrast wallpaper for the background of a chat screen, light theme. Pattern:
concentric location-pulse rings (thin soft circles, like radar ripples) in several sizes between
120 and 420 pixels, overlapping gently, with small solid dots at some ring centers. The pattern is
spread evenly over the whole image with no focal point and no empty hole, drawn as flat rounded
shapes. Base color #EEF0F6. Pattern colors #E3E7F2 and #DCE1EE; at most one in twelve elements
uses a pale accent (#D1FAE5, #E0F2FE or #FCE7F3). Contrast between pattern and base is only two to
six percent, so the pattern stays quiet behind chat bubbles. Flat 2D, no 3D, no shadows, no
outlines, no gradients, no noise, no texture, no text, no letters, no faces, no logos. The pattern
must tile seamlessly: elements that leave the right edge re-enter at the same height on the left
edge, and the same for top and bottom. Technical: exactly 1080 x 1920 pixels, PNG-24, opaque,
filled edge to edge, no border, no frame, no vignette. Deliver the result as a downloadable PNG
file named `chat-bg-ondas.png` (not only an inline preview), at the highest quality available.
```

### 3.6 `chat-bg-ondas-dark.png` · oscuro: ondas

```text
Seamless, low-contrast wallpaper for the background of a chat screen, dark theme. Pattern:
concentric location-pulse rings (thin soft circles, like radar ripples) in several sizes between
120 and 420 pixels, overlapping gently, with small solid dots at some ring centers. The pattern is
spread evenly over the whole image with no focal point and no empty hole, drawn as flat rounded
shapes. Base color #0B1020. Pattern colors #121933 and #172040; at most one in twelve elements
uses a pale accent (#1E293B, #1B2A4A or #2A1F3D). Contrast between pattern and base is only two to
six percent, so the pattern stays quiet behind chat bubbles. Flat 2D, no 3D, no shadows, no
outlines, no gradients, no noise, no texture, no text, no letters, no faces, no logos. The pattern
must tile seamlessly: elements that leave the right edge re-enter at the same height on the left
edge, and the same for top and bottom. Technical: exactly 1080 x 1920 pixels, PNG-24, opaque,
filled edge to edge, no border, no frame, no vignette. Deliver the result as a downloadable PNG
file named `chat-bg-ondas-dark.png` (not only an inline preview), at the highest quality
available.
```

### 3.7 `chat-bg-constelacion.png` · claro: constelacion

```text
Seamless, low-contrast wallpaper for the background of a chat screen, light theme. Pattern: a
constellation of small map pins and dots connected by thin dotted route lines, like a network of
friends, spread evenly with no center. The pattern is spread evenly over the whole image with no
focal point and no empty hole, drawn as flat rounded shapes. Base color #EEF0F6. Pattern colors
#E3E7F2 and #DCE1EE; at most one in twelve elements uses a pale accent (#D1FAE5, #E0F2FE or
#FCE7F3). Contrast between pattern and base is only two to six percent, so the pattern stays quiet
behind chat bubbles. Flat 2D, no 3D, no shadows, no outlines, no gradients, no noise, no texture,
no text, no letters, no faces, no logos. The pattern must tile seamlessly: elements that leave the
right edge re-enter at the same height on the left edge, and the same for top and bottom.
Technical: exactly 1080 x 1920 pixels, PNG-24, opaque, filled edge to edge, no border, no frame,
no vignette. Deliver the result as a downloadable PNG file named `chat-bg-constelacion.png` (not
only an inline preview), at the highest quality available.
```

### 3.8 `chat-bg-constelacion-dark.png` · oscuro: constelacion

```text
Seamless, low-contrast wallpaper for the background of a chat screen, dark theme. Pattern: a
constellation of small map pins and dots connected by thin dotted route lines, like a network of
friends, spread evenly with no center. The pattern is spread evenly over the whole image with no
focal point and no empty hole, drawn as flat rounded shapes. Base color #0B1020. Pattern colors
#121933 and #172040; at most one in twelve elements uses a pale accent (#1E293B, #1B2A4A or
#2A1F3D). Contrast between pattern and base is only two to six percent, so the pattern stays quiet
behind chat bubbles. Flat 2D, no 3D, no shadows, no outlines, no gradients, no noise, no texture,
no text, no letters, no faces, no logos. The pattern must tile seamlessly: elements that leave the
right edge re-enter at the same height on the left edge, and the same for top and bottom.
Technical: exactly 1080 x 1920 pixels, PNG-24, opaque, filled edge to edge, no border, no frame,
no vignette. Deliver the result as a downloadable PNG file named `chat-bg-constelacion-dark.png`
(not only an inline preview), at the highest quality available.
```

---

## 4. Stickers (paquete inicial de 12)

Para el selector de stickers del chat. Mascota propia de Presence: un pin de ubicación redondo con brazos cortos. **Genera primero `sticker-hola.png` y úsalo como imagen de referencia en los demás**, para que el personaje salga idéntico.

### 4.1 `sticker-hola.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: waving hello: the right
arm raised high and bent, the left arm relaxed, eyes happily closed as two upward arcs, a wide
smile; no props. Props only as listed, in accent colors coral #F97316, emerald #10B981, sky
#0EA5E9, pink #EC4899 or yellow #FBBF24. Rendering: modern soft 3D, clay-like matte material,
rounded geometry, smooth gradients, no outlines, no textures, no noise; soft light from the
top-left, soft internal shading only. A thick white #FFFFFF sticker border of 10 pixels (at 512 px
scale) follows the whole silhouette, including props and confetti that touch the body. No text, no
letters, no numbers, no speech bubbles with words. Technical: exactly 1024 x 1024 pixels, PNG-32
with alpha (RGBA), fully transparent background outside the white border, no shadow outside the
border, no checkerboard pattern drawn into the pixels, no glow, subject centered with at least 8
percent transparent margin on every side. Edges cleanly anti-aliased, no dark fringe. This is the
reference sticker: after it, reuse this exact character (same face, colors and proportions) for
the rest. Deliver the result as a downloadable PNG file named `sticker-hola.png` (not only an
inline preview), at the highest quality available.
```

### 4.2 `sticker-llegue.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: arrived: both arms raised
in victory, holding a small checkered flag on a short pole (black #1E1B4B and white squares) in
the right hand, wide open smile, eyes open and sparkling with two tiny white stars next to the
head. Props only as listed, in accent colors coral #F97316, emerald #10B981, sky #0EA5E9, pink
#EC4899 or yellow #FBBF24. Rendering: modern soft 3D, clay-like matte material, rounded geometry,
smooth gradients, no outlines, no textures, no noise; soft light from the top-left, soft internal
shading only. A thick white #FFFFFF sticker border of 10 pixels (at 512 px scale) follows the
whole silhouette, including props and confetti that touch the body. No text, no letters, no
numbers, no speech bubbles with words. Technical: exactly 1024 x 1024 pixels, PNG-32 with alpha
(RGBA), fully transparent background outside the white border, no shadow outside the border, no
checkerboard pattern drawn into the pixels, no glow, subject centered with at least 8 percent
transparent margin on every side. Edges cleanly anti-aliased, no dark fringe. Use the first
sticker as the reference image so the character is identical. Deliver the result as a downloadable
PNG file named `sticker-llegue.png` (not only an inline preview), at the highest quality
available.
```

### 4.3 `sticker-en-camino.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: on the way: leaning
forward in a run, one arm swinging forward and one back, three short horizontal speed lines in
#A5B4FC behind the body, determined smile, eyes open. Props only as listed, in accent colors coral
#F97316, emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow #FBBF24. Rendering: modern soft 3D,
clay-like matte material, rounded geometry, smooth gradients, no outlines, no textures, no noise;
soft light from the top-left, soft internal shading only. A thick white #FFFFFF sticker border of
10 pixels (at 512 px scale) follows the whole silhouette, including props and confetti that touch
the body. No text, no letters, no numbers, no speech bubbles with words. Technical: exactly 1024 x
1024 pixels, PNG-32 with alpha (RGBA), fully transparent background outside the white border, no
shadow outside the border, no checkerboard pattern drawn into the pixels, no glow, subject
centered with at least 8 percent transparent margin on every side. Edges cleanly anti-aliased, no
dark fringe. Use the first sticker as the reference image so the character is identical. Deliver
the result as a downloadable PNG file named `sticker-en-camino.png` (not only an inline preview),
at the highest quality available.
```

### 4.4 `sticker-te-espero.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: waiting: the left arm
raised showing a round wrist watch (white face #FFFFFF, indigo rim #312E81, two hands) at its end,
the right arm on the side, one eyebrow slightly raised, small flat mouth. Props only as listed, in
accent colors coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow #FBBF24.
Rendering: modern soft 3D, clay-like matte material, rounded geometry, smooth gradients, no
outlines, no textures, no noise; soft light from the top-left, soft internal shading only. A thick
white #FFFFFF sticker border of 10 pixels (at 512 px scale) follows the whole silhouette,
including props and confetti that touch the body. No text, no letters, no numbers, no speech
bubbles with words. Technical: exactly 1024 x 1024 pixels, PNG-32 with alpha (RGBA), fully
transparent background outside the white border, no shadow outside the border, no checkerboard
pattern drawn into the pixels, no glow, subject centered with at least 8 percent transparent
margin on every side. Edges cleanly anti-aliased, no dark fringe. Use the first sticker as the
reference image so the character is identical. Deliver the result as a downloadable PNG file named
`sticker-te-espero.png` (not only an inline preview), at the highest quality available.
```

### 4.5 `sticker-corazon.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: love: both arms holding
one big red #EF4444 puffy 3D heart in front of the body, eyes happily closed as upward arcs,
blushing cheeks, two tiny pink #F9A8D4 hearts floating above. Props only as listed, in accent
colors coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow #FBBF24. Rendering:
modern soft 3D, clay-like matte material, rounded geometry, smooth gradients, no outlines, no
textures, no noise; soft light from the top-left, soft internal shading only. A thick white
#FFFFFF sticker border of 10 pixels (at 512 px scale) follows the whole silhouette, including
props and confetti that touch the body. No text, no letters, no numbers, no speech bubbles with
words. Technical: exactly 1024 x 1024 pixels, PNG-32 with alpha (RGBA), fully transparent
background outside the white border, no shadow outside the border, no checkerboard pattern drawn
into the pixels, no glow, subject centered with at least 8 percent transparent margin on every
side. Edges cleanly anti-aliased, no dark fringe. Use the first sticker as the reference image so
the character is identical. Deliver the result as a downloadable PNG file named
`sticker-corazon.png` (not only an inline preview), at the highest quality available.
```

### 4.6 `sticker-risa.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: laughing: eyes closed as
two upward arcs, a wide open smile showing a small pink #FB7185 tongue, both arms holding the
belly, two tiny sky-blue #7DD3FC laugh tears at the eye corners, body tilted slightly. Props only
as listed, in accent colors coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow
#FBBF24. Rendering: modern soft 3D, clay-like matte material, rounded geometry, smooth gradients,
no outlines, no textures, no noise; soft light from the top-left, soft internal shading only. A
thick white #FFFFFF sticker border of 10 pixels (at 512 px scale) follows the whole silhouette,
including props and confetti that touch the body. No text, no letters, no numbers, no speech
bubbles with words. Technical: exactly 1024 x 1024 pixels, PNG-32 with alpha (RGBA), fully
transparent background outside the white border, no shadow outside the border, no checkerboard
pattern drawn into the pixels, no glow, subject centered with at least 8 percent transparent
margin on every side. Edges cleanly anti-aliased, no dark fringe. Use the first sticker as the
reference image so the character is identical. Deliver the result as a downloadable PNG file named
`sticker-risa.png` (not only an inline preview), at the highest quality available.
```

### 4.7 `sticker-pulgar.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: thumbs up: the right arm
raised forward with a round mitten ending in a thumb pointing up, left arm on the side, confident
smile, one eye winking (a small arc) and one open. Props only as listed, in accent colors coral
#F97316, emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow #FBBF24. Rendering: modern soft 3D,
clay-like matte material, rounded geometry, smooth gradients, no outlines, no textures, no noise;
soft light from the top-left, soft internal shading only. A thick white #FFFFFF sticker border of
10 pixels (at 512 px scale) follows the whole silhouette, including props and confetti that touch
the body. No text, no letters, no numbers, no speech bubbles with words. Technical: exactly 1024 x
1024 pixels, PNG-32 with alpha (RGBA), fully transparent background outside the white border, no
shadow outside the border, no checkerboard pattern drawn into the pixels, no glow, subject
centered with at least 8 percent transparent margin on every side. Edges cleanly anti-aliased, no
dark fringe. Use the first sticker as the reference image so the character is identical. Deliver
the result as a downloadable PNG file named `sticker-pulgar.png` (not only an inline preview), at
the highest quality available.
```

### 4.8 `sticker-duda.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: doubt: the head slightly
tilted, one eyebrow raised, small wavy mouth, one arm on the chin, a coral #F97316 question mark
floating at the upper right, with a dot, rounded and chubby (a shape, not text). Props only as
listed, in accent colors coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow
#FBBF24. Rendering: modern soft 3D, clay-like matte material, rounded geometry, smooth gradients,
no outlines, no textures, no noise; soft light from the top-left, soft internal shading only. A
thick white #FFFFFF sticker border of 10 pixels (at 512 px scale) follows the whole silhouette,
including props and confetti that touch the body. No text, no letters, no numbers, no speech
bubbles with words. Technical: exactly 1024 x 1024 pixels, PNG-32 with alpha (RGBA), fully
transparent background outside the white border, no shadow outside the border, no checkerboard
pattern drawn into the pixels, no glow, subject centered with at least 8 percent transparent
margin on every side. Edges cleanly anti-aliased, no dark fringe. Use the first sticker as the
reference image so the character is identical. Deliver the result as a downloadable PNG file named
`sticker-duda.png` (not only an inline preview), at the highest quality available.
```

### 4.9 `sticker-dormido.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: sleeping: eyes closed as
two downward arcs, a small open mouth, body slightly tilted, a little blue #7DD3FC nightcap with a
white pompom, and three soft floating Z shapes in #A5B4FC getting larger. Props only as listed, in
accent colors coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow #FBBF24.
Rendering: modern soft 3D, clay-like matte material, rounded geometry, smooth gradients, no
outlines, no textures, no noise; soft light from the top-left, soft internal shading only. A thick
white #FFFFFF sticker border of 10 pixels (at 512 px scale) follows the whole silhouette,
including props and confetti that touch the body. No text, no letters, no numbers, no speech
bubbles with words. Technical: exactly 1024 x 1024 pixels, PNG-32 with alpha (RGBA), fully
transparent background outside the white border, no shadow outside the border, no checkerboard
pattern drawn into the pixels, no glow, subject centered with at least 8 percent transparent
margin on every side. Edges cleanly anti-aliased, no dark fringe. Use the first sticker as the
reference image so the character is identical. Deliver the result as a downloadable PNG file named
`sticker-dormido.png` (not only an inline preview), at the highest quality available.
```

### 4.10 `sticker-fiesta.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: party: wearing a small
cone party hat in pink #EC4899 with yellow #FBBF24 dots, one arm raised holding a small party
horn, colorful confetti pieces in coral, emerald, sky, pink and yellow around the body, wide
smile, eyes open. Props only as listed, in accent colors coral #F97316, emerald #10B981, sky
#0EA5E9, pink #EC4899 or yellow #FBBF24. Rendering: modern soft 3D, clay-like matte material,
rounded geometry, smooth gradients, no outlines, no textures, no noise; soft light from the
top-left, soft internal shading only. A thick white #FFFFFF sticker border of 10 pixels (at 512 px
scale) follows the whole silhouette, including props and confetti that touch the body. No text, no
letters, no numbers, no speech bubbles with words. Technical: exactly 1024 x 1024 pixels, PNG-32
with alpha (RGBA), fully transparent background outside the white border, no shadow outside the
border, no checkerboard pattern drawn into the pixels, no glow, subject centered with at least 8
percent transparent margin on every side. Edges cleanly anti-aliased, no dark fringe. Use the
first sticker as the reference image so the character is identical. Deliver the result as a
downloadable PNG file named `sticker-fiesta.png` (not only an inline preview), at the highest
quality available.
```

### 4.11 `sticker-abrazo.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: hug: both arms wide open
reaching forward as if offering a hug, eyes closed as two upward arcs, warm smile, blushing
cheeks, tiny pink hearts near the arms. Props only as listed, in accent colors coral #F97316,
emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow #FBBF24. Rendering: modern soft 3D, clay-like
matte material, rounded geometry, smooth gradients, no outlines, no textures, no noise; soft light
from the top-left, soft internal shading only. A thick white #FFFFFF sticker border of 10 pixels
(at 512 px scale) follows the whole silhouette, including props and confetti that touch the body.
No text, no letters, no numbers, no speech bubbles with words. Technical: exactly 1024 x 1024
pixels, PNG-32 with alpha (RGBA), fully transparent background outside the white border, no shadow
outside the border, no checkerboard pattern drawn into the pixels, no glow, subject centered with
at least 8 percent transparent margin on every side. Edges cleanly anti-aliased, no dark fringe.
Use the first sticker as the reference image so the character is identical. Deliver the result as
a downloadable PNG file named `sticker-abrazo.png` (not only an inline preview), at the highest
quality available.
```

### 4.12 `sticker-perdon.png`

```text
Chat sticker of an original mascot. Original mascot for a chat sticker: a round, chubby
map-location pin character with a short pointed bottom tip. Body in a smooth gradient from #4F46E5
(top-left) to #7C3AED (bottom-right), with one small round white #FFFFFF highlight on the upper
left of the head and a hollow-free solid body. The face has only two small oval eyes in #1E1B4B
and a tiny smile in #1E1B4B, plus two soft pink #F9A8D4 cheek dots. Two short, rounded arms in the
same gradient, no legs, no hands with fingers (round mitten ends). The character is always the
same size, proportions and colors in every sticker. Pose and expression: sorry: eyes big and
glossy with a small worried mouth, both arms pressed together in front of the chest, a single
sky-blue #7DD3FC sweat drop at the top-right of the head, slightly lowered head. Props only as
listed, in accent colors coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899 or yellow
#FBBF24. Rendering: modern soft 3D, clay-like matte material, rounded geometry, smooth gradients,
no outlines, no textures, no noise; soft light from the top-left, soft internal shading only. A
thick white #FFFFFF sticker border of 10 pixels (at 512 px scale) follows the whole silhouette,
including props and confetti that touch the body. No text, no letters, no numbers, no speech
bubbles with words. Technical: exactly 1024 x 1024 pixels, PNG-32 with alpha (RGBA), fully
transparent background outside the white border, no shadow outside the border, no checkerboard
pattern drawn into the pixels, no glow, subject centered with at least 8 percent transparent
margin on every side. Edges cleanly anti-aliased, no dark fringe. Use the first sticker as the
reference image so the character is identical. Deliver the result as a downloadable PNG file named
`sticker-perdon.png` (not only an inline preview), at the highest quality available.
```

---

## Cómo entregarlos

Pásame los archivos (o un ZIP por grupo) con los nombres exactos. Yo los optimizo sin perder calidad, los recorto cuando vienen en hoja, los registro con su clave y los conecto: cabecera del perfil en Ajustes, imágenes en crear/editar círculo, fondos en **Fondo del chat** y stickers en el selector.
