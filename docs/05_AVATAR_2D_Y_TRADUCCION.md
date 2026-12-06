# 05 · Avatar 2D y traducción

Este documento explica en detalle cómo funciona el avatar 2D, cómo se representan las señas y cómo se añaden nuevas animaciones. **Todas las animaciones incluidas hoy son de demostración y no son señas validadas de la LSEC.**

---

## 1. Visión general

El avatar se construye con **SVG** (no con Canvas 2D ni con tecnología 3D). Un SVG es un documento XML que describe formas geométricas; el navegador lo escala sin perder calidad y permite mover cada parte con una transformación.

En las páginas de uso el avatar aparece **al lado de la cámara**, en un cuadro pequeño con un botón `+` en la esquina superior derecha que lo agranda un poco sin tapar el video. Los controles de reproducción y sonido quedan en la misma zona de la cámara para evitar desplazarse.

La responsabilidad está separada en cuatro piezas:

| Pieza | Archivo | Papel |
| --- | --- | --- |
| biblioteca de animaciones | `data/animationMappings.js` | define `id`, cuadros y metadatos |
| biblioteca de frases | `data/phrases.js` | relaciona una frase en español con un `id` de animación |
| motor de traducción | `js/translationEngine.js` | decide qué animación corresponde y con qué estado |
| reproductor | `js/animationManager.js` | interpola las poses y controla la reproducción |
| vista | `js/avatar2D.js` | genera el SVG a partir de una pose |

Esta separación permite **añadir señas editando solo archivos de datos**.

---

## 2. Representación visual

El SVG usa `viewBox="-120 -100 640 660"` (el cuerpo sigue ocupando de 0 a 400 en x y de 0 a 520 en y). Ese margen extra deja espacio para que los dedos no se corten cuando el brazo se levanta o se abre del todo. Contiene:

- **cabeza y rostro**: cara perfilada, orejas, cabello, cejas, ojos con pupilas y reflejo de luz, nariz, mejillas y boca (cerrada o abierta según `boca`);
- **torso**: prenda con degradado, cuello y solapa;
- **piernas y zapatos**, con sombra en el suelo;
- **dos brazos articulados**, cada uno con:
  - hombro → mangas con hombrera y brillo,
  - codo → antebrazo con articulación redondeada,
  - muñeca → palma con pliegue,
  - cinco dedos con dos falanges, punta redondeada y nudillos.

Los degradados tienen identificadores únicos por instancia, así que varios avatares en una misma página no se interfieren. Los dedos se pintan con color sólido y contorno (no con degradado): en trazos verticales el degradado no se dibuja en algunos navegadores y los dedos llegaban a desaparecer. Su longitud es similar a la de la palma. La curvatura menor de 0.18 se ignora para que los dedos no se vean chuecos con la mano abierta; al cerrarse de verdad, la primera falange gira 10° hacia el centro y la segunda 160°, de modo que la punta vuelve sobre la palma y el puño queda compacto. El orden de dibujo deja el torso detrás de brazos y manos: estos se pintan después del cuerpo y la extremidad levantada encima de la otra, para que el torso no tape la seña. El botón **◐** de cada cuadro cambia entre cuatro apariencias y guarda la elección en `localStorage`.

El avatar mira al espectador. En el código, `der` significa **brazo derecho del avatar** y `izq` el izquierdo. Los puntos de anclaje siguen siendo (140,205) y (260,205) para los hombros y (200,108) para la cabeza, para que el mapeo desde la cámara siga siendo válido.

### Convención de ángulos

| Campo | Valor 0 | Positivo |
| --- | --- | --- |
| `hombro` | brazo colgando | separa el brazo del cuerpo |
| `codo` | brazo estirado | dobla hacia arriba |
| `muneca` | mano neutra | gira la mano |
| `dedos[i]` | dedo extendido (0) | dedo cerrado (1) |

El orden de `dedos` es: `[pulgar, índice, medio, anular, meñique]`.

### Pose neutra

Si una pose está incompleta, se completa con la neutra:

```js
{
  cabeza: 0,
  boca: 0.1,
  der: { hombro: 4, codo: 8, muneca: 0, dedos: [0.2, 0.2, 0.2, 0.2, 0.2] },
  izq: { hombro: 4, codo: 8, muneca: 0, dedos: [0.2, 0.2, 0.2, 0.2, 0.2] }
}
```

Esto se logra con `LSEC.avatar2D.fusion(base, poseParcial)`, que copia los valores ausentes de la base. Por eso una animación solo necesita escribir lo que cambia.

---

## 3. Formato de una animación

Cada entrada de `data/animationMappings.js` sigue este contrato:

```js
{
  "id": "identificador_unico",
  "nombre": "Nombre legible para el estudiante",
  "validada": false,
  "fuente": "Demostración interna del prototipo",
  "fecha": "2026-11-18",
  "validador": null,
  "nota": "Describe qué representa y por qué no está validada",
  "duracion": 3.4,
  "cuadros": [
    { "t": 0,   "pose": {} },
    { "t": 0.9, "pose": { "der": { "hombro": 70, "codo": 100, "dedos": [0,0,0,0,0] } } },
    { "t": 3.4, "pose": {} }
  ]
}
```

Reglas:

1. `t` está en **segundos** y debe ser creciente.
2. El primer y el último cuadro suelen ser `{}` (pose neutra) para empezar y terminar con el avatar en reposo.
3. `duracion` debe coincidir con el último `t`.
4. `validada` es `false` hasta que una persona que conozca la LSEC confirme la representación y se registre en `validador`.
5. No se permite inventar una seña: si no hay material validado, se documenta como prueba.

La copia `data/animationMappings.json` contiene la misma información en JSON puro. Los `.js` se usan en tiempo de ejecución porque el navegador no permite leer `.json` con `file://`. **Todo cambio debe aplicarse en ambos archivos.**

---

## 4. Cómo se reproduce

`LSEC.animaciones.crearReproductor(avatar)` devuelve un objeto con:

| Método | Acción |
| --- | --- |
| `reproducir(id)` | Busca la animación, prepara los cuadros y empieza desde cero |
| `pausar()` | Congela el tiempo actual |
| `reanudar()` | Continúa desde el tiempo congelado |
| `repetir()` | Vuelve a reproducir la última animación |
| `detener()` | Cancela la animación y vuelve a la pose neutra |
| `estado()` | Devuelve `reproduciendo`, `pausado` o `detenido` |

### Ciclo internamente

1. Se fusiona cada cuadro con la pose neutra para obtener poses completas.
2. `requestAnimationFrame(paso)` calcula `t = (ahora - t0) / 1000`.
3. Se localiza el par de cuadros que rodea `t`.
4. Se calcula `u = (t - a.t) / (b.t - a.t)` entre 0 y 1.
5. Se aplica `smoothstep`: `u * u * (3 - 2 * u)`, que suaviza entrada y salida.
6. Se interpola cada número de la pose (`a + (b - a) * u`) y se envía al avatar.
7. Al llegar al último cuadro, el estado pasa a `detenido`.

No se usan movimientos aleatorios: cada valor de pose procede de un cuadro documentado o de una interpolación determinista entre dos cuadros.

---

## 5. De la frase a la animación

`LSEC.traductor.traducir(texto)` realiza:

1. **Normalizar** con `LSEC.lenguaje.normalizar`: minúsculas, sin tildes, sin signos de puntuación y espacios colapsados.
2. **Buscar una frase completa** en `data/phrases.js` comparando el texto normalizado. Si existe, se reproduce su animación como antes.
3. **Si no está**, divide el mensaje en palabras y busca cada una: primero en la biblioteca y después entre las señas grabadas por el equipo (`LSEC.aprendidas`). El vocabulario hace equivaler «1» y «uno», porque la palabra se grabó con el id `uno`. Devuelve `pasos` con el id de cada seña y el reproductor las encadena sin cambiar la velocidad interna de cada grabación.
   - Si la seña siguiente usa **la misma mano en la misma posición** (se compara la pose principal de cada grabación), se omiten los cuadros neutros que rodean la seña y se hace un puente de 0.1 s: la mano se queda arriba.
   - Si la seña es **distinta** (otro brazo, otra altura o una mano que antes no se usaba), se conservan la bajada y la pausa originales entre señas (0.12 s para bajar y 0.42 s hasta la siguiente). No se acelera el movimiento.
4. **Si alguna palabra no tiene seña**, se indica cuál falta y se animan las demás; si no hay ninguna, devuelve `no_disponible`. No se inventan movimientos.

Estados posibles:

| Estado | Significado | Interfaz |
| --- | --- | --- |
| `validada` | Frase y animación validadas por persona conocedora de LSEC | Se reproduce y se indica "Frase validada" |
| `sin_validar` | La frase existe pero su animación es de prueba | Se reproduce con aviso explícito |
| `aprendida` | Secuencia grabada por el estudiante con la cámara | Se reproduce con aviso de no validada |
| `parcial` | Mensaje de varias palabras al que le falta alguna seña | Se animan las palabras disponibles y se nombra lo que falta |
| `sin_animacion` | La frase existe pero no tiene animación | No se mueve el avatar; se avisa |
| `no_disponible` | La frase no está en la biblioteca | No se mueve el avatar; se avisa |
| `error` | No se pudieron cargar los datos | Se avisa al usuario |

**La gramática de LSEC no se asume igual a la del español.** Cada entrada de `phrases.js` puede incluir `lsec` con la glosa o descripción validada; mientras sea `null`, la correspondencia no está confirmada.

### Compacción de esperas al reproducir

`js/animationManager.js` aplica `LSEC.animaciones.compactar(cuadros)` **al reproducir**, tanto en `reproducir` como en `reproducirSecuencia`. Los cuadros guardados no se tocan: la función devuelve una copia con otros tiempos, así que los ajustes se pueden cambiar y volver a aplicar cuando se quiera.

- Se considera **quieto** un tramo entre dos cuadros cuyos ángulos de hombro, codo y muñeca, la curvatura de los dedos y (si hay) cabeza/boca cambian menos de `umbralQuieto` (3 por defecto).
- Los tramos quietos **consecutivos se agrupan**: se limita la duración **total del grupo**, no la de cada tramo, y se reparte el tiempo de forma proporcional. Una espera larga formada por muchos cuadros iguales no vuelve a alargarse.
- Un grupo interior dura como máximo `esperaMax` (0,25 s). Si toca el principio o el final, se usa `recorteExtremos` (0,15 s).
- Los tramos **con movimiento conservan su duración original**: no hay velocidad global más rápida. Una animación de subida 0,6 s + espera 2,0 s + bajada 0,6 s queda en 1,45 s, con la subida y la bajada intactas.
- Si toda la animación es una sola pose fija, se muestra al menos `minFija` (0,5 s) para que se alcance a ver.
- Pausar, reanudar, repetir y detener funcionan sobre la nueva línea de tiempo; `repetir` vuelve a compactar desde los datos originales.

**Dónde cambiar los valores:** en `js/animationManager.js`, en el objeto `LSEC.animaciones.ajustes = { umbralQuieto, esperaMax, recorteExtremos, minFija }`. También se puede modificar desde la consola del navegador sin editar la lógica. Las señas grabadas desde ahora añaden 0,1 s de neutro al inicio y 0,25 s al final (`js/learnedSigns.js`) en lugar de 0,5 s y 0,6 s; las antiguas se compactan igual al reproducirse.

---

## 6. Cómo añadir una nueva seña

Supongamos que se quiere añadir una animación de prueba identificada como `demo_saludo`.

### Paso 1 · Crear la animación

En `data/animationMappings.js` (y su copia `.json`), añadir una entrada a `animaciones`:

```js
{
  "id": "demo_saludo",
  "nombre": "Prueba: elevar la mano derecha",
  "validada": false,
  "fuente": "Demostración interna del prototipo",
  "fecha": "2026-11-18",
  "validador": null,
  "nota": "Movimiento de prueba. No es una seña de la LSEC.",
  "duracion": 2,
  "cuadros": [
    { "t": 0, "pose": {} },
    { "t": 1, "pose": { "der": { "hombro": 75, "codo": 20 } } },
    { "t": 2, "pose": {} }
  ]
}
```

### Paso 2 · Crear la frase

En `data/phrases.js` (y su copia `.json`):

```js
{
  "id": "saludo-1",
  "espanol": "hola",
  "lsec": null,
  "animacion": "demo_saludo",
  "validada": false,
  "nota": "Entrada de prueba para comprobar el flujo. Sin validación lingüística."
}
```

### Paso 3 · Actualizar la PWA

Si se crean archivos nuevos, añadirlos a `ARCHIVOS` en `service-worker.js` y subir `VERSION`. Si solo se editan archivos ya listados, basta con subir `VERSION` para que se renueve la caché.

### Paso 4 · Probar

1. Abrir `http://localhost:5500/pages/local.html` con `node server.js` en marcha.
2. Escribir `hola` en el campo de una persona y pulsar «Enviar».
3. Comprobar que el otro avatar reproduce el movimiento y que el texto dice «Animación de prueba, sin validar».
4. Escribir una frase que no exista y comprobar el aviso de no disponible.

### Paso 5 · Validar (cuando exista evidencia)

Solo cuando una persona que conozca la LSEC confirme la representación se cambia `validada` a `true` y se rellenan `fuente`, `fecha` y `validador` con datos reales. **No se marca como validada una animación por el hecho de que se vea plausible.**

---

## 7. Señas grabadas por el estudiante

La página «Entrenar señas» permite otro mecanismo, independiente de la biblioteca:

1. MediaPipe entrega landmarks de hasta dos manos.
2. `js/handToAvatar.js` refleja la x (el canvas se ve espejado) y mide la altura de la mano usando la nariz como nivel de la cabeza y la mitad de los hombros como nivel del pecho. Cuando la postura es visible, copia hombro, codo y muñeca reales; si no, calcula los ángulos con cinemática inversa. La curvatura de cada dedo se obtiene combinando la distancia punta–nudillo con el ángulo de la articulación intermedia, y se suaviza más rápido que los brazos para que el puño se vea al cerrar la mano. Produce una pose aproximada de uno o ambos brazos. El suavizado sigue la mano de cerca (alcanza la pose objetivo en unos cuatro fotogramas) y solo limita los saltos imposibles de un fotograma a otro, sin arrastrar el movimiento. Conserva la asignación de mano derecha/izquierda cuando ambas están juntas y baja la mano rápidamente pero sin caer de golpe si se pierde la detección; así se evita que se trabe o se aloque al cambiar de brazo o al perder una mano. La referencia corporal se mantiene unos 350 ms si la postura falla un instante. Al reproducir grabaciones, `js/animationManager.js` aplica el mismo límite a los saltos de un fotograma al siguiente sin alargar la animación normal.
3. Durante 3 segundos se guardan esas poses con tiempos relativos.
4. `js/learnedSigns.js` añade una pose neutra al inicio y al final, y `js/backup.js` escribe la secuencia en `data/recordings.js` y `data/recordings.json` con `validada: false`.
5. El botón «Ver seña grabada en el avatar» la reproduce; en modo local responde a la frase grabada.

Este mecanismo es una **demostración de la arquitectura**: copiar el movimiento de las manos no equivale a reproducir una seña convencional de la LSEC.

---

## 8. Accesibilidad y rendimiento

- El SVG lleva `role="img"` y `aria-label`; se ampliará para describir la seña concreta (tarea de la Fase 2).
- La hoja `css/avatar.css` limita la altura máxima del SVG a 360 px y aprovecha el ancho disponible.
- `prefers-reduced-motion` desactiva transiciones y animaciones CSS en `css/styles.css`.
- Se usa `requestAnimationFrame`, por lo que la interpolación se sincroniza con el refresco del navegador y no consume CPU cuando está detenida.
- Las poses se almacenan como números, con pocos bytes por cuadro.

---

## 9. Limitaciones actuales

1. No hay ninguna animación validada de LSEC.
2. La única animación de la biblioteca es `demo_brazo_y_mano`, creada para probar el motor.
3. La correspondencia español→LSEC es de frase exacta; no hay procesamiento gramatical.
4. El avatar tiene un modelo corporal único; no soporta aún sobreimpresiones, dos manos coordinadas ni planos de ejecución completos.
5. Las expresiones faciales se limitan a giro de cabeza y apertura de boca.
6. Las señas aprendidas son aproximaciones calculadas a partir de landmarks, no traducciones.
7. La interpolación es suave pero no validada lingüísticamente: puede no respetar los hold, la direccionalidad o los movimientos repetitivos propios de la LSEC.

---

## 10. Glosario

| Término | Significado |
| --- | --- |
| glosa | Escritura en mayúsculas usada para transcribir señas; no es una traducción al español |
| pose | Estado estático de todos los articuladores del avatar en un instante |
| cuadro | Pareja `{t, pose}` de la secuencia |
| validada | Confirmada por una persona que conozca la LSEC |
| aprendizaje local | Secuencia grabada por el estudiante; nunca se presenta como seña validada |
