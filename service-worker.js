// Guarda los archivos propios de la app para abrirla sin conexión. No guarda servicios externos
// (MediaPipe, Firebase, voz en línea, videollamadas), que sí necesitan Internet.
const VERSION = "lsec-v25";
const ARCHIVOS = [
  "./", "index.html", "manifest.json",
  "./assets/images/lsec-comunicacion.svg",
  "pages/local.html", "pages/remote.html", "pages/entrenar.html",
  "css/styles.css", "css/home.css", "css/local.css", "css/remote.css", "css/avatar.css", "css/voiceSettings.css",
  "js/app.js", "js/navigation.js", "js/camera.js", "js/languageProcessor.js", "js/avatar2D.js", "js/animationManager.js",
  "js/translationEngine.js", "js/speechRecognition.js", "js/textToSpeech.js", "js/handDetection.js", "js/signRecognition.js",
  "js/localMode.js", "js/remoteMode.js", "js/remoteSignaling.js", "js/firebaseConfig.js", "js/firebaseApp.js", "js/adminAuth.js", "js/trainer.js", "js/learnedSigns.js", "js/handToAvatar.js",
  "js/storage.js", "js/backup.js", "js/voiceSettings.js", "server.js",
  "data/animationMappings.js", "data/phrases.js", "data/vocabulary.js", "data/recordings.js",
  "data/animationMappings.json", "data/phrases.json", "data/vocabulary.json", "data/recordings.json",
  "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon-maskable-512.png",
];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // lo externo va directo a la red
  e.respondWith(
    fetch(e.request).then((r) => { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
  );
});
