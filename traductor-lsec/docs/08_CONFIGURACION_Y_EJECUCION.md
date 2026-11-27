# 08 · Configuración y ejecución

## 1. Requisitos

- Node.js para ejecutar `server.js` (sin paquetes que instalar). Visual Studio Code es opcional.
- Google Chrome recomendado; Edge y Firefox tienen soporte parcial de voz.
- Conexión a Internet para MediaPipe, los modelos, la voz en línea y el modo remoto.
- Cámara y micrófono con permiso del navegador.
- Para la PWA y la futura videollamada: `http://localhost` o HTTPS.

Necesitas **Node.js** (sin paquetes externos) para el servidor local que guarda las grabaciones directamente en `data/`. El resto del proyecto es HTML, CSS y JavaScript puro.

## 2. Ejecutar en local

1. Abrir una terminal en la carpeta `traductor-lsec`.
2. Ejecutar `node server.js` (o `npm start`). No hay que instalar dependencias.
3. Abrir `http://localhost:5500`.
4. Ir a «Modo local» o «Entrenar señas» y permitir el acceso a la cámara.

> Un servidor estático (Live Server, `python -m http.server`) sirve la interfaz, pero **no puede escribir** `data/recordings.js`: usa `node server.js` si quieres que las señas se guarden solas sin elegir carpetas.

> Abrir `index.html` con doble clic sirve para ver la interfaz, pero **no** para usar la cámara, instalar la PWA ni cargar los datos de voz.

## 3. Estructura de carpetas

```text
traductor-lsec/
├── docs/                  documentación técnica
├── assets/icons/          iconos de la PWA
├── css/                   estilos comunes, inicio, local, remoto y avatar
├── data/                  animaciones, frases y vocabulario (.js y .json)
├── js/                    módulos de la aplicación
├── pages/                 local.html, remote.html, entrenar.html
├── index.html             portada
├── manifest.json          configuración de la PWA
├── service-worker.js      caché para uso sin conexión
├── server.js              servidor local que escribe las grabaciones en data/
├── package.json           atajo `npm start`
└── README.md              índice rápido
```

## 4. Flujo recomendado de uso

1. **Enseñar señas:** abrir «Entrenar señas», elegir una palabra y pulsar «Grabar ejemplos (3 s)». Repetir varias veces con la mano bien iluminada. Al terminar cada grabación, los ejemplos, el avatar y las palabras nuevas se escriben solos en `data/recordings.js` y `data/recordings.json`, sin diálogos de guardado.
2. **Comprobar el avatar:** pulsar «Ver seña grabada en el avatar». El movimiento es aproximado y no está validado.
3. **Comunicarse en local:** abrir «Modo local». Cada persona activa su cámara. Una persona muestra la seña y, al retirar las manos, el mensaje se envía solo; la otra ve el texto, puede escucharlo y ver el avatar si la frase está en la biblioteca.
4. **Probar la biblioteca:** escribir `prueba del avatar` en el campo de mensaje. Es la única animación de demostración disponible.

## 5. Instalación como aplicación (PWA)

1. Servir la carpeta con `localhost` o HTTPS.
2. Abrir la app en Chrome.
3. En el menú del navegador elegir **Instalar aplicación** o usar el icono de instalación de la barra de direcciones.
4. Sin conexión se abre la interfaz y los datos guardados, pero no funcionan la cámara con IA, la voz en línea ni las videollamadas.

### Actualizar la caché

Cada vez que se modifique un archivo incluido en la caché:

1. Subir el número de `VERSION` en `service-worker.js` (por ejemplo, `lsec-v6`).
2. Si se creó un archivo nuevo, añadir su ruta a `ARCHIVOS`.
3. Recargar la página; el service worker anterior se elimina automáticamente al activarse el nuevo.

## 6. Modo remoto (Fase 5)

El modo remoto usa **Firebase en su capa gratuita** para la señalización y las salas, y **WebRTC** para audio y video. El código ya está implementado en `js/remoteSignaling.js` y `js/remoteMode.js`; solo falta configurar un proyecto Firebase propio.

### 6.1 Configurar Firebase

1. Crear un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. En **Authentication → Sign-in method**, activar **Anónimo**. La app no pide datos personales.
3. En **Realtime Database**, crear una base de datos (por ejemplo, en `europe-west1`) y elegir el modo **producción** para poder aplicar reglas.
4. En **Configuración del proyecto → Tus apps → SDK web**, copiar los valores de `apiKey`, `authDomain`, `databaseURL`, `projectId` y `appId`.
5. Pegar esos valores en `js/firebaseConfig.js` (se puede partir de `js/firebaseConfig.example.js`). Ese archivo se sirve al navegador: **no subas credenciales reales a un repositorio público**.
6. En **Realtime Database → Reglas**, pegar estas reglas y publicarlas:

```json
{
  "rules": {
    "salas": {
      "$codigo": {
        ".read": "auth != null",
        ".write": "auth != null",
        "creado": { ".validate": "newData.isNumber()" },
        "miembros": {
          "$id": {
            ".validate": "newData.hasChildren(['sesion', 'desde']) && newData.child('sesion').val() === $id && newData.child('desde').isNumber()"
          }
        },
        "senales": {
          "$id": {
            ".validate": "newData.hasChildren(['de', 'para', 'sesion', 'tipo', 'datos', 'fecha']) && newData.child('de').isString() && newData.child('para').isString() && newData.child('sesion').isString() && newData.child('tipo').isString()"
          }
        },
        "mensajes": {
          "$id": {
            ".validate": "newData.hasChildren(['de', 'sesion', 'texto', 'fecha']) && newData.child('texto').isString() && newData.child('texto').val().length <= 500"
          }
        },
        "$otro": { ".validate": false }
      }
    }
  }
}
```

Las reglas exigen sesión anónima (`auth != null`) y limitan la forma de los datos. No validan quién puede entrar en una sala concreta: el código de invitación actúa como secreto compartido. Para un despliegue público conviene endurecerlas más adelante.

### 6.2 Usar la sala

1. Abrir `pages/remote.html` desde `localhost` o HTTPS en el primer dispositivo y pulsar **Crear sala**.
2. Copiar el código de seis caracteres y enviarlo por otro medio al segundo dispositivo.
3. En el segundo dispositivo, abrir la misma dirección, escribir el código y pulsar **Unirse**.
4. Permitir cámara y micrófono en ambos. El estado pasa a **Conectado** cuando WebRTC establece el canal directo.
5. Enviar texto o señas reconocidas. El otro extremo ve el mensaje, escucha la voz de la videollamada y reproduce la animación asociada (`{ texto, animacion, estado }`). Las señas aprendidas son locales y no se copian entre equipos.
6. Pulsar **Salir de la sala** para liberar dispositivos. Al cerrar la pestaña, Firebase elimina el participante mediante `onDisconnect`.

### 6.3 STUN y TURN

`LSEC.rtcConfig.iceServers` incluye un servidor STUN público. En redes con NAT restrictivo o cortafuegos puede hacer falta un TURN; añadirlo en `js/firebaseConfig.js` con **credenciales temporales**, nunca secretos permanentes, porque el navegador puede leer esa configuración.

**No se guardarán credenciales reales en el repositorio.**

## 7. Solución de problemas

| Problema | Causa probable | Acción |
| --- | --- | --- |
| «No se pudo activar la cámara» | Permiso denegado o cámara ocupada | Permitir desde el candado de la barra y cerrar otras apps |
| «No se encontró ninguna cámara» | Sin dispositivo o selector incorrecto | Conectar la cámara o elegir otra |
| «No se pudo cargar MediaPipe» | Sin Internet o CDN bloqueado | Comprobar conexión y volver a intentar |
| El micrófono no transcribe | Navegador no compatible o permiso denegado | Usar Chrome y permitir el micrófono |
| La voz no se escucha | Sin voces españolas instaladas o audio silenciado | Instalar una voz española y revisar el volumen |
| El avatar no se mueve | Frase no incluida o animación no cargada | Escribir `prueba del avatar` y revisar la consola |
| La PWA no instala | Se abrió con `file://` | Usar `node server.js` o HTTPS |
| «Falta configurar Firebase» | `js/firebaseConfig.js` está vacío | Copiar los valores del proyecto Firebase |
| «Permission denied» al crear sala | Authentication anónima desactivada o reglas sin `auth != null` | Activar Anonymous y publicar las reglas indicadas |
| «La sala ya tiene dos participantes» | Tercera persona intentando entrar | Esperar a que alguien salga o crear otra sala |
| Las grabaciones no aparecen al recargar | La app se abrió con un servidor estático o el guardado falló | Cerrar Live Server/Python y abrir con `node server.js`; revisar el aviso «Guardado directo activo» |
| «No se pudo guardar» | Falta el servidor local | Ejecutar `node server.js` y abrir `http://localhost:5500` |
| La cámara se ve pero no hay audio/video remoto | Red con NAT restrictivo | Añadir un servidor TURN temporal en `LSEC.rtcConfig.iceServers` |
| Cambios que no se ven | Caché del service worker | Subir `VERSION` y recargar |

## 8. Publicación

Opciones gratuitas sugeridas cuando el proyecto esté terminado:

- **Firebase Hosting**: integra con la decisión de señalización y ofrece HTTPS.
- **GitHub Pages**: funciona para archivos estáticos; la señalización seguiría dependiendo de Firebase.

En ambos casos hay que comprobar que las rutas relativas y el `scope` del manifest siguen siendo correctos.

## 9. Documentación relacionada

- `01_VISION_Y_ALCANCE.md` · `02_ARQUITECTURA_TECNICA.md` · `03_PLAN_DE_DESARROLLO.md`
- `04_REQUISITOS_FUNCIONALES.md` · `05_AVATAR_2D_Y_TRADUCCION.md`
- `06_DATOS_Y_MODELOS.md` · `07_PRUEBAS_Y_CALIDAD.md`
