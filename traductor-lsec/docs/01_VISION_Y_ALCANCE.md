# 01 · Visión y alcance

## 1. Propósito

Traductor LSEC es un **prototipo educativo** que facilita la comunicación entre personas sordas y oyentes mediante la traducción bidireccional entre la Lengua de Señas Ecuatoriana (LSEC) y el español hablado o escrito.

El proyecto sirve además como material de aprendizaje para estudiantes de segundo de Bachillerato de la especialidad Desarrollo de Software: se construye con HTML, CSS y JavaScript sin frameworks, en aproximadamente tres meses a razón de seis horas semanales.

## 2. Direcciones de traducción

| Dirección | Entrada | Proceso | Salida |
| --- | --- | --- | --- |
| LSEC → español | Cámara | MediaPipe detecta hasta dos manos → características → clasificador | Texto y voz |
| Español → LSEC | Texto o micrófono | Normalización → búsqueda en biblioteca de frases | Animación del avatar 2D |

La traducción se planifica **por frases completas**, no solo por palabras sueltas. Si una frase no tiene una representación disponible, la aplicación lo indica y no genera movimientos inventados.

## 3. Modalidades

### Local
Dos personas comparten un mismo equipo. Cada panel tiene su propia cámara y su propio avatar. Un panel envía mensajes al otro. Si solo hay una cámara disponible, la aplicación avisa y permite seguir usando texto y voz.

### Remota
Dos dispositivos distintos se conectan a una sala con un código de seis caracteres. WebRTC transporta audio y video, y Firebase en su capa gratuita gestiona la señalización y las salas (Fase 5 implementada; requiere configuración propia).

## 4. Principios rectores

1. **No inventar.** No se fabrican datasets, precisiones, modelos entrenados ni señas. Todo lo que no esté validado se etiqueta como demostración.
2. **Transparencia.** La interfaz y la documentación indican siempre si un resultado es validado, sin validar o no disponible.
3. **Accesibilidad.** Controles con texto visible, foco visible, `role="status"` en mensajes y respeto a `prefers-reduced-motion`.
4. **Bajo costo.** Sin dependencias de pago; se usan servicios gratuitos y APIs del navegador.
5. **Simplicidad para el curso.** Sin build, sin gestor de paquetes y sin arquitecturas innecesariamente complejas.
6. **Ampliabilidad.** Las señas se añaden editando archivos de datos, sin tocar el motor de animación.

## 5. Lo que NO es este proyecto

- No es un intérprete certificado de LSEC ni sustituye a una persona intérprete.
- No contiene un modelo entrenado con datos reales de LSEC.
- No valida lingüísticamente ninguna animación: la biblioteca actual es una estructura de prueba.
- No es una aplicación de producción: es un prototipo para demostración y aprendizaje.
- No incluye tecnología 3D. El avatar es exclusivamente 2D (SVG).

## 6. Estado de la LSEC en el proyecto

No se dispone actualmente de material lingüístico validado (glosas, diccionario, grabaciones confirmadas ni persona validadora). En consecuencia:

- el campo `validada` de palabras, frases y animaciones es `false` por defecto;
- la frase de ejemplo (`prueba del avatar`) existe solo para probar el reproductor;
- el reconocimiento por cámara clasifica únicamente los ejemplos que el propio usuario graba en la página «Entrenar señas»;
- cualquier incorporación futura debe registrar su procedencia y su validación antes de considerarse traducción real.

## 7. Alcance por fase

La planificación detallada está en `03_PLAN_DE_DESARROLLO.md`. En resumen: la interfaz, el avatar 2D, el texto/audio, el reconocimiento demostrativo y la comunicación remota están implementados; las pruebas y la optimización final están en curso.
