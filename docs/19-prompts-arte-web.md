# 19. Prompts de arte para la web

Solo lo que **falta por generar**. Cada pieza tiene un hueco (`data-art`) en `site/index.html`: mientras no exista
la imagen, la web usa sus dibujos en SVG; al subirla y listarla en `site/art.json`, la reemplaza sola, con
variante clara y oscura.

Ya hecho y puesto en la web: `hero-main` (claro y oscuro). No hace falta regenerarlo.

## Cómo usarlos

- **Cada prompt es completo e independiente**: se pega solo, sin bloques comunes y sin depender de otro.
  Hay uno claro y uno oscuro por pieza. Son prosa natural: primero la escena, al final el formato y el nombre del archivo.
- **Consistencia (opcional):** adjunta `site/img/art/hero-main.png` como referencia y añade al inicio
  «Match the level of detail and style of the attached image.». Para la versión oscura, lo más fiel es adjuntar la clara
  y pedir «Make a night version of this exact image» antes del prompt oscuro.
- **Retoques en el mismo chat**, con frases cortas: «Keep everything, but make the background fully
  transparent», «Make the pins slightly larger», «Remove the clouds».
- **Tamaño:** se pide por proporción y calidad (2K), no por píxeles. `width` y `height` de `site/art.json` deben ser
  las del archivo real.
- **Lo que pone el código y NO debe dibujar la imagen:** tarjetas con texto, burbujas, brújula, esferas, nubes,
  anuncios, íconos que orbitan, personas que entran, entradas con cuenta atrás. Por eso los prompts los prohíben.
- Todas las piezas con transparencia usan PNG con canal alpha; los fondos (`*-backdrop`) van opacos.

Tema claro: página `#F6F6FB`. Tema oscuro: página `#0F1429`.

## Lista de pendientes

| Pieza | Qué es | Proporción |
| --- | --- | --- |
| `promise-1`, `promise-2`, `promise-3` | Bases de las 3 tarjetas de «Nuestra promesa» | 1:1 |
| `chapter-1` a `chapter-5` | Mapa inclinado de cada paso de «Cómo funciona» | 4:3 |
| `hero-backdrop` | Fondo del hero (opcional) | 16:9 |
| `install-device` | Teléfono de la instalación | 9:16 |
| `final-backdrop` | Fondo del cierre | 21:9 |

## 1. `promise-1` · Tarjeta 1: cero anuncios

Proporción 1:1 · PNG con transparencia · dónde: base de la tarjeta 1 de «Nuestra promesa». Solo el objeto base; los anuncios, íconos, personas y demás animaciones las pone el código encima. Archivos: `promise-1.png` y `promise-1-dark.png`.

**Claro**

```text
Scene: a floating round glass dome (a translucent hemisphere with a faint hexagonal pattern, a bright
rim highlight and a soft violet glow) stands on a thick rounded platform that has a soft glowing ring at
its base. Inside the dome, centered, a rounded violet-gradient shield emblem with a white check mark
floats above a small glossy smartphone seen slightly from above; the phone screen shows a clean pastel
isometric map with three tiny avatar pins and a dotted route, with no ads and no text. The empty sky
above the dome (the top 40 percent of the image) stays completely free, because animated ad cards will
fall toward the dome from code. Do NOT draw any ads, banners, coins or cards. Everything is centered
with at least 8 percent empty margin on every side. Soft clay-like 3D illustration with rounded
geometry, glossy and matte pastel materials and gentle global illumination, calm, premium and friendly.
Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF
and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft
indigo-tinted shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real
transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard, no
floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored
#F6F6FB. Aspect ratio 1:1, 2K. Name the file promise-1.png.
```

**Oscuro**

```text
Scene: a floating round glass dome (a translucent hemisphere with a faint hexagonal pattern, a bright
rim highlight and a soft violet glow) stands on a thick rounded platform that has a soft glowing ring at
its base. Inside the dome, centered, a rounded violet-gradient shield emblem with a white check mark
floats above a small glossy smartphone seen slightly from above; the phone screen shows a clean pastel
isometric map with three tiny avatar pins and a dotted route, with no ads and no text. The empty sky
above the dome (the top 40 percent of the image) stays completely free, because animated ad cards will
fall toward the dome from code. Do NOT draw any ads, banners, coins or cards. Everything is centered
with at least 8 percent empty margin on every side. Same soft clay-like 3D illustration, but a calm
night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient
(#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are buildings,
cool moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from pins,
routes and lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG
with a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on
a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file promise-1-dark.png.
```

## 2. `promise-2` · Tarjeta 2: tus datos no se venden

Proporción 1:1 · PNG con transparencia · dónde: base de la tarjeta 2 de «Nuestra promesa». Solo el objeto base; los anuncios, íconos, personas y demás animaciones las pone el código encima. Archivos: `promise-2.png` y `promise-2-dark.png`.

**Claro**

```text
Scene: at the center, one big glossy rounded padlock (violet gradient body, silver-lavender shackle, a
keyhole with a soft inner glow, a small green indicator light) rests on a thick round pedestal. Around
it, three concentric thin flat translucent orbit tracks seen in perspective, with tiny tick marks,
completely empty (small icon bubbles will travel on them by code), and outside them one thicker
translucent guard ring like a glass barrier with a faint glow. Do NOT draw icons, coins, eyes, chips or
people. Everything is centered with at least 8 percent empty margin on every side. Soft clay-like 3D
illustration with rounded geometry, glossy and matte pastel materials and gentle global illumination,
calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces
are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft
daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters, numbers or
logos. Output: a PNG with a real transparent background (alpha channel): only the illustration, nothing
behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent.
It will sit on a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the file promise-2.png.
```

**Oscuro**

```text
Scene: at the center, one big glossy rounded padlock (violet gradient body, silver-lavender shackle, a
keyhole with a soft inner glow, a small green indicator light) rests on a thick round pedestal. Around
it, three concentric thin flat translucent orbit tracks seen in perspective, with tiny tick marks,
completely empty (small icon bubbles will travel on them by code), and outside them one thicker
translucent guard ring like a glass barrier with a faint glow. Do NOT draw icons, coins, eyes, chips or
people. Everything is centered with at least 8 percent empty margin on every side. Same soft clay-like
3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a
brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm yellow where
there are buildings, cool moonlight from the top-left, a soft indigo rim light on the edges and gentle
glows from pins, routes and lamps. Shadows are deep navy. The image has no text, letters, numbers or
logos. Output: a PNG with a real transparent background (alpha channel): only the illustration, nothing
behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent.
It will sit on a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file promise-2-dark.png.
```

## 3. `promise-3` · Tarjeta 3: solo ven quienes tú elijas

Proporción 1:1 · PNG con transparencia · dónde: base de la tarjeta 3 de «Nuestra promesa». Solo el objeto base; los anuncios, íconos, personas y demás animaciones las pone el código encima. Archivos: `promise-3.png` y `promise-3-dark.png`.

**Claro**

```text
Scene: a round glowing platform in the center, seen from above at a 35 degree angle, with a subtle
violet light dome over it and one larger central ring plus four empty rounded circular sockets (thin
glowing rings) around it where avatar pins will be placed by code. A low translucent glass wall, shaped
as a circle, surrounds the platform, with a small rounded gate built into the front: two closed sliding
door panels in violet gradient and a small unlit round lamp above it. Outside the wall the ground is
empty, with a soft path leading to the gate. Do NOT draw people, pins or tickets. Everything is centered
with at least 8 percent empty margin on every side. Soft clay-like 3D illustration with rounded
geometry, glossy and matte pastel materials and gentle global illumination, calm, premium and friendly.
Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF
and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft
indigo-tinted shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real
transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard, no
floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored
#F6F6FB. Aspect ratio 1:1, 2K. Name the file promise-3.png.
```

**Oscuro**

```text
Scene: a round glowing platform in the center, seen from above at a 35 degree angle, with a subtle
violet light dome over it and one larger central ring plus four empty rounded circular sockets (thin
glowing rings) around it where avatar pins will be placed by code. A low translucent glass wall, shaped
as a circle, surrounds the platform, with a small rounded gate built into the front: two closed sliding
door panels in violet gradient and a small unlit round lamp above it. Outside the wall the ground is
empty, with a soft path leading to the gate. Do NOT draw people, pins or tickets. Everything is centered
with at least 8 percent empty margin on every side. Same soft clay-like 3D illustration, but a calm
night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient
(#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are buildings,
cool moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from pins,
routes and lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG
with a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on
a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file promise-3-dark.png.
```

## 4. `chapter-1` · Capítulo 1: crear el círculo

Proporción 4:3 · PNG con transparencia · dónde: sustituye al mapa de la sección «Cómo funciona», paso 1. Se ve inclinado y flotando; las tarjetas con texto, burbujas, brújula y esferas las pone el código. Archivos: `chapter-1.png` y `chapter-1-dark.png`.

**Claro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab: a soft translucent lavender edge with a bright rim highlight and
a subtle inner glow, resting on a faint soft shadow. On top, a stylized city in the same style as the
hero illustration: rounded blocks in pale lavender, cream roads with a faint dashed center line, a small
green park with three round trees and a tiny bush, a small pond with a lighter rim, and several low
rounded buildings and houses with small windows, doors and tiny rooftop details (a few taller towers, a
house with a pitched roof, a little shop). Scene: three avatar pins stand on the map in a loose square
and a fourth stands in the middle of the park path, all inside one soft glowing circular zone drawn on
the ground (a thin violet ring with a faint translucent violet fill that covers the four pins), joined
by a thin dotted violet route that forms a closed loop between them. One larger glossy violet location
pin with a round hole in its head stands at the center of the zone with three concentric flat pulse
rings on the ground around its base. Avatar pins are glossy round discs with a colored ring (coral,
emerald, sky blue or pink), a small tail pointing down with a soft colored glow on the ground, and a
friendly flat cartoon person inside (round head, simple hair, dot eyes, small smile), each with a
different skin tone and hairstyle. Keep the upper-left area and the space just above the pins free of
objects: floating cards, bubbles, a compass and decorative spheres are added later by code, so do NOT
draw them, and draw no cards, no speech bubbles and no clouds. Everything is centered with at least 8
percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy and
matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use an
indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny
accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB.
Aspect ratio 4:3, 2K. Name the file chapter-1.png.
```

**Oscuro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab with a luminous indigo rim and a soft translucent lavender edge
with a bright rim highlight and a subtle inner glow, resting on a faint soft shadow. On top, a stylized
city in the same style as the hero illustration: rounded blocks in deep navy (#262F63), softly glowing
blue-grey roads (#3A4785) with a faint dashed center line, a small green park with three round trees and
a tiny bush, a small pond with a lighter rim, and several low rounded buildings and houses with small
windows, doors and tiny rooftop details (a few taller towers, a house with a pitched roof, a little
shop). Scene: three avatar pins stand on the map in a loose square and a fourth stands in the middle of
the park path, all inside one soft glowing circular zone drawn on the ground (a thin violet ring with a
faint translucent violet fill that covers the four pins), joined by a thin dotted violet route that
forms a closed loop between them. One larger glossy violet location pin with a round hole in its head
stands at the center of the zone with three concentric flat pulse rings on the ground around its base.
Avatar pins are glossy round discs with a colored ring (coral, emerald, sky blue or pink), a small tail
pointing down with a soft colored glow on the ground, and a friendly flat cartoon person inside (round
head, simple hair, dot eyes, small smile), each with a different skin tone and hairstyle. Keep the
upper-left area and the space just above the pins free of objects: floating cards, bubbles, a compass
and decorative spheres are added later by code, so do NOT draw them, and draw no cards, no speech
bubbles and no clouds. Everything is centered with at least 8 percent empty margin on every side. Same
soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E
and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in
warm yellow where there are buildings, cool moonlight from the top-left, a soft indigo rim light on the
edges and gentle glows from pins, routes and lamps. Shadows are deep navy. The image has no text,
letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading
to fully transparent. It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name the file
chapter-1-dark.png.
```

## 5. `chapter-2` · Capítulo 2: ruta en vivo

Proporción 4:3 · PNG con transparencia · dónde: sustituye al mapa de la sección «Cómo funciona», paso 2. Se ve inclinado y flotando; las tarjetas con texto, burbujas, brújula y esferas las pone el código. Archivos: `chapter-2.png` y `chapter-2-dark.png`.

**Claro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab: a soft translucent lavender edge with a bright rim highlight and
a subtle inner glow, resting on a faint soft shadow. On top, a stylized city in the same style as the
hero illustration: rounded blocks in pale lavender, cream roads with a faint dashed center line, a small
green park with three round trees and a tiny bush, a small pond with a lighter rim, and several low
rounded buildings and houses with small windows, doors and tiny rooftop details (a few taller towers, a
house with a pitched roof, a little shop). Scene: a long dotted violet route (#A5B4FC to #4F46E5) winds
across the roads from the lower-right corner of the tile to the upper-left, turning at three junctions,
with small flat chevron markers along it. One avatar pin stands at the start of the route with a pulse
ring, a second avatar pin stands near the middle, and a larger glossy violet destination pin with a
round hole in its head stands at the end. A faint translucent trail fades behind the first pin. Avatar
pins are glossy round discs with a colored ring (coral, emerald, sky blue or pink), a small tail
pointing down with a soft colored glow on the ground, and a friendly flat cartoon person inside (round
head, simple hair, dot eyes, small smile), each with a different skin tone and hairstyle. Keep the
upper-left area and the space just above the pins free of objects: floating cards, bubbles, a compass
and decorative spheres are added later by code, so do NOT draw them, and draw no cards, no speech
bubbles and no clouds. Everything is centered with at least 8 percent empty margin on every side. Soft
clay-like 3D illustration with rounded geometry, glossy and matte pastel materials and gentle global
illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to
#7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and
pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading
to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the file
chapter-2.png.
```

**Oscuro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab with a luminous indigo rim and a soft translucent lavender edge
with a bright rim highlight and a subtle inner glow, resting on a faint soft shadow. On top, a stylized
city in the same style as the hero illustration: rounded blocks in deep navy (#262F63), softly glowing
blue-grey roads (#3A4785) with a faint dashed center line, a small green park with three round trees and
a tiny bush, a small pond with a lighter rim, and several low rounded buildings and houses with small
windows, doors and tiny rooftop details (a few taller towers, a house with a pitched roof, a little
shop). Scene: a long dotted violet route (#A5B4FC to #4F46E5) winds across the roads from the lower-
right corner of the tile to the upper-left, turning at three junctions, with small flat chevron markers
along it. One avatar pin stands at the start of the route with a pulse ring, a second avatar pin stands
near the middle, and a larger glossy violet destination pin with a round hole in its head stands at the
end. A faint translucent trail fades behind the first pin. Avatar pins are glossy round discs with a
colored ring (coral, emerald, sky blue or pink), a small tail pointing down with a soft colored glow on
the ground, and a friendly flat cartoon person inside (round head, simple hair, dot eyes, small smile),
each with a different skin tone and hairstyle. Keep the upper-left area and the space just above the
pins free of objects: floating cards, bubbles, a compass and decorative spheres are added later by code,
so do NOT draw them, and draw no cards, no speech bubbles and no clouds. Everything is centered with at
least 8 percent empty margin on every side. Same soft clay-like 3D illustration, but a calm night
version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF
to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are buildings, cool
moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from pins, routes and
lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG with a
real transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard,
no floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored
#0F1429. Aspect ratio 4:3, 2K. Name the file chapter-2-dark.png.
```

## 6. `chapter-3` · Capítulo 3: chat

Proporción 4:3 · PNG con transparencia · dónde: sustituye al mapa de la sección «Cómo funciona», paso 3. Se ve inclinado y flotando; las tarjetas con texto, burbujas, brújula y esferas las pone el código. Archivos: `chapter-3.png` y `chapter-3-dark.png`.

**Claro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab: a soft translucent lavender edge with a bright rim highlight and
a subtle inner glow, resting on a faint soft shadow. On top, a stylized city in the same style as the
hero illustration: rounded blocks in pale lavender, cream roads with a faint dashed center line, a small
green park with three round trees and a tiny bush, a small pond with a lighter rim, and several low
rounded buildings and houses with small windows, doors and tiny rooftop details (a few taller towers, a
house with a pitched roof, a little shop). Scene: four avatar pins stand close together around a small
plaza with a round fountain in the middle of the tile, seen slightly more from the front so their faces
are clearly visible, with soft colored glows on the ground and a thin dotted route linking each to the
fountain. The plaza has a pale cream pavement with a subtle ring pattern. Avatar pins are glossy round
discs with a colored ring (coral, emerald, sky blue or pink), a small tail pointing down with a soft
colored glow on the ground, and a friendly flat cartoon person inside (round head, simple hair, dot
eyes, small smile), each with a different skin tone and hairstyle. Keep the upper-left area and the
space just above the pins free of objects: floating cards, bubbles, a compass and decorative spheres are
added later by code, so do NOT draw them, and draw no cards, no speech bubbles and no clouds. Everything
is centered with at least 8 percent empty margin on every side. Soft clay-like 3D illustration with
rounded geometry, glossy and matte pastel materials and gentle global illumination, calm, premium and
friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender
(#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-
left, soft indigo-tinted shadows. The image has no text, letters, numbers or logos. Output: a PNG with a
real transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard,
no floor, no backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored
#F6F6FB. Aspect ratio 4:3, 2K. Name the file chapter-3.png.
```

**Oscuro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab with a luminous indigo rim and a soft translucent lavender edge
with a bright rim highlight and a subtle inner glow, resting on a faint soft shadow. On top, a stylized
city in the same style as the hero illustration: rounded blocks in deep navy (#262F63), softly glowing
blue-grey roads (#3A4785) with a faint dashed center line, a small green park with three round trees and
a tiny bush, a small pond with a lighter rim, and several low rounded buildings and houses with small
windows, doors and tiny rooftop details (a few taller towers, a house with a pitched roof, a little
shop). Scene: four avatar pins stand close together around a small plaza with a round fountain in the
middle of the tile, seen slightly more from the front so their faces are clearly visible, with soft
colored glows on the ground and a thin dotted route linking each to the fountain. The plaza has a pale
cream pavement with a subtle ring pattern. Avatar pins are glossy round discs with a colored ring
(coral, emerald, sky blue or pink), a small tail pointing down with a soft colored glow on the ground,
and a friendly flat cartoon person inside (round head, simple hair, dot eyes, small smile), each with a
different skin tone and hairstyle. Keep the upper-left area and the space just above the pins free of
objects: floating cards, bubbles, a compass and decorative spheres are added later by code, so do NOT
draw them, and draw no cards, no speech bubbles and no clouds. Everything is centered with at least 8
percent empty margin on every side. Same soft clay-like 3D illustration, but a calm night version: deep
navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on
the main objects, tiny lit windows in warm yellow where there are buildings, cool moonlight from the
top-left, a soft indigo rim light on the edges and gentle glows from pins, routes and lamps. Shadows are
deep navy. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429.
Aspect ratio 4:3, 2K. Name the file chapter-3-dark.png.
```

## 7. `chapter-4` · Capítulo 4: pausa

Proporción 4:3 · PNG con transparencia · dónde: sustituye al mapa de la sección «Cómo funciona», paso 4. Se ve inclinado y flotando; las tarjetas con texto, burbujas, brújula y esferas las pone el código. Archivos: `chapter-4.png` y `chapter-4-dark.png`.

**Claro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab: a soft translucent lavender edge with a bright rim highlight and
a subtle inner glow, resting on a faint soft shadow. On top, a stylized city in the same style as the
hero illustration: rounded blocks in pale lavender, cream roads with a faint dashed center line, a small
green park with three round trees and a tiny bush, a small pond with a lighter rim, and several low
rounded buildings and houses with small windows, doors and tiny rooftop details (a few taller towers, a
house with a pitched roof, a little shop). Scene: three avatar pins stand normally with glossy rings and
glows. A fourth avatar pin, in the middle of the tile, is covered by a frosted translucent glass dome (a
smooth hemisphere with a bright rim highlight and a soft lavender haze inside), so its colors look muted
and its ring is dim, and its pulse ring is gone. The dotted routes of the other pins do not reach the
domed pin. Avatar pins are glossy round discs with a colored ring (coral, emerald, sky blue or pink), a
small tail pointing down with a soft colored glow on the ground, and a friendly flat cartoon person
inside (round head, simple hair, dot eyes, small smile), each with a different skin tone and hairstyle.
Keep the upper-left area and the space just above the pins free of objects: floating cards, bubbles, a
compass and decorative spheres are added later by code, so do NOT draw them, and draw no cards, no
speech bubbles and no clouds. Everything is centered with at least 8 percent empty margin on every side.
Soft clay-like 3D illustration with rounded geometry, glossy and matte pastel materials and gentle
global illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5
to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue
and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading
to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the file
chapter-4.png.
```

**Oscuro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab with a luminous indigo rim and a soft translucent lavender edge
with a bright rim highlight and a subtle inner glow, resting on a faint soft shadow. On top, a stylized
city in the same style as the hero illustration: rounded blocks in deep navy (#262F63), softly glowing
blue-grey roads (#3A4785) with a faint dashed center line, a small green park with three round trees and
a tiny bush, a small pond with a lighter rim, and several low rounded buildings and houses with small
windows, doors and tiny rooftop details (a few taller towers, a house with a pitched roof, a little
shop). Scene: three avatar pins stand normally with glossy rings and glows. A fourth avatar pin, in the
middle of the tile, is covered by a frosted translucent glass dome (a smooth hemisphere with a bright
rim highlight and a soft lavender haze inside), so its colors look muted and its ring is dim, and its
pulse ring is gone. The dotted routes of the other pins do not reach the domed pin. Avatar pins are
glossy round discs with a colored ring (coral, emerald, sky blue or pink), a small tail pointing down
with a soft colored glow on the ground, and a friendly flat cartoon person inside (round head, simple
hair, dot eyes, small smile), each with a different skin tone and hairstyle. Keep the upper-left area
and the space just above the pins free of objects: floating cards, bubbles, a compass and decorative
spheres are added later by code, so do NOT draw them, and draw no cards, no speech bubbles and no
clouds. Everything is centered with at least 8 percent empty margin on every side. Same soft clay-like
3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a
brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm yellow where
there are buildings, cool moonlight from the top-left, a soft indigo rim light on the edges and gentle
glows from pins, routes and lamps. Shadows are deep navy. The image has no text, letters, numbers or
logos. Output: a PNG with a real transparent background (alpha channel): only the illustration, nothing
behind it, no checkerboard, no floor, no backdrop, soft shadows and glows fading to fully transparent.
It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name the file chapter-4-dark.png.
```

## 8. `chapter-5` · Capítulo 5: siete días

Proporción 4:3 · PNG con transparencia · dónde: sustituye al mapa de la sección «Cómo funciona», paso 5. Se ve inclinado y flotando; las tarjetas con texto, burbujas, brújula y esferas las pone el código. Archivos: `chapter-5.png` y `chapter-5-dark.png`.

**Claro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab: a soft translucent lavender edge with a bright rim highlight and
a subtle inner glow, resting on a faint soft shadow. On top, a stylized city in the same style as the
hero illustration: rounded blocks in pale lavender, cream roads with a faint dashed center line, a small
green park with three round trees and a tiny bush, a small pond with a lighter rim, and several low
rounded buildings and houses with small windows, doors and tiny rooftop details (a few taller towers, a
house with a pitched roof, a little shop). Scene: seven thin dotted violet routes cross the map from the
same house to different places, drawn with decreasing opacity (the newest route is bright and solid-
looking, the oldest is almost transparent), like trails fading with time. Two avatar pins stand at the
ends of the brightest routes, and one small glossy translucent hourglass-shaped marker of rounded glass
stands in the lower-right corner of the tile. Avatar pins are glossy round discs with a colored ring
(coral, emerald, sky blue or pink), a small tail pointing down with a soft colored glow on the ground,
and a friendly flat cartoon person inside (round head, simple hair, dot eyes, small smile), each with a
different skin tone and hairstyle. Keep the upper-left area and the space just above the pins free of
objects: floating cards, bubbles, a compass and decorative spheres are added later by code, so do NOT
draw them, and draw no cards, no speech bubbles and no clouds. Everything is centered with at least 8
percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy and
matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use an
indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny
accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB.
Aspect ratio 4:3, 2K. Name the file chapter-5.png.
```

**Oscuro**

```text
One rounded isometric map tile fills about 84 percent of the width and is seen from above at a 35 degree
angle. The tile is a thick glassy slab with a luminous indigo rim and a soft translucent lavender edge
with a bright rim highlight and a subtle inner glow, resting on a faint soft shadow. On top, a stylized
city in the same style as the hero illustration: rounded blocks in deep navy (#262F63), softly glowing
blue-grey roads (#3A4785) with a faint dashed center line, a small green park with three round trees and
a tiny bush, a small pond with a lighter rim, and several low rounded buildings and houses with small
windows, doors and tiny rooftop details (a few taller towers, a house with a pitched roof, a little
shop). Scene: seven thin dotted violet routes cross the map from the same house to different places,
drawn with decreasing opacity (the newest route is bright and solid-looking, the oldest is almost
transparent), like trails fading with time. Two avatar pins stand at the ends of the brightest routes,
and one small glossy translucent hourglass-shaped marker of rounded glass stands in the lower-right
corner of the tile. Avatar pins are glossy round discs with a colored ring (coral, emerald, sky blue or
pink), a small tail pointing down with a soft colored glow on the ground, and a friendly flat cartoon
person inside (round head, simple hair, dot eyes, small smile), each with a different skin tone and
hairstyle. Keep the upper-left area and the space just above the pins free of objects: floating cards,
bubbles, a compass and decorative spheres are added later by code, so do NOT draw them, and draw no
cards, no speech bubbles and no clouds. Everything is centered with at least 8 percent empty margin on
every side. Same soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429),
surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects,
tiny lit windows in warm yellow where there are buildings, cool moonlight from the top-left, a soft
indigo rim light on the edges and gentle glows from pins, routes and lamps. Shadows are deep navy. The
image has no text, letters, numbers or logos. Output: a PNG with a real transparent background (alpha
channel): only the illustration, nothing behind it, no checkerboard, no floor, no backdrop, soft shadows
and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name
the file chapter-5-dark.png.
```

## 9. `hero-backdrop` · Fondo del hero (opcional)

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

## 10. `install-device` · Teléfono de la instalación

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

## 11. `final-backdrop` · Fondo del cierre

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
  "slots": {
    "chapter-1": {
      "light": "img/art/chapter-1.png",
      "dark": "img/art/chapter-1-dark.png",
      "alt": "",
      "width": 2048,
      "height": 1536
    }
  }
}
```

3. `alt` vacío si es decorativa. Comprueba claro, oscuro y móvil de 390 px.
4. Más adelante, opcional: convertir a WebP (calidad 85) para que pesen menos y cambiar las rutas.
