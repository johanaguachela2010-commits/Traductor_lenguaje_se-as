# 04 · Requisitos funcionales

Los requisitos se numeran para poder revisarlos uno por uno en `07_PRUEBAS_Y_CALIDAD.md`.

## 1. Comunes

| ID | Requisito | Criterio de aceptación |
| --- | --- | --- |
| RF-01 | La app se abre con `node server.js` en `http://localhost:5500` o con HTTPS | La portada carga sin errores en la consola |
| RF-02 | Navegación entre inicio, modo local, modo remoto y entrenamiento | Todas las rutas responden y el menú móvil se abre/cierra |
| RF-03 | Diseño responsive | Los paneles se apilan en pantallas de hasta 900 px |
| RF-04 | Aviso de limitación LSEC | La interfaz indica que no hay señas validadas y que es un prototipo |
| RF-05 | Instalación como PWA | Chrome ofrece instalar la app con `localhost` o HTTPS |

## 2. Modalidad local

| ID | Requisito | Criterio de aceptación |
| --- | --- | --- |
| RF-06 | Dos paneles independientes con cámara y avatar | Cada panel tiene su selector, video, avatar y controles |
| RF-07 | Selección de cámara | Si hay dos cámaras, el panel 2 usa la segunda por defecto |
| RF-08 | Aviso de cámara única o ausente | Aparece un mensaje explicativo en el panel correspondiente |
| RF-09 | Cámara bajo demanda | La cámara se activa al pulsar el botón y se detiene al volver a pulsar |
| RF-10 | Liberación de dispositivos | Al salir de la página se detienen todos los streams |
| RF-11 | Envío de mensaje | El texto escrito aparece en el panel contrario |
| RF-12 | Entrada con teclado | `Enter` envía el mensaje |
| RF-13 | Mensaje de no disponible | Una frase fuera de la biblioteca muestra aviso y no mueve el avatar |
| RF-14 | Escuchar mensaje | El botón «Escuchar» pronuncia el último mensaje recibido |
| RF-15 | Enviar seña reconocida | Al retirar las manos, el texto reconocido se escribe abajo, se envía automáticamente al otro panel o sala y se borra el historial; si no hay conexión remota, queda en cola |

## 3. Texto y audio

| ID | Requisito | Criterio de aceptación |
| --- | --- | --- |
| RF-16 | Voz a texto | El micrófono transcribe en `es-EC` y el texto queda editable |
| RF-17 | Errores de micrófono | Permiso denegado, sin conexión y sin micrófono muestran mensajes claros |
| RF-18 | Texto a voz | Se usa una voz española si está disponible; si no, `es-ES` |
| RF-19 | Repetir y detener voz | Los controles funcionan sobre el último mensaje |
| RF-20 | Normalización de frases | Mayúsculas, tildes y signos no impiden encontrar una frase de la biblioteca |
| RF-48 | Sección «Voz» reusable | Aparece en los dos paneles locales, en remoto y en «Entrenar señas» mediante contenedores `[data-voz]` |
| RF-49 | Diez perfiles suaves | Siempre se ofrecen 10 perfiles; velocidad 0,85–1,1 y tono 0,9–1,1, con descripción visible |
| RF-50 | Prueba y volumen | «Probar voz» dice «Hola, ¿cómo estás? Esta es mi voz.»; el volumen se ajusta con un control accesible |
| RF-51 | Indicador de voz | Se muestra la voz del sistema en uso y su etiqueta «Natural» o «Básica» |
| RF-52 | Voces del equipo | Se usan solo voces en español de `speechSynthesis`; se ordenan naturales, latinoamericanas, es-ES y básicas; se atiende `voiceschanged` |
| RF-53 | Pocas voces | Si hay menos de 10 voces se reutilizan de forma cíclica; con una sola se avisa de que solo cambian ritmo y tono; con cero no se rompe la app |
| RF-54 | Ocultar y recordar | Cada persona puede ocultar perfiles y su elección se guarda en `lsec-voz-<persona>` con `try/catch`; un perfil o voz inexistente cae al primero |
| RF-55 | Lectura por frases | Los textos largos se dividen y encadenan; siguen funcionando reproducir, detener y repetir |
| RF-56 | Sin dependencias de voz | No se usan servicios externos de voz, claves de API ni librerías nuevas |

## 4. Avatar 2D y traducción

| ID | Requisito | Criterio de aceptación |
| --- | --- | --- |
| RF-21 | Personaje en dos dimensiones | El avatar se dibuja en SVG, sin tecnología 3D |
| RF-22 | Brazos, manos y dedos | Las cinco partes de cada mano son visibles y articuladas |
| RF-23 | Cabeza y expresión | La pose permite girar la cabeza y abrir/cerrar la boca |
| RF-24 | Reproducción por secuencias | Cada animación es una lista de cuadros con tiempo y pose |
| RF-25 | Controles | Reproducir, pausar, reanudar, repetir y detener |
| RF-26 | Interpolación suave | Las poses se interpolan con `requestAnimationFrame` |
| RF-27 | Correspondencia animación–frase | Cada frase de la biblioteca apunta a un `id` de animación existente |
| RF-28 | Estado de validación | Toda animación muestra si es validada, sin validar o no disponible |
| RF-29 | Ampliabilidad | Añadir una seña requiere editar datos, no el motor |
| RF-30 | Sin movimientos aleatorios | No existe generación de poses al azar |

## 5. Reconocimiento de señas

| ID | Requisito | Criterio de aceptación |
| --- | --- | --- |
| RF-31 | Detección de manos | MediaPipe entrega 21 landmarks por cada una de hasta dos manos |
| RF-32 | Dibujo alineado | El esqueleto de cada mano se dibuja sobre el video en el mismo lienzo |
| RF-33 | Características normalizadas | 42 valores por mano relativos a la muñeca y escalados por la palma (84 con dos manos) |
| RF-46 | Manos simultáneas | El reconocimiento admite el movimiento de dos manos y el avatar mueve ambos brazos |
| RF-47 | Compatibilidad de ejemplos | Los ejemplos grabados antes con una mano (42 valores) siguen reconocéndose |
| RF-34 | Entrenamiento local | La página «Entrenar señas» guarda ejemplos de 3 segundos y los escribe directamente en `data/recordings.js` y `.json` sin diálogos |
| RF-35 | Clasificación demostrativa | El KNN devuelve una palabra solo con suficientes ejemplos |
| RF-36 | Texto resultante | Las señas reconocidas se unen en una frase sin repeticiones rápidas |
| RF-37 | Límite explícito | La interfaz indica que no es reconocimiento validado de LSEC |

## 6. Modalidad remota (Fase 5, implementada)

| ID | Requisito | Criterio de aceptación |
| --- | --- | --- |
| RF-38 | Crear sala | Se genera un código de seis caracteres |
| RF-39 | Unirse con código | El código se valida y conecta con la sala |
| RF-40 | Audio y video | WebRTC transmite ambos streams entre pares |
| RF-41 | Mensajería | Texto y resultados de traducción llegan al otro dispositivo |
| RF-42 | Sincronización | La animación reproducida en un extremo coincide con el mensaje recibido |
| RF-43 | Estados de conexión | Se muestran conectando, en sala, conectado, desconectado y error |
| RF-44 | Dos pestañas independientes | Cada pestaña recibe un identificador de par distinto y ocupa un puesto de la sala |
| RF-45 | Liberación de dispositivos | Al salir de la sala o cerrar la página se detienen video y micrófono |

## 7. Requisitos no funcionales

| ID | Requisito |
| --- | --- |
| RNF-01 | Sin dependencias de pago; Firebase en capa gratuita |
| RNF-02 | Sin build ni gestor de paquetes |
| RNF-03 | Código comentado y escrito en español |
| RNF-04 | Foco visible y mensajes con `role="status"` |
| RNF-05 | Respeto a `prefers-reduced-motion` |
| RNF-06 | Los datos personales no se envían a servidores propios |
| RNF-07 | Los ejemplos, las poses del avatar y las palabras nuevas se almacenan solo en `data/recordings.js` y `data/recordings.json` del dispositivo |
