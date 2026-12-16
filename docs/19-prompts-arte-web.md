# 19. Prompts de arte para la web

Estado (16-dic-2026): quedan por generar dos piezas, cada una en versión clara y oscura: el teléfono sobre podio de la sección Instalar y la ilustración de Preguntas frecuentes. Todo lo demás de la web ya está generado y colocado, y sus prompts se quitaron de este documento (siguen en el historial de git). Mientras tanto, Instalar usa el arte anterior del teléfono y Preguntas frecuentes usa una ilustración dibujada por código.

Al entregarlas, conviértelas a WebP (calidad cercana a 86), guárdalas en `site/img/art/`, regístralas en `site/art.json` y revisa claro, oscuro y móvil. No subas capturas al repositorio.

Nota sobre el mapa de Historial (`history-map`): las rutas diarias y las marcas de parada del código siguen las calles reales del arte (cuadrícula medida: cruces en 574,302 · 773,415 · 576,531 · 375,416 sobre 1152×864). Si se regenera el arte con otro trazado, hay que volver a trazar las siete rutas (`data-d` 0 a 6 en `site/index.html`) y sus paradas.

Reglas comunes de las cuatro imágenes: ilustración 3D suave y pulida de aplicación móvil (plástico mate, bordes redondeados, sombras suaves), con el mapa principal de la web (hero-main) como referencia de estilo y la paleta de Presence (violeta índigo #6D5DFC, lavanda, blanco perla). Fondo transparente. Sin texto, sin letras, sin números, sin logotipos de marcas. Lo más grande que permita el generador (2K o más), PNG con transparencia. La versión oscura usa exactamente la misma composición y cámara que la clara; si el generador permite editar, parte de la clara y cambia solo la iluminación.

## Teléfono sobre podio de Instalar (2 piezas)

Sustituye al teléfono inclinado actual, que flota sobre el podio y trae pines y fotos alrededor. El podio escalonado, el anillo, los chips de Android, la nube de descarga y el aviso «Instalación completada» los pone el código, así que el arte lleva solo el teléfono apoyado en su base.

### A. `install-device` · versión clara

Un smartphone moderno de bordes redondeados, de pie y casi frontal (girado unos 12 grados hacia la derecha), apoyado firmemente sobre una plataforma circular de dos escalones en blanco perla con canto lavanda, en ilustración 3D suave sobre fondo transparente. Marco del teléfono en plata satinada con reflejos suaves. En la pantalla, la app Presence: un mapa de ciudad claro con calles gris azuladas, manzanas crema, un parque verde y tres burbujas redondas con avatares genéricos sin rostro, una de ellas con un anillo violeta que late. Sombra de contacto suave del teléfono sobre la plataforma y un resplandor violeta índigo tenue debajo de la base. Luz de mañana desde arriba a la izquierda. Nada flotando alrededor: sin pines sueltos, sin fotos, sin iconos, sin nubes. Composición vertical 3:4, el conjunto centrado y ocupando el 85 % del alto. Archivo: install-device.png.

### B. `install-device-dark` · versión oscura

El mismo teléfono y la misma plataforma, en la misma posición y con la misma cámara, de noche. Marco en grafito con brillos fríos, pantalla con el mapa en modo oscuro (calles azul noche, manzanas en violeta muy oscuro, ventanas encendidas en amarillo cálido) y las burbujas de avatares con borde luminoso. Plataforma en azul medianoche con canto violeta eléctrico encendido y resplandor violeta debajo. Sin nada flotando alrededor. Fondo transparente. 3:4. Archivo: install-device-dark.png.

## Ilustración de Preguntas frecuentes (2 piezas)

Va a la izquierda de las tarjetas de preguntas, debajo del título. Hoy la dibuja el código; el arte la sustituye con más volumen y detalle. Ningún elemento debe llevar texto.

### C. `faq-art` · versión clara

Una pequeña escena 3D sobre fondo transparente: una plataforma circular de dos escalones en lavanda y blanco perla. Encima, en el centro, un gran globo de diálogo cuadrado de esquinas muy redondeadas en blanco perla con un signo de interrogación grueso en degradado violeta índigo, con volumen y una cara lateral lavanda visible. A su derecha y un poco más abajo, un globo de chat más pequeño en azul lavanda con tres puntos violeta. Delante a la derecha, una moneda gruesa violeta con el símbolo de información en blanco. Detrás a la izquierda, tres hojas verdes frescas y redondeadas. Tres trazos cortos violeta como destello sobre el globo grande y dos esferas pequeñas (una violeta, una azul) flotando cerca. Luz suave desde arriba a la izquierda, sombra de contacto sobre la plataforma y resplandor violeta tenue debajo. Composición horizontal 5:4, el conjunto centrado y ocupando el 90 % del ancho. Archivo: faq-art.png.

### D. `faq-art-dark` · versión oscura

La misma escena con la misma cámara, de noche: plataforma en azul medianoche con canto violeta eléctrico encendido, globo grande en lavanda claro que destaca sobre lo oscuro, signo de interrogación violeta luminoso, globo de chat azul con brillo suave, moneda de información violeta con halo, hojas en verde azulado y resplandor violeta debajo. Fondo transparente. 5:4. Archivo: faq-art-dark.png.

## Cómo colocarlas

Entrégamelas igual que las anteriores. Las convierto a WebP, las registro en `site/art.json` (el hueco `faq-art` ya existe en la página) y ajusto la posición del teléfono sobre el podio y la escena junto a las tarjetas.
