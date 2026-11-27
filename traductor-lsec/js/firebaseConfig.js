// Configuración local del modo remoto (Fase 5).
// Rellena los valores con los datos de tu propio proyecto de Firebase.
// No guardes credenciales reales en un repositorio público: este archivo se sirve al navegador.
window.LSEC = window.LSEC || {};
LSEC.firebaseConfig = {
  apiKey: "AIzaSyDyELP7osNZ0-D42DuvcrRdDEZZ8col76U",
  authDomain: "traductor-de-lecs.firebaseapp.com",
  databaseURL: "https://traductor-de-lecs-default-rtdb.firebaseio.com",
  projectId: "traductor-de-lecs",
  storageBucket: "traductor-de-lecs.firebasestorage.app",
  messagingSenderId: "1040732738259",
  appId: "1:1040732738259:web:9088295b823d7b49a2ba26",
};

// Servidores para WebRTC. STUN público funciona en muchas redes;
// en redes restringidas puede hacer falta un TURN con credenciales temporales.
LSEC.rtcConfig = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    // Ejemplo de TURN (rellenar solo con credenciales temporales, nunca secretos permanentes):
    // { urls: "turn:servidor.ejemplo.com:3478", username: "usuario", credential: "clave-temporal" },
  ],
};
