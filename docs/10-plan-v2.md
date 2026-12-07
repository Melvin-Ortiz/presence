# Plan de la v2

Objetivo: pasar de una v1 funcional a una app lista para el mercado. Parte de los comentarios del dueño tras probar el APK (7 dic 2026). Las reglas de siempre se mantienen: costo cero, sin cuenta de Apple Developer, Expo SDK 58 y Supabase Free.

## Bloques

Cada bloque va en su propia rama y su propio PR, con pruebas, `tsc`, lint y documentación.

| # | Bloque | Qué incluye | Estado |
|---|--------|-------------|--------|
| 1 | Ubicación (v1.0.1) | Arreglo de "no me veo en el mapa", aviso y diálogo para encender la ubicación, ubicación al abrir la app (D24) | PR abierto |
| 2 | Sistema de diseño | Tokens claro/oscuro, tipografía Inter, iconos, componentes base, hápticos | Este PR |
| 3 | Rediseño de pantallas | Todas las pantallas con el sistema de diseño; modo oscuro activado | Pendiente |
| 4 | Onboarding guiado | Bienvenida en pasos con ilustraciones, progreso y permisos explicados uno a uno | Pendiente |
| 5 | Mapa interactivo | Botones flotantes, centrar en mí y en el círculo, hoja inferior deslizable con miembros, marcadores animados, selector de círculo | Pendiente |
| 6 | Perfil y ajustes | Avatar (foto o emoji), estado, tema claro/oscuro/sistema, panel de ajustes completo | Pendiente |
| 7 | Chats avanzados | Emojis, reacciones, responder a un mensaje, fotos, indicador de escritura y de leído | Pendiente |
| 8 | Robustez | Errores de red, reintentos, sin conexión, diferencias Android/iPhone, pruebas en dispositivos | Pendiente |

## Sistema de diseño

Código en `src/ui/`:

- `theme.ts`: tokens.
- `ThemeProvider.tsx`: `useTheme()`, que da el tema activo.
- `components.tsx`: componentes.
- `fonts.ts`: carga de Inter.
- `haptics.ts`: vibración ligera al tocar.

**Dirección visual.** Cercana y confiable. Índigo como color de marca, con un degradado índigo a violeta en las acciones principales. Grises fríos (slate), mucho aire, esquinas redondeadas (12, 16 y 24) y sombras suaves.

**Colores.** Hay una paleta clara y una oscura con los mismos nombres (`background`, `surface`, `text`, `muted`, `primary`, `danger`, `ok`, `warn`…). Cada par de texto y fondo que usan los componentes cumple AA (4,5:1). `theme.test.ts` lo comprueba en las dos paletas. El semáforo (verde, ámbar, rojo) siempre va acompañado de texto, nunca solo color.

**Tipografía.** Inter (400, 500, 600 y 700) va empaquetada con la app con `@expo-google-fonts/inter`, sin red. Variantes: `display`, `title`, `heading`, `subheading`, `body`, `bodyStrong`, `label`, `caption` y `overline`. Si la fuente no carga, se usa la del sistema.

**Iconos.** Ionicons (`@expo/vector-icons`), incluidos en Expo y gratuitos.

**Componentes.**

| Componente | Uso |
|------------|-----|
| `Text`, `Title`, `Body`, `ErrorText` | Textos |
| `Screen`, `Card`, `Section`, `Divider` | Estructura |
| `Button` | Variantes primario (degradado), secundario, fantasma y peligro; tamaños `sm`, `md` y `lg`; icono y estado de carga |
| `IconButton` | Botón redondo; con `floating` lleva fondo difuminado (`expo-blur`) para ir sobre el mapa |
| `Badge`, `CountBadge` | Etiquetas y contadores de no leídos |
| `ListRow`, `SwitchRow`, `Segmented` | Filas de ajustes y selectores |
| `Field` | Campo con icono, ayuda y error |
| `Avatar` | Foto o iniciales; anillo del color del miembro y punto de estado (en vivo, desactualizado, apagado) |
| `Loading`, `EmptyState`, `Skeleton` | Estados de carga y vacíos |

**Modo oscuro.** Los componentes ya leen el tema activo. La app sigue fijada en claro (`userInterfaceStyle: 'light'`) hasta que el bloque 3 pase todas las pantallas a `useTheme()`. Las pantallas de la v1 importan `colors` de forma estática, y ese valor es la paleta clara. En el bloque 6 se añade la opción Sistema, Claro u Oscuro.

**Accesibilidad.**
- Áreas táctiles de al menos 44 pt.
- Cada botón e icono lleva `accessibilityLabel`.
- `Segmented` se anuncia como grupo de opciones.
- Los esqueletos se ocultan al lector de pantalla.

## Costos

Todo lo usado es gratuito y de código abierto: las fuentes con licencia OFL e iconos y librerías de Expo. Publicar en tiendas sí cuesta (Apple 99 USD al año, Google Play 25 USD una vez). Es decisión del dueño y no hace falta para la v2, que se sigue instalando como APK e instalación lateral (docs/06).
