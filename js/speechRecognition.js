// Voz a texto con la API del navegador (Chrome, necesita Internet).
window.LSEC = window.LSEC || {};
LSEC.voz = (function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const errores = {
    "not-allowed": "Permiso de micrófono denegado. Permítelo desde el candado de la barra de direcciones.",
    "service-not-allowed": "Permiso de micrófono denegado.", "no-speech": "No te escuché. Intenta de nuevo.",
    network: "Sin conexión: el reconocimiento de voz necesita Internet.", "audio-capture": "No se encontró un micrófono.",
  };
  function escuchar({ alTexto, alEstado, alError }) {
    if (!SR) { alError("Tu navegador no admite reconocimiento de voz. Usa Google Chrome."); return null; }
    const r = new SR(); r.lang = "es-EC"; r.interimResults = false;
    r.onstart = () => alEstado("escuchando");
    r.onresult = (e) => alTexto(e.results[0][0].transcript);
    r.onerror = (e) => alError(errores[e.error] || "No se pudo reconocer la voz.");
    r.onend = () => alEstado("inactivo");
    try { r.start(); } catch (e) { alError("El micrófono ya está en uso."); }
    return r;
  }
  return { escuchar, disponible: !!SR };
})();
