# Capturas y arte de la tienda

Las capturas se toman de la app real con datos de prueba (círculo «Familia» con 4 personas
ficticias). Nunca con datos reales de nadie. No se suben al repositorio: se guardan fuera y se
cargan en la consola de la tienda.

## Medidas

| Pieza                        | Google Play                                  | App Store                          |
| ---------------------------- | -------------------------------------------- | ---------------------------------- |
| Ícono                        | 512 × 512 px, PNG-32, máx. 1 MB              | 1024 × 1024 px, sin transparencia  |
| Gráfico destacado            | 1024 × 500 px, JPEG o PNG-24 sin alfa         | No existe                          |
| Capturas de teléfono         | 2 a 8, vertical (sale de la app a 1080 × 1920 o más) | Se exige el tamaño de iPhone más grande vigente: verificar en App Store Connect |

El ícono sale de `assets/images/icon.png`, exportado a cada tamaño sin cambiar el diseño.

## Las 6 capturas

Cada una lleva un título arriba, en el tema claro, con el fondo de marca (prompt abajo).
Títulos de 3 a 5 palabras, sin cortar línea.

| #   | Pantalla                             | Título                          |
| --- | ------------------------------------ | ------------------------------- |
| 1   | Mapa con 4 personas y sus halos      | Mira dónde está tu gente        |
| 2   | Detalle de una persona en el mapa    | Con la hora de cada punto       |
| 3   | Pausa con las 4 opciones             | Tú decides cuándo               |
| 4   | Chat del círculo con nota de voz     | Chatea sin salir del mapa       |
| 5   | Mis círculos                         | Un círculo para cada grupo      |
| 6   | Privacidad y datos                   | Tus datos, bajo tu control      |

## Prompts de arte

Mismo estilo que `docs/11-prompts-de-imagen.md`: 3D suave tipo arcilla, degradado primario
`#4F46E5` → `#7C3AED`, acentos coral, esmeralda, celeste y rosa en piezas chicas, sin texto.

### Gráfico destacado (Google Play)

`feature-graphic.png` · 1024 × 500

```text
Wide banner illustration for a private location-sharing app, exactly 1024 x 500 pixels, PNG-24
with no transparency. Background: smooth diagonal gradient from #4F46E5 at the top-left to
#7C3AED at the bottom-right, with two very soft large circular glows in #A5B4FC at 18 percent
opacity behind the right half. Right half: one isometric map tile, a rounded-square slab in true
isometric projection, 46 percent of the banner height wide, top surface #EEF0F6, sides #3730A3,
with white roads, a small park patch in #BBF7D0 and a small pond in #BAE6FD. On the tile, four
round avatar pins with rings in coral #F97316, emerald #10B981, sky #0EA5E9 and pink #EC4899,
each holding a flat minimal cartoon person bust with diverse skin tones and hair, and one larger
central location pin in white with three soft pulse rings around its base. Thin dotted arcs in
#C7D2FE link the central pin to each avatar. Left half: empty calm gradient space, kept clear for
the app name that will be added later as live text; no letters, no words, no logos anywhere in
the image. Keep every element at least 60 px from all edges. Rendering style: modern soft 3D
illustration, clay-like matte material, rounded geometry, smooth gradients, no outlines, no
textures, no noise. Soft daylight from the top-left, short indigo-tinted soft shadows. Bright,
friendly, premium.
```

### Fondo de las capturas

`screenshot-background.png` · 1290 × 2796 (se recorta para cada tamaño)

```text
Vertical background for app store screenshots, exactly 1290 x 2796 pixels, PNG-24 with no
transparency. Smooth vertical gradient from #EEF2FF at the top to #FFFFFF at 55 percent of the
height. Two very large, very soft blurred circles: one in #A5B4FC at 25 percent opacity centered
near the top-right corner with a radius of 45 percent of the width, one in #C4B5FD at 18 percent
opacity centered near the left edge at 35 percent of the height with a radius of 35 percent of
the width. In the top 22 percent of the canvas leave a clean area with no shapes, reserved for a
title added later as live text. Scatter five tiny four-point sparkle stars in #A5B4FC, 1.5
percent of the width each, only in the lower 70 percent. No text, no letters, no device frames,
no people, no textures, no noise. Clean, airy, calm.
```

### Ilustración de soporte (opcional, para la ayuda web)

`help-hero.png` · 1200 × 800, transparente

```text
Illustration for a help center header of a private location-sharing app. Center: a rounded
speech bubble in soft 3D, 40 percent of the canvas width, filled with the gradient #4F46E5 to
#7C3AED, with three white dots inside. Behind it, slightly to the left, a smaller rounded card in
#EEF0F6 with a small location pin in coral #F97316 on it. In front, at the bottom-right, a small
round life-buoy ring in white with four sky #0EA5E9 segments. Three tiny sparkle stars in
#A5B4FC around the group. Rendering style: modern soft 3D, clay-like matte, rounded geometry,
smooth gradients, no outlines, no textures. Soft light from the top-left, short indigo-tinted
soft shadows. Technical: exactly 1200 x 800 pixels, PNG-32 with full transparency outside the
illustration, no painted background, no text.
```

## Fuentes

- Google Play, recursos de vista previa (ícono, gráfico destacado, capturas):
  https://support.google.com/googleplay/android-developer/answer/9866151
- Google Play, ficha de la tienda: https://support.google.com/googleplay/android-developer/answer/1078870
