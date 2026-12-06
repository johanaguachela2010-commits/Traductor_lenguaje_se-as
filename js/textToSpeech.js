// Texto a voz: usa el perfil activo de «Voz» y lee las frases largas en cadena.
// speechSynthesis a veces se corta con textos extensos: se divide por frases y se encadena con onend.
window.LSEC = window.LSEC || {};
LSEC.tts = (function () {
  const MAX = 170; // caracteres por frase; evita el corte de algunas voces de Chrome
  const disponible = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  let ultimo = "", ultimasOpciones = null, token = 0;
  const temporizadores = [];

  const limitar = (n, min, max, defecto) => {
    const x = Number(n);
    return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : defecto;
  };
  function ajustes(opciones) {
    const id = (opciones && opciones.perfil) || "principal";
    const a = LSEC.vozAjustes && LSEC.vozAjustes.obtener ? LSEC.vozAjustes.obtener(id) : null;
    return {
      voz: a ? a.voz : null,
      lang: (a && a.voz && a.voz.lang) || "es-ES",
      velocidad: limitar(a ? a.velocidad : 1, 0.85, 1.1, 1),
      tono: limitar(a ? a.tono : 1, 0.9, 1.1, 1),
      volumen: limitar(a ? a.volumen : 1, 0, 1, 1),
    };
  }
  function partes(texto) {
    const t = String(texto || "").trim();
    if (!t) return [];
    const salida = [];
    (t.match(/[^.!?]+[.!?]?/g) || [t]).map((x) => x.trim()).filter(Boolean).forEach((frase) => {
      if (frase.length <= MAX) { salida.push(frase); return; }
      let actual = "";
      frase.split(/\s+/).forEach((palabra) => {
        if (actual && actual.length + palabra.length + 1 > MAX) { salida.push(actual); actual = ""; }
        actual += (actual ? " " : "") + palabra;
        if (/[,;:]$/.test(palabra) && actual.length > MAX * 0.55) { salida.push(actual); actual = ""; }
      });
      if (actual) salida.push(actual);
    });
    return salida;
  }
  function limpiarTemporizadores() {
    while (temporizadores.length) window.clearTimeout(temporizadores.pop());
  }
  function detener() {
    token++;
    limpiarTemporizadores();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }
  function hablar(texto, opciones) {
    if (!disponible) return false;
    const fragmentos = partes(texto);
    if (!fragmentos.length) return false;
    detener();
    ultimo = String(texto);
    ultimasOpciones = opciones || null;
    const a = ajustes(ultimasOpciones), synth = window.speechSynthesis, mio = token;
    let i = 0;

    function siguiente() {
      if (mio !== token || i >= fragmentos.length) return;
      const u = new window.SpeechSynthesisUtterance(fragmentos[i++]);
      if (a.voz) { u.voice = a.voz; u.lang = a.voz.lang || a.lang; } else u.lang = a.lang;
      u.rate = a.velocidad; u.pitch = a.tono; u.volume = a.volumen;
      let hecho = false, timer = null;
      const avanzar = () => {
        if (hecho || mio !== token) return;
        hecho = true;
        if (timer !== null) {
          window.clearTimeout(timer);
          const pos = temporizadores.indexOf(timer);
          if (pos >= 0) temporizadores.splice(pos, 1);
        }
        siguiente();
      };
      u.onend = avanzar;
      u.onerror = avanzar;
      try { synth.speak(u); } catch (e) { return; }
      const estimado = Math.min(20000, Math.max(1500, u.text.length * 95 / a.velocidad)) + 1500;
      timer = window.setTimeout(() => {
        if (!hecho && mio === token && (!synth.speaking || u.text.length * 95 / a.velocidad > 19000)) avanzar();
      }, estimado);
      temporizadores.push(timer);
    }
    siguiente();
    return true;
  }
  function repetir() { return ultimo ? hablar(ultimo, ultimasOpciones) : false; }
  return { hablar, detener, repetir, disponible, partes };
})();
