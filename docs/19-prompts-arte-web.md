# 19. Prompts de arte para la web

Piezas para generar con Nano Banana Pro y subir a la web pública (`site/`). Cada pieza tiene un hueco
(`data-art`) en `site/index.html`: mientras no exista la imagen, la web usa sus dibujos en SVG; al
subirla y listarla en `site/art.json`, la reemplaza sola. No hay que tocar el código.

## Cómo se usa (cada pieza, cada tema)

Cada imagen se genera **dos veces**, una por tema, pegando tres textos seguidos, en este orden:

1. **COMÚN** (sección A): va en todos los prompts, siempre igual.
2. **TEMA CLARO** o **TEMA OSCURO** (secciones B y C): uno de los dos, según la versión que generes.
3. **PIEZA** (sección D): el prompt de la pieza concreta (1 a 8).

El tema fija el sufijo del archivo: claro = sin sufijo, oscuro = `-dark`. Así, `hero-backdrop.png` es la
versión clara y `hero-backdrop-dark.png` la oscura. Cada prompt de pieza ya pide el formato, el tamaño y
el nombre de archivo correctos.

**Piezas con transparencia (capítulos y teléfono):** la herramienta no entrega transparencia real, así que
se piden sobre un fondo liso del color exacto de la página (claro `#F7F7FB`, oscuro `#0B1020`). Súbeme la
imagen tal como la genera la herramienta: yo le quito el fondo, la dejo como PNG con transparencia, con el
nombre y el tamaño correctos, y la conecto en `site/art.json`. Los fondos del hero y del cierre sí van
opacos y se usan tal cual.

Si la herramienta no entrega el tamaño exacto, usa el más cercano con la misma proporción y anota el
tamaño real: `width` y `height` de `site/art.json` deben coincidir con el archivo.

## A. COMÚN (va en todos los prompts)

```text
You are creating one finished illustration asset for the public website of "Presence", a private
location-sharing app for family and friends: people see where their circle is on a live map and chat
with them. The website is shown in Spanish, but this image must contain NO text of any kind.

VISUAL STYLE. Modern soft 3D illustration, clay-like matte material, smooth rounded geometry with
generous corner radii, soft ambient occlusion, smooth gradients, gentle depth of field only where a
piece asks for it. No outlines, no strokes, no textures, no noise, no film grain, no glossy plastic,
no metallic chrome. Premium, calm, airy, friendly, trustworthy. The look must match the rest of the
product: isometric map tiles, round avatar pins and soft glows.

BRAND PALETTE. Primary gradient on key objects: linear from #4F46E5 (top-left) to #7C3AED
(bottom-right). Support tints: #EEF2FF (soft surfaces), #A5B4FC (highlights and dotted routes),
#3730A3 (shaded sides). Accent colors, only on small elements and never more than 10 percent of the
image: coral #F97316, emerald #10B981, sky #0EA5E9, pink #EC4899. Never use neon, never use pure black
(#000000) or pure white (#FFFFFF) as large fills.

THE MAP LANGUAGE. When a piece shows a map, it is a stylized isometric city map tile: a rounded slab
with a thin visible thickness, rounded city blocks, two or three crossing white roads with a faint
dashed center line, one rounded park patch with a few round tree balls, one small pond, a few low
rounded buildings with soft contact shadows. Simple, friendly, uncluttered, never realistic.

THE PINS. An avatar pin is a round disc with a colored ring, a small triangular tail pointing down to the
street, a soft contact shadow, and inside the disc a flat, simplified cartoon person bust: round head,
solid-color hair shape, two small dark dot eyes, a tiny smile, no nose detail, no realistic face. The
four people: coral #F97316 ring, medium-brown skin, short black hair; emerald #10B981 ring, light skin,
long auburn hair; sky #0EA5E9 ring, dark-brown skin, curly black hair; pink #EC4899 ring, tan skin,
blonde bob. The user's own pin is larger, filled with the primary gradient, with a white circular hole
in its head, a soft top-left highlight and concentric flat pulse rings on the ground around its base.
Pulse rings are flat translucent circles, never 3D tubes.

RENDERING RULES. Clean anti-aliased edges everywhere, no halos, no fringes, no stray pixels. Shadows are
soft, short and tinted by the theme (never hard black). Every object is fully visible and nothing important is
cut by the canvas edge, except where a piece explicitly says the image bleeds off the edges. Keep the
composition calm, with generous negative space.

NEVER INCLUDE. Any text, letters, numbers, words, captions, logos, brand marks, watermarks, signatures,
user-interface chrome, phone status bars, buttons, app screenshots, photographs, realistic human faces,
hands, fingers, extra limbs, duplicated objects beyond the counts stated, stock-photo look, harsh black
outlines, neon colors, clutter, lens flares, borders or frames around the image, mockup scenes with
desks or hands.
```

## B. TEMA CLARO

```text
THEME: LIGHT. File name suffix for this theme: none (the file is named exactly as the piece says).
The image will be placed on a website whose page background is #F7F7FB, with surfaces in #FFFFFF and
#EEF0F6 and text in #0F172A, so every object must stay clearly visible against #F7F7FB.
Lighting: soft, bright, diffuse daylight coming from the top-left at about 45 degrees; gentle fill from
the right; no harsh highlights. Cast shadows are short, cool and indigo-tinted (#4F46E5 at 12 percent
opacity), very soft-edged. Map tiles: top surface #EEF0F6, roads #FFFFFF, parks #BBF7D0, ponds #BAE6FD,
slab sides shaded from #4F46E5 to #3730A3. Glows and bloom are warm lavender (#C7C2FF) and soft pink
(#FBCFE8) at low intensity. Mood: bright, airy, clean, optimistic, morning light.
Where a piece asks for a calm area for text, use the light page colors: a smooth gradient from #F7F7FB
to #E9E7FF.
```

## C. TEMA OSCURO

```text
THEME: DARK. File name suffix for this theme: "-dark" (the file is named as the piece says, with
"-dark" added before the extension).
The image will be placed on a website whose page background is #0B1020, with surfaces in #131A2E and
#1B2340 and text in #E8ECF6, so every object must stay clearly visible against #0B1020: nothing may be
darker than #0B1020 at its edge.
Lighting: a calm night scene. A cool moonlit key light from the top-left, a soft indigo rim light on the
edges facing the viewer, and gentle self-glow from the pins and the routes. Cast shadows are deep
navy (#05070F at 40 percent opacity), very soft-edged. Map tiles: top surface #1B2340, roads #2B3560,
parks #134E4A, ponds #1D4ED8 at 60 percent, slab sides shaded from #3730A3 to #1E1B4B. The primary
gradient is brighter in this theme: from #8B93FF (top-left) to #A78BFA (bottom-right). Glows and bloom
are indigo (#6366F1) and magenta (#C026D3) at low intensity. Same objects, same composition and same
proportions as the light version, only the lighting and palette change. Mood: quiet, private, safe,
premium night-time.
Where a piece asks for a calm area for text, use the dark page colors: a smooth gradient from #0B1020
to #151C3A.
```

## D. PIEZAS

En el prompt de cada pieza, «el sufijo de tu tema» es la regla del tema que pegaste (claro: ninguno;
oscuro: `-dark`). Todas las piezas se guardan en `site/img/art/`.

### 1. `hero-backdrop` · fondo del hero

Tamaño 2400 × 1400 (proporción 12:7) · PNG sin transparencia · detrás de todo el hero, a pantalla
completa; el borde inferior se desvanece por código. Archivos: `hero-backdrop.png` y
`hero-backdrop-dark.png`.

```text
PIECE: hero-backdrop. A wide atmospheric background for the top of a website, behind a headline.
Subject: a calm floating archipelago of translucent isometric map tiles (rounded slabs following THE MAP
LANGUAGE, simplified, some tiles with a park or a pond, none with a pin larger than a small avatar)
drifting at different depths in empty space. Between the tiles run thin dotted routes in #A5B4FC arcing
in the air. A soft bloom of colored light sits in the upper right corner. Four or five out-of-focus
glass spheres of different sizes float in the foreground and background with a very shallow depth of field.
Three tiny four-point sparkle stars.
Composition: the LEFT 45 percent of the canvas must be almost empty and very low contrast, filled only
with the smooth text-safe gradient named in the theme, because a large headline is placed there. All the
visual interest lives in the right 55 percent, with the biggest tile at about 60 percent of the width
and 42 percent of the height. The image fades to the plain page color along the bottom 12 percent.
FORMAT: exactly 2400 x 1400 pixels, aspect ratio 12:7, landscape, PNG, fully opaque background painted
edge to edge (no transparency, no alpha channel needed). Sharp, high quality, no banding in gradients.
File name: hero-backdrop + the suffix of your theme + .png (light: hero-backdrop.png, dark:
hero-backdrop-dark.png).
```

### 2. `chapter-1` · láminas de la historia, capítulo 1 (círculo)

Tamaño 800 × 800 · PNG sobre fondo liso (se recorta después) · encima del número «01»; se ve a unos 190 px. Archivos:
`chapter-1.png` y `chapter-1-dark.png`.

```text
PIECE: chapter-1, the circle. A single floating object group, centered.
Subject: one larger purple gradient location pin (the user's own pin) standing in the center, surrounded
by a ring of four avatar pins (coral, emerald, sky, pink) placed evenly on a circle around it at the
10, 2, 5 and 8 o'clock positions. Thin dotted arcs in #A5B4FC join the base of the central pin to the base
of each avatar pin, each arc rising 6 percent of the height. Under everything, one soft translucent
circular platform (a flat disc with a slight thickness) that ties the group together, with two concentric
flat pulse rings around the central pin's base. Three tiny four-point sparkle stars.
Composition: the group is centered, optical center at 50 percent of the width and 50 percent of the
height, at least 14 percent empty margin on every side, nothing cropped.
FORMAT: exactly 800 x 800 pixels, square, PNG. The background is ONE perfectly flat solid color,
exactly the page background color given in the theme block (light #F7F7FB, dark #0B1020), painted edge to
edge: no gradient, no vignette, no texture, no noise, no floor plane, no ground plane, no horizon, no
backdrop shape, no frame, no checkerboard, because the background is removed afterwards. Soft shadows
under objects are allowed but must fade smoothly into that exact flat color. Edges of every object are
clean and crisp. File name: chapter-1 + the suffix of your theme +
.png (light: chapter-1.png, dark: chapter-1-dark.png).
```

### 3. `chapter-2` · capítulo 2 (ruta en vivo)

Tamaño 800 × 800 · PNG sobre fondo liso (se recorta después) · encima del número «02». Archivos: `chapter-2.png` y
`chapter-2-dark.png`.

```text
PIECE: chapter-2, the live route. A single floating object group, centered.
Subject: one isometric map tile (THE MAP LANGUAGE, simplified: two crossing roads, one park, one pond)
filling about 70 percent of the width. A glowing dotted route in #A5B4FC with soft bloom travels along
the roads in an S shape from the front-left corner to the back-right corner. One avatar pin (emerald ring)
stands on the route a little past halfway, with a short fading motion trail of three translucent pulse
rings behind it. A small round "destination" marker (a flat white disc with a primary-gradient
center) sits at the end of the route. Three tiny four-point sparkle stars float above the tile.
Composition: optical center at 50 percent of the width and 52 percent of the height, at least 12 percent
empty margin on every side, nothing cropped.
FORMAT: exactly 800 x 800 pixels, square, PNG. The background is ONE perfectly flat solid color,
exactly the page background color given in the theme block (light #F7F7FB, dark #0B1020), painted edge to
edge: no gradient, no vignette, no texture, no noise, no floor plane, no ground plane, no horizon, no
backdrop shape, no frame, no checkerboard, because the background is removed afterwards. Soft shadows
under objects are allowed but must fade smoothly into that exact flat color. Edges of every object are
clean and crisp. File name: chapter-2 + the suffix of your theme + .png (light: chapter-2.png, dark: chapter-2-dark.png).
```

### 4. `chapter-3` · capítulo 3 (chat)

Tamaño 800 × 800 · PNG sobre fondo liso (se recorta después) · encima del número «03». Archivos: `chapter-3.png` y
`chapter-3-dark.png`.

```text
PIECE: chapter-3, chat. A single floating object group, centered.
Subject: three soft 3D chat bubbles of different sizes floating at different heights, overlapping slightly
in a loose cascade. The big bubble (primary gradient, white content) holds three typing dots. The medium
bubble (white in the light theme, #2A3560 in the dark theme) holds an abstract sound-wave made of seven
vertical rounded bars of different heights, for a voice note. The small bubble holds a tiny photo
thumbnail made only of a sun disc and two rounded hills, no text. A small coral heart reaction badge
and a small round smile sticker (a #FDE68A disc with two dot eyes and a smile) overlap the corners of the bubbles. A small purple location pin tucks under the big bubble's
tail. Three tiny four-point sparkle stars.
Composition: optical center at 50 percent of the width and 50 percent of the height, at least 14 percent
empty margin on every side, nothing cropped, bubbles' tails pointing down-left.
FORMAT: exactly 800 x 800 pixels, square, PNG. The background is ONE perfectly flat solid color,
exactly the page background color given in the theme block (light #F7F7FB, dark #0B1020), painted edge to
edge: no gradient, no vignette, no texture, no noise, no floor plane, no ground plane, no horizon, no
backdrop shape, no frame, no checkerboard, because the background is removed afterwards. Soft shadows
under objects are allowed but must fade smoothly into that exact flat color. Edges of every object are
clean and crisp. File name: chapter-3 + the suffix of your theme + .png (light: chapter-3.png, dark: chapter-3-dark.png).
```

### 5. `chapter-4` · capítulo 4 (pausa)

Tamaño 800 × 800 · PNG sobre fondo liso (se recorta después) · encima del número «04». Archivos: `chapter-4.png` y
`chapter-4-dark.png`.

```text
PIECE: chapter-4, pause. A single floating object group, centered.
Subject: a large rounded shield in the primary gradient standing upright on a small round platform, with
a big white pause symbol (two thick rounded vertical bars) embossed softly on its face. Leaning
against the shield on the left, one avatar pin (any ring color) rendered fully desaturated in soft grey
tones to show it is paused, with a tiny primary-colored pause badge on its disc. Around the base, a
soft glow ring and two flat translucent concentric rings. A small pill-shaped toggle switch in the "off"
position (knob on the left, track in #A5B4FC) rests at the front right. Three tiny four-point sparkle
stars.
Composition: optical center at 50 percent of the width and 48 percent of the height, shield height about
55 percent of the canvas, at least 14 percent empty margin on every side, nothing cropped.
FORMAT: exactly 800 x 800 pixels, square, PNG. The background is ONE perfectly flat solid color,
exactly the page background color given in the theme block (light #F7F7FB, dark #0B1020), painted edge to
edge: no gradient, no vignette, no texture, no noise, no floor plane, no ground plane, no horizon, no
backdrop shape, no frame, no checkerboard, because the background is removed afterwards. Soft shadows
under objects are allowed but must fade smoothly into that exact flat color. Edges of every object are
clean and crisp. File name: chapter-4 + the suffix of your theme + .png (light: chapter-4.png, dark: chapter-4-dark.png).
```

### 6. `chapter-5` · capítulo 5 (siete días)

Tamaño 800 × 800 · PNG sobre fondo liso (se recorta después) · encima del número «05». Archivos: `chapter-5.png` y
`chapter-5-dark.png`.

```text
PIECE: chapter-5, seven days. A single floating object group, centered.
Subject: a row of seven rounded calendar tiles in a gentle diagonal perspective, from the front-right
(nearest, fully solid, primary gradient) to the back-left (farthest). Their opacity and color intensity
fade step by step along the row: the first three are solid, the next two are semi-transparent frosted
glass, and the last two are almost invisible and dissolving into small floating particles that drift up and
away. Each tile is blank: only a small rounded dot at the top, no numbers, no letters. A thin dotted route
in #A5B4FC runs across the tiles like a thread and fades out together with them. One tiny avatar pin
sits on the nearest tile. Three tiny four-point sparkle stars.
Composition: optical center at 50 percent of the width and 50 percent of the height, the row spans about
80 percent of the width, at least 10 percent empty margin on every side, nothing cropped.
FORMAT: exactly 800 x 800 pixels, square, PNG. The background is ONE perfectly flat solid color,
exactly the page background color given in the theme block (light #F7F7FB, dark #0B1020), painted edge to
edge: no gradient, no vignette, no texture, no noise, no floor plane, no ground plane, no horizon, no
backdrop shape, no frame, no checkerboard, because the background is removed afterwards. Soft shadows
under objects are allowed but must fade smoothly into that exact flat color. Edges of every object are
clean and crisp. File name: chapter-5 + the suffix of your theme + .png (light: chapter-5.png, dark:
chapter-5-dark.png).
```

### 7. `install-device` · teléfono de la instalación

Tamaño 1200 × 2400 (proporción 1:2) · PNG sobre fondo liso (se recorta después) · columna derecha de «Llévala en tu
teléfono», a unos 300 px de ancho. Archivos: `install-device.png` y `install-device-dark.png`.

```text
PIECE: install-device. A modern smartphone floating upright, centered.
Subject: a generic modern smartphone (no brand, no logo, no recognizable model) with a thin dark frame,
rounded corners, floating with a slight 8 degree tilt to the right and a soft contact-free shadow below
it. The screen is lit and shows an abstract isometric city map in full-bleed (THE MAP LANGUAGE:
rounded blocks, two roads, a park, a pond) with three avatar pins (coral, emerald, pink) and the user's
own larger purple gradient pin with a pulse ring under it. The screen shows no text, no icons, no
status bar, no notch details, no buttons, no app interface of any kind: only the map and the pins. A
soft glow in the primary gradient colors surrounds the phone like an aura, and two small floating
avatar pins (sky and coral) hover outside the phone at the upper right and lower left. Three tiny
four-point sparkle stars.
Composition: the phone's optical center at 50 percent of the width and 50 percent of the height, phone
height about 82 percent of the canvas, at least 8 percent empty margin on every side, nothing cropped.
FORMAT: exactly 1200 x 2400 pixels, aspect ratio 1:2, portrait, PNG. The background is ONE perfectly flat solid color,
exactly the page background color given in the theme block (light #F7F7FB, dark #0B1020), painted edge to
edge: no gradient, no vignette, no texture, no noise, no floor plane, no ground plane, no horizon, no
backdrop shape, no frame, no checkerboard, because the background is removed afterwards. Soft shadows
under objects are allowed but must fade smoothly into that exact flat color. Edges of every object are
clean and crisp. File name: install-device + the suffix of your theme + .png
(light: install-device.png, dark: install-device-dark.png).
```

### 8. `final-backdrop` · fondo del cierre

Tamaño 2400 × 1000 (proporción 12:5) · PNG sin transparencia · detrás del cierre «Tu gente, siempre a la
vista», a todo el ancho; el borde inferior se desvanece por código. Archivos: `final-backdrop.png` y
`final-backdrop-dark.png`.

```text
PIECE: final-backdrop. A wide closing scene for the bottom of a website, behind a headline and one button.
Subject: a vast, soft isometric map plain seen from a low angle, extending to a hazy horizon. Many thin
glowing dotted routes in #A5B4FC converge from the far left and far right edges toward one large
glowing location pin in the horizontal center. The pin uses the primary gradient, stands at about 26
percent of the canvas height, and has three concentric flat pulse rings spreading on the ground around its
base. Five small avatar pins (coral, emerald, sky, pink and one more coral) move along the routes at
different distances, each with a tiny soft trail. A warm pink glow (#FBCFE8 in the light theme, #C026D3 at
low intensity in the dark theme) rises at the horizon behind the pin, with a few distant isometric tiles
dissolving into the haze.
Composition: the TOP 40 percent of the canvas must be calm and very low contrast, filled only with the
smooth text-safe gradient named in the theme, because a headline sits there. The exact center of the
LOWER area, about 20 percent of the width and 18 percent of the height just under the pin, must be free
of detail because a button sits there. The image fades to the plain page color along the bottom 10
percent.
FORMAT: exactly 2400 x 1000 pixels, aspect ratio 12:5, ultra-wide landscape, PNG, fully opaque
background painted edge to edge (no transparency). Sharp, high quality, no banding in gradients.
File name: final-backdrop + the suffix of your theme + .png (light: final-backdrop.png, dark:
final-backdrop-dark.png).
```

## Cómo subir una pieza

1. Guarda el PNG con su nombre exacto en `site/img/art/`. Este arte sí va al repositorio (las capturas de la
   app, no).
2. Añade la entrada en `site/art.json`, con `light` y `dark`:

```json
{
  "version": 1,
  "slots": {
    "hero-backdrop": {
      "light": "img/art/hero-backdrop.png",
      "dark": "img/art/hero-backdrop-dark.png",
      "alt": "",
      "width": 2400,
      "height": 1400
    },
    "chapter-1": {
      "light": "img/art/chapter-1.png",
      "dark": "img/art/chapter-1-dark.png",
      "alt": "",
      "width": 800,
      "height": 800
    }
  }
}
```

3. `alt` vacío si es decorativa; para `install-device` conviene `"Un teléfono con el mapa de Presence"`.
4. Comprueba claro, oscuro y móvil de 390 px, y que el titular siga legible sobre los fondos.
5. Opcional, más adelante: convertir a WebP (calidad 85) para que pesen menos; solo hay que cambiar las
   rutas en `art.json`.

## Estado

Ninguna pieza subida todavía: la web usa los dibujos SVG. La imagen para compartir (`site/img/og.png`,
1200 × 630) ya está hecha con los mismos dibujos; se puede sustituir por una generada.
