# 06 · Datos y modelos

## 1. Principio fundamental

**No existen datos validados de LSEC en este repositorio.** No se ha creado ningún dataset, no se ha entrenado ningún modelo y no se han medido precisiones. Todo lo que aparece en la aplicación es una estructura de prueba o un ejemplo grabado por el propio usuario.

MediaPipe **detecta manos**; no reconoce señas ni traduce lengua de señas. El reconocimiento real requiere un modelo entrenado con datos representativos y validados de LSEC.

## 2. Archivos de datos

Hay tres conjuntos, cada uno duplicado en dos formatos:

| `.js` (se carga en la app) | `.json` (legible / servible) | Contenido |
| --- | --- | --- |
| `data/animationMappings.js` | `data/animationMappings.json` | biblioteca de animaciones |
| `data/phrases.js` | `data/phrases.json` | biblioteca de frases |
| `data/vocabulary.js` | `data/vocabulary.json` | vocabulario base del clasificador |
| `data/recordings.js` | `data/recordings.json` | grabaciones guardadas: ejemplos, poses del avatar y palabras nuevas |

Los archivos `.js` asignan los datos a `window.LSEC.datos` para que funcionen incluso abriendo `index.html` con doble clic. Los `.json` son la misma información en formato estándar. **Deben mantenerse sincronizados.** `recordings.js` y `recordings.json` los escribe la aplicación desde «Entrenar señas»; no se editan a mano.

### Animaciones

Actualmente una: `demo_brazo_y_mano`, `validada: false`, cinco cuadros entre 0 y 3,4 segundos. El campo `aviso` del archivo lo declara explícitamente como prueba.

### Frases

Actualmente una: `prueba del avatar`, con `lsec: null`, `animacion: "demo_brazo_y_mano"` y `validada: false`.

### Vocabulario base

Cinco palabras: `Hola`, `Gracias`, `1`, `2` y `3`, todas con `validada: false`. Los ids `uno`, `dos` y `tres` tienen un texto alternativo para la síntesis de voz en `js/signRecognition.js`.

## 3. Almacenamiento en los archivos del programa

Las grabaciones **no se guardan en `localStorage`**. Se mantienen en memoria mientras la app está abierta y se escriben en `data/recordings.js` y `data/recordings.json`. Al actualizar desde una versión anterior, `js/storage.js` lee las claves antiguas una sola vez para recuperar lo que ya se había grabado y pasarlo a los archivos.

| Parte | Campo en `recordings.js` | Contenido |
| --- | --- | --- |
| Ejemplos | `ejemplos` | vectores de hasta 84 números por ejemplo grabado (42 por mano), con la palabra asociada |
| Palabras nuevas | `vocabulario` | palabras añadidas por el estudiante |
| Avatar | `aprendidas` | secuencias de poses grabadas para cada seña |

En «Entrenar señas» no hay que pulsar nada para guardar: al terminar cada grabación, al añadir una palabra o al borrar ejemplos, `js/backup.js` envía el estado a `POST /api/recordings` y el servidor local escribe ambos archivos. No aparece ningún diálogo para elegir carpeta ni destino. Al recargar, `js/storage.js` lee `data/recordings.js` y las grabaciones ya están en la aplicación.

Todo permanece en el dispositivo: el servidor (`server.js`) solo escucha en `127.0.0.1` y no envía los datos a ningún servicio externo. Para que el guardado directo funcione, la app debe abrirse con `node server.js` en `http://localhost:5500`; con un servidor estático como Live Server o Python no hay escritor de archivos y el aviso lo indica.

## 4. Características extraídas de la mano

`js/handDetection.js` obtiene 21 landmarks por mano, hasta **dos manos** simultáneas. Para cada punto calcula su posición relativa a la muñeca y la divide por la distancia entre la muñeca y el nudillo del dedo medio. El resultado son **42 números por mano** (2 por landmark), hasta **84 en total**, independientes de dónde esté la mano en la imagen y de su tamaño. Las manos se ordenan de izquierda a derecha para que los dos bloques signifiquen siempre lo mismo; si solo se detecta una, el segundo bloque se rellena con ceros.

Además se entregan las posiciones normalizadas de las muñecas (`extra.manos`) y, por compatibilidad, `extra.x`/`extra.y` de la primera. La x está reflejada porque el video se muestra espejado. `PoseLandmarker` aporta `extra.cuerpo` (pecho, cabeza, cadera y escalas) y `extra.brazos` (hombro, codo y muñeca alineados con cada mano). `js/handToAvatar.js` usa esos tres puntos para reproducir el brazo completo y la altura contra cabeza/pecho; si la postura falla, vuelve a la cinemática inversa. El vector de 42/84 valores del clasificador no cambia.

## 5. Clasificador actual (demostración)

`js/signRecognition.js` implementa un KNN sencillo:

| Parámetro | Valor |
| --- | --- |
| K | 5 vecinos |
| Umbral de distancia media | 2,2 |
| Mínimo de ejemplos | 5 |
| Histórico de suavizado | 8 resultados |
| Votos necesarios | 5 de 8 |
| Antirrepetición | 1,5 segundos para la misma seña |
| Frecuencia de muestreo al grabar | 1 muestra cada 100 ms |

Funciona solo con los ejemplos que el estudiante graba en la página «Entrenar señas» (3 segundos por palabra). La distancia se promedia por mano, así que el umbral de 2,2 sirve igual para 42 que para 84 valores; si una mano aparece solo en el ejemplo o solo en la grabación, esa comparación se considera incompatible. Es una **prueba de concepto**: depende de la iluminación, la cámara, la posición de las manos y de quién repita la seña. No es un reconocedor de LSEC y no debe presentarse como tal.

## 6. Cómo se integraría un modelo real

La arquitectura está preparada para sustituir el KNN sin cambiar la detección ni la interfaz. El contrato que debe cumplir un adaptador es:

```js
// Devuelve el id de la palabra/seña reconocida, o null si no hay confianza
LSEC.modelo.clasificar(features42) → string | null
```

Pasos previstos:

1. Obtener datos LSEC validados (grabaciones, glosas y consentimiento de las personas).
2. Definir etiquetas y criterios de validación lingüística.
3. Elegir el modelo y el formato; solo entonces incorporar TensorFlow.js u otra librería, justificando el tamaño y el rendimiento.
4. Implementar el adaptador y reutilizar `crearReconocedor` para el suavizado y el armado de frase.
5. Registrar la procedencia y el resultado de las pruebas. **No publicar cifras de precisión estimadas.**

Hasta que esos pasos ocurran, no se instala TensorFlow.js ni se simula una predicción de modelo.

## 7. Reglas de incorporación de datos

1. Toda entrada nueva nace con `validada: false`.
2. Se registran `fuente`, `fecha` y, si existe, `validador`.
3. Se documenta la glosa o descripción LSEC cuando esté disponible; si no, `lsec: null`.
4. Se replica el cambio en el archivo `.json` correspondiente.
5. Se actualiza `service-worker.js` si hay archivos nuevos y se sube `VERSION`.
6. Se comprueba que la frase no traducida muestra el aviso correcto.

## 8. Tareas pendientes

- Definir un esquema formal de validación (quién puede marcar `validada: true` y con qué evidencia).
- Unificar `.js` y `.json` con un generador sencillo.
- Evaluar el uso de un único detector MediaPipe compartido entre paneles.
- Preparar el adaptador de modelo sin instalar dependencias todavía.
- Sincronizar las señas aprendidas entre dispositivos: por ahora el mensaje remoto envía el `id` de la animación, no los cuadros de poses aprendidos.
