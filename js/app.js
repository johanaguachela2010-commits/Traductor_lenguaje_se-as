// Espacio común de la aplicación y detección de funciones del navegador
window.LSEC = window.LSEC || {};
LSEC.soporte = {
  camara: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
  vozAtexto: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  textoAvoz: "speechSynthesis" in window,
};
// Instalación como aplicación (PWA): solo funciona con http://localhost o HTTPS, no abriendo el archivo con doble clic
(function () {
  const aqui = document.currentScript && document.currentScript.src;
  if (!aqui || !("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  window.addEventListener("load", () => navigator.serviceWorker.register(new URL("../service-worker.js", aqui).href).catch(() => {}));
})();

const CLAVE_ESTILO = "lsec-avatar-estilo";
const leerEstilo = () => {
  try { const n = +(localStorage.getItem(CLAVE_ESTILO) || 0); return Number.isFinite(n) ? n : 0; } catch (e) { return 0; }
};
function aplicarEstilo(n) {
  try { localStorage.setItem(CLAVE_ESTILO, String(n)); } catch (e) {}
  document.querySelectorAll(".avatar-box .avatar, .hero-lienzo").forEach((a) => { if (a.__avatar) a.__avatar.cambiarEstilo(n); });
  document.querySelectorAll(".btn-estilo").forEach((b) => {
    const nombre = (LSEC.avatar2D && LSEC.avatar2D.estilos()[n]) || "";
    b.title = "Cambiar apariencia del avatar (" + nombre + ")";
    b.setAttribute("aria-label", b.title);
  });
}

// Controles de cada cuadro del avatar: agrandar el cuadro y cambiar la apariencia.
(function () {
  function preparar() {
    if (!LSEC.avatar2D) return;
    document.querySelectorAll(".escena").forEach((escena) => {
      const b = escena.querySelector(".btn-expandir");
      if (b && !b.dataset.listo) {
        b.dataset.listo = "1";
        b.addEventListener("click", () => {
          const grande = escena.classList.toggle("avatar-grande");
          b.textContent = grande ? "−" : "+";
          b.setAttribute("aria-pressed", String(grande));
          const et = grande ? "Reducir avatar" : "Agrandar avatar";
          b.setAttribute("aria-label", et);
          b.title = et;
        });
      }
    });
    document.querySelectorAll(".avatar-box").forEach((box) => {
      const lienzo = box.querySelector(".avatar");
      if (!lienzo || !lienzo.__avatar || box.querySelector(".btn-estilo")) return;
      lienzo.__avatar.cambiarEstilo(leerEstilo());
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn-estilo"; b.textContent = "◐";
      b.addEventListener("click", () => {
        const total = LSEC.avatar2D.estilos().length;
        aplicarEstilo((leerEstilo() + 1 + total) % total);
      });
      box.appendChild(b);
      aplicarEstilo(leerEstilo());
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", preparar);
  else preparar();
})();

// Portada: avatar con una pequeña demostración silenciosa (se respeta «reducir movimiento»).
(function () {
  function preparar() {
    const lienzo = document.getElementById("avatarHero");
    if (!lienzo || !LSEC.avatar2D) return;
    const av = LSEC.avatar2D.crear(lienzo, { estilo: leerEstilo() });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const poses = [
      { cabeza: -5, boca: 0.12, der: { hombro: 26, codo: 38, muneca: -10 } },
      { cabeza: 7, boca: 0.6, der: { hombro: 72, codo: 62, muneca: 18, dedos: [0.75, 0.2, 0.2, 0.2, 0.2] }, izq: { hombro: 16, codo: 26 } },
      { cabeza: 0, boca: 0.1, der: { hombro: 12, codo: 18 }, izq: { hombro: 10, codo: 14 } },
    ];
    let i = 0;
    setInterval(() => { i = (i + 1) % poses.length; av.poner(poses[i]); }, 1900);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", preparar);
  else preparar();
})();
