// Señas grabadas con la cámara en «Entrenar señas»: poses del avatar guardadas con LSEC.almacen.
// No están validadas por una persona que conozca la LSEC.
window.LSEC = window.LSEC || {};
LSEC.aprendidas = (function () {
  const CLAVE = LSEC.almacen.CLAVES.aprendidas;
  const leer = () => LSEC.almacen.leer(CLAVE, {});
  const poner = (d) => LSEC.almacen.poner(CLAVE, d);

  function guardar(palabra, cuadros) {
    if (!palabra || !Array.isArray(cuadros) || cuadros.length < 2) return false;
    const d = leer(), INICIO = 0.1, FINAL = 0.25; // pausas fijas cortas; el resto se compacta al reproducir
    const seq = [{ t: 0, pose: {} }].concat(cuadros.map((c) => ({ t: +(c.t + INICIO).toFixed(2), pose: c.pose })));
    seq.push({ t: +(seq[seq.length - 1].t + FINAL).toFixed(2), pose: {} }); // empieza y termina en posición neutral
    d[palabra] = { id: "aprendida-" + palabra, validada: false, origen: "entrenamiento", cuadros: seq };
    return poner(d);
  }
  const obtener = (id) => leer()[String(id).replace(/^aprendida-/, "")] || null;
  const tiene = (palabra) => !!leer()[palabra];
  function borrar(palabra) {
    const d = leer();
    if (!Object.prototype.hasOwnProperty.call(d, palabra)) return true;
    delete d[palabra];
    return poner(d);
  }
  const borrarTodo = () => poner({});
  const todas = () => JSON.parse(JSON.stringify(leer()));
  function importar(datos) {
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) return false;
    const d = leer();
    Object.keys(datos).forEach((k) => {
      if (datos[k] && Array.isArray(datos[k].cuadros)) d[k] = datos[k];
    });
    return poner(d);
  }
  return { guardar, obtener, tiene, borrar, borrarTodo, todas, importar };
})();
