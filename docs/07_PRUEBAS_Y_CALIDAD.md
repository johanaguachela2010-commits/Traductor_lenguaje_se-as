# 07 · Pruebas y calidad

No hay un framework de pruebas automáticas. El proyecto se verifica con una **lista de comprobación manual**, ejecutada al final de cada fase y repetida antes de entregar. Los resultados se anotan en la tabla del final.

## 1. Antes de empezar

- [ ] Abrir una terminal en la carpeta y ejecutar `node server.js`; comprobar `http://localhost:5500`.
- [ ] Usar Google Chrome como navegador principal.
- [ ] Comprobar que hay conexión a Internet (MediaPipe, modelos y voz la necesitan).
- [ ] Abrir la consola del navegador y dejarla visible durante las pruebas.
- [ ] Permitir cámara y micrófono cuando el navegador lo solicite.

## 2. Verificación por fase

### Fase 1 · Interfaz
- [ ] La portada muestra los cuatro pasos y el estado de cada función.
- [ ] El aviso indica que no hay señas LSEC validadas.
- [ ] El menú se abre y se cierra en una ventana estrecha (menos de 760 px).
- [ ] Los dos paneles del modo local se apilan en una tableta o móvil (menos de 900 px).
- [ ] Ninguna referencia local devuelve 404.
- [ ] En local, entrenamiento y remoto el avatar queda junto a la cámara y su botón `+`/`−` agranda y reduce el cuadro.
- [ ] Los botones de reproducir, escuchar, pausar y detener se usan sin desplazarse por la página.
- [ ] El avatar muestra rostro, cuerpo, piernas, manos y cinco dedos; la boca cambia con `boca` y la cabeza gira con `cabeza`.
- [ ] Al levantar un brazo por completo, el brazo y los dedos siguen visibles por encima del torso y no se cortan en el borde del cuadro.
- [ ] El avatar no da tirones al cambiar de brazo, cruzar las manos o perder la detección: la mano baja poco a poco.
- [ ] Al cerrar el puño frente a la cámara, los cinco dedos del avatar se pliegan de forma clara y rápida.
- [ ] El botón `◐` cambia entre cuatro apariencias y la elección se mantiene al recargar la página.
- [ ] La portada muestra un avatar animado que se detiene si el sistema pide reducir movimiento.
- [ ] Los paneles muestran el bloque «Atajos y consejos» y los campos conservan el foco visible con teclado.
- [ ] Tras grabar «hola» y «1», un mensaje «hola 1» mueve el avatar con las dos señas seguidas en local y en remoto.
- [ ] Si las dos señas usan la misma mano en la misma posición, la mano no baja entre ellas; si se usa otra mano o posición, baja como antes.
- [ ] En «Entrenar señas», el bloque «Probar un mensaje en el avatar» reproduce las señas disponibles y nombra las que faltan.

### Fase 2 · Avatar 2D
- [ ] El avatar aparece en los dos paneles y en la página de entrenamiento.
- [ ] Se distingue cabeza, torso, brazos, manos y los cinco dedos.
- [ ] «Pausar» congela el movimiento y «Reanudar» lo continúa.
- [ ] «Repetir» reinicia la última animación.
- [ ] «Detener» devuelve el avatar a la pose neutra.
- [ ] El mensaje indica que la animación es de prueba, sin validar.

### Fase 3 · Texto y audio
- [ ] Escribir `prueba del avatar` y enviarlo reproduce la animación de demostración.
- [ ] Escribir `HOLA, ¿CÓMO ESTÁS?` muestra «Esa frase todavía no está incorporada a la biblioteca».
- [ ] «Micrófono» transcribe y deja el texto editable antes de enviar.
- [ ] Con el micrófono denegado aparece un mensaje claro.
- [ ] «Escuchar» pronuncia el último mensaje recibido.
- [ ] «Detener» de la voz cancela la reproducción.
- [ ] La sección «Voz» muestra los 10 perfiles, la voz del sistema y si es «Natural» o «Básica».
- [ ] «Probar voz» dice «Hola, ¿cómo estás? Esta es mi voz.» con el perfil elegido y el volumen ajustado.
- [ ] En modo local, Persona 1 y Persona 2 pueden elegir perfiles distintos; cada «Escuchar» usa el suyo.
- [ ] Si el equipo tiene pocas voces en español, aparece el aviso correspondiente y la app sigue funcionando.
- [ ] Al recargar se conserva el perfil, los perfiles ocultos y el volumen de cada persona.
- [ ] Un texto largo se lee completo, sin cortes, y «Repetir» y «Detener» siguen funcionando.

### Fase 4 · Reconocimiento
- [ ] «Entrenar señas» lista las cinco palabras base.
- [ ] Se puede añadir una palabra nueva y grabar 3 segundos de ejemplos.
- [ ] Al terminar la grabación no aparece ningún diálogo de guardado y `data/recordings.js` / `data/recordings.json` cambian solos.
- [ ] El aviso aclara que el avatar copia las manos de forma aproximada.
- [ ] Con dos manos visibles se dibujan los dos esqueletos y el avatar mueve ambos brazos.
- [ ] El brazo que se levanta en el video espejado es el mismo que mueve el avatar (no aparece invertido).
- [ ] Los dedos y las muñecas siguen el movimiento sin saltos bruscos ni deformaciones al cerrar la mano.
- [ ] Al elevar la mano desde el pecho hasta la cabeza, el avatar levanta el brazo en la misma proporción (la altura se mide contra cabeza y pecho).
- [ ] El codo del avatar acompaña al codo real; si la postura no se detecta, el avatar sigue moviéndose solo con las manos.
- [ ] Una seña grabada con dos manos se reconoce al repetirla con dos manos.
- [ ] Los ejemplos grabados antes con una sola mano siguen reconociéndose.
- [ ] En modo local, la seña reconocida se muestra en texto.
- [ ] Al retirar las manos, la seña se escribe abajo, se envía sola al otro panel y limpia el historial.
- [ ] Con MediaPipe sin conexión aparece el aviso de error correspondiente.

### Fase 5 · Remoto
- [ ] `js/firebaseConfig.js` contiene los datos de un proyecto Firebase propio con Authentication anónima y Realtime Database activadas.
- [ ] Sin configurar Firebase aparece un mensaje claro y los botones no dejan la interfaz en estado inconsistente.
- [ ] Crear sala genera un código de seis caracteres.
- [ ] Unirse con un código inválido o inexistente muestra error; una sala con dos participantes rechaza a un tercero.
- [ ] Dos pestañas del mismo navegador o dos dispositivos se conectan y se ven y escuchan.
- [ ] Texto, voz y animación llegan al otro extremo; «Escuchar» pronuncia el mensaje recibido.
- [ ] Los botones de micrófono y cámara activan/desactivan las pistas correctamente.
- [ ] Al salir de la sala o cerrar la pestaña se libera la cámara y el micrófono.

### Fase 6 · Integración
- [ ] Ambas direcciones de traducción funcionan en la misma sesión.
- [ ] Los errores de permisos no dejan la interfaz en estado inconsistente.
- [ ] La app abre sin conexión (solo interfaz y datos locales).
- [ ] Se repite la prueba en Edge y Firefox; se anotan las diferencias.
- [ ] Se repite la prueba en un móvil con Chrome.

### Fase 7 · Finalización
- [ ] `service-worker.js` incluye todos los archivos locales y `VERSION` se actualizó.
- [ ] Chrome ofrece instalar la aplicación.
- [ ] La documentación coincide con el comportamiento observado.
- [ ] El README separa lo terminado de lo pendiente.

## 3. Criterios de calidad

- **Corrección:** no se muestra como traducción real nada que esté sin validar.
- **Claridad:** todo error tiene un mensaje en español comprensible.
- **Accesibilidad:** foco visible, textos alternativos y `role="status"` en avisos.
- **Rendimiento:** la animación se detiene cuando no se usa; la cámara se libera al salir.
- **Mantenibilidad:** las señas se añaden editando datos, sin tocar los motores.

## 4. Errores conocidos y limitaciones

| Situación | Comportamiento esperado |
| --- | --- |
| Abrir con doble clic | La interfaz carga, pero la cámara y la PWA no funcionan |
| Sin Internet | MediaPipe, la voz en línea y el modo remoto no funcionan |
| Una sola cámara | Aviso en el modo local; se puede compartir o usar solo texto |
| Navegador sin SpeechRecognition | Aviso recomendando Chrome |
| Voces en español escasas o ausentes | Los 10 perfiles reutilizan las voces disponibles; con una sola se avisa de que solo cambian ritmo y tono; con cero se usa la voz predeterminada del navegador |
| Solo voces básicas | Aviso: «Para voces más naturales prueba Microsoft Edge» (no se garantiza el resultado) |
| Red restringida en remoto | Puede necesitarse servidor TURN; se configura en `LSEC.rtcConfig.iceServers` |
| Firebase sin configurar o reglas incorrectas | El modo remoto muestra el error y no crea la sala |
| Palabra sin ejemplos grabados | El clasificador no devuelve ninguna predicción |
| Frase fuera de la biblioteca | Aviso de no disponible y avatar quieto |

## 5. Registro de ejecución

| Fecha | Navegador / dispositivo | Fase | Resultado | Incidencias |
| --- | --- | --- | --- | --- |
| 2026-11-18 | Chrome · escritorio | 0–1 | Pendiente de ejecutar | — |
| 2026-11-29 | Node · simulación de voces | Voz | 0 fallos | Listas de 0, 1, 3 y 12 voces; comprobación de perfiles, orden, persistencia y lectura por frases |

> Instrucción para el equipo: añadir una fila por cada sesión de pruebas. No borrar las filas anteriores.
