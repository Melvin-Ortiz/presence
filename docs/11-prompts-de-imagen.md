# Prompts para ilustraciones e iconos

Prompts listos para pegar en un generador de imágenes gratuito (por ejemplo Microsoft Designer /
Bing Image Creator, Ideogram o Leonardo en su plan gratuito). Están en inglés porque así los
generadores siguen mejor las instrucciones. Cada bloque dice **dónde va** la imagen, **qué tamaño
y formato** pedir y **cómo se integra**.

Hoy la app dibuja estas ilustraciones con código (`OnboardingHero`, `HeroIcon`), así que funciona
sin imágenes. Si generas alguna, guárdala en `assets/images/illustrations/` con el nombre indicado
y avísame: la conecto en la pantalla correspondiente, con su versión clara y oscura.

## Estilo común (añádelo al final de cada prompt de ilustración)

```text
Style: modern flat 3D illustration, soft clay-like shapes, gentle gradients, rounded geometry,
subtle soft shadows, no outlines. Palette: indigo #4F46E5, violet #7C3AED, soft lavender #EEF0FF,
mint green #22C55E accents, warm coral #F97316 accents, white. Clean, friendly, premium mobile-app
look, plenty of negative space, centered composition. No text, no letters, no logos, no UI
screenshots, no watermark. Transparent background.
```

Para la **versión oscura**, cambia la última frase por:

```text
Same illustration adapted for dark mode: deep navy background #0B1020 removed (transparent), shapes
slightly brighter and more saturated, soft violet glow around the main object.
```

Formato para todas las ilustraciones: **PNG con fondo transparente, 1200 × 1000 px**. Si el
generador no da transparencia, pide fondo blanco liso y quítalo con remove.bg (gratis).

---

## 1. Onboarding (3 pantallas de presentación)

Archivo: `onboarding-1.png`, `onboarding-2.png`, `onboarding-3.png` (+ `-dark`).

**1 · «Mira dónde está tu gente»**

```text
A tilted isometric city map tile floating in space, soft streets and a small park, with four
round avatar pins of different friendly people (diverse, simple faces) standing on the map; one
large violet location pin in the center with a soft pulsing glow ring around it.
```

**2 · «Conversa sin salir del mapa»**

```text
Two overlapping rounded chat bubbles (one violet gradient, one white) floating above a small
isometric map tile with a location pin; a tiny heart reaction and a thumbs-up emoji bubble pop
out of the chat bubbles; playful but calm.
```

**3 · «Tú tienes el control»**

```text
A large rounded shield with a violet gradient and a white checkmark, a small pause toggle switch
and a location pin resting beside it, surrounded by a soft protective glow ring; conveys privacy
and control, calm and trustworthy.
```

## 2. Estados vacíos

Formato: PNG transparente, **800 × 640 px**. Se muestran a unos 160 px de alto sobre la tarjeta.

| Archivo                  | Pantalla                               | Prompt                                                                                                                                              |
| ------------------------ | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `empty-circles.png`      | Mis círculos sin círculos              | `Three empty rounded seats arranged in a circle around a small glowing violet location pin, with a floating "+" bubble inviting someone to join.`   |
| `empty-chats.png`        | Chats sin conversaciones               | `A single empty rounded chat bubble with three soft dots, resting on a tiny isometric map tile, a paper plane gliding nearby.`                       |
| `empty-search.png`       | Chats: búsqueda sin resultados         | `A friendly magnifying glass looking at an empty rounded card, a few tiny sparkles, nothing found but cheerful.`                                    |
| `empty-group-people.png` | Nuevo grupo sin personas               | `Two small avatar silhouettes connected by a dotted line to an empty third spot, inviting to add people.`                                           |
| `empty-map.png`          | Mapa: «Tu mapa está listo» (sin nadie) | `A clean isometric map tile with a single violet pin and a dashed circle around it waiting for others, a small paper invitation card floating up.` |

## 3. Encabezado de inicio de sesión y registro

Archivo: `auth-header.png` (+ `-dark`), PNG transparente **1200 × 700 px**.

```text
Wide banner illustration: a gentle curved horizon of a stylized city map with soft streets, three
small location pins of different colors connected by thin dotted arcs to a central glowing violet
pin, small clouds, feeling of connection between people who care about each other.
```

## 4. Avisos con ntfy

Archivo: `ntfy-guide.png` (+ `-dark`), PNG transparente **800 × 640 px**.

```text
A phone floating at a slight angle with a single rounded notification card sliding down from the
top (blank lines instead of text), a small bell with a soft ring wave, and a violet location pin
badge on the notification.
```

---

## 5. Logo e icono de la app

El icono es un **cambio nativo**: necesita subir `version` en `package.json` y un APK/IPA nuevo
(EAS Update no lo cambia en teléfonos ya instalados). Genera primero el símbolo y, cuando te guste,
te preparo todos los tamaños.

**Símbolo (prompt base)**

```text
App icon symbol for "Presence", a private location-sharing app for family and friends: a bold,
simple location pin whose inner hole is formed by two overlapping circles (two people together),
smooth indigo-to-violet gradient (#4F46E5 to #7C3AED), white negative space, subtle soft inner
highlight, perfectly centered, geometric and minimal, recognizable at 48 px. Flat vector style, no
text, no letters, no mockup, no device frame, no background shadow.
```

Archivos que necesita `app.config.ts` (ya están referenciados, solo hay que reemplazarlos):

| Archivo en `assets/images/`      | Tamaño        | Qué debe tener                                                                                                                                              |
| -------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `icon.png`                       | 1024 × 1024   | Icono completo: fondo con degradado índigo → violeta que llena el cuadrado, símbolo en blanco centrado ocupando ~60 %. Sin transparencia ni esquinas redondeadas (iOS las pone). |
| `android-icon-foreground.png`    | 1024 × 1024   | Solo el símbolo en blanco, fondo transparente, dentro del círculo central de 66 % (zona segura del icono adaptable).                                      |
| `android-icon-background.png`    | 1024 × 1024   | Solo el degradado índigo → violeta, sin símbolo.                                                                                                            |
| `android-icon-monochrome.png`    | 1024 × 1024   | El símbolo en un solo color (blanco o negro) sobre transparente, misma zona segura. Android 13+ lo tiñe con el color del tema.                             |
| `splash-icon.png`                | 1024 × 1024   | Símbolo en blanco sobre transparente. Al cambiarlo, el fondo del splash pasa de `#208AEF` a `#4F46E5`.                                                     |
| `favicon.png`                    | 48 × 48       | Versión reducida de `icon.png`.                                                                                                                             |

Prompt para el **icono completo** (`icon.png`):

```text
Square 1024x1024 app icon, full-bleed smooth diagonal gradient from indigo #4F46E5 (top-left) to
violet #7C3AED (bottom-right), with a centered white location pin symbol whose inner hole is two
overlapping circles, occupying about 60 percent of the canvas, very subtle soft glow behind the
symbol. Flat, minimal, no text, no rounded corners, no device mockup.
```
