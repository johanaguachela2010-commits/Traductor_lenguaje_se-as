# 00 · Prompt maestro (documento original)

Este archivo conserva el encargo original. Las decisiones tomadas posteriormente (avatar 2D ya existente, señalización con Firebase, ausencia de datos validados y mantenimiento de la estructura de carpetas) se registran en `02_ARQUITECTURA_TECNICA.md` y prevalecen donde haya contradicción con el texto histórico.

---

# PROMPT MAESTRO PARA OPENCODE

## Proyecto: Traductor de Lengua de Señas Ecuatoriana (LSEC) a texto y audio, y de texto y audio a LSEC

Actúa como un desarrollador de software senior, arquitecto de aplicaciones web y especialista en inteligencia artificial, visión artificial, procesamiento de lenguaje y animación 2D.

Tu objetivo es desarrollar un sistema web capaz de facilitar la comunicación entre personas sordas y oyentes mediante la traducción bidireccional de la Lengua de Señas Ecuatoriana (LSEC).

**IMPORTANTE: Se ha cambiado una decisión fundamental del proyecto. Ya NO se utilizará un avatar 3D. El proyecto utilizará exclusivamente un AVATAR 2D. No implementes Three.js, modelos GLB/GLTF, esqueletos 3D ni ninguna otra tecnología destinada a representar un avatar tridimensional.**

---

## 1. OBJETIVO DEL PROYECTO

Desarrollar una aplicación web que permita:

**Dirección 1: LSEC → texto y audio**
- Acceder a la cámara del dispositivo.
- Capturar los movimientos de las manos del usuario.
- Detectar e interpretar las señas mediante visión artificial.
- Convertir las señas reconocidas en texto en español.
- Reproducir mediante voz el texto obtenido.

**Dirección 2: texto y audio → LSEC**
- Permitir que el usuario escriba una frase en español.
- Permitir que el usuario introduzca información mediante el micrófono.
- Convertir el audio en texto.
- Procesar la frase para identificar las señas correspondientes.
- Mostrar las señas mediante un avatar 2D animado.

La traducción debe contemplar frases completas, no solamente palabras aisladas. Cuando una frase no tenga una representación disponible, el sistema debe informar de esa limitación en lugar de inventar movimientos.

## 2. CARACTERÍSTICAS PRINCIPALES

La aplicación tendrá dos modalidades de comunicación:

### Modalidad local
Dos personas utilizan el mismo equipo.
- Una persona utiliza la cámara para realizar señas.
- La otra persona puede escribir o hablar.
- La interfaz debe permitir visualizar ambas direcciones de traducción.
- La distribución debe ser clara y sencilla.

### Modalidad remota
Dos personas utilizan dispositivos diferentes.
- Comunicación mediante una conexión en tiempo real.
- Transmisión de audio y video.
- Intercambio de mensajes y resultados de traducción.
- Sincronización de las traducciones cuando sea posible.

## 3. TECNOLOGÍAS PROPUESTAS

Utiliza las siguientes tecnologías cuando sean compatibles con la estructura existente:

**Frontend**
- HTML5.
- CSS3.
- JavaScript.
- Diseño responsive.

**Visión artificial**
- MediaPipe para detectar manos y obtener puntos de referencia.
- TensorFlow.js para ejecutar modelos de reconocimiento, si corresponde.
- Arquitectura preparada para incorporar modelos entrenados con datos reales de LSEC.

**Audio**
- Web Speech API para reconocimiento de voz.
- SpeechSynthesis API para convertir texto en audio.
- Control de errores y permisos del micrófono.

**Comunicación remota**
- WebRTC para comunicación en tiempo real.
- Firebase u otra solución adecuada para señalización y gestión de salas, si resulta necesaria.

**Avatar 2D**
- HTML, CSS y JavaScript.
- Canvas 2D o SVG, según la solución más apropiada.
- Sprites, secuencias de imágenes o animación mediante partes del cuerpo.
- Sistema de reproducción de animaciones asociado a las señas.

No agregues dependencias innecesarias. Justifica las tecnologías adicionales antes de incorporarlas.

## 4. ARQUITECTURA DEL AVATAR 2D

El avatar 2D será el encargado de representar visualmente las señas correspondientes a las frases introducidas por texto o audio.

Debe contemplar:

- Representación de un personaje humano en dos dimensiones.
- Movimiento de brazos y manos.
- Posibilidad de representar expresiones faciales y movimientos de cabeza.
- Animaciones fluidas y coordinadas.
- Reproducción de secuencias de señas.
- Control para reproducir, pausar y repetir una animación.
- Correspondencia entre cada animación y su seña o frase.
- Posibilidad de ampliar la biblioteca de animaciones posteriormente.

La arquitectura debe permitir incorporar nuevas señas sin modificar toda la aplicación.

No utilices movimientos aleatorios para simular una traducción. Cada animación debe estar asociada a una seña documentada y validada.

Si todavía no existen animaciones, crea únicamente una estructura de prueba claramente identificada como demostración, sin presentarla como una traducción real.

## 5. RECONOCIMIENTO DE SEÑAS

Implementa una arquitectura que permita:

1. Activar la cámara.
2. Detectar las manos.
3. Obtener los puntos de referencia.
4. Procesar los datos capturados.
5. Preparar las secuencias para el modelo de reconocimiento.
6. Obtener una predicción cuando exista un modelo entrenado.
7. Convertir el resultado en texto.
8. Enviar el texto al módulo de audio.

IMPORTANTE:
MediaPipe no traduce directamente la lengua de señas. Su función es detectar y obtener información de las manos. El reconocimiento depende de modelos entrenados con datos representativos de LSEC.

No inventes datasets, resultados de precisión ni modelos entrenados.

## 6. SISTEMA DE TRADUCCIÓN

Diseña un módulo independiente que gestione:

- Entrada de texto.
- Entrada de audio.
- Conversión de audio a texto.
- Procesamiento de frases.
- Identificación de señas disponibles.
- Asociación entre frases y animaciones 2D.
- Gestión de expresiones o elementos que todavía no estén disponibles.

La estructura debe permitir ampliar progresivamente el vocabulario y las frases admitidas.

No asumas que la gramática del español y la de LSEC son idénticas. La correspondencia entre ambas debe basarse en información lingüística validada.

## 7. PLAN DE DESARROLLO POR FASES

Desarrolla el proyecto de manera ordenada y progresiva.

### FASE 0: Análisis del proyecto
- Examina todos los archivos y carpetas existentes.
- Lee la documentación disponible dentro de `docs/`.
- Identifica tecnologías, dependencias y componentes existentes.
- Detecta errores o funcionalidades incompletas.
- Presenta una propuesta de arquitectura actualizada a 2D.
- No elimines archivos sin justificarlo.

### FASE 1: Interfaz y estructura
- Crear la interfaz principal.
- Implementar las modalidades local y remota.
- Diseñar los paneles de traducción.
- Incorporar los controles de cámara y micrófono.
- Adaptar la interfaz a computadoras y dispositivos móviles.

### FASE 2: Avatar 2D
- Crear el módulo independiente del avatar.
- Definir su estructura visual.
- Implementar el sistema de animaciones.
- Crear un mecanismo para cargar nuevas señas.
- Implementar reproducción, pausa y repetición.

### FASE 3: Texto y audio
- Implementar entrada de texto.
- Incorporar reconocimiento de voz.
- Incorporar síntesis de voz.
- Conectar el procesamiento de frases con el módulo del avatar.

### FASE 4: Reconocimiento LSEC
- Implementar detección de manos con MediaPipe.
- Preparar la extracción de puntos de referencia.
- Diseñar la integración con TensorFlow.js.
- Preparar el sistema para utilizar un modelo entrenado.
- Mostrar los resultados reconocidos en texto.

### FASE 5: Comunicación remota
- Implementar la comunicación mediante WebRTC.
- Crear salas de conexión.
- Gestionar permisos de cámara y micrófono.
- Sincronizar mensajes y resultados de traducción.

### FASE 6: Integración y pruebas
- Integrar todos los módulos.
- Comprobar ambas direcciones de traducción.
- Corregir errores.
- Evaluar el funcionamiento del avatar.
- Verificar la compatibilidad en diferentes navegadores.

### FASE 7: Finalización
- Preparar la aplicación como PWA si es viable.
- Optimizar el rendimiento.
- Documentar la instalación y ejecución.
- Elaborar documentación técnica.
- Identificar claramente las funciones terminadas y las pendientes.

## 8. ORGANIZACIÓN DEL PROYECTO

Mantén una estructura modular. Puedes adaptarla según el repositorio existente.

Una estructura de referencia:

```text
proyecto-traductor/
│
├── docs/
│   ├── README.md
│   ├── 00_PROMPT_MAESTRO_OPENCODE.md
│   ├── 01_VISION_Y_ALCANCE.md
│   ├── 02_ARQUITECTURA_TECNICA.md
│   ├── 03_PLAN_DE_DESARROLLO.md
│   ├── 04_REQUISITOS_FUNCIONALES.md
│   ├── 05_AVATAR_2D_Y_TRADUCCION.md
│   ├── 06_DATOS_Y_MODELOS.md
│   ├── 07_PRUEBAS_Y_CALIDAD.md
│   └── 08_CONFIGURACION_Y_EJECUCION.md
│
├── src/
│   ├── components/
│   ├── styles/
│   ├── modules/
│   │   ├── avatar2d/
│   │   ├── camera/
│   │   ├── recognition/
│   │   ├── translation/
│   │   ├── audio/
│   │   └── communication/
│   ├── data/
│   └── assets/
│       ├── avatar/
│       ├── animations/
│       └── images/
│
├── index.html
├── README.md
└── package.json
```

Esta estructura es orientativa. No reemplaces automáticamente la organización actual si ya existe una arquitectura funcional.

## 9. DOCUMENTACIÓN OBLIGATORIA

Actualiza todos los documentos Markdown de `docs/` para que sean coherentes con la nueva decisión del avatar 2D.

Debes:
- Eliminar referencias al avatar 3D.
- Eliminar instrucciones de Three.js y GLB/GLTF.
- Documentar la nueva arquitectura 2D.
- Actualizar las fases de desarrollo.
- Actualizar los requisitos técnicos.
- Documentar cómo se incorporan nuevas animaciones.
- Documentar las limitaciones del reconocimiento de LSEC.
- Mantener un registro de las decisiones técnicas.

El documento `05_AVATAR_2D_Y_TRADUCCION.md` debe explicar detalladamente el funcionamiento del avatar.

## 10. REGLAS DE TRABAJO

1. Antes de modificar el código, inspecciona el proyecto completo.
2. Lee la documentación de `docs/`.
3. No destruyas funcionalidades que ya funcionan.
4. Trabaja por fases y módulos independientes.
5. No avances a una fase importante sin verificar la anterior.
6. Explica qué archivos vas a crear o modificar.
7. Mantén un código organizado, comentado y reutilizable.
8. No inventes resultados de reconocimiento ni traducciones.
9. No utilices animaciones falsas como si fueran traducciones reales.
10. Prioriza soluciones gratuitas o de bajo costo.
11. Evita dependencias innecesarias.
12. Registra errores, limitaciones y tareas pendientes.
13. Si falta información, pregunta antes de tomar decisiones que afecten significativamente la arquitectura.

## 11. METODOLOGÍA DE EJECUCIÓN

El proyecto está pensado para estudiantes de segundo de Bachillerato de la especialidad Desarrollo de Software, con conocimientos tecnológicos básicos.

La planificación de referencia es de aproximadamente tres meses, con seis horas semanales.

Por tanto:
- Prioriza una primera versión funcional.
- Divide las tareas en objetivos pequeños.
- Evita arquitecturas innecesariamente complejas.
- Implementa primero las funciones esenciales.
- Deja las funciones avanzadas preparadas para futuras versiones.

## 12. PRIMERA INSTRUCCIÓN

Comienza únicamente con la FASE 0.

Analiza el repositorio, lee los documentos de `docs/` y presenta:

1. Estado actual del proyecto.
2. Tecnologías existentes.
3. Archivos y módulos que se deben modificar.
4. Arquitectura propuesta para el avatar 2D.
5. Cambios necesarios en la documentación.
6. Problemas técnicos y posibles limitaciones.
7. Plan detallado de implementación por fases.

**No comiences a modificar archivos ni a generar todo el código hasta presentar el diagnóstico y recibir autorización.**

El objetivo final es construir un traductor web funcional, modular, ampliable y accesible que utilice un avatar 2D para representar visualmente las señas de la Lengua de Señas Ecuatoriana.
