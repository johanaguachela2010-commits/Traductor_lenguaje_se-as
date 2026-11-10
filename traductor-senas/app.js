// Traductor de señas: prototipo. Vocabulario de ejemplo; las señas se "enseñan" con la cámara.
const VOCAB = [
  { id: "hola", label: "Hola", say: "hola", keys: ["hola"] },
  { id: "gracias", label: "Gracias", say: "gracias", keys: ["gracias"] },
  { id: "uno", label: "1", say: "uno", keys: ["uno", "1"] },
  { id: "dos", label: "2", say: "dos", keys: ["dos", "2"] },
  { id: "tres", label: "3", say: "tres", keys: ["tres", "3"] },
];
const UMBRAL = 2.2, VECINOS = 5, CLAVE = "senas-ejemplos-v1";
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const $ = (id) => document.getElementById(id);
const video = $("video"), lienzo = $("lienzo"), ctx = lienzo.getContext("2d");
let muestras = [];
try { muestras = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (e) {}
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(muestras)); } catch (e) {} };

// Pestañas
document.querySelectorAll(".k").forEach((b) => (b.onclick = () => {
  detenerCamara();
  document.querySelectorAll(".k").forEach((x) => x.classList.toggle("on", x === b));
  [1, 2, 3].forEach((n) => ($("v" + n).hidden = String(n) !== b.dataset.v));
}));
VOCAB.forEach((v) => {
  $("selPal").add(new Option(v.label, v.id));
  const s = document.createElement("span"); s.className = "p"; s.textContent = v.label; $("chips").appendChild(s);
});
const contar = (pre = "") => ($("cuenta").textContent = pre + "Ejemplos: " + VOCAB.map((v) => v.label + " " + muestras.filter((m) => m.w === v.id).length).join(" · "));

// Cámara y MediaPipe
let detector = null, stream = null, activo = false, ultimo = -1, hist = [], actual = null, grab = null, ultGrab = 0;
const estado = (t, vivo) => { $("pillTxt").textContent = t; $("pill").classList.toggle("live", !!vivo); };
const mensaje = (t) => { $("msg").textContent = t || ""; $("msg").hidden = !t; };
function errCam(e) {
  if (e.name === "NotAllowedError") return "Permiso denegado. Permite la cámara en el candado de la barra de direcciones y vuelve a intentar.";
  if (e.name === "NotFoundError") return "No se encontró ninguna cámara.";
  if (e.name === "NotReadableError") return "Otra aplicación está usando la cámara. Ciérrala e inténtalo de nuevo.";
  return "No se pudo activar la cámara (" + e.name + ").";
}
async function cargarMediaPipe() {
  if (detector) return;
  const base = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  const { HandLandmarker, FilesetResolver } = await import(base + "/vision_bundle.mjs");
  const vision = await FilesetResolver.forVisionTasks(base + "/wasm");
  detector = await HandLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" },
    runningMode: "VIDEO", numHands: 2,
  });
}
async function activarCamara() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { mensaje("Abre la página con Live Server (localhost) o HTTPS para usar la cámara."); return; }
  $("btnCam").disabled = true; estado("Cargando…"); mensaje("Cargando el detector de manos…");
  try { await cargarMediaPipe(); } catch (e) { console.error(e); estado("Cámara apagada"); mensaje("No se pudo cargar MediaPipe. Revisa tu conexión a internet."); $("btnCam").disabled = false; return; }
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false }); }
  catch (e) { estado("Cámara apagada"); mensaje(errCam(e)); $("btnCam").disabled = false; return; }
  video.srcObject = stream; await video.play();
  lienzo.width = video.videoWidth; lienzo.height = video.videoHeight;
  $("cam").style.aspectRatio = video.videoWidth + " / " + video.videoHeight;
  activo = true; mensaje(""); estado("Cámara activa", true);
  $("btnCam").textContent = "Detener cámara"; $("btnCam").disabled = false;
  bucle();
}
function detenerCamara() {
  activo = false;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null; video.srcObject = null; ctx.clearRect(0, 0, lienzo.width, lienzo.height);
  hist = []; actual = null; if (grab) finGrab(true);
  estado("Cámara apagada"); mensaje("Pulsa «Activar cámara» para empezar.");
  $("btnCam").textContent = "Activar cámara"; $("btnCam").disabled = false; mostrar();
}
$("btnCam").onclick = () => (activo ? detenerCamara() : activarCamara());

function bucle() {
  if (!activo) return;
  if (video.readyState >= 2 && video.currentTime !== ultimo) {
    ultimo = video.currentTime;
    const W = lienzo.width, H = lienzo.height;
    const manos = detector.detectForVideo(video, performance.now()).landmarks, lm = manos[0];
    ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0, W, H);
    manos.forEach((m) => dibujar(m, W, H)); ctx.restore();
    if (lm) procesar(caract(lm, W, H)); else procesar(null);
  }
  requestAnimationFrame(bucle);
}
function dibujar(lm, W, H) {
  ctx.strokeStyle = ctx.fillStyle = "#5FE3B8"; ctx.lineWidth = 3;
  BONES.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(lm[a].x * W, lm[a].y * H); ctx.lineTo(lm[b].x * W, lm[b].y * H); ctx.stroke(); });
  lm.forEach((p) => { ctx.beginPath(); ctx.arc(p.x * W, p.y * H, 5, 0, 7); ctx.fill(); });
}
// Características: los 21 puntos relativos a la muñeca y escalados por el tamaño de la palma
function caract(lm, W, H) {
  const p = lm.map((q) => [q.x * W, q.y * H]);
  const e = Math.hypot(p[9][0] - p[0][0], p[9][1] - p[0][1]) || 1;
  return p.flatMap((q) => [(q[0] - p[0][0]) / e, (q[1] - p[0][1]) / e]).map((v) => +v.toFixed(3));
}
const dist = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));
// KNN: compara con los ejemplos guardados y vota entre los más parecidos
function clasificar(f) {
  if (muestras.length < VECINOS) return null;
  const v = muestras.map((m) => ({ w: m.w, d: dist(m.f, f) })).sort((a, b) => a.d - b.d).slice(0, VECINOS);
  const votos = {}; v.forEach((x) => (votos[x.w] = (votos[x.w] || 0) + 1));
  const w = Object.keys(votos).sort((a, b) => votos[b] - votos[a])[0];
  const ds = v.filter((x) => x.w === w).map((x) => x.d);
  return votos[w] >= 3 && ds.reduce((a, b) => a + b, 0) / ds.length < UMBRAL ? w : null;
}
function procesar(f) {
  const t = performance.now();
  if (grab) {
    if (f && t - ultGrab > 100) { muestras.push({ w: grab.w, f }); grab.n++; ultGrab = t; }
    if (t > grab.fin) finGrab();
  }
  hist.push(f ? clasificar(f) : null); if (hist.length > 8) hist.shift();
  const c = {}; hist.forEach((h) => { if (h) c[h] = (c[h] || 0) + 1; });
  const top = Object.keys(c).find((k) => c[k] >= 5) || null;
  if (top !== actual) { actual = top; mostrar(); }
}
function mostrar() {
  const v = VOCAB.find((x) => x.id === actual);
  $("resBox").textContent = v ? v.label : "—"; $("resNom").textContent = v ? v.label : "Sin seña";
  $("resSub").textContent = v ? "Detectada con la cámara" : "Muestra una seña a la cámara"; $("btnOir").disabled = !v;
}
// Enseñar señas
$("btnGrab").onclick = () => {
  if (!activo) { $("cuenta").textContent = "Primero activa la cámara."; return; }
  grab = { w: $("selPal").value, fin: performance.now() + 3000, n: 0 };
  $("btnGrab").disabled = true; $("btnGrab").textContent = "Grabando… mantén la seña";
};
function finGrab(cancelado) {
  const n = grab.n; grab = null; guardar();
  $("btnGrab").disabled = false; $("btnGrab").textContent = "Grabar ejemplos (3 s)";
  contar(!cancelado && n === 0 ? "No vi tu mano, inténtalo de nuevo. " : "");
}
$("btnBorrar").onclick = () => { if (confirm("¿Borrar todos los ejemplos guardados?")) { muestras = []; guardar(); contar(); } };
// Voz
function hablar(t) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t), vz = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith("es"));
  if (vz) { u.voice = vz; u.lang = vz.lang; } else u.lang = "es-ES";
  speechSynthesis.speak(u);
}
$("btnOir").onclick = () => { const v = VOCAB.find((x) => x.id === actual); if (v) hablar(v.say); };
// Texto y voz a señas: se dibuja la pose promedio de los ejemplos guardados
const limpiar = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
function promedio(id) {
  const m = muestras.filter((x) => x.w === id);
  return m.length ? m[0].f.map((_, i) => m.reduce((s, x) => s + x.f[i], 0) / m.length) : null;
}
function dibujoSVG(f) {
  const P = []; for (let i = 0; i < 21; i++) P.push([-f[2 * i], f[2 * i + 1]]);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = 170 / Math.max(x1 - x0, y1 - y0), ox = 100 - ((x0 + x1) / 2) * s, oy = 100 - ((y0 + y1) / 2) * s;
  const q = P.map((p) => [p[0] * s + ox, p[1] * s + oy]);
  const l = BONES.map(([a, b]) => `<line x1="${q[a][0]}" y1="${q[a][1]}" x2="${q[b][0]}" y2="${q[b][1]}"/>`).join("");
  const c = q.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4"/>`).join("");
  return `<svg viewBox="0 0 200 200" width="170" height="170" aria-hidden="true" stroke="#3B3FD8" stroke-width="2.5" stroke-linecap="round" fill="#3B3FD8">${l}${c}</svg>`;
}
const vacio = (c) => (c.innerHTML = '<div class="v"><b class="big2">…</b><span>Aquí aparecerá la seña</span></div>');
function mostrarSenas(texto, cont, aviso) {
  const ok = [], no = [];
  limpiar(texto).forEach((w) => { const v = VOCAB.find((x) => x.keys.includes(w)); v ? ok.push(v) : no.push(w); });
  if (!ok.length) vacio(cont); else cont.innerHTML = "";
  ok.forEach((v) => {
    const f = promedio(v.id), d = document.createElement("div"); d.className = "v";
    d.innerHTML = f ? dibujoSVG(f) + `<b>${v.label}</b>` : `<b class="big2">${v.label}</b><span>Aún no grabaste esta seña en «Señas a texto»</span>`;
    cont.appendChild(d);
  });
  aviso.textContent = no.length ? "No hay seña disponible para: " + no.join(", ") : ok.length || !texto.trim() ? "" : "";
}
$("btnMostrar").onclick = () => mostrarSenas($("txt").value, $("sg2"), $("msg2"));
$("txt").onkeydown = (e) => { if (e.key === "Enter") $("btnMostrar").click(); };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
$("btnMic").onclick = () => {
  if (!SR) { $("micEstado").textContent = "Tu navegador no admite reconocimiento de voz. Usa Google Chrome."; return; }
  const r = new SR(); let falla = false; r.lang = "es-EC"; r.interimResults = false;
  r.onstart = () => ($("micEstado").textContent = "Escuchando…");
  r.onresult = (e) => { const t = e.results[0][0].transcript; $("micTexto").textContent = t; mostrarSenas(t, $("sg3"), $("msg3")); };
  r.onerror = (e) => {
    falla = true;
    const m = { "not-allowed": "Permiso de micrófono denegado. Permítelo en el candado de la barra de direcciones.", "service-not-allowed": "Permiso de micrófono denegado.", "no-speech": "No te escuché. Intenta de nuevo.", "network": "Sin conexión: el reconocimiento de voz necesita internet.", "audio-capture": "No se encontró un micrófono." };
    $("micEstado").textContent = m[e.error] || "No se pudo reconocer la voz.";
  };
  r.onend = () => { if (!falla) $("micEstado").textContent = "Toca el micrófono y habla"; };
  r.start();
};
vacio($("sg2")); vacio($("sg3")); contar(); mostrar();
