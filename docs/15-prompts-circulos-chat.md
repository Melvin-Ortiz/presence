# Prompts de arte: perfil, círculos, fondos de chat y stickers

Arte que piden los ajustes de diciembre. Usa el mismo estilo que `13-prompts-estados-vacios.md` (3D suave, mate, sin contornos, **sin resplandor violeta**). Genera cada grupo completo antes de pasarlo: se integran por lotes.

Cada prompt termina con su bloque técnico, que no se negocia: tamaño exacto, formato y fondo. Pega el prompt tal cual.

---

## 1. Fondo de la cabecera del perfil (Ajustes)

Va detrás de tu foto, tu nombre y "En vivo / Editar" en Ajustes. Hoy usa el arte genérico `headerSettings`. Clave: `headerProfile`.

`header-profile.png` · tema claro · `header-profile-dark.png` · tema oscuro

```text
Wide decorative header backdrop for a profile card in a location-sharing app. Abstract and calm:
three or four large, soft, overlapping rounded shapes (pill shapes and circles, like gentle hills
of light) flowing from the right edge toward the center, in tints of #EEF2FF, #E0E7FF and #C7D2FE,
with one small map-pin silhouette and two thin dotted route lines in #A5B4FC woven between the
shapes on the right third. The left 45 percent of the image must stay almost empty and very light
(#F7F7FB to #EEF2FF), because a profile photo and a name are placed there on top. No text, no
letters, no faces, no people, no logos. Rendering: modern soft 3D, clay-like matte material,
smooth gradients, no outlines, no textures, no noise. Soft diffuse light from the top-left; shadows
are cool indigo (#4F46E5 at 10 percent) and very soft. Technical: exactly 1200 x 520 pixels, PNG-24,
opaque, fully filled to every edge (no transparency, no border, no vignette, no frame), the
bottom 15 percent fades evenly into the solid color #F7F7FB.
```

Para la versión oscura, cambia la paleta por `#111827`, `#1E1B4B`, `#312E81` y los detalles por `#6366F1`, deja vacío el 45 % izquierdo en `#0B1020` y funde el 15 % inferior en `#0B1020`.

---

## 2. Imágenes de círculo (lote de 6)

Se eligen al crear o editar un círculo, como los avatares. Van recortadas en círculo y en cuadrado redondeado, así que el motivo debe quedar centrado. Claves: `circle-01` a `circle-06`.

Temas del lote: 1 casa (familia), 2 balón (deporte), 3 mochila (escuela), 4 maleta (viaje), 5 taza de café (amigos), 6 maletín (trabajo).

`circle-01.png` … `circle-06.png`

```text
Square badge artwork for a group (a "circle") in a location-sharing app. Subject: one single
friendly object, [OBJETO: a small house with a round window and a chimney], centered, occupying
about 56 percent of the canvas width, seen from the front at a 20 degree angle above. Background:
a smooth full-bleed gradient that fills the whole square, from [COLOR A: #FDE68A] at the top-left
to [COLOR B: #FCA5A5] at the bottom-right, with a very subtle large soft circle of lighter tint
behind the object. Object colors harmonize with the background and use one accent from: coral
#F97316, emerald #10B981, sky #0EA5E9, pink #EC4899, indigo #4F46E5. Rendering: modern soft 3D,
clay-like matte material, rounded geometry, no outlines, no textures, no noise, no text, no
letters, no faces. Soft light from the top-left; short, soft shadow under the object. Composition:
the object must stay fully inside the central circle that touches the four edges (it will be
cropped to a circle), with at least 18 percent margin to that circle. Technical: exactly 512 x 512
pixels, PNG-24, opaque, gradient filling every pixel to the edges, no border, no frame, no vignette.
```

Pares de color para cada uno: 1 `#FDE68A` → `#FCA5A5` · 2 `#BBF7D0` → `#6EE7B7` · 3 `#BFDBFE` → `#A5B4FC` · 4 `#BAE6FD` → `#99F6E4` · 5 `#FED7AA` → `#FBCFE8` · 6 `#E2E8F0` → `#C7D2FE`.

---

## 3. Fondos de chat (lote de 4, claro y oscuro)

Se suman a Colores, Degradados y Animados en **Fondo del chat**. Las burbujas van encima: el fondo debe ser de bajo contraste. Claves: `chat-bg-01` a `chat-bg-04`.

Temas: 1 mapa de calles suave, 2 doodles de lugares (casa, café, árbol, pin), 3 olas y puntos (ondas de ubicación), 4 constelaciones de pines conectados.

`chat-bg-01.png` (claro) · `chat-bg-01-dark.png` (oscuro), y así hasta el 04.

```text
Seamless, low-contrast wallpaper for the background of a chat screen. Pattern: [TEMA: a soft
abstract street map with rounded blocks, thin roads and a few tiny map pins], evenly spread over
the whole image with no focal point, drawn as flat rounded shapes in tints only two to six percent
darker than the base color. Base color: #EEF0F6. Pattern colors: #E3E7F2 and #DCE1EE, with at most
one in twelve elements in a pale accent (#D1FAE5, #E0F2FE or #FCE7F3). Everything must look quiet
behind chat bubbles: no strong shapes, no high contrast, no text, no letters, no faces, no logos.
Flat 2D, no 3D, no shadows, no outlines, no noise, no texture. The pattern must tile seamlessly
on all four edges. Technical: exactly 1080 x 1920 pixels, PNG-24, opaque, filled edge to edge, no
border, no frame, no vignette.
```

Para la versión oscura: base `#0B1020` y dibujo en `#121933` y `#172040`; acento en `#1E293B`.

---

## 4. Stickers (paquete inicial de 12)

Para el selector de stickers del chat. Personaje propio de Presence: un pin de ubicación redondo, con brazos cortos, en el degradado de la marca. Claves: `sticker-01` a `sticker-12`.

Expresiones: 1 saludo ("hola"), 2 ya llegué (con bandera de meta), 3 voy en camino (corriendo), 4 te espero (mira el reloj), 5 corazón, 6 risa, 7 pulgar arriba, 8 duda (signo de pregunta), 9 dormido (zzz), 10 fiesta (confeti), 11 abrazo, 12 lo siento (gota de sudor).

`sticker-01.png` … `sticker-12.png`

```text
Chat sticker of an original mascot: a round, chubby map-location pin character with a short
pointed bottom, a soft face made only of two small oval eyes in #1E1B4B and a tiny smile, two
short rounded arms and no legs. Body in the gradient #4F46E5 (top-left) to #7C3AED (bottom-right),
with a small round #FFFFFF highlight on the upper left of the head. Pose and expression:
[EXPRESIÓN: waving hello with the right arm raised, eyes happily closed as two upward arcs]. Small
props allowed only when the expression needs them, in accent colors coral #F97316, emerald
#10B981, sky #0EA5E9 or pink #EC4899. No text, no letters, no speech bubbles with words. Rendering:
modern soft 3D, clay-like matte material, rounded geometry, no outlines, no textures, no noise.
A thick #FFFFFF sticker border of 10 px follows the whole silhouette (including props). Technical:
exactly 512 x 512 pixels, PNG-32 with alpha (RGBA), fully transparent background outside the white
border, no shadow outside the border, no checkerboard drawn into the pixels, subject centered with
at least 6 percent transparent margin on every side.
```

---

## Cómo entregarlos

Pásalos en un ZIP por grupo, con los nombres exactos. Yo los optimizo (sin perder calidad), los registro con su clave y los conecto: cabecera del perfil en Ajustes, imágenes en crear/editar círculo, fondos en **Fondo del chat** y stickers en el selector.
