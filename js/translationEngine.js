// Traduce buscando la frase completa y, si no está, animando cada palabra en orden con la seña grabada o de la biblioteca.
window.LSEC = window.LSEC || {};
LSEC.traductor = (function () {
  let frases = null;
  async function cargar() { // los datos llegan por data/phrases.js, sin necesidad de servidor
    if (frases) return frases;
    const d = LSEC.datos && LSEC.datos.frases;
    if (!d) throw new Error("Falta data/phrases.js");
    frases = d.frases; return frases;
  }
  const norm = (t) => LSEC.lenguaje.normalizar(String(t == null ? "" : t));
  const frasePor = (k) => (frases || []).find((x) => norm(x.espanol) === k);

  // «1» y «uno» son la misma seña grabada: el vocabulario guarda la palabra con id «uno».
  function idDePalabra(k) {
    const vocab = (LSEC.datos && LSEC.datos.vocabulario && LSEC.datos.vocabulario.palabras) || [];
    const v = vocab.find((p) => norm(p.palabra) === k || norm(p.id) === k);
    return v ? v.id : k;
  }
  function seniaDe(k) {
    const f = frasePor(k);
    if (f) {
      const an = LSEC.animaciones && LSEC.animaciones.obtener(f.animacion);
      return an ? { id: an.id, etiqueta: f.espanol, estado: f.validada ? "validada" : "sin_validar" }
        : { id: null, etiqueta: f.espanol, estado: "sin_animacion" };
    }
    const ap = LSEC.aprendidas && LSEC.aprendidas.obtener(idDePalabra(k));
    return ap ? { id: ap.id, etiqueta: k, estado: "aprendida" } : null;
  }
  const sinDatos = () => ({ estado: "error", mensaje: "Los datos de traducción no están cargados. Revisa la carpeta data." });
  const noDisponible = (mensaje) => ({ estado: "no_disponible", mensaje: mensaje || "Esa frase todavía no está incorporada a la biblioteca." });

  function traducir(texto) {
    if (!frases) return sinDatos();
    const k = norm(texto);
    if (!k) return noDisponible("Escribe un mensaje.");
    const f = frasePor(k);
    if (f) {
      const animacion = LSEC.animaciones && LSEC.animaciones.obtener(f.animacion);
      if (!animacion) return { estado: "sin_animacion", frase: f, mensaje: "La frase existe, pero su animación todavía no está preparada." };
      const validada = !!f.validada, estado = validada ? "validada" : "sin_validar";
      return { estado, frase: f, animacion,
        pasos: [{ id: animacion.id, etiqueta: f.espanol, estado }],
        mensaje: validada ? "Frase validada de la biblioteca." : "Animación de prueba, sin validar. No es una seña de la LSEC." };
    }

    const partes = k.split(" ").filter(Boolean);
    const pasos = partes.map((p) => seniaDe(p) || { id: null, etiqueta: p, estado: "no_disponible" });
    const conAnimacion = pasos.filter((p) => p.id);
    if (!conAnimacion.length) {
      const ap = LSEC.aprendidas && LSEC.aprendidas.obtener(k); // frase completa grabada como una sola seña
      if (ap) return { estado: "aprendida", animacion: ap,
        pasos: [{ id: ap.id, etiqueta: texto, estado: "aprendida" }],
        mensaje: "Seña grabada por el equipo con la cámara. No está validada por una persona que conozca la LSEC." };
      return noDisponible();
    }
    if (partes.length === 1) {
      const p = pasos[0], animacion = LSEC.animaciones && LSEC.animaciones.obtener(p.id);
      return { estado: p.estado, animacion, pasos,
        mensaje: p.estado === "aprendida"
          ? "Seña grabada por el equipo con la cámara. No está validada por una persona que conozca la LSEC."
          : "Animación de prueba, sin validar. No es una seña de la LSEC." };
    }
    const faltan = pasos.filter((p) => !p.id).map((p) => p.etiqueta);
    const nombres = pasos.filter((p) => p.id).map((p) => p.etiqueta);
    return {
      estado: faltan.length ? "parcial" : "sin_validar", pasos,
      mensaje: "Señas en orden: " + nombres.join(" → ") +
        (faltan.length ? ". Sin animación: " + faltan.join(", ") : "") +
        ". Animaciones de prueba, no señas validadas de la LSEC.",
    };
  }
  return { cargar, traducir };
})();
