Estado (16-dic-2026): queda por rehacer el arte de la sección Instalar (10 piezas: 1 escena y 4 elementos sueltos, cada uno en versión clara y oscura). El de Preguntas frecuentes y todo lo demás ya está colocado. Mientras llega el nuevo, la web usa el teléfono recto anterior.

Al entregarlas, conviértelas a WebP (calidad cercana a 86), guárdalas en `site/img/art/`, regístralas en `site/art.json` y revisa claro, oscuro y móvil. No subas capturas al repositorio.

## Instalar: escena del teléfono y elementos sueltos

Referencia de estilo y composición: el prototipo `prototipo-instalar.png` (en `/mnt/project-files/web/`) y el mapa principal de la web (hero-main). Adjúntalos al generador junto con el prompt. Lo que falló del intento anterior: el teléfono quedó recto, rígido y serio, sin vida, y los iconos alrededor eran planos. Ahora el teléfono va inclinado y en perspectiva, con volumen real, y cada elemento flotante es una pieza 3D aparte con grosor, brillo y sombra.

Reglas comunes de las 10 piezas, exigentes: ilustración 3D tipo render de producto premium de aplicación móvil (materiales de vidrio esmerilado, plástico satinado y metal pulido, bordes muy redondeados, reflejos especulares suaves, sombras de contacto suaves, oclusión ambiental, profundidad de campo mínima), con paleta violeta índigo #6D5DFC, lavanda, blanco perla y acentos azul cielo, coral y verde menta. Detalle fino y acabado nítido, sin ruido, sin bordes dentados. Fondo transparente real (PNG con canal alfa, sin degradado ni sombra proyectada en el suelo fuera de la pieza). Sin texto, sin letras, sin números y sin logotipos de marcas (el robot de Android y la manzana se dibujan como formas genéricas propias, no como el logotipo oficial). Lo más grande que permita el generador (2K o más). La versión oscura usa exactamente la misma forma, composición y cámara; solo cambia la iluminación a noche y los materiales a su versión oscura. Si el generador permite editar, parte de la clara.

### 1. `install-device` · escena del teléfono, versión clara (vertical 3:4)

Un smartphone moderno de bordes muy redondeados, inclinado unos 15 grados hacia la derecha (la parte superior más a la derecha que la base) y girado en tres cuartos, de modo que se vea la pantalla grande, el canto lateral con grosor y una esquina del marco, como flotando justo sobre una plataforma circular de dos escalones en blanco perla y lavanda, con la base del teléfono casi tocando el escalón superior y una sombra de contacto suave. Marco en aluminio satinado violeta índigo con reflejos nítidos. Pantalla encendida con la app Presence: un mapa de ciudad luminoso con manzanas crema, parques verdes y un río azul claro, una ruta violeta discontinua que sale de un pin grande y pasa por cinco chinchetas 3D en forma de gota (naranja, azul, violeta, verde menta y coral), cada una con el busto de un avatar de ilustración amable (sin rostros fotorrealistas), con pequeños destellos. Un gran pin violeta de vidrio con un agujero blanco sale de la pantalla hacia delante, por delante del marco, con sombra. Alrededor del teléfono, dos anillos finos luminosos de luz inclinados (uno por delante y otro por detrás, formando una órbita), dos esferas brillantes (una azul cielo y una violeta) y un par de destellos de cuatro puntas. Fondo transparente. NO incluir iconos de Android, nube de descarga ni burbuja de texto: van aparte. Archivo: install-device.png.

### 2. `install-device-dark` · escena del teléfono, versión oscura

La misma escena, composición y cámara, de noche: plataforma en azul medianoche con canto violeta eléctrico encendido y resplandor debajo, marco del teléfono en grafito violeta con brillos fríos, mapa en modo oscuro (calles azul noche, manzanas en violeta muy oscuro, parques verde azulado, río azul profundo, ventanas encendidas), ruta violeta luminosa, chinchetas con halo y avatares con borde luminoso, anillos de luz más intensos. Fondo transparente. Archivo: install-device-dark.png.

### 3. `chip-android` · icono de Android, versión clara (cuadrado 1:1)

Un icono de aplicación como bloque 3D: baldosa cuadrada de esquinas muy redondeadas, de vidrio esmerilado blanco perla con borde brillante y grosor visible, ligeramente girada y en perspectiva. Sobre ella, flotando un poco, un robot genérico verde menta estilizado (cabeza semicircular con dos antenas cortas y dos ojos redondos, sin ser el logotipo oficial), con volumen de plástico satinado y brillos suaves. Sombra suave debajo y resplandor violeta tenue. Fondo transparente. Archivo: chip-android.png.

### 4. `chip-android-dark` · versión oscura

La misma pieza de noche: baldosa de vidrio ahumado azul medianoche con borde violeta luminoso, robot en verde menta con brillo propio. Archivo: chip-android-dark.png.

### 5. `chip-apple` · icono de Apple, versión clara (cuadrado 1:1)

La misma baldosa 3D de vidrio esmerilado blanco perla, con la misma perspectiva y la misma cámara que el icono de Android. Sobre ella, flotando, una manzana genérica estilizada (silueta redondeada con una pequeña hoja, sin ser el logotipo oficial) en metal pulido plateado con reflejos suaves. Sombra suave y resplandor violeta tenue. Fondo transparente. Archivo: chip-apple.png.

### 6. `chip-apple-dark` · versión oscura

La misma pieza de noche: baldosa de vidrio ahumado con borde violeta luminoso y manzana en metal grafito con reflejos fríos. Archivo: chip-apple-dark.png.

### 7. `chip-cloud` · nube de descarga, versión clara (cuadrado 1:1)

Una nube 3D redondeada e hinchada, de vidrio esmerilado blanco perla con degradado lavanda en la base, con grosor y reflejos. En su frente, una flecha gruesa hacia abajo, en violeta índigo con volumen de plástico satinado, apoyada sobre una pequeña bandeja de descarga. Un par de partículas brillantes cayendo. Sombra suave y resplandor tenue. Fondo transparente. Archivo: chip-cloud.png.

### 8. `chip-cloud-dark` · versión oscura

La misma nube de noche: vidrio ahumado azul medianoche con borde violeta luminoso y flecha violeta eléctrica con halo. Archivo: chip-cloud-dark.png.

### 9. `chip-done` · insignia de verificación, versión clara (cuadrado 1:1)

Una insignia circular 3D gruesa, tipo moneda, en violeta índigo degradado con borde de vidrio blanco, con una marca de verificación blanca gruesa y redondeada en relieve en el centro. Brillo especular arriba a la izquierda, sombra suave y un pequeño anillo de destellos alrededor. El texto «Instalación completada» no va en el arte: lo pone el código en una burbuja de vidrio al lado. Fondo transparente. Archivo: chip-done.png.

### 10. `chip-done-dark` · versión oscura

La misma insignia de noche: moneda en violeta profundo con borde luminoso, marca de verificación blanca brillante y halo violeta. Archivo: chip-done-dark.png.

## Cómo colocarlas

Entrégamelas igual que las anteriores. Las convierto a WebP y las registro en `site/art.json`; el código inclina y coloca cada elemento suelto alrededor del teléfono con flotación suave, cambia Android por Apple según la pestaña elegida y mantiene el texto de las burbujas.

Nota sobre el mapa de Historial (`history-map`): las rutas diarias y las marcas de parada del código siguen las calles reales del arte (cuadrícula medida: cruces en 574,302 · 773,415 · 576,531 · 375,416 sobre 1152×864). Si se regenera el arte con otro trazado, hay que volver a trazar las siete rutas (`data-d` 0 a 6 en `site/index.html`) y sus paradas.
