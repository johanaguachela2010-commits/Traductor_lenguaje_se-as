// Estado de las grabaciones cargado desde los archivos del programa (data/recordings.js).
// No guarda en localStorage: la persistencia son los archivos data/recordings.js y data/recordings.json.
// Solo lo lee una vez para recuperar grabaciones de versiones anteriores.
window.LSEC = window.LSEC || {};
LSEC.almacen = (function () {
  const CLAVES = {
    ejemplos: "senas-ejemplos-v1",
    vocabulario: "senas-vocabulario-v1",
    aprendidas: "lsec-aprendidas-v1",
  };
  const datos = {
    [CLAVES.ejemplos]: [],
    [CLAVES.vocabulario]: [],
    [CLAVES.aprendidas]: {},
  };
  let error = "";
  const clon = (v) => JSON.parse(JSON.stringify(v));
  const esObjeto = (v) => v && typeof v === "object" && !Array.isArray(v);

  function cargarDelPrograma() {
    const s = LSEC.datos && LSEC.datos.grabaciones;
    if (!s) return;
    if (Array.isArray(s.ejemplos)) datos[CLAVES.ejemplos] = clon(s.ejemplos);
    if (Array.isArray(s.vocabulario)) datos[CLAVES.vocabulario] = clon(s.vocabulario);
    if (esObjeto(s.aprendidas)) datos[CLAVES.aprendidas] = clon(s.aprendidas);
  }
  function leer(clave, defecto) {
    return Object.prototype.hasOwnProperty.call(datos, clave) ? clon(datos[clave]) : clon(defecto);
  }
  function poner(clave, valor) {
    datos[clave] = clon(valor);
    error = "";
    return true;
  }
  function exportar() {
    return {
      formato: "lsec-grabaciones",
      version: 1,
      fecha: new Date().toISOString(),
      ejemplos: leer(CLAVES.ejemplos, []),
      vocabulario: leer(CLAVES.vocabulario, []),
      aprendidas: leer(CLAVES.aprendidas, {}),
    };
  }
  function importar(d) {
    if (!esObjeto(d)) return false;
    datos[CLAVES.ejemplos] = Array.isArray(d.ejemplos) ? clon(d.ejemplos) : [];
    datos[CLAVES.vocabulario] = Array.isArray(d.vocabulario) ? clon(d.vocabulario) : [];
    datos[CLAVES.aprendidas] = esObjeto(d.aprendidas) ? clon(d.aprendidas) : {};
    error = "";
    return true;
  }
  function textoJS(d) {
    return "// Grabaciones de señas incluidas en el programa. Generadas desde «Entrenar señas».\n" +
      "// Mantén sincronizado con recordings.json. No son señas validadas de LSEC.\n" +
      "window.LSEC = window.LSEC || {};\n" +
      "LSEC.datos = LSEC.datos || {};\n" +
      "LSEC.datos.grabaciones = " + JSON.stringify(d, null, 2) + ";\n";
  }

  // Recupera grabaciones de versiones anteriores que estaban en localStorage y aún no están en los archivos.
  function migrarDelNavegador() {
    const s = LSEC.datos && LSEC.datos.grabaciones;
    const vacio = !s || (
      (!s.ejemplos || !s.ejemplos.length) &&
      (!s.vocabulario || !s.vocabulario.length) &&
      (!s.aprendidas || !Object.keys(s.aprendidas).length)
    );
    if (!vacio) return;
    try {
      const ej = JSON.parse(localStorage.getItem("senas-ejemplos-v1") || "[]");
      const voc = JSON.parse(localStorage.getItem("senas-vocabulario-v1") || "[]");
      const ap = JSON.parse(localStorage.getItem("lsec-aprendidas-v1") || "{}");
      if (Array.isArray(ej) && ej.length) datos[CLAVES.ejemplos] = clon(ej);
      if (Array.isArray(voc) && voc.length) datos[CLAVES.vocabulario] = clon(voc);
      if (esObjeto(ap) && Object.keys(ap).length) datos[CLAVES.aprendidas] = clon(ap);
    } catch (e) {}
  }

  cargarDelPrograma();
  migrarDelNavegador();
  return {
    CLAVES,
    leer,
    poner,
    exportar,
    importar,
    textoJS,
    estado: () => ({ error }),
    marcarError: (t) => { error = t || ""; },
  };
})();
