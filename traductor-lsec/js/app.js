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
// Botón «+» de cada cuadro del avatar: agranda un poco el avatar sin tapar la cámara.
(function () {
  function preparar() {
    document.querySelectorAll(".escena").forEach((escena) => {
      const b = escena.querySelector(".btn-expandir");
      if (!b || b.dataset.listo) return;
      b.dataset.listo = "1";
      b.addEventListener("click", () => {
        const grande = escena.classList.toggle("avatar-grande");
        b.textContent = grande ? "−" : "+";
        b.setAttribute("aria-pressed", String(grande));
        const et = grande ? "Reducir avatar" : "Agrandar avatar";
        b.setAttribute("aria-label", et);
        b.title = et;
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", preparar);
  else preparar();
})();
