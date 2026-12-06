// Procesa el texto en español para poder compararlo con la biblioteca de frases.
window.LSEC = window.LSEC || {};
LSEC.lenguaje = {
  normalizar: (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(),
};
