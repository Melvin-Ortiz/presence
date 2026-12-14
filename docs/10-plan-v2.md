# Plan de la v2

Objetivo: pasar de una v1 funcional a una app lista para el mercado. Parte de los comentarios del dueño tras probar el APK (7 dic 2026). Las reglas de siempre se mantienen: costo cero, sin cuenta de Apple Developer, Expo SDK 58 y Supabase Free.

## Bloques

Cada bloque va en su propia rama y su propio PR, con pruebas, `tsc`, lint y documentación.

| # | Bloque | Qué incluye | Estado |
|---|--------|-------------|--------|
| 1 | Ubicación (v1.0.1) | Arreglo de "no me veo en el mapa", aviso y diálogo para encender la ubicación, ubicación al abrir la app (D24) | PR abierto |
| 2 | Sistema de diseño | Tokens claro/oscuro, tipografía Inter, iconos, componentes base, hápticos | PR abierto |
| 3 | Rediseño de pantallas | Todas las pantallas con el sistema de diseño; modo oscuro activado | PR abierto |
| 4 | Onboarding guiado | Bienvenida en pasos con ilustraciones, progreso y permisos explicados uno a uno | PR abierto |
| 5 | Mapa interactivo | Botones flotantes, centrar en mí y en el círculo, hoja inferior deslizable con miembros, marcadores animados, selector de círculo | PR abierto |
| 6 | Perfil y ajustes | Avatar (foto o emoji), estado, tema claro/oscuro/sistema, panel de ajustes completo | Este PR |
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

**Modo oscuro.** Desde el bloque 3, la app sigue el modo del teléfono (`userInterfaceStyle: 'automatic'`). Todas las pantallas leen el tema con `useTheme()` o `makeStyles()`. El mapa usa el estilo `dark` de OpenFreeMap en modo oscuro y `liberty` en claro. En el bloque 6 se añade la opción Sistema, Claro u Oscuro.

**Estilos con tema.** `makeStyles((t) => ({...}))` crea un `StyleSheet` por tema y lo guarda en caché. Las pantallas no deben importar `colors` de forma estática; ese valor queda solo por compatibilidad.

## Rediseño de pantallas (bloque 3)

| Pantalla | Cambios |
|----------|---------|
| Entrar y Crear cuenta | Cabecera con degradado y logotipo, formulario en una hoja elevada, campos con icono, teclado que no tapa el botón |
| Mapa | Selector de círculo en una píldora, estado "En vivo"/"En pausa", botones flotantes difuminados (chats con contador, círculos, ajustes), bandeja inferior con avatares, punto de estado y "Ver a todos"; marcadores con forma de pin |
| Tarjeta de miembro | Avatar con anillo y estado, dirección, detalles y acciones en mosaicos (Escribir, Cómo llegar, Centrar) |
| Círculos | Lista en sección con esqueletos de carga, estado vacío ilustrado, detalle con cabecera, tarjeta de invitación con el código grande y miembros en lista |
| Chats | Avatares por conversación (iniciales o icono de grupo), contador de no leídos, burbujas redondeadas con cola, compositor con botón de ubicación y de enviar con icono |
| Ajustes | Tarjeta de perfil, secciones Ubicación, Comunidad y Cuenta, interruptores en fila y versión de la app |
| Perfil | Foto grande con botón de cámara, muestras de color con marca de selección |
| Pausa, permisos y avisos (ntfy) | Cabeceras con icono de estado, opciones en lista, pasos numerados en tarjetas, semáforo en forma de píldora con texto |

**Accesibilidad.**
- Áreas táctiles de al menos 44 pt.
- Cada botón e icono lleva `accessibilityLabel`.
- `Segmented` se anuncia como grupo de opciones.
- Los esqueletos se ocultan al lector de pantalla.

## Onboarding guiado (bloque 4)

Lógica en `src/features/onboarding/flow.ts`, con pruebas; pantalla en `src/app/(app)/onboarding.tsx`.

1. **Bienvenida**: tres pantallas, una para el mapa en vivo, otra para el chat del círculo y otra para la privacidad. Cada una lleva un icono grande sobre el degradado, un texto corto y puntos de posición. Se puede saltar.
2. **Permisos**: un permiso por pantalla, con su icono, "Permiso X de N" y la explicación del catálogo (docs/03, sin textos nuevos). Botones "Continuar" y "Ahora no". Los permisos que un diálogo anterior ya concedió se saltan.
3. **Resumen**: "¡Todo listo!", el semáforo de cada permiso y un atajo a "Configurar avisos" (ntfy). Al terminar se pide encender la ubicación si está apagada (D24).

Arriba hay una barra de progreso animada que cubre todo el recorrido. Las transiciones usan las animaciones de entrada de Reanimated, y un permiso concedido da una vibración de éxito.

## Mapa interactivo (bloque 5)

| Función | Detalle |
|---------|---------|
| Marcadores que se deslizan | Cada ubicación nueva anima el pin desde la anterior en 0,9 s (`useGlide`). Los saltos de más de 2 km no se animan |
| Pulso "en vivo" | Un anillo del color del miembro se expande detrás de quien tiene ubicación reciente y no está en pausa |
| Velocidad | Insignia de bici por encima de ~9 km/h y de coche por encima de ~25 km/h (`movementIcon`) |
| Hoja inferior deslizable | Plegada muestra los avatares. Al arrastrarla o tocar el asa muestra la lista con estado, distancia a ti ("a 1,2 km") y batería. Orden: tú primero, después por cercanía (`trayOrder`) |
| Seguir a alguien | "Seguir" en la tarjeta mantiene a esa persona centrada mientras se mueve. Se desactiva al mover el mapa con el dedo o con la píldora "Siguiendo a…" |
| Botones del mapa | "Centrar en mí" y "Pantalla completa" flotan sobre la hoja. Hay brújula para volver al norte |
| Selector de círculo | Menú animado desde la píldora superior |

Toda la geometría (distancias, interpolación, orden) es pura y tiene pruebas en `src/features/map/geo.test.ts`. Gestos con `react-native-gesture-handler` 3 (`usePanGesture`) y animaciones con Reanimated 4, ya incluidos en Expo 58.

## Perfil y ajustes (bloque 6)

**Perfil.**
- Avatar de tres tipos: **Foto** de la galería, **Emoji** (32 opciones sobre tu color) o **Iniciales**.
- **Estado** visible para tu círculo, de hasta 60 caracteres, con atajos: En casa, En el trabajo, Estudiando, Manejando, Haciendo ejercicio, Durmiendo y No molestar.
- El estado aparece en la tarjeta y en la lista del mapa, y el emoji en todos los avatares.
- Migración `20261208000000_profile_v2.sql`: añade `avatar_emoji` y `status_text` a `profiles`, con límites. Valen las mismas políticas RLS (cada quien edita solo su fila y solo los compañeros de círculo la leen). Pruebas en `supabase/tests/70_profile_v2_test.sql`.

**Ajustes.**
- **Apariencia**: tema Sistema, Claro u Oscuro, y vibración al tocar. Las dos preferencias se guardan solo en el teléfono (`src/ui/preferences.ts`).
- **Cuenta**: correo, **Cambiar contraseña** (con `supabase.auth.updateUser`, sin cerrar la sesión), Cerrar sesión y Eliminar cuenta.
- **Acerca de**: versión, resumen de privacidad y créditos (OpenStreetMap, OpenFreeMap, Inter y ntfy).

## Chats avanzados (bloque 7)

- **Reacciones**: mantén pulsado un mensaje y elige ❤️ 👍 😂 😮 😢 🙏. Aparecen bajo la burbuja con su número; tocar una reacción la pone o la quita.
- **Responder**: la cita del mensaje original aparece dentro de la burbuja y, mientras escribes, encima del cuadro de texto.
- **Fotos**: el botón ＋ abre "Foto" (selector del sistema, sin permiso de fotos, calidad 0,7, máximo 5 MB) y "Mi ubicación". La lista de chats muestra "📷 Foto", y la notificación dice "Ana envió una foto", sin la imagen.
- **Emojis**: el botón de la carita abre una barra con 30 emojis frecuentes; el teclado del sistema tiene el resto.
- **Copiar** texto y **Eliminar para todos** (solo mensajes propios; borrado suave, que también borra el archivo de la foto).
- Migración `20261208010000_chat_v2.sql`: `messages.reply_to` (el trigger comprueba que sea del mismo chat), foto con `path` obligatorio, bucket privado `chat-media` y tabla `message_reactions`, todo con RLS. Pruebas en `supabase/tests/80_chat_v2_test.sql`.

## Robustez en Android e iPhone (bloque 8)

Detalle técnico en [02-arquitectura.md](02-arquitectura.md), "Sin conexión y errores".

- Aviso flotante **sin conexión**. Al volver la red, todo se reanuda solo y se envían las ubicaciones guardadas.
- **Reintentos inteligentes**: solo cuando el fallo es pasajero, como mucho 3, cada vez más espaciados.
- **Ninguna petición se queda colgada**: máximo 20 s, o 90 s para subir una foto, y después un mensaje claro.
- **Pantalla de error con Reintentar** en lugar de que la app se cierre.
- **Teclado en Android**: el cuadro del chat y los formularios ya no quedan tapados por el teclado (Android es *edge-to-edge* desde el SDK 58).
- Si el selector de fotos falla, se muestra el error en vez de no hacer nada. Si falla la sesión guardada, la app no se queda en la pantalla de carga.

Lista para probar en los dos teléfonos:
1. Modo avión con el mapa abierto: aparece el aviso; al quitarlo, desaparece y el mapa se actualiza.
2. Modo avión, caminar un poco y quitarlo: tus puntos llegan sin abrir otra pantalla.
3. Escribir en el chat en Android: el cuadro de texto queda justo encima del teclado.
4. Registro e inicio de sesión con el teclado abierto: el botón se puede alcanzar.
5. Enviar una foto con mala cobertura: termina o muestra un error en menos de 90 s.

## Rediseño del mapa (pantalla principal)

Primera entrega de los rediseños por pantalla. El mapa ocupa toda la pantalla y todo lo demás
flota encima sin taparse entre sí.

- **Encabezado** (`MapHeader`): a la izquierda está la píldora del círculo, que abre un selector con
  los círculos y "Gestionar círculos". A la derecha, la píldora "En vivo" o "En pausa", con texto
  e icono además del color; abre la pantalla de pausa.
- **Avisos en el mapa** (`MapBanners`): las tarjetas forman parte del diseño de la pantalla, así
  que empujan los controles hacia abajo en vez de tapar la interfaz.
  - "Sin conexión · N ubicaciones pendientes" o "Enviando…".
  - "Nueva versión lista", que reinicia la app al tocarla.
  - En `/` se ocultan los avisos globales `OfflineBanner` y `UpdateBanner`, para no duplicarlos.
- **Controles laterales** (`MapControl`): Chats (con el contador de no leídos), Miembros (abre o
  cierra el panel) y Ajustes. Llevan icono y palabra, y el tamaño de letra tiene un máximo para que
  no se corten.
- **Centrar en mí / Pantalla completa** (`MapFab`): suben con el panel y desaparecen cuando el panel
  cubre el mapa.
- **Panel de miembros** (`MemberSheet`): sustituye a la hoja anterior y a la tarjeta flotante.
  - Tiene tres alturas (recogido, media y completa), calculadas con `sheetSnaps` a partir de su
    contenido. Un círculo de una persona no abre un panel vacío a pantalla completa.
  - Se arrastra desde la parte superior, con impulso y vibración al soltarlo.
  - Recogido, muestra "N miembros", "Ver todos", los avatares y la fila de la persona en foco
    (la seleccionada o tú).
  - Esa fila incluye estado, lugar o dirección, la hora de la última actualización y los chips de
    presencia y batería.
  - Al seleccionar a alguien se añaden sus detalles y sus acciones:
    - Centrar, Seguir, Chat y Ruta para otro miembro.
    - Centrar, Pausar y Perfil para ti.
  - Desplegado, muestra "Miembros del círculo" con el resumen de quién comparte y filas de 72 px.
- **Marcadores**: solo tu marcador late, para que el mapa no se llene de animaciones. El
  seleccionado crece un 12 % y lleva un halo con su color.
- **Lógica pura y probada** en `presentation.ts`: etiquetas, presencia, batería, alturas del panel
  y ajuste al soltar.

## Rediseño de ajustes

Segunda entrega. Es una pantalla independiente del mapa: sus componentes están en
`src/features/settings/` y no modifica componentes compartidos.

- **Perfil**: tarjeta con el degradado de marca. Muestra la foto con su estado, el nombre, tu
  estado personal y si compartes la ubicación o está en pausa. Toda la tarjeta abre la edición
  del perfil.
- **Secciones**: cada una tiene icono, título y línea. Las tarjetas tienen filas de al menos
  72 px, con el icono en una caja de 44 px y separadores alineados con el texto. La fila completa
  es la zona táctil, también en las que tienen interruptor.
- **Ubicación**:
  - Pausa.
  - Ahorro de batería. Su descripción se genera con los intervalos reales de `modeOptions`, así
    que no puede quedar desactualizada. Si el servicio no acepta el cambio, el interruptor
    vuelve a su valor anterior.
  - Estado de permisos. Muestra un resumen real (`permissionSummary`) y nunca indica que todo
    está bien antes de leer los permisos.
- **Comunidad**: Mis círculos y Avisos de mensajes. La explicación de ntfy sigue en su pantalla
  de detalle.
- **Apariencia**: un selector de tres partes iguales en el que la opción activa se marca con
  superficie, borde y color. Debajo, el interruptor "Vibración al tocar".
- **Cuenta**:
  - El correo es solo informativo, ocupa hasta tres líneas y se puede reintentar si no carga.
  - Cambiar contraseña.
  - Cerrar sesión, en tono neutro y sin confirmación, igual que antes.
  - "Eliminar cuenta" va en una tarjeta aparte con su aviso debajo y pide confirmación con
    "¿Eliminar cuenta?".
- **Acerca de**: muestra la versión leída de `expo-constants`.
- **Lo que no se añadió**: el prototipo incluía notificaciones del sistema, privacidad y
  seguridad, invitar amigos y una campana en la cabecera. No se añadieron porque no existen en
  la app y no se debe inventar funciones.

## Rediseño del detalle de círculo

Tercera entrega. Combina lo mejor de los dos prototipos con los datos y las reglas reales.

- **Identidad del círculo**:
  - Icono con el color de marca, el nombre y "Compartiendo ubicación y chats".
  - Contador de personas con singular y plural correctos.
  - No incluye el lápiz de editar, la descripción ni el menú "…", porque no existen ni en el
    backend ni en la app.
- **Tarjeta de invitación** (solo para administradores; el resto ve una nota):
  - Al abrir la pantalla lee el código vigente de la base de datos con `fetchActiveInvite`. La
    política de RLS de `circle_invites` solo permite leerlo a quien administra el círculo.
  - Si hay un código vigente, la tarjeta muestra:
    - el código en grande y el botón de copiar;
    - la caducidad real ("Caduca en 47 h · sirve una sola vez");
    - "Compartir código", que abre la hoja nativa;
    - "Crear otro código".
  - Si no hay ninguno, explica las reglas y ofrece "Crear código de invitación".
  - Las reglas son las de `create_invite` y `join_circle`: 48 horas y un solo uso. No se
    cambiaron.
  - Se vuelve a consultar cada minuto, para que un código usado o caducado nunca aparezca como
    vigente.
- **Miembros**:
  - Se muestran en el orden de llegada de la base de datos.
  - Cada fila tiene la foto, el nombre con "· Tú", el rol real en una etiqueta
    ("Administrador" o "Miembro", tomado de `circle_members.role`) y la fecha de unión.
  - No hay estado "En línea": esta pantalla no tiene una fuente fiable para ese dato.
  - "Administrar" solo aparece para administradores y muestra el botón para quitar a cada
    miembro, que antes era la acción de `removeMember`.
- **Nota de privacidad**: es informativa y se ajusta a la RLS: solo los miembros ven la ubicación
  y el chat, y nadie la ve en pausa.
- **Salir del círculo**: está en una tarjeta aparte en tono de peligro. La confirmación
  "¿Salir de este círculo?" explica el efecto real de `after_circle_member_deleted`:
  - si eres la última persona, el círculo y su chat se eliminan;
  - si eres el último administrador, pasa a administrarlo el miembro más antiguo, y se dice
    su nombre.
- **"Eliminar círculo"** no se añadió porque no existe en el backend. Un círculo se elimina solo
  cuando sale la última persona.

## Costos

Todo lo usado es gratuito y de código abierto: las fuentes con licencia OFL e iconos y librerías de Expo. Publicar en tiendas sí cuesta (Apple 99 USD al año, Google Play 25 USD una vez). Es decisión del dueño y no hace falta para la v2, que se sigue instalando como APK e instalación lateral (docs/06).

**Pantalla completa del mapa.** El botón de las esquinas (`scan-outline`) ajusta la vista para ver a todos y oculta el resto: cabecera, botones, avisos y la hoja de miembros. Queda el botón de salir y, si estás siguiendo a alguien, la píldora para dejar de seguir (entrar no cancela el seguimiento ni mueve la cámara). Al tocar un miembro vuelve a subir la hoja con su detalle, junto con la brújula y «Centrar en mí»; al cerrarlo, o al tocar el mapa, se oculta otra vez. Salir deja todo como estaba. «Ver a todos» es un botón aparte que solo ajusta la vista.
