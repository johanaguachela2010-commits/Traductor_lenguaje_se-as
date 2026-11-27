// Texto a voz con speechSynthesis: reproducir, detener y repetir.
window.LSEC = window.LSEC || {};
LSEC.tts = (function () {
  const ok = "speechSynthesis" in window; let ultimo = "";
  function hablar(t) {
    if (!ok) return false;
    speechSynthesis.cancel(); ultimo = t;
    const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith("es"));
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "es-ES";
    speechSynthesis.speak(u); return true;
  }
  return { hablar, detener: () => ok && speechSynthesis.cancel(), repetir: () => ultimo && hablar(ultimo), disponible: ok };
})();
