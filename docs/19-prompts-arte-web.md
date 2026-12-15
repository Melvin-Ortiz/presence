# 19. Prompts de arte para la web

Solo lo que **falta por generar**. Cada pieza tiene un hueco (`data-art`) en `site/index.html`: mientras no exista
la imagen, la web usa sus dibujos en SVG; al subirla y listarla en `site/art.json`, la reemplaza sola, con
variante clara y oscura.

Ya hecho y puesto en la web: `hero-main` (claro y oscuro). No hace falta regenerarlo.

## Cómo usarlos

- **Cada prompt es completo e independiente**: se pega solo, sin bloques comunes y sin depender de otro.
  Hay uno claro y uno oscuro por pieza. Son prosa natural: primero la escena, al final el formato y el nombre del archivo.
- **Referencia (recomendado para «Cómo funciona»):** adjunta el prototipo `prototipo-historia.png` y añade al inicio
  «Use the attached image as the exact design reference for style, materials and level of detail, but follow the scene described below.».
  Para el resto, adjunta `site/img/art/hero-main.png` con «Match the level of detail and style of the attached image.».
  Para la versión oscura, lo más fiel es adjuntar la clara y pedir «Make a night version of this exact image» antes del prompt oscuro.
- **Retoques en el mismo chat**, con frases cortas: «Keep everything, but make the background fully
  transparent», «Make the pins slightly larger», «Remove the clouds».
- **Tamaño:** se pide por proporción y calidad (2K), no por píxeles. `width` y `height` de `site/art.json` deben ser
  las del archivo real.
- **Lo que pone el código y NO debe dibujar la imagen:** tarjetas con texto, etiquetas, anuncios, íconos que
  orbitan, personas que entran, entradas con cuenta atrás y destellos. Por eso los prompts lo prohíben.
- **Cómo se mueve «Cómo funciona»:** al hacer scroll, cada paso cambia la escena (con una entrada distinta:
  sube, entra de lado, se desenfoca, gira, se barre) y el adorno aparece con rebote. Además la escena flota
  e inclina un poco, y las tarjetas con texto entran por código. Si un paso no tiene arte, usa el dibujo propio.
- Todas las piezas con transparencia usan PNG con canal alpha; los fondos (`*-backdrop`) van opacos.

Tema claro: página `#F6F6FB`. Tema oscuro: página `#0F1429`.

## Lista de pendientes

| Pieza | Qué es | Proporción |
| --- | --- | --- |
| `promise-1`, `promise-2`, `promise-3` | Bases de las 3 tarjetas de «Nuestra promesa» | 1:1 |
| `chapter-1` a `chapter-5` | Escena de cada paso de «Cómo funciona» (mapa, pines, nube, brújula, esferas) | 4:3 |
| `chapter-1-deco` a `chapter-5-deco` | Adorno de cada paso, abajo a la derecha del texto | 1:1 |
| `hero-backdrop` | Fondo del hero (opcional) | 16:9 |
| `install-device` | Teléfono de la instalación | 9:16 |
| `final-backdrop` | Fondo del cierre | 21:9 |

Cada pieza lleva versión clara y oscura (`nombre.png` y `nombre-dark.png`): en total 2 × 21 = 42 archivos.

## 1. `promise-1` · Tarjeta 1: cero anuncios

Proporción 1:1 · PNG con transparencia · dónde: base de la tarjeta 1 de «Nuestra promesa». Una cúpula protectora sobre un teléfono limpio. Solo el objeto base; los anuncios, íconos, personas y demás animaciones las pone el código encima. Archivos: `promise-1.png` y `promise-1-dark.png`.

**Claro**

```text
Scene: a floating round glass dome (a translucent hemisphere with a faint hexagonal pattern, a bright
rim highlight and a soft violet glow) stands on a thick rounded platform that has a soft glowing ring at
its base and small rivets around its edge. Inside the dome, centered, a rounded violet-gradient shield
emblem with a white check mark floats above a glossy smartphone seen slightly from above; the phone
screen shows a clean pastel isometric map with four tiny avatar pins with battery badges, a dotted
route, a round fountain and a few buildings, with no ads and no text. Two tiny glossy avatar bubbles
orbit lazily inside the dome. The empty sky above the dome (the top 40 percent of the image) stays
completely free, because animated ad cards will fall toward the dome from code. Do NOT draw any ads,
banners, coins or cards. Everything is centered with at least 8 percent empty margin on every side. Soft
clay-like 3D illustration with rounded geometry, glossy and matte pastel materials and gentle global
illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to
#7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and
pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio
1:1, 2K. Name the file promise-1.png.
```

**Oscuro**

```text
Scene: a floating round glass dome (a translucent hemisphere with a faint hexagonal pattern, a bright
rim highlight and a soft violet glow) stands on a thick rounded platform that has a soft glowing ring at
its base and small rivets around its edge. Inside the dome, centered, a rounded violet-gradient shield
emblem with a white check mark floats above a glossy smartphone seen slightly from above; the phone
screen shows a clean pastel isometric map with four tiny avatar pins with battery badges, a dotted
route, a round fountain and a few buildings, with no ads and no text. Two tiny glossy avatar bubbles
orbit lazily inside the dome. The empty sky above the dome (the top 40 percent of the image) stays
completely free, because animated ad cards will fall toward the dome from code. Do NOT draw any ads,
banners, coins or cards. Everything is centered with at least 8 percent empty margin on every side. Same
soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E
and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in
warm yellow where there are buildings, cool moonlight from the top-left, a soft indigo rim light on the
edges and gentle glows from pins, routes and lamps. Shadows are deep navy. The image has no text,
letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio
1:1, 2K. Name the file promise-1-dark.png.
```

## 2. `promise-2` · Tarjeta 2: tus datos no se venden

Proporción 1:1 · PNG con transparencia · dónde: base de la tarjeta 2 de «Nuestra promesa». Una cámara acorazada con un candado. Solo el objeto base; los anuncios, íconos, personas y demás animaciones las pone el código encima. Archivos: `promise-2.png` y `promise-2-dark.png`.

**Claro**

```text
Scene: a vault for private data. At the center, one big glossy rounded padlock (violet gradient body
with subtle brushed highlights, silver-lavender shackle, a keyhole with a soft inner glow, a small green
indicator light) rests on a thick round pedestal engraved with a fine circuit-like pattern, with tiny
hexagonal bolts and two small status lights. Under the padlock, a round glass window in the pedestal
shows a glowing violet core. Around it, three concentric thin flat translucent orbit tracks seen in
perspective, with tiny tick marks and small anchor nodes, completely empty (small icon bubbles for
location, chat, voice, photos and time will travel on them by code), and outside them one thicker
translucent guard ring like a glass barrier with a faint glow and small shield-shaped markers on it. Do
NOT draw icons, coins, eyes, chips or people. Everything is centered with at least 8 percent empty
margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy and matte pastel
materials and gentle global illumination, calm, premium and friendly. Main objects use an indigo-to-
violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of
coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The
image has no text, letters, numbers or logos. Output: a PNG with a real transparent background (alpha
channel): only the illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big
colored shape behind it, soft shadows and glows fading to fully transparent. It will sit on a page
colored #F6F6FB. Aspect ratio 1:1, 2K. Name the file promise-2.png.
```

**Oscuro**

```text
Scene: a vault for private data. At the center, one big glossy rounded padlock (violet gradient body
with subtle brushed highlights, silver-lavender shackle, a keyhole with a soft inner glow, a small green
indicator light) rests on a thick round pedestal engraved with a fine circuit-like pattern, with tiny
hexagonal bolts and two small status lights. Under the padlock, a round glass window in the pedestal
shows a glowing violet core. Around it, three concentric thin flat translucent orbit tracks seen in
perspective, with tiny tick marks and small anchor nodes, completely empty (small icon bubbles for
location, chat, voice, photos and time will travel on them by code), and outside them one thicker
translucent guard ring like a glass barrier with a faint glow and small shield-shaped markers on it. Do
NOT draw icons, coins, eyes, chips or people. Everything is centered with at least 8 percent empty
margin on every side. Same soft clay-like 3D illustration, but a calm night version: deep navy mood
(#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main
objects, tiny lit windows in warm yellow where there are buildings, cool moonlight from the top-left, a
soft indigo rim light on the edges and gentle glows from pins, routes and lamps. Shadows are deep navy.
The image has no text, letters, numbers or logos. Output: a PNG with a real transparent background
(alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no backdrop, no
big colored shape behind it, soft shadows and glows fading to fully transparent. It will sit on a page
colored #0F1429. Aspect ratio 1:1, 2K. Name the file promise-2-dark.png.
```

## 3. `promise-3` · Tarjeta 3: solo ven quienes tú elijas

Proporción 1:1 · PNG con transparencia · dónde: base de la tarjeta 3 de «Nuestra promesa». Un círculo privado con una puerta. Solo el objeto base; los anuncios, íconos, personas y demás animaciones las pone el código encima. Archivos: `promise-3.png` y `promise-3-dark.png`.

**Claro**

```text
Scene: a private circle with a door. A round glowing platform in the center, seen from above at a 35
degree angle, with a subtle violet light dome over it, a small round fountain and tiny park details (two
round trees and a bench), one larger central ring plus four empty rounded circular sockets (thin glowing
rings) around it where avatar pins will be placed by code. A low translucent glass wall, shaped as a
circle, with small lamp posts, surrounds the platform, with a rounded gate built into the front: two
closed sliding door panels in violet gradient, a small unlit round lamp above them, a card-reader slot
beside the door with six empty small slots, and a round clock dial on the arch (48 hours, ticks only, no
numbers). Outside the wall the ground is empty, with a soft path leading to the gate. Do NOT draw
people, pins or tickets. Everything is centered with at least 8 percent empty margin on every side. Soft
clay-like 3D illustration with rounded geometry, glossy and matte pastel materials and gentle global
illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to
#7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and
pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio
1:1, 2K. Name the file promise-3.png.
```

**Oscuro**

```text
Scene: a private circle with a door. A round glowing platform in the center, seen from above at a 35
degree angle, with a subtle violet light dome over it, a small round fountain and tiny park details (two
round trees and a bench), one larger central ring plus four empty rounded circular sockets (thin glowing
rings) around it where avatar pins will be placed by code. A low translucent glass wall, shaped as a
circle, with small lamp posts, surrounds the platform, with a rounded gate built into the front: two
closed sliding door panels in violet gradient, a small unlit round lamp above them, a card-reader slot
beside the door with six empty small slots, and a round clock dial on the arch (48 hours, ticks only, no
numbers). Outside the wall the ground is empty, with a soft path leading to the gate. Do NOT draw
people, pins or tickets. Everything is centered with at least 8 percent empty margin on every side. Same
soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E
and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in
warm yellow where there are buildings, cool moonlight from the top-left, a soft indigo rim light on the
edges and gentle glows from pins, routes and lamps. Shadows are deep navy. The image has no text,
letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio
1:1, 2K. Name the file promise-3-dark.png.
```


## 4. `chapter-1` y `chapter-1-deco` · Paso 1: crea tu círculo

Dos piezas para este paso de «Cómo funciona».

- `chapter-1`: la escena completa del lado izquierdo (mapa inclinado con sus pines, nube, brújula y esferas), proporción 4:3, PNG con transparencia. Archivos: `chapter-1.png` y `chapter-1-dark.png`.
- `chapter-1-deco`: el objeto de adorno que aparece abajo a la derecha, junto al texto, proporción 1:1, PNG con transparencia. Archivos: `chapter-1-deco.png` y `chapter-1-deco-dark.png`.

Las tarjetas con texto («En tiempo real», «Código», etc.) y los destellos los pone el código encima; por eso la escena deja libre esa zona.

**Escena · claro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a bright
white-lavender top surface, a thick translucent lavender-to-violet side with a bright rim highlight, and
a soft violet glow spreading under it. On top, a stylized city: rounded flat blocks in pale grey-
lavender (#E4E7FA) separated by cream-white roads with a faint dashed center line, two green parks
(#BDE8C6) with several round glossy trees of different sizes, one blue pond (#8EC5FF) with two light
wave lines, small low rounded buildings with tiny windows, doors and awnings (a café with a striped
awning, a school with a small flag, a little shop), crosswalks, tiny street lamps, a park bench, a bus
stop shelter, a small arched bridge over the pond, a round fountain and a few tiny cars and a bicycle on
the roads. Around the slab: one soft white cloud at the top-left, one glossy round compass (thick violet
rim, white face, blue-violet needle) at the bottom-left corner overlapping the slab edge, and three
glossy spheres: a large violet one at the upper right, a blue one at the left and a small violet one at
the lower right. Scene: the circle of a family. Three avatar pins (orange, blue and pink) stand apart on
the tile and one larger violet pin with round glasses stands near the middle with three concentric flat
pulse rings on the ground around its base. A dotted violet route (#6D5DFC) links the orange pin to the
violet pin and the blue pin to the violet pin. A soft glowing circular zone drawn on the ground encloses
all four pins like a private area, and a small glossy round emblem medal (a heart on a violet disc, with
a tiny ribbon) hovers above the zone, representing the circle's emblem. Next to the violet pin a small
glossy invitation ticket stands on its edge, with a row of six empty rounded slots (the six-character
code, without any letters) and a small clock dial beside it (48 hours). Avatar pins are large glossy
teardrop location pins, each a thick colored rim around a friendly 3D illustrated avatar, like the app's
189 avatars: mostly different people (varied skin tones, hairstyles and ages, one with round glasses),
plus one fun character such as a friendly fox or a small round robot. Each pin has a small tail pointing
down, a soft colored glow on the ground, a faint translucent circle on the ground showing the location
accuracy, and a tiny glossy battery capsule badge attached to its rim (green and mostly full). Keep the
top-center-right of the slab (about 30 percent of the width, over the map surface) low and uncluttered
with no tall objects, and keep the lower-right of the slab uncluttered too, because floating info cards
are added there by code. Do NOT draw any card, label, banner or text. Everything is centered with at
least 6 percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy
and matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use
an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC);
tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent. It will
sit on a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the file chapter-1.png.
```

**Escena · oscuro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a deep
navy-lavender top surface (#262F63), a thick luminous indigo-to-violet side with a bright rim highlight,
and a soft violet glow spreading under it. On top, a stylized night city: rounded flat blocks in deep
navy (#20284E) separated by softly glowing blue-grey roads (#3A4785) with a faint dashed center line,
two deep teal parks (#1F6F5C) with several round glossy trees of different sizes, one deep blue pond
(#2A5FA8) with two lighter wave lines, small low rounded buildings with tiny warm yellow lit windows,
doors and awnings (a café with a striped awning, a school with a small flag, a little shop), crosswalks,
glowing street lamps, a park bench, a bus stop shelter, a small arched bridge over the pond, a round
fountain and a few tiny cars with lit headlights and a bicycle on the roads. Around the slab: one soft
glowing blue-grey cloud at the top-left, one glossy round compass (thick violet rim, dark navy face,
bright blue-violet needle) at the bottom-left corner overlapping the slab edge, and three glossy
spheres: a large violet one at the upper right, a blue one at the left and a small violet one at the
lower right. Scene: the circle of a family. Three avatar pins (orange, blue and pink) stand apart on the
tile and one larger violet pin with round glasses stands near the middle with three concentric flat
pulse rings on the ground around its base. A dotted violet route (#6D5DFC) links the orange pin to the
violet pin and the blue pin to the violet pin. A soft glowing circular zone drawn on the ground encloses
all four pins like a private area, and a small glossy round emblem medal (a heart on a violet disc, with
a tiny ribbon) hovers above the zone, representing the circle's emblem. Next to the violet pin a small
glossy invitation ticket stands on its edge, with a row of six empty rounded slots (the six-character
code, without any letters) and a small clock dial beside it (48 hours). Avatar pins are large glossy
teardrop location pins, each a thick colored rim around a friendly 3D illustrated avatar, like the app's
189 avatars: mostly different people (varied skin tones, hairstyles and ages, one with round glasses),
plus one fun character such as a friendly fox or a small round robot. Each pin has a small tail pointing
down, a soft colored glow on the ground, a faint translucent circle on the ground showing the location
accuracy, and a tiny glossy battery capsule badge attached to its rim (green and mostly full). Keep the
top-center-right of the slab (about 30 percent of the width, over the map surface) low and uncluttered
with no tall objects, and keep the lower-right of the slab uncluttered too, because floating info cards
are added there by code. Do NOT draw any card, label, banner or text. Everything is centered with at
least 6 percent empty margin on every side. Same soft clay-like 3D illustration, but a calm night
version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF
to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are buildings, cool
moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from pins, routes and
lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG with a
real transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard,
no floor, no backdrop, no big colored shape behind it, soft shadows and glows fading to fully
transparent. It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name the file
chapter-1-dark.png.
```

**Adorno · claro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
glossy violet shield with a white padlock standing on it, a small glossy invitation ticket with six
empty rounded slots leaning against the shield, a small clock dial badge, a tiny glossy emblem medal and
three small round avatar bubbles floating around it, and two green leaf sprigs at the sides. The podium
is a thick rounded disc in pale lavender with a bright rim highlight. The object fills about 80 percent
of the width. Everything is centered with at least 8 percent empty margin on every side. Soft clay-like
3D illustration with rounded geometry, glossy and matte pastel materials and gentle global illumination,
calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces
are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft
daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters, numbers or
logos. Output: a PNG with a real transparent background (alpha channel): only the illustration, nothing
behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it, soft shadows and
glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the
file chapter-1-deco.png.
```

**Adorno · oscuro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
glossy violet shield with a white padlock standing on it, a small glossy invitation ticket with six
empty rounded slots leaning against the shield, a small clock dial badge, a tiny glossy emblem medal and
three small round avatar bubbles floating around it, and two green leaf sprigs at the sides. The podium
is a thick rounded disc in deep indigo (#2B3560) with a luminous rim. The object fills about 80 percent
of the width. Everything is centered with at least 8 percent empty margin on every side. Same soft clay-
like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E and
#3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm
yellow where there are buildings, cool moonlight from the top-left, a soft indigo rim light on the edges
and gentle glows from pins, routes and lamps. Shadows are deep navy. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio
1:1, 2K. Name the file chapter-1-deco-dark.png.
```

## 5. `chapter-2` y `chapter-2-deco` · Paso 2: mira dónde está cada quien

Dos piezas para este paso de «Cómo funciona».

- `chapter-2`: la escena completa del lado izquierdo (mapa inclinado con sus pines, nube, brújula y esferas), proporción 4:3, PNG con transparencia. Archivos: `chapter-2.png` y `chapter-2-dark.png`.
- `chapter-2-deco`: el objeto de adorno que aparece abajo a la derecha, junto al texto, proporción 1:1, PNG con transparencia. Archivos: `chapter-2-deco.png` y `chapter-2-deco-dark.png`.

Las tarjetas con texto («En tiempo real», «Código», etc.) y los destellos los pone el código encima; por eso la escena deja libre esa zona.

**Escena · claro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a bright
white-lavender top surface, a thick translucent lavender-to-violet side with a bright rim highlight, and
a soft violet glow spreading under it. On top, a stylized city: rounded flat blocks in pale grey-
lavender (#E4E7FA) separated by cream-white roads with a faint dashed center line, two green parks
(#BDE8C6) with several round glossy trees of different sizes, one blue pond (#8EC5FF) with two light
wave lines, small low rounded buildings with tiny windows, doors and awnings (a café with a striped
awning, a school with a small flag, a little shop), crosswalks, tiny street lamps, a park bench, a bus
stop shelter, a small arched bridge over the pond, a round fountain and a few tiny cars and a bicycle on
the roads. Around the slab: one soft white cloud at the top-left, one glossy round compass (thick violet
rim, white face, blue-violet needle) at the bottom-left corner overlapping the slab edge, and three
glossy spheres: a large violet one at the upper right, a blue one at the left and a small violet one at
the lower right. Scene: live tracking. A long dotted violet route winds across the roads from the lower-
right corner of the tile to the upper-left, turning at three junctions, with small flat chevron markers
along it. One avatar pin (the one moving) stands at the start with motion streaks behind it, a pulse
ring, a translucent accuracy circle and a faint trail, with a tiny glossy car icon on the road next to
it. A second avatar pin stands near the middle of the route. A third avatar pin is shown in a stale
state: faded to grey, dim, with a tiny hourglass badge and no pulse. One larger glossy violet pin with a
round hole in its head and three concentric pulse rings stands at the destination, a little house with a
green roof. Small glossy signal arcs rise from each active pin. Avatar pins are large glossy teardrop
location pins, each a thick colored rim around a friendly 3D illustrated avatar, like the app's 189
avatars: mostly different people (varied skin tones, hairstyles and ages, one with round glasses), plus
one fun character such as a friendly fox or a small round robot. Each pin has a small tail pointing
down, a soft colored glow on the ground, a faint translucent circle on the ground showing the location
accuracy, and a tiny glossy battery capsule badge attached to its rim (green and mostly full). Keep the
top-center-right of the slab (about 30 percent of the width, over the map surface) low and uncluttered
with no tall objects, and keep the lower-right of the slab uncluttered too, because floating info cards
are added there by code. Do NOT draw any card, label, banner or text. Everything is centered with at
least 6 percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy
and matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use
an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC);
tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent. It will
sit on a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the file chapter-2.png.
```

**Escena · oscuro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a deep
navy-lavender top surface (#262F63), a thick luminous indigo-to-violet side with a bright rim highlight,
and a soft violet glow spreading under it. On top, a stylized night city: rounded flat blocks in deep
navy (#20284E) separated by softly glowing blue-grey roads (#3A4785) with a faint dashed center line,
two deep teal parks (#1F6F5C) with several round glossy trees of different sizes, one deep blue pond
(#2A5FA8) with two lighter wave lines, small low rounded buildings with tiny warm yellow lit windows,
doors and awnings (a café with a striped awning, a school with a small flag, a little shop), crosswalks,
glowing street lamps, a park bench, a bus stop shelter, a small arched bridge over the pond, a round
fountain and a few tiny cars with lit headlights and a bicycle on the roads. Around the slab: one soft
glowing blue-grey cloud at the top-left, one glossy round compass (thick violet rim, dark navy face,
bright blue-violet needle) at the bottom-left corner overlapping the slab edge, and three glossy
spheres: a large violet one at the upper right, a blue one at the left and a small violet one at the
lower right. Scene: live tracking. A long dotted violet route winds across the roads from the lower-
right corner of the tile to the upper-left, turning at three junctions, with small flat chevron markers
along it. One avatar pin (the one moving) stands at the start with motion streaks behind it, a pulse
ring, a translucent accuracy circle and a faint trail, with a tiny glossy car icon on the road next to
it. A second avatar pin stands near the middle of the route. A third avatar pin is shown in a stale
state: faded to grey, dim, with a tiny hourglass badge and no pulse. One larger glossy violet pin with a
round hole in its head and three concentric pulse rings stands at the destination, a little house with a
green roof. Small glossy signal arcs rise from each active pin. Avatar pins are large glossy teardrop
location pins, each a thick colored rim around a friendly 3D illustrated avatar, like the app's 189
avatars: mostly different people (varied skin tones, hairstyles and ages, one with round glasses), plus
one fun character such as a friendly fox or a small round robot. Each pin has a small tail pointing
down, a soft colored glow on the ground, a faint translucent circle on the ground showing the location
accuracy, and a tiny glossy battery capsule badge attached to its rim (green and mostly full). Keep the
top-center-right of the slab (about 30 percent of the width, over the map surface) low and uncluttered
with no tall objects, and keep the lower-right of the slab uncluttered too, because floating info cards
are added there by code. Do NOT draw any card, label, banner or text. Everything is centered with at
least 6 percent empty margin on every side. Same soft clay-like 3D illustration, but a calm night
version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF
to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are buildings, cool
moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from pins, routes and
lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG with a
real transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard,
no floor, no backdrop, no big colored shape behind it, soft shadows and glows fading to fully
transparent. It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name the file
chapter-2-dark.png.
```

**Adorno · claro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
glossy smartphone standing on it whose screen shows a tiny map with a route and a pin (no interface, no
text), a small glossy location pin with a translucent accuracy circle beside it, three curved signal
arcs, a tiny green live dot, a small glossy battery capsule badge and a small direction-arrow badge, and
two green leaf sprigs at the sides. The podium is a thick rounded disc in pale lavender with a bright
rim highlight. The object fills about 80 percent of the width. Everything is centered with at least 8
percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy and
matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use an
indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny
accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent. It will
sit on a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the file chapter-2-deco.png.
```

**Adorno · oscuro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
glossy smartphone standing on it whose screen shows a tiny map with a route and a pin (no interface, no
text), a small glossy location pin with a translucent accuracy circle beside it, three curved signal
arcs, a tiny green live dot, a small glossy battery capsule badge and a small direction-arrow badge, and
two green leaf sprigs at the sides. The podium is a thick rounded disc in deep indigo (#2B3560) with a
luminous rim. The object fills about 80 percent of the width. Everything is centered with at least 8
percent empty margin on every side. Same soft clay-like 3D illustration, but a calm night version: deep
navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on
the main objects, tiny lit windows in warm yellow where there are buildings, cool moonlight from the
top-left, a soft indigo rim light on the edges and gentle glows from pins, routes and lamps. Shadows are
deep navy. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent. It will
sit on a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file chapter-2-deco-dark.png.
```

## 6. `chapter-3` y `chapter-3-deco` · Paso 3: habla sin salir del mapa

Dos piezas para este paso de «Cómo funciona».

- `chapter-3`: la escena completa del lado izquierdo (mapa inclinado con sus pines, nube, brújula y esferas), proporción 4:3, PNG con transparencia. Archivos: `chapter-3.png` y `chapter-3-dark.png`.
- `chapter-3-deco`: el objeto de adorno que aparece abajo a la derecha, junto al texto, proporción 1:1, PNG con transparencia. Archivos: `chapter-3-deco.png` y `chapter-3-deco-dark.png`.

Las tarjetas con texto («En tiempo real», «Código», etc.) y los destellos los pone el código encima; por eso la escena deja libre esa zona.

**Escena · claro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a bright
white-lavender top surface, a thick translucent lavender-to-violet side with a bright rim highlight, and
a soft violet glow spreading under it. On top, a stylized city: rounded flat blocks in pale grey-
lavender (#E4E7FA) separated by cream-white roads with a faint dashed center line, two green parks
(#BDE8C6) with several round glossy trees of different sizes, one blue pond (#8EC5FF) with two light
wave lines, small low rounded buildings with tiny windows, doors and awnings (a café with a striped
awning, a school with a small flag, a little shop), crosswalks, tiny street lamps, a park bench, a bus
stop shelter, a small arched bridge over the pond, a round fountain and a few tiny cars and a bicycle on
the roads. Around the slab: one soft white cloud at the top-left, one glossy round compass (thick violet
rim, white face, blue-violet needle) at the bottom-left corner overlapping the slab edge, and three
glossy spheres: a large violet one at the upper right, a blue one at the left and a small violet one at
the lower right. Scene: the circle chatting. Four avatar pins (orange, blue, pink and violet) stand
close together around a round fountain on a cream plaza in the middle of the tile, with soft colored
glows on the ground and thin dotted routes linking each to the fountain. Floating above them at
different heights, like real chat content, are: a glossy voice-note capsule with a waveform and a play
triangle and a small round speed chip; a typing bubble with three dots; a rounded photo card with a
mountain-and-sun picture; a rounded video card with a play button; three little document tiles with
folded corners (red, blue and green, like PDF, Word and Excel, without letters); a round smiling-star
sticker; a small location card with a tiny map and a pin; and a tiny double-check mark badge in blue.
All of them are small, glossy and clearly separate, with no readable text. Avatar pins are large glossy
teardrop location pins, each a thick colored rim around a friendly 3D illustrated avatar, like the app's
189 avatars: mostly different people (varied skin tones, hairstyles and ages, one with round glasses),
plus one fun character such as a friendly fox or a small round robot. Each pin has a small tail pointing
down, a soft colored glow on the ground, a faint translucent circle on the ground showing the location
accuracy, and a tiny glossy battery capsule badge attached to its rim (green and mostly full). Keep the
top-center-right of the slab (about 30 percent of the width, over the map surface) low and uncluttered
with no tall objects, and keep the lower-right of the slab uncluttered too, because floating info cards
are added there by code. Do NOT draw any card, label, banner or text. Everything is centered with at
least 6 percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy
and matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use
an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC);
tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent. It will
sit on a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the file chapter-3.png.
```

**Escena · oscuro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a deep
navy-lavender top surface (#262F63), a thick luminous indigo-to-violet side with a bright rim highlight,
and a soft violet glow spreading under it. On top, a stylized night city: rounded flat blocks in deep
navy (#20284E) separated by softly glowing blue-grey roads (#3A4785) with a faint dashed center line,
two deep teal parks (#1F6F5C) with several round glossy trees of different sizes, one deep blue pond
(#2A5FA8) with two lighter wave lines, small low rounded buildings with tiny warm yellow lit windows,
doors and awnings (a café with a striped awning, a school with a small flag, a little shop), crosswalks,
glowing street lamps, a park bench, a bus stop shelter, a small arched bridge over the pond, a round
fountain and a few tiny cars with lit headlights and a bicycle on the roads. Around the slab: one soft
glowing blue-grey cloud at the top-left, one glossy round compass (thick violet rim, dark navy face,
bright blue-violet needle) at the bottom-left corner overlapping the slab edge, and three glossy
spheres: a large violet one at the upper right, a blue one at the left and a small violet one at the
lower right. Scene: the circle chatting. Four avatar pins (orange, blue, pink and violet) stand close
together around a round fountain on a cream plaza in the middle of the tile, with soft colored glows on
the ground and thin dotted routes linking each to the fountain. Floating above them at different
heights, like real chat content, are: a glossy voice-note capsule with a waveform and a play triangle
and a small round speed chip; a typing bubble with three dots; a rounded photo card with a mountain-and-
sun picture; a rounded video card with a play button; three little document tiles with folded corners
(red, blue and green, like PDF, Word and Excel, without letters); a round smiling-star sticker; a small
location card with a tiny map and a pin; and a tiny double-check mark badge in blue. All of them are
small, glossy and clearly separate, with no readable text. Avatar pins are large glossy teardrop
location pins, each a thick colored rim around a friendly 3D illustrated avatar, like the app's 189
avatars: mostly different people (varied skin tones, hairstyles and ages, one with round glasses), plus
one fun character such as a friendly fox or a small round robot. Each pin has a small tail pointing
down, a soft colored glow on the ground, a faint translucent circle on the ground showing the location
accuracy, and a tiny glossy battery capsule badge attached to its rim (green and mostly full). Keep the
top-center-right of the slab (about 30 percent of the width, over the map surface) low and uncluttered
with no tall objects, and keep the lower-right of the slab uncluttered too, because floating info cards
are added there by code. Do NOT draw any card, label, banner or text. Everything is centered with at
least 6 percent empty margin on every side. Same soft clay-like 3D illustration, but a calm night
version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF
to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are buildings, cool
moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from pins, routes and
lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG with a
real transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard,
no floor, no backdrop, no big colored shape behind it, soft shadows and glows fading to fully
transparent. It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name the file
chapter-3-dark.png.
```

**Adorno · claro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
stack of real chat content standing on it: a glossy voice-note capsule with a waveform, a photo card
with a mountain picture, a video card with a play button, three small document tiles (red, blue and
green, folded corners, no letters), a smiling-star sticker, a small double-check badge and two
overlapping speech bubbles (violet and pink), and two green leaf sprigs at the sides. The podium is a
thick rounded disc in pale lavender with a bright rim highlight. The object fills about 80 percent of
the width. Everything is centered with at least 8 percent empty margin on every side. Soft clay-like 3D
illustration with rounded geometry, glossy and matte pastel materials and gentle global illumination,
calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces
are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft
daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters, numbers or
logos. Output: a PNG with a real transparent background (alpha channel): only the illustration, nothing
behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it, soft shadows and
glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the
file chapter-3-deco.png.
```

**Adorno · oscuro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
stack of real chat content standing on it: a glossy voice-note capsule with a waveform, a photo card
with a mountain picture, a video card with a play button, three small document tiles (red, blue and
green, folded corners, no letters), a smiling-star sticker, a small double-check badge and two
overlapping speech bubbles (violet and pink), and two green leaf sprigs at the sides. The podium is a
thick rounded disc in deep indigo (#2B3560) with a luminous rim. The object fills about 80 percent of
the width. Everything is centered with at least 8 percent empty margin on every side. Same soft clay-
like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E and
#3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm
yellow where there are buildings, cool moonlight from the top-left, a soft indigo rim light on the edges
and gentle glows from pins, routes and lamps. Shadows are deep navy. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio
1:1, 2K. Name the file chapter-3-deco-dark.png.
```

## 7. `chapter-4` y `chapter-4-deco` · Paso 4: pausa cuando quieras

Dos piezas para este paso de «Cómo funciona».

- `chapter-4`: la escena completa del lado izquierdo (mapa inclinado con sus pines, nube, brújula y esferas), proporción 4:3, PNG con transparencia. Archivos: `chapter-4.png` y `chapter-4-dark.png`.
- `chapter-4-deco`: el objeto de adorno que aparece abajo a la derecha, junto al texto, proporción 1:1, PNG con transparencia. Archivos: `chapter-4-deco.png` y `chapter-4-deco-dark.png`.

Las tarjetas con texto («En tiempo real», «Código», etc.) y los destellos los pone el código encima; por eso la escena deja libre esa zona.

**Escena · claro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a bright
white-lavender top surface, a thick translucent lavender-to-violet side with a bright rim highlight, and
a soft violet glow spreading under it. On top, a stylized city: rounded flat blocks in pale grey-
lavender (#E4E7FA) separated by cream-white roads with a faint dashed center line, two green parks
(#BDE8C6) with several round glossy trees of different sizes, one blue pond (#8EC5FF) with two light
wave lines, small low rounded buildings with tiny windows, doors and awnings (a café with a striped
awning, a school with a small flag, a little shop), crosswalks, tiny street lamps, a park bench, a bus
stop shelter, a small arched bridge over the pond, a round fountain and a few tiny cars and a bicycle on
the roads. Around the slab: one soft white cloud at the top-left, one glossy round compass (thick violet
rim, white face, blue-violet needle) at the bottom-left corner overlapping the slab edge, and three
glossy spheres: a large violet one at the upper right, a blue one at the left and a small violet one at
the lower right. Scene: paused location. Three avatar pins (orange, blue and pink) stand normally with
glossy rims and glows. A fourth avatar pin in the middle of the tile is covered by a frosted translucent
glass dome (a smooth hemisphere with a bright rim highlight and a soft lavender haze inside), so its
colors look muted, its ring is dim and it has no pulse rings. Beside the dome, on the ground, a faint
dashed ghost outline of a pin marks its last known place. The dotted violet routes of the other pins
stop short of the dome. Floating next to the dome: a glossy toggle switch in the off position with a
small pause icon, four small round glass chips with icons for the pause lengths (a one-hour clock, an
eight-hour clock, a sunrise for until tomorrow and an infinity sign), and a small crescent moon with two
stars. Chat bubbles keep floating normally around the other pins, showing that chats stay active. Avatar
pins are large glossy teardrop location pins, each a thick colored rim around a friendly 3D illustrated
avatar, like the app's 189 avatars: mostly different people (varied skin tones, hairstyles and ages, one
with round glasses), plus one fun character such as a friendly fox or a small round robot. Each pin has
a small tail pointing down, a soft colored glow on the ground, a faint translucent circle on the ground
showing the location accuracy, and a tiny glossy battery capsule badge attached to its rim (green and
mostly full). Keep the top-center-right of the slab (about 30 percent of the width, over the map
surface) low and uncluttered with no tall objects, and keep the lower-right of the slab uncluttered too,
because floating info cards are added there by code. Do NOT draw any card, label, banner or text.
Everything is centered with at least 6 percent empty margin on every side. Soft clay-like 3D
illustration with rounded geometry, glossy and matte pastel materials and gentle global illumination,
calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces
are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft
daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters, numbers or
logos. Output: a PNG with a real transparent background (alpha channel): only the illustration, nothing
behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it, soft shadows and
glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the
file chapter-4.png.
```

**Escena · oscuro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a deep
navy-lavender top surface (#262F63), a thick luminous indigo-to-violet side with a bright rim highlight,
and a soft violet glow spreading under it. On top, a stylized night city: rounded flat blocks in deep
navy (#20284E) separated by softly glowing blue-grey roads (#3A4785) with a faint dashed center line,
two deep teal parks (#1F6F5C) with several round glossy trees of different sizes, one deep blue pond
(#2A5FA8) with two lighter wave lines, small low rounded buildings with tiny warm yellow lit windows,
doors and awnings (a café with a striped awning, a school with a small flag, a little shop), crosswalks,
glowing street lamps, a park bench, a bus stop shelter, a small arched bridge over the pond, a round
fountain and a few tiny cars with lit headlights and a bicycle on the roads. Around the slab: one soft
glowing blue-grey cloud at the top-left, one glossy round compass (thick violet rim, dark navy face,
bright blue-violet needle) at the bottom-left corner overlapping the slab edge, and three glossy
spheres: a large violet one at the upper right, a blue one at the left and a small violet one at the
lower right. Scene: paused location. Three avatar pins (orange, blue and pink) stand normally with
glossy rims and glows. A fourth avatar pin in the middle of the tile is covered by a frosted translucent
glass dome (a smooth hemisphere with a bright rim highlight and a soft lavender haze inside), so its
colors look muted, its ring is dim and it has no pulse rings. Beside the dome, on the ground, a faint
dashed ghost outline of a pin marks its last known place. The dotted violet routes of the other pins
stop short of the dome. Floating next to the dome: a glossy toggle switch in the off position with a
small pause icon, four small round glass chips with icons for the pause lengths (a one-hour clock, an
eight-hour clock, a sunrise for until tomorrow and an infinity sign), and a small crescent moon with two
stars. Chat bubbles keep floating normally around the other pins, showing that chats stay active. Avatar
pins are large glossy teardrop location pins, each a thick colored rim around a friendly 3D illustrated
avatar, like the app's 189 avatars: mostly different people (varied skin tones, hairstyles and ages, one
with round glasses), plus one fun character such as a friendly fox or a small round robot. Each pin has
a small tail pointing down, a soft colored glow on the ground, a faint translucent circle on the ground
showing the location accuracy, and a tiny glossy battery capsule badge attached to its rim (green and
mostly full). Keep the top-center-right of the slab (about 30 percent of the width, over the map
surface) low and uncluttered with no tall objects, and keep the lower-right of the slab uncluttered too,
because floating info cards are added there by code. Do NOT draw any card, label, banner or text.
Everything is centered with at least 6 percent empty margin on every side. Same soft clay-like 3D
illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a
brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm yellow where
there are buildings, cool moonlight from the top-left, a soft indigo rim light on the edges and gentle
glows from pins, routes and lamps. Shadows are deep navy. The image has no text, letters, numbers or
logos. Output: a PNG with a real transparent background (alpha channel): only the illustration, nothing
behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it, soft shadows and
glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name the
file chapter-4-dark.png.
```

**Adorno · claro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
large glossy frosted-glass disc standing on it showing two rounded violet pause bars, a glossy toggle
switch in the off position, four small round glass chips (a one-hour clock, an eight-hour clock, a
sunrise and an infinity sign), a small crescent moon and two stars, and two green leaf sprigs at the
sides. The podium is a thick rounded disc in pale lavender with a bright rim highlight. The object fills
about 80 percent of the width. Everything is centered with at least 8 percent empty margin on every
side. Soft clay-like 3D illustration with rounded geometry, glossy and matte pastel materials and gentle
global illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5
to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue
and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio
1:1, 2K. Name the file chapter-4-deco.png.
```

**Adorno · oscuro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
large glossy frosted-glass disc standing on it showing two rounded violet pause bars, a glossy toggle
switch in the off position, four small round glass chips (a one-hour clock, an eight-hour clock, a
sunrise and an infinity sign), a small crescent moon and two stars, and two green leaf sprigs at the
sides. The podium is a thick rounded disc in deep indigo (#2B3560) with a luminous rim. The object fills
about 80 percent of the width. Everything is centered with at least 8 percent empty margin on every
side. Same soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces
in #20284E and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit
windows in warm yellow where there are buildings, cool moonlight from the top-left, a soft indigo rim
light on the edges and gentle glows from pins, routes and lamps. Shadows are deep navy. The image has no
text, letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only
the illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind
it, soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect
ratio 1:1, 2K. Name the file chapter-4-deco-dark.png.
```

## 8. `chapter-5` y `chapter-5-deco` · Paso 5: siete días, ni uno más

Dos piezas para este paso de «Cómo funciona».

- `chapter-5`: la escena completa del lado izquierdo (mapa inclinado con sus pines, nube, brújula y esferas), proporción 4:3, PNG con transparencia. Archivos: `chapter-5.png` y `chapter-5-dark.png`.
- `chapter-5-deco`: el objeto de adorno que aparece abajo a la derecha, junto al texto, proporción 1:1, PNG con transparencia. Archivos: `chapter-5-deco.png` y `chapter-5-deco-dark.png`.

Las tarjetas con texto («En tiempo real», «Código», etc.) y los destellos los pone el código encima; por eso la escena deja libre esa zona.

**Escena · claro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a bright
white-lavender top surface, a thick translucent lavender-to-violet side with a bright rim highlight, and
a soft violet glow spreading under it. On top, a stylized city: rounded flat blocks in pale grey-
lavender (#E4E7FA) separated by cream-white roads with a faint dashed center line, two green parks
(#BDE8C6) with several round glossy trees of different sizes, one blue pond (#8EC5FF) with two light
wave lines, small low rounded buildings with tiny windows, doors and awnings (a café with a striped
awning, a school with a small flag, a little shop), crosswalks, tiny street lamps, a park bench, a bus
stop shelter, a small arched bridge over the pond, a round fountain and a few tiny cars and a bicycle on
the roads. Around the slab: one soft white cloud at the top-left, one glossy round compass (thick violet
rim, white face, blue-violet needle) at the bottom-left corner overlapping the slab edge, and three
glossy spheres: a large violet one at the upper right, a blue one at the left and a small violet one at
the lower right. Scene: seven days of history. Seven thin dotted violet routes cross the map from the
same house to different places, drawn with decreasing opacity (the newest is bright and clearly visible,
the oldest almost transparent and dissolving into tiny sparkles), like trails fading with time. Two
avatar pins (orange and blue) stand at the ends of the brightest routes. Floating along the lower edge
of the slab, a row of seven glossy day discs fades from bright violet to nearly transparent, the last
one breaking into sparkles. Near the lower-right of the tile stand a glossy translucent hourglass of
rounded glass with violet sand, a small glossy cloud-download box with a down arrow (export your data)
and a small glossy trash bin with sparkles (delete your data). Avatar pins are large glossy teardrop
location pins, each a thick colored rim around a friendly 3D illustrated avatar, like the app's 189
avatars: mostly different people (varied skin tones, hairstyles and ages, one with round glasses), plus
one fun character such as a friendly fox or a small round robot. Each pin has a small tail pointing
down, a soft colored glow on the ground, a faint translucent circle on the ground showing the location
accuracy, and a tiny glossy battery capsule badge attached to its rim (green and mostly full). Keep the
top-center-right of the slab (about 30 percent of the width, over the map surface) low and uncluttered
with no tall objects, and keep the lower-right of the slab uncluttered too, because floating info cards
are added there by code. Do NOT draw any card, label, banner or text. Everything is centered with at
least 6 percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy
and matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use
an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC);
tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent. It will
sit on a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the file chapter-5.png.
```

**Escena · oscuro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a deep
navy-lavender top surface (#262F63), a thick luminous indigo-to-violet side with a bright rim highlight,
and a soft violet glow spreading under it. On top, a stylized night city: rounded flat blocks in deep
navy (#20284E) separated by softly glowing blue-grey roads (#3A4785) with a faint dashed center line,
two deep teal parks (#1F6F5C) with several round glossy trees of different sizes, one deep blue pond
(#2A5FA8) with two lighter wave lines, small low rounded buildings with tiny warm yellow lit windows,
doors and awnings (a café with a striped awning, a school with a small flag, a little shop), crosswalks,
glowing street lamps, a park bench, a bus stop shelter, a small arched bridge over the pond, a round
fountain and a few tiny cars with lit headlights and a bicycle on the roads. Around the slab: one soft
glowing blue-grey cloud at the top-left, one glossy round compass (thick violet rim, dark navy face,
bright blue-violet needle) at the bottom-left corner overlapping the slab edge, and three glossy
spheres: a large violet one at the upper right, a blue one at the left and a small violet one at the
lower right. Scene: seven days of history. Seven thin dotted violet routes cross the map from the same
house to different places, drawn with decreasing opacity (the newest is bright and clearly visible, the
oldest almost transparent and dissolving into tiny sparkles), like trails fading with time. Two avatar
pins (orange and blue) stand at the ends of the brightest routes. Floating along the lower edge of the
slab, a row of seven glossy day discs fades from bright violet to nearly transparent, the last one
breaking into sparkles. Near the lower-right of the tile stand a glossy translucent hourglass of rounded
glass with violet sand, a small glossy cloud-download box with a down arrow (export your data) and a
small glossy trash bin with sparkles (delete your data). Avatar pins are large glossy teardrop location
pins, each a thick colored rim around a friendly 3D illustrated avatar, like the app's 189 avatars:
mostly different people (varied skin tones, hairstyles and ages, one with round glasses), plus one fun
character such as a friendly fox or a small round robot. Each pin has a small tail pointing down, a soft
colored glow on the ground, a faint translucent circle on the ground showing the location accuracy, and
a tiny glossy battery capsule badge attached to its rim (green and mostly full). Keep the top-center-
right of the slab (about 30 percent of the width, over the map surface) low and uncluttered with no tall
objects, and keep the lower-right of the slab uncluttered too, because floating info cards are added
there by code. Do NOT draw any card, label, banner or text. Everything is centered with at least 6
percent empty margin on every side. Same soft clay-like 3D illustration, but a calm night version: deep
navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on
the main objects, tiny lit windows in warm yellow where there are buildings, cool moonlight from the
top-left, a soft indigo rim light on the edges and gentle glows from pins, routes and lamps. Shadows are
deep navy. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent. It will
sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name the file chapter-5-dark.png.
```

**Adorno · claro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
glossy white calendar block standing on it (violet header, a row of seven small rounded day tiles, the
first one faded and almost transparent), a small hourglass, a glossy cloud-download box with a down
arrow, a small glossy trash bin and a small shield with a padlock, and two green leaf sprigs at the
sides. The podium is a thick rounded disc in pale lavender with a bright rim highlight. The object fills
about 80 percent of the width. Everything is centered with at least 8 percent empty margin on every
side. Soft clay-like 3D illustration with rounded geometry, glossy and matte pastel materials and gentle
global illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5
to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue
and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio
1:1, 2K. Name the file chapter-5-deco.png.
```

**Adorno · oscuro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
glossy white calendar block standing on it (violet header, a row of seven small rounded day tiles, the
first one faded and almost transparent), a small hourglass, a glossy cloud-download box with a down
arrow, a small glossy trash bin and a small shield with a padlock, and two green leaf sprigs at the
sides. The podium is a thick rounded disc in deep indigo (#2B3560) with a luminous rim. The object fills
about 80 percent of the width. Everything is centered with at least 8 percent empty margin on every
side. Same soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces
in #20284E and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit
windows in warm yellow where there are buildings, cool moonlight from the top-left, a soft indigo rim
light on the edges and gentle glows from pins, routes and lamps. Shadows are deep navy. The image has no
text, letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only
the illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind
it, soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect
ratio 1:1, 2K. Name the file chapter-5-deco-dark.png.
```

percent of the width. Everything is centered with at least 8 percent empty margin on every side. Soft
clay-like 3D illustration with rounded geometry, glossy and matte pastel materials and gentle global
illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to
#7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and
pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text, letters,
numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio
1:1, 2K. Name the file chapter-3-deco.png.
```

**Adorno · oscuro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with two
overlapping glossy speech bubbles (violet and pink) standing on it, a small glossy microphone, a little
photo card with a mountain picture and a small heart badge, plus two green leaf sprigs at the sides. The
podium is a thick rounded disc in deep indigo (#2B3560) with a luminous rim. The object fills about 80
percent of the width. Everything is centered with at least 8 percent empty margin on every side. Same
soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces in #20284E
and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in
warm yellow where there are buildings, cool moonlight from the top-left, a soft indigo rim light on the
edges and gentle glows from pins, routes and lamps. Shadows are deep navy. The image has no text,
letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #0F1429. Aspect ratio
1:1, 2K. Name the file chapter-3-deco-dark.png.
```

## 7. `chapter-4` y `chapter-4-deco` · Paso 4: pausa cuando quieras

Dos piezas para este paso de «Cómo funciona».

- `chapter-4`: la escena completa del lado izquierdo (mapa inclinado con sus pines, nube, brújula y esferas), proporción 4:3, PNG con transparencia. Archivos: `chapter-4.png` y `chapter-4-dark.png`.
- `chapter-4-deco`: el objeto de adorno que aparece abajo a la derecha, junto al texto, proporción 1:1, PNG con transparencia. Archivos: `chapter-4-deco.png` y `chapter-4-deco-dark.png`.

Las tarjetas con texto («En tiempo real», «Código», etc.) y los destellos los pone el código encima; por eso la escena deja libre esa zona.

**Escena · claro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a bright
white-lavender top surface, a thick translucent lavender-to-violet side with a bright rim highlight, and
a soft violet glow spreading under it. On top, a stylized city: rounded flat blocks in pale grey-
lavender (#E4E7FA) separated by cream-white roads with a faint dashed center line, two green parks
(#BDE8C6) with several round glossy trees of different sizes, one blue pond (#8EC5FF) with two light
wave lines, and small low rounded buildings with tiny windows. Around the slab: one soft white cloud at
the top-left, one glossy round compass (thick violet rim, white face, blue-violet needle) at the bottom-
left corner overlapping the slab edge, and three glossy spheres: a large violet one at the upper right,
a blue one at the left and a small violet one at the lower right. Scene: three avatar pins (orange, blue
and pink) stand normally with glossy rims and glows. A fourth avatar pin in the middle of the tile is
covered by a frosted translucent glass dome (a smooth hemisphere with a bright rim highlight and a soft
lavender haze inside), so its colors look muted and its ring is dim and has no pulse rings. The dotted
violet routes of the other pins stop short of the dome. A small crescent moon and two tiny stars float
above the dome. Avatar pins are large glossy teardrop location pins, each a thick colored rim around a
friendly illustrated portrait of a different person (varied skin tones and hairstyles, one with round
glasses), with a small tail pointing down and a soft colored glow on the ground. Keep the top-center-
right of the slab (about 30 percent of the width, over the map surface) low and uncluttered with no tall
objects, and keep the lower-right of the slab uncluttered too, because floating info cards are added
there by code. Do NOT draw any card, label, banner or text. Everything is centered with at least 6
percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry, glossy and
matte pastel materials and gentle global illumination, calm, premium and friendly. Main objects use an
indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny
accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft indigo-tinted
shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real transparent
background (alpha channel): only the illustration, nothing behind it, no checkerboard, no floor, no
backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent. It will
sit on a page colored #F6F6FB. Aspect ratio 4:3, 2K. Name the file chapter-4.png.
```

**Escena · oscuro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a deep
navy-lavender top surface (#262F63), a thick luminous indigo-to-violet side with a bright rim highlight,
and a soft violet glow spreading under it. On top, a stylized night city: rounded flat blocks in deep
navy (#20284E) separated by softly glowing blue-grey roads (#3A4785) with a faint dashed center line,
two deep teal parks (#1F6F5C) with several round glossy trees of different sizes, one deep blue pond
(#2A5FA8) with two lighter wave lines, and small low rounded buildings with tiny warm yellow lit
windows. Around the slab: one soft glowing blue-grey cloud at the top-left, one glossy round compass
(thick violet rim, dark navy face, bright blue-violet needle) at the bottom-left corner overlapping the
slab edge, and three glossy spheres: a large violet one at the upper right, a blue one at the left and a
small violet one at the lower right. Scene: three avatar pins (orange, blue and pink) stand normally
with glossy rims and glows. A fourth avatar pin in the middle of the tile is covered by a frosted
translucent glass dome (a smooth hemisphere with a bright rim highlight and a soft lavender haze
inside), so its colors look muted and its ring is dim and has no pulse rings. The dotted violet routes
of the other pins stop short of the dome. A small crescent moon and two tiny stars float above the dome.
Avatar pins are large glossy teardrop location pins, each a thick colored rim around a friendly
illustrated portrait of a different person (varied skin tones and hairstyles, one with round glasses),
with a small tail pointing down and a soft colored glow on the ground. Keep the top-center-right of the
slab (about 30 percent of the width, over the map surface) low and uncluttered with no tall objects, and
keep the lower-right of the slab uncluttered too, because floating info cards are added there by code.
Do NOT draw any card, label, banner or text. Everything is centered with at least 6 percent empty margin
on every side. Same soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429),
surfaces in #20284E and #3A4785, a brighter violet gradient (#8B93FF to #A78BFA) on the main objects,
tiny lit windows in warm yellow where there are buildings, cool moonlight from the top-left, a soft
indigo rim light on the edges and gentle glows from pins, routes and lamps. Shadows are deep navy. The
image has no text, letters, numbers or logos. Output: a PNG with a real transparent background (alpha
channel): only the illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big
colored shape behind it, soft shadows and glows fading to fully transparent. It will sit on a page
colored #0F1429. Aspect ratio 4:3, 2K. Name the file chapter-4-dark.png.
```

**Adorno · claro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
large glossy frosted-glass disc standing on it showing two rounded violet pause bars, a small crescent
moon and two stars beside it, and two green leaf sprigs at the sides. The podium is a thick rounded disc
in pale lavender with a bright rim highlight. The object fills about 80 percent of the width. Everything
is centered with at least 8 percent empty margin on every side. Soft clay-like 3D illustration with
rounded geometry, glossy and matte pastel materials and gentle global illumination, calm, premium and
friendly. Main objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender
(#EEF2FF and #A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-
left, soft indigo-tinted shadows. The image has no text, letters, numbers or logos. Output: a PNG with a
real transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard,
no floor, no backdrop, no big colored shape behind it, soft shadows and glows fading to fully
transparent. It will sit on a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the file
chapter-4-deco.png.
```

**Adorno · oscuro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
large glossy frosted-glass disc standing on it showing two rounded violet pause bars, a small crescent
moon and two stars beside it, and two green leaf sprigs at the sides. The podium is a thick rounded disc
in deep indigo (#2B3560) with a luminous rim. The object fills about 80 percent of the width. Everything
is centered with at least 8 percent empty margin on every side. Same soft clay-like 3D illustration, but
a calm night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet
gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are
buildings, cool moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from
pins, routes and lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output:
a PNG with a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, no big colored shape behind it, soft shadows and glows fading to
fully transparent. It will sit on a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file
chapter-4-deco-dark.png.
```

## 8. `chapter-5` y `chapter-5-deco` · Paso 5: siete días, ni uno más

Dos piezas para este paso de «Cómo funciona».

- `chapter-5`: la escena completa del lado izquierdo (mapa inclinado con sus pines, nube, brújula y esferas), proporción 4:3, PNG con transparencia. Archivos: `chapter-5.png` y `chapter-5-dark.png`.
- `chapter-5-deco`: el objeto de adorno que aparece abajo a la derecha, junto al texto, proporción 1:1, PNG con transparencia. Archivos: `chapter-5-deco.png` y `chapter-5-deco-dark.png`.

Las tarjetas con texto («En tiempo real», «Código», etc.) y los destellos los pone el código encima; por eso la escena deja libre esa zona.

**Escena · claro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a bright
white-lavender top surface, a thick translucent lavender-to-violet side with a bright rim highlight, and
a soft violet glow spreading under it. On top, a stylized city: rounded flat blocks in pale grey-
lavender (#E4E7FA) separated by cream-white roads with a faint dashed center line, two green parks
(#BDE8C6) with several round glossy trees of different sizes, one blue pond (#8EC5FF) with two light
wave lines, and small low rounded buildings with tiny windows. Around the slab: one soft white cloud at
the top-left, one glossy round compass (thick violet rim, white face, blue-violet needle) at the bottom-
left corner overlapping the slab edge, and three glossy spheres: a large violet one at the upper right,
a blue one at the left and a small violet one at the lower right. Scene: seven thin dotted violet routes
cross the map from the same house to different places, drawn with decreasing opacity (the newest is
bright and clearly visible, the oldest almost transparent), like trails fading with time. Two avatar
pins (orange and blue) stand at the ends of the brightest routes, and a small glossy translucent
hourglass of rounded glass with violet sand stands near the lower-right of the tile. Avatar pins are
large glossy teardrop location pins, each a thick colored rim around a friendly illustrated portrait of
a different person (varied skin tones and hairstyles, one with round glasses), with a small tail
pointing down and a soft colored glow on the ground. Keep the top-center-right of the slab (about 30
percent of the width, over the map surface) low and uncluttered with no tall objects, and keep the
lower-right of the slab uncluttered too, because floating info cards are added there by code. Do NOT
draw any card, label, banner or text. Everything is centered with at least 6 percent empty margin on
every side. Soft clay-like 3D illustration with rounded geometry, glossy and matte pastel materials and
gentle global illumination, calm, premium and friendly. Main objects use an indigo-to-violet gradient
(#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and #A5B4FC); tiny accents of coral, emerald,
sky blue and pink. Soft daylight from the top-left, soft indigo-tinted shadows. The image has no text,
letters, numbers or logos. Output: a PNG with a real transparent background (alpha channel): only the
illustration, nothing behind it, no checkerboard, no floor, no backdrop, no big colored shape behind it,
soft shadows and glows fading to fully transparent. It will sit on a page colored #F6F6FB. Aspect ratio
4:3, 2K. Name the file chapter-5.png.
```

**Escena · oscuro**

```text
One rounded isometric map tile fills about 78 percent of the width and is seen from above at a 35 degree
angle, turned slightly so its front-left corner is nearest. The tile is a thick glossy slab: a deep
navy-lavender top surface (#262F63), a thick luminous indigo-to-violet side with a bright rim highlight,
and a soft violet glow spreading under it. On top, a stylized night city: rounded flat blocks in deep
navy (#20284E) separated by softly glowing blue-grey roads (#3A4785) with a faint dashed center line,
two deep teal parks (#1F6F5C) with several round glossy trees of different sizes, one deep blue pond
(#2A5FA8) with two lighter wave lines, and small low rounded buildings with tiny warm yellow lit
windows. Around the slab: one soft glowing blue-grey cloud at the top-left, one glossy round compass
(thick violet rim, dark navy face, bright blue-violet needle) at the bottom-left corner overlapping the
slab edge, and three glossy spheres: a large violet one at the upper right, a blue one at the left and a
small violet one at the lower right. Scene: seven thin dotted violet routes cross the map from the same
house to different places, drawn with decreasing opacity (the newest is bright and clearly visible, the
oldest almost transparent), like trails fading with time. Two avatar pins (orange and blue) stand at the
ends of the brightest routes, and a small glossy translucent hourglass of rounded glass with violet sand
stands near the lower-right of the tile. Avatar pins are large glossy teardrop location pins, each a
thick colored rim around a friendly illustrated portrait of a different person (varied skin tones and
hairstyles, one with round glasses), with a small tail pointing down and a soft colored glow on the
ground. Keep the top-center-right of the slab (about 30 percent of the width, over the map surface) low
and uncluttered with no tall objects, and keep the lower-right of the slab uncluttered too, because
floating info cards are added there by code. Do NOT draw any card, label, banner or text. Everything is
centered with at least 6 percent empty margin on every side. Same soft clay-like 3D illustration, but a
calm night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet
gradient (#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are
buildings, cool moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from
pins, routes and lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output:
a PNG with a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, no big colored shape behind it, soft shadows and glows fading to
fully transparent. It will sit on a page colored #0F1429. Aspect ratio 4:3, 2K. Name the file
chapter-5-dark.png.
```

**Adorno · claro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
glossy white calendar block standing on it (violet header, seven small rounded day tiles in a row, the
first one faded and almost transparent), a small hourglass beside it, a small glossy violet download-
arrow badge, and two green leaf sprigs at the sides. The podium is a thick rounded disc in pale lavender
with a bright rim highlight. The object fills about 80 percent of the width. Everything is centered with
at least 8 percent empty margin on every side. Soft clay-like 3D illustration with rounded geometry,
glossy and matte pastel materials and gentle global illumination, calm, premium and friendly. Main
objects use an indigo-to-violet gradient (#4F46E5 to #7C3AED); surfaces are soft lavender (#EEF2FF and
#A5B4FC); tiny accents of coral, emerald, sky blue and pink. Soft daylight from the top-left, soft
indigo-tinted shadows. The image has no text, letters, numbers or logos. Output: a PNG with a real
transparent background (alpha channel): only the illustration, nothing behind it, no checkerboard, no
floor, no backdrop, no big colored shape behind it, soft shadows and glows fading to fully transparent.
It will sit on a page colored #F6F6FB. Aspect ratio 1:1, 2K. Name the file chapter-5-deco.png.
```

**Adorno · oscuro**

```text
A single small decorative object, centered and floating slightly above the ground, in the same
illustration style as a premium app landing page. Accent object: a round pale-lavender podium with a
glossy white calendar block standing on it (violet header, seven small rounded day tiles in a row, the
first one faded and almost transparent), a small hourglass beside it, a small glossy violet download-
arrow badge, and two green leaf sprigs at the sides. The podium is a thick rounded disc in deep indigo
(#2B3560) with a luminous rim. The object fills about 80 percent of the width. Everything is centered
with at least 8 percent empty margin on every side. Same soft clay-like 3D illustration, but a calm
night version: deep navy mood (#0F1429), surfaces in #20284E and #3A4785, a brighter violet gradient
(#8B93FF to #A78BFA) on the main objects, tiny lit windows in warm yellow where there are buildings,
cool moonlight from the top-left, a soft indigo rim light on the edges and gentle glows from pins,
routes and lamps. Shadows are deep navy. The image has no text, letters, numbers or logos. Output: a PNG
with a real transparent background (alpha channel): only the illustration, nothing behind it, no
checkerboard, no floor, no backdrop, no big colored shape behind it, soft shadows and glows fading to
fully transparent. It will sit on a page colored #0F1429. Aspect ratio 1:1, 2K. Name the file
chapter-5-deco-dark.png.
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
out-of-focus glass spheres. Very shallow depth of field, subtle and quiet. Among the tiles, tiny glossy details hint at real app features, small and quiet and only on the right side: a voice-note capsule with a waveform, a photo card, a shield with a padlock, a small battery capsule beside a pin, an hourglass and a round emblem medal. No avatar pins larger than a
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
corner, and four or five out-of-focus glass spheres. Very shallow depth of field, subtle and quiet. Among the tiles, tiny glossy details hint at real app features, small and quiet and only on the right side: a voice-note capsule with a waveform, a photo card, a shield with a padlock, a small battery capsule beside a pin, an hourglass and a round emblem medal. No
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
point sparkles float nearby. Floating around the phone at different depths, like real app moments: a glossy round avatar pin with a small battery capsule badge, a glossy voice-note capsule with a waveform and a play triangle, a rounded photo card with a mountain picture, three small document tiles with folded corners (red, blue and green, no letters) and a glossy shield with a padlock. The phone is about 82 percent of the height, with at least 8 percent empty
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
hover outside it at the upper right and lower left. Three tiny four-point sparkles float nearby. Floating around the phone at different depths, like real app moments: a glossy round avatar pin with a small battery capsule badge, a glossy voice-note capsule with a waveform and a play triangle, a rounded photo card with a mountain picture, three small document tiles with folded corners (red, blue and green, no letters) and a glossy shield with a padlock. The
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
there. Scatter small glossy details that hint at real app features, never in the empty areas: voice-note capsules, photo cards, document tiles with folded corners, a shield with a padlock, battery capsules beside pins, an hourglass and round emblem medals. Soft clay-like 3D illustration with rounded geometry, matte pastel materials and gentle global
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
there. Scatter small glossy details that hint at real app features, never in the empty areas: voice-note capsules, photo cards, document tiles with folded corners, a shield with a padlock, battery capsules beside pins, an hourglass and round emblem medals. Same soft clay-like 3D illustration, but a calm night version: deep navy mood (#0F1429), surfaces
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
