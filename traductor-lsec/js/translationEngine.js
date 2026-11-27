// Busca frases completas en data/phrases.json. No traduce palabra por palabra ni inventa señas.
window.LSEC = window.LSEC || {};
LSEC.traductor = (function () {
  let frases = null;
  async function cargar() { // los datos llegan por data/phrases.js, sin necesidad de servidor
    if (frases) return frases;
    const d = LSEC.datos && LSEC.datos.frases;
    if (!d) throw new Error("Falta data/phrases.js");
    frases = d.frases; return frases;
  }
  function traducir(texto) {
    if (!frases) return { estado: "error", mensaje: "Los datos de traducción no están cargados. Revisa la carpeta data." };
    const k = LSEC.lenguaje.normalizar(texto), f = frases.find((x) => LSEC.lenguaje.normalizar(x.espanol) === k);
    if (!f) {
      const ap = LSEC.aprendidas && LSEC.aprendidas.obtener(k); // seña grabada por el equipo con la misma palabra
      if (ap) return { estado: "aprendida", animacion: ap, mensaje: "Seña grabada por el equipo con la cámara. No está validada por una persona que conozca la LSEC." };
      return { estado: "no_disponible", mensaje: "Esa frase todavía no está incorporada a la biblioteca." };
    }
    const animacion = LSEC.animaciones.obtener(f.animacion);
    if (!animacion) return { estado: "sin_animacion", frase: f, mensaje: "La frase existe, pero su animación todavía no está preparada." };
    return { estado: f.validada ? "validada" : "sin_validar", frase: f, animacion,
      mensaje: f.validada ? "Frase validada de la biblioteca." : "Animación de prueba, sin validar. No es una seña de la LSEC." };
  }
  return { cargar, traducir };
})();
