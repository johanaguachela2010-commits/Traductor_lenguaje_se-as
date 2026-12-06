# 03 · Plan de desarrollo

## 1. Contexto

Planificación para aproximadamente **tres meses a seis horas semanales**. Los objetivos se dividen en tareas pequeñas y se verifica cada fase antes de pasar a la siguiente. Se prioriza una primera versión funcional sobre las funciones avanzadas.

## 2. Estado de las fases

| Fase | Nombre | Estado |
| --- | --- | --- |
| 0 | Análisis del proyecto | ✅ Completada |
| 1 | Interfaz y estructura | ✅ Completada |
| 2 | Avatar 2D | 🟡 Base funcionando; pendiente de formalizar metadatos y accesibilidad |
| 3 | Texto y audio | 🟡 Implementado; pendiente de verificación cruzada en Fase 6 |
| 4 | Reconocimiento LSEC | 🟡 Demostración implementada; pendiente de optimizar y documentar |
| 5 | Comunicación remota | ✅ Implementada (Firebase + WebRTC; falta configuración propia del proyecto) |
| 6 | Integración y pruebas | ⬜ Pendiente |
| 7 | Finalización | 🟡 PWA funcionando; pendiente de ajustes finales y cierre documental |

## 3. Detalle por fase

### FASE 0 · Análisis
- Inventario de los 38 archivos existentes.
- Lectura de código, datos, PWA y estados declarados en el README.
- Resultado: no existe código 3D ni carpeta `docs/`; el avatar ya es SVG 2D.
- Entregable: diagnóstico presentado y autorizado.

### FASE 1 · Interfaz y estructura
- Creación de los 9 documentos de `docs/`.
- Actualización de `README.md` como índice y estado real.
- Aviso explícito de ausencia de datos LSEC validados en la interfaz.
- Ajustes menores: etiqueta del botón «Pausar», argumentos ignorados en la carga de datos, regla CSS sin uso, caché de los `.json` y versión del service worker.
- **Verificación:** sintaxis JavaScript correcta, todas las referencias locales existen, páginas sirven con HTTP 200.

### FASE 2 · Avatar 2D
- Confirmar el formato de poses y cuadros documentado en `05_AVATAR_2D_Y_TRADUCCION.md`.
- Añadir campos de trazabilidad (`fuente`, `fecha`, `validador`) sin activar `validada`.
- Mejorar `aria-label` del SVG para describir la seña mostrada.
- Probar reproducir / pausar / reanudar / repetir / detener.
- **Verificación:** la animación de prueba se reproduce y se anuncia como no validada.

### FASE 3 · Texto y audio
- Revisar mensajes de error de permisos de micrófono y navegadores no compatibles.
- Comprobar que el texto escrito o dictado pueda editarse antes de enviarse; las señas se envían solas al retirar las manos.
- Conectar voz → texto → traductor → avatar y texto recibido → voz.
- **Verificación:** flujo completo en Chrome con `es-EC`.

### FASE 4 · Reconocimiento LSEC
- Compartir una sola instancia de MediaPipe entre los dos paneles del modo local.
- Definir un adaptador de modelo con la interfaz `clasificar(features) → id | null`.
- Documentar con claridad que MediaPipe no traduce y que el KNN es demostrativo.
- **Verificación:** la seña grabada aparece como texto y se etiqueta como no validada.

### FASE 5 · Comunicación remota
- Crear plantilla de configuración Firebase sin credenciales reales (`js/firebaseConfig.js` y `.example.js`).
- Generar y unirse a salas de seis caracteres con Realtime Database; máximo dos participantes.
- Autenticación anónima y reglas que exigen sesión iniciada.
- Señalización WebRTC con oferta determinista, respuesta e intercambio de candidatos ICE.
- Audio y video entre pares; controles de micrófono y cámara.
- Sincronizar mensajes y resultados de traducción (`{ texto, animacion, estado }`).
- Estados de conexión, limpieza de sala y soporte para TURN en redes restringidas.
- **Verificación:** dos pestañas o dispositivos se conectan e intercambian texto, voz y avatar (requiere proyecto Firebase configurado).

### FASE 6 · Integración y pruebas
- Ejecutar el checklist de `07_PRUEBAS_Y_CALIDAD.md`.
- Probar Chrome, Edge y Firefox; escritorio y móvil.
- Comprobar ambas direcciones de traducción y el comportamiento sin conexión.
- Registrar incidencias y corregirlas.
- **Verificación:** checklist completo sin errores bloqueantes.

### FASE 7 · Finalización
- Actualizar `service-worker.js` con cualquier archivo nuevo y subir `VERSION`.
- Optimizar el tamaño de las poses y el uso de `requestAnimationFrame`.
- Cerrar `08_CONFIGURACION_Y_EJECUCION.md` con despliegue y solución de problemas.
- Separar explícitamente funciones terminadas y pendientes en el README.
- **Verificación:** PWA instala y abre; documentación coherente con el código.

## 4. Criterio para avanzar

No se inicia una fase mientras la anterior no cumpla su verificación. Si aparece un problema que bloquea la fase, se registra en `07_PRUEBAS_Y_CALIDAD.md` y se resuelve antes de continuar.

## 5. Tareas pendientes registradas

- Crear el proyecto Firebase del equipo y rellenar `js/firebaseConfig.js` para probar el modo remoto.
- Un solo detector MediaPipe compartido.
- Metadatos de trazabilidad en las animaciones.
- `aria-label` descriptivo en el avatar.
- Pruebas en varios navegadores y dispositivos.
- Verificar la disponibilidad futura de la versión fijada de MediaPipe.
