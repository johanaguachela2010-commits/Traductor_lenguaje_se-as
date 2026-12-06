# Traductor LSEC · prototipo educativo

Aplicación web para comunicar personas sordas y oyentes mediante traducción bidireccional entre la **Lengua de Señas Ecuatoriana (LSEC)** y el español (texto y voz). El avatar es **2D**, dibujado en SVG.

> **Importante:** no existe ninguna seña de LSEC validada en este prototipo. Las animaciones y el reconocimiento por cámara son demostraciones técnicas. No sustituye a un intérprete.

## Estado del proyecto

| Fase | Estado |
| --- | --- |
| 0 · Análisis | ✅ Completada |
| 1 · Interfaz y estructura | ✅ Completada |
| 2 · Avatar 2D | 🟡 Base funcionando; faltan metadatos y accesibilidad |
| 3 · Texto y audio | 🟡 Implementado; pendiente de verificación cruzada |
| 4 · Reconocimiento LSEC | 🟡 Demostración con MediaPipe + KNN local |
| 5 · Comunicación remota | ✅ Implementada (salas Firebase + WebRTC; requiere configuración propia) |
| 6 · Integración y pruebas | ⬜ Pendiente |
| 7 · Finalización | 🟡 PWA funcionando; pendiente de cierre documental |

## Cómo ejecutarlo

1. Abrir una terminal en esta carpeta y ejecutar `node server.js` (o `npm start`). La app queda en `http://localhost:5500`. La cámara y la PWA necesitan `localhost` o HTTPS.
2. Usar **Google Chrome**. La detección de manos y la voz a texto requieren Internet.
3. **Entrenar señas:** enseñar cada palabra con la cámara. Los ejemplos, las poses del avatar y las palabras nuevas se escriben solos en `data/recordings.js` y `data/recordings.json`, sin elegir carpetas ni pulsar «Guardar». Al recargar, la app lee esos archivos, así que las grabaciones ya están en el programa.
4. **Modo local:** cada persona activa su cámara; las señas reconocidas se envían como mensaje a la otra persona, que las ve en texto, voz y avatar.
5. **Probar la biblioteca:** escribir `prueba del avatar` en el campo de mensaje. Es la única animación disponible y es de prueba.
6. **Modo remoto:** rellenar los datos de tu proyecto Firebase en `js/firebaseConfig.js` (hay un ejemplo en `js/firebaseConfig.example.js`). Después crear una sala en un dispositivo y unirse con el código de seis caracteres en el otro. La señalización usa Firebase y el audio/video viaja con WebRTC.

> No subas credenciales reales a un repositorio público. `js/firebaseConfig.js` se sirve al navegador y debe contener solo la configuración de tu propio proyecto. La guía completa está en [`docs/08_CONFIGURACION_Y_EJECUCION.md`](docs/08_CONFIGURACION_Y_EJECUCION.md).

## Documentación

Toda la documentación técnica está en [`docs/`](docs/):

| Documento | Contenido |
| --- | --- |
| [00 · Prompt maestro](docs/00_PROMPT_MAESTRO_OPENCODE.md) | Encargo original |
| [01 · Visión y alcance](docs/01_VISION_Y_ALCANCE.md) | Objetivo, modalidades y límites |
| [02 · Arquitectura técnica](docs/02_ARQUITECTURA_TECNICA.md) | Módulos, flujos y registro de decisiones |
| [03 · Plan de desarrollo](docs/03_PLAN_DE_DESARROLLO.md) | Fases 0 a 7 y estado de cada una |
| [04 · Requisitos funcionales](docs/04_REQUISITOS_FUNCIONALES.md) | Requisitos numerados y criterios |
| [05 · Avatar 2D y traducción](docs/05_AVATAR_2D_Y_TRADUCCION.md) | Formato de poses, reproductor y cómo añadir señas |
| [06 · Datos y modelos](docs/06_DATOS_Y_MODELOS.md) | Datos locales, KNN y límites del reconocimiento |
| [07 · Pruebas y calidad](docs/07_PRUEBAS_Y_CALIDAD.md) | Checklist manual de verificación |
| [08 · Configuración y ejecución](docs/08_CONFIGURACION_Y_EJECUCION.md) | Instalación, PWA y solución de problemas |

## Biblioteca de frases (sin tocar el código)

- `data/animationMappings.js`: animaciones del avatar como secuencias de poses.
- `data/phrases.js`: frases en español y la animación que usan.
- `data/vocabulary.js`: palabras base del clasificador de señas.
- `data/recordings.js`: grabaciones ya guardadas (ejemplos, poses del avatar y palabras nuevas).

Son archivos `.js` con formato JSON porque el navegador no permite leer `.json` si la página se abre con doble clic. Existe una copia `.json` de cada uno; **mantén ambas sincronizadas**. `recordings.js` y `recordings.json` los escribe automáticamente el servidor local cuando entrenas señas.

Una frase solo se marca `"validada": true` cuando una persona que conozca la LSEC confirma su representación. Las animaciones actuales son de prueba. Las frases que no están en la biblioteca no se traducen y la aplicación lo indica.

## Funciones terminadas y pendientes

**Terminadas:** interfaz compacta y renovada con avatar junto a la cámara, botón para agrandarlo y selector de apariencia, portada con avatar animado, dos cámaras independientes, avatar 2D de cuerpo completo con rostro expresivo, dedos rectos al abrir la mano y puño compacto, sin recortes, con brazos y manos dibujados encima del cuerpo y seguimiento suavizado del brazo completo, sin tirones al cambiar de mano (hombro, codo, muñeca y dedos, con puño detectado por distancia y ángulo, y altura medida contra cabeza y pecho), voz a texto, texto a voz, biblioteca de frases editable, animación de mensajes de varias palabras en orden (por ejemplo «hola 1»), que mantiene la mano arriba cuando la seña siguiente usa la misma posición y compacta las esperas sin mover más rápido las manos (ajustes en `LSEC.animaciones.ajustes`, `js/animationManager.js`), probador de texto en «Entrenar señas» para comprobar el avatar, detección de una o dos manos, entrenamiento local de señas con guardado directo en archivos, envío automático de señas al retirar las manos (con cola en modo remoto), salas con código de seis caracteres, videollamada WebRTC, sincronización de mensajes y traducciones, PWA instalable y documentación.

**Selección de voz:** sección «Voz» en modo local (una por persona), modo remoto y «Entrenar señas», con 10 perfiles suaves, prueba, volumen y etiqueta de voz natural o básica. El módulo `js/voiceSettings.js` reparte las voces en español disponibles de forma cíclica y recuerda la elección por persona en `localStorage` (`lsec-voz-<persona>`); `js/textToSpeech.js` aplica el perfil activo y lee los textos largos por frases. **Límite:** la app usa `speechSynthesis`, así que las voces dependen del equipo y del navegador: no hay 10 voces naturales garantizadas, no se usan servicios de pago ni claves de API. Con pocas voces, los perfiles solo cambian ritmo y tono dentro de 0,85–1,1 y 0,9–1,1.

**Pendientes:** configurar una cuenta Firebase propia para usar el modo remoto, modelo de reconocimiento con datos LSEC validados, un único detector MediaPipe compartido, metadatos de trazabilidad de animaciones y pruebas en varios navegadores.

## Instalación (PWA)

Con el servidor local (`node server.js`), Chrome ofrece instalar la app. Si añades archivos nuevos, inclúyelos en `ARCHIVOS` dentro de `service-worker.js` y cambia `VERSION`.

## Estructura

`docs/` · `index.html` · `pages/` · `css/` · `js/` · `data/` · `assets/` · `manifest.json` · `service-worker.js` · `server.js` · `package.json`
