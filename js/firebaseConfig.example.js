// PLANTILLA DE EJEMPLO — no se carga desde las páginas.
// Copia los valores de Firebase Console > Configuración del proyecto > Tus apps > SDK web
// y pégalos en js/firebaseConfig.js. No subas ese archivo con credenciales reales.
window.LSEC = window.LSEC || {};
LSEC.firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "TU-PROYECTO.firebaseapp.com",
  databaseURL: "https://TU-PROYECTO-default-rtdb.REGION.firebaseio.com",
  projectId: "TU-PROYECTO",
  storageBucket: "TU-PROYECTO.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:abcdef123456",
};

LSEC.rtcConfig = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "turn:servidor.ejemplo.com:3478", username: "usuario", credential: "clave-temporal" },
  ],
};
