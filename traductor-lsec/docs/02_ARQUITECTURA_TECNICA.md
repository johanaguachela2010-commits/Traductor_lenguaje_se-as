# 02 · Arquitectura técnica

## 1. Tipo de aplicación

Aplicación web estática con un servidor local mínimo (`server.js`) que solo sirve archivos y escribe las grabaciones en `data/`. No hay proceso de compilación ni dependencias externas. Se abre en `http://localhost:5500` o, en producción, mediante HTTPS. El service worker permite abrir la interfaz sin conexión.

La estructura de carpetas se mantiene deliberadamente simple y se documenta en `08_CONFIGURACION_Y_EJECUCION.md`:

```text
index.html · pages/ · css/ · js/ · data/ · assets/ · manifest.json · service-worker.js
```

No se adopta la carpeta `src/` del prompt de referencia porque la organización actual ya es funcional, las rutas relativas funcionan y un cambio masivo rompería el service worker sin aportar valor al curso.

## 2. Mapa de módulos

```text
                       ┌──────────────────┐
                       │   index.html     │
                       │  páginas / CSS   │
                       └────────┬─────────┘
                                │
   ┌────────────────────────────┼────────────────────────────┐
   │                            │                            │
┌──▼─────────┐          ┌───────▼────────┐          ┌────────▼───────┐
│ js/camera  │          │ js/lenguaje +  │          │ js/voz + tts   │
│ MediaPipe  │          │ traductor      │          │ Web Speech API │
└──┬─────────┘          └───────┬────────┘          └────────┬───────┘
   │                            │ animación                  │ texto
┌──▼─────────┐          ┌───────▼────────┐                   │
│ signos +   │  texto   │ animaciones    │                   │
│ handToAvatar│─────────▶│ (reproductor)  │◀──────────────────┘
└────────────┘          └───────┬────────┘
                                │ poses
                       ┌────────▼────────┐
                       │  avatar2D (SVG) │
                       └─────────────────┘

Modo local: js/localMode.js   ·   Modo remoto: js/remoteMode.js + js/remoteSignaling.js + js/firebaseConfig.js
Datos: data/animationMappings.js · phrases.js · vocabulary.js · recordings.js (+ copias .json)
Persistencia: archivos del proyecto data/recordings.js y data/recordings.json (ejemplos, vocabulario, señas aprendidas)
```

## 3. Responsabilidades

| Módulo | Archivo | Responsabilidad |
| --- | --- | --- |
| Arranque | `js/app.js` | Espacio común `window.LSEC`, detección de capacidades y registro del service worker |
| Navegación | `js/navigation.js` | Menú móvil y marca de página activa |
| Cámara | `js/camera.js` | Listar dispositivos, abrir/cerrar streams, mensajes de error |
| Detección de manos y postura | `js/handDetection.js` | MediaPipe Tasks Vision: hasta 2 manos × 21 landmarks y pose corporal (hombros, codos, muñecas, cabeza y pecho); dibuja ambos esqueletos y entrega hasta 84 características (42 por mano) sin cambiar el vector del clasificador |
| Clasificación | `js/signRecognition.js` | KNN entrenado por el usuario, suavizado y armado de frase |
| Mapeo manos→avatar | `js/handToAvatar.js` | Usa hombro, codo y muñeca reales cuando la postura está visible; si no, aplica cinemática inversa. La altura se mide contra cabeza/pecho, con espejo, curvatura de dedos y suavizado temporal (demostración) |
| Señas aprendidas | `js/learnedSigns.js` | Guarda secuencias de poses en el estado cargado desde `data/recordings.js` |
| Grabaciones en archivos | `js/storage.js` + `js/backup.js` + `server.js` | Estado en memoria y escritura directa en `data/recordings.js` / `recordings.json` mediante el servidor local, sin diálogos de guardado |
| Procesamiento de texto | `js/languageProcessor.js` | Normalización (minúsculas, sin tildes, sin signos) |
| Traducción | `js/translationEngine.js` | Frase → animación; estados `validada`, `sin_validar`, `sin_animacion`, `no_disponible`, `aprendida` |
| Avatar | `js/avatar2D.js` | Vista SVG del personaje y composición de poses |
| Reproductor | `js/animationManager.js` | Interpolación de cuadros y controles de reproducción |
| Voz | `js/speechRecognition.js`, `js/textToSpeech.js` | Audio → texto y texto → audio |
| Modo local | `js/localMode.js` | Dos paneles, mensajería, traducción y controles |
| Modo remoto (UI) | `js/remoteMode.js` | Salas, videollamada, mensajes, voz y avatar en la página remota |
| Señalización | `js/remoteSignaling.js` | Firebase Auth anónima, Realtime Database, WebRTC (oferta/respuesta/ICE) y limpieza de sala |
| Configuración remota | `js/firebaseConfig.js`, `js/firebaseConfig.example.js` | Credenciales del proyecto propio y servidores STUN/TURN; plantilla sin datos reales |
| Entrenamiento | `js/trainer.js` | Grabación de ejemplos y vista previa en el avatar |
| Datos | `data/*.js` | Biblioteca editable de animaciones, frases y vocabulario |

## 4. Flujo de datos

### Español → avatar 2D
`input` / micrófono → `LSEC.lenguaje.normalizar` → `LSEC.traductor.traducir` → `{id de animación}` → `LSEC.animaciones.crearReproductor` → poses interpoladas → `LSEC.avatar2D.poner` → SVG.

### Cámara → texto → voz
`video` → MediaPipe (hasta 2 manos) → hasta 84 características (42 por mano) → `LSEC.senas.crearReconocedor.procesar` → KNN con historial de 8 muestras → palabra → frase de texto → al retirar las manos (~400 ms), envío automático al panel o sala remota → `LSEC.tts.hablar`. En paralelo, `js/handToAvatar.js` mueve uno o dos brazos del avatar.

### Comunicación remota
`crear/unir` → `getUserMedia` → `RTCPeerConnection` → `salas/{codigo}/miembros` (Firebase) → `senales` (`offer` / `answer` / `candidate`) → audio y video directos entre pares → `mensajes` con `{ texto, animacion, estado }` → avatar y voz del receptor. La identidad de cada pestaña es aleatoria y distinta del UID de Firebase Auth, por lo que dos pestañas pueden usar la misma sala.

## 5. Dependencias externas

| Dependencia | Uso | Justificación |
| --- | --- | --- |
| MediaPipe Tasks Vision `0.10.14` (CDN) | Detección de manos y postura | Es la biblioteca propuesta; carga ligera y funciona en el navegador. Modelos `hand_landmarker.task` y `pose_landmarker_lite.task` |
| Modelo `hand_landmarker.task` (Google Storage) | Landmarks de mano | Modelo público de detección, no de reconocimiento de LSEC |
| Web Speech API / SpeechSynthesis | Voz | APIs nativas, sin costo ni librerías |
| Google Fonts (Plus Jakarta Sans) | Tipografía | Opcional; la app usa `system-ui` como respaldo |
| Firebase Auth + Realtime Database (CDN compat 10.12.2) | Señalización y salas | Sin build ni gestor de paquetes; capa gratuita |
| WebRTC nativo | Audio y video entre pares | API del navegador, sin dependencias de pago |

**No se usa TensorFlow.js**: no existe un modelo entrenado que ejecutar. La interfaz del clasificador (`procesar(features) → id | null`) permite sustituir el KNN por un adaptador futuro sin reescribir la detección ni la interfaz.

## 6. Registro de decisiones técnicas

| ID | Decisión | Motivo | Consecuencia |
| --- | --- | --- | --- |
| DT-01 | Avatar exclusivamente 2D en SVG | El repositorio ya contiene `avatar2D.js`; no hay código 3D que migrar | No se incorporan Three.js, GLB/GLTF ni esqueletos 3D |
| DT-02 | Mantener `js/` y `data/` sin crear `src/` | La estructura actual es funcional y simple para el curso | No se cambian rutas relativas ni la caché del service worker |
| DT-03 | Sin datos LSEC validados; todo marcado como demostración | No hay material lingüístico ni validador disponible | `validada: false` por defecto y avisos explícitos en la interfaz |
| DT-04 | Firebase gratuito para la Fase 5 | Decisión aprobada y coherente con los textos existentes | `js/firebaseConfig.js` queda como plantilla local sin credenciales reales |
| DT-10 | Identificador de par aleatorio por pestaña | Firebase Auth anonymous persiste en el perfil y dos pestañas compartirían UID | Dos pestañas del mismo navegador pueden ocupar los dos puestos de la sala |
| DT-11 | El participante con menor ID crea la oferta WebRTC | Evita "glare" cuando dos pares llegan a la vez | Un solo `offer`; el otro responde con `answer` |
| DT-12 | Mensaje de traducción incluye `{ texto, animacion, estado }` | El avatar reproducido depende de la frase enviada, no de la biblioteca local del receptor | Se sincroniza la animación de la biblioteca; las señas aprendidas no se copian entre equipos |
| DT-05 | Reproductor basado en poses e interpolación `smoothstep` | Permite ampliar señas editando datos, sin tocar el motor | Cada animación es una secuencia de cuadros `{t, pose}` |
| DT-06 | KNN local como demostración, sin TensorFlow.js | No hay modelo entrenado; evitar dependencias innecesarias | Se documenta como limitación, no como reconocimiento real de LSEC |
| DT-07 | Datos duplicados en `.js` y `.json` | Los `.js` funcionan abriendo el archivo directamente; los `.json` son legibles y servibles | Se conservan ambos y se cachean en el service worker; cualquier cambio debe aplicarse en los dos |
| DT-08 | Un solo `<canvas>` por panel para video y esqueleto | Evita desalineación entre la imagen y los landmarks | El video y los puntos se dibujan dentro del mismo contexto transformado |
| DT-09 | Service worker network-first solo para origen local | Los servicios externos (CDN, voz, Firebase) requieren red | Sin conexión abre la interfaz, no la cámara con IA ni la voz en línea |

## 7. Decisiones pendientes o diferidas

- Elección del plan de alojamiento y de la cuenta Firebase definitiva para publicar la aplicación (las credenciales no se guardan en el repositorio).
- Servidor TURN propio o de alquiler cuando la red bloquee las conexiones peer-to-peer.
- Posible unificación de los archivos `.js` y `.json` de datos mediante un script generador (no urgente).
- Incorporación de un modelo entrenado real cuando existan datos LSEC validados.

## 8. Seguridad y privacidad

- La cámara y el micrófono solo se activan tras pulsar un botón; el navegador solicita permiso.
- Los streams se detienen en `pagehide` y al apagar la cámara.
- Los ejemplos y las señas aprendidas se guardan **solo en los archivos del proyecto** (`data/recordings.js` y `data/recordings.json`) mediante el servidor local; no se envían a ningún servicio externo.
- En el modo remoto, el audio y el video viajan entre pares mediante WebRTC; la señalización en Firebase no incluye información personal. La sala almacena solo un identificador de sesión, marcas de tiempo y los mensajes necesarios para sincronizar la traducción.
- La Authentication es anónima y las reglas de Realtime Database deben exigir `auth != null`; no se usa una cuenta ni se piden datos del usuario.
