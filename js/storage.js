// Estado de grabaciones: carga base local (data/recordings.js) y sincroniza con Firebase RTDB.
// - Lectura: disponible para todos (fallback local si Firebase no está disponible).
// - Escritura: solo admin autenticado (verificado también por reglas de Firebase).
window.LSEC = window.LSEC || {};
LSEC.almacen = (function () {
  const CLAVES = {
    ejemplos: "senas-ejemplos-v1",
    vocabulario: "senas-vocabulario-v1",
    aprendidas: "lsec-aprendidas-v1",
  };
  const RUTA = "recordings";
  const datos = { [CLAVES.ejemplos]: [], [CLAVES.vocabulario]: [], [CLAVES.aprendidas]: {} };
  let error = "";
  let origen = "local";
  let listoRemoto = false;
  let cargandoRemoto = null;
  const listeners = new Set();
  const clon = (v) => JSON.parse(JSON.stringify(v));
  const esObjeto = (v) => v && typeof v === "object" && !Array.isArray(v);
  const normalizar = (d) => ({
    formato: "lsec-grabaciones",
    version: 1,
    fecha: (d && d.fecha) || new Date().toISOString(),
    ejemplos: Array.isArray(d && d.ejemplos) ? clon(d.ejemplos) : [],
    vocabulario: Array.isArray(d && d.vocabulario) ? clon(d.vocabulario) : [],
    aprendidas: esObjeto(d && d.aprendidas) ? clon(d.aprendidas) : {},
    meta: esObjeto(d && d.meta) ? clon(d.meta) : undefined,
  });
  function avisar() { const e = estado(); listeners.forEach((fn) => { try { fn(e); } catch (err) {} }); }
  function cargarDelPrograma() {
    const s = LSEC.datos && LSEC.datos.grabaciones;
    if (!s) return;
    const n = normalizar(s);
    datos[CLAVES.ejemplos] = n.ejemplos;
    datos[CLAVES.vocabulario] = n.vocabulario;
    datos[CLAVES.aprendidas] = n.aprendidas;
  }
  function hayDatos(d) {
    return !!(d && ((d.ejemplos && d.ejemplos.length) || (d.vocabulario && d.vocabulario.length) || (d.aprendidas && Object.keys(d.aprendidas).length)));
  }
  function leer(clave, defecto) {
    return Object.prototype.hasOwnProperty.call(datos, clave) ? clon(datos[clave]) : clon(defecto);
  }
  function poner(clave, valor) {
    datos[clave] = clon(valor);
    error = "";
    avisar();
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
    const n = normalizar(d);
    datos[CLAVES.ejemplos] = n.ejemplos;
    datos[CLAVES.vocabulario] = n.vocabulario;
    datos[CLAVES.aprendidas] = n.aprendidas;
    error = "";
    avisar();
    return true;
  }
  function textoJS(d) {
    return "// Grabaciones de señas incluidas en el programa. Generadas desde \"Entrenar señas\".\n" +
      "// Mantén sincronizado con recordings.json. No son señas validadas de LSEC.\n" +
      "window.LSEC = window.LSEC || {};\n" +
      "LSEC.datos = LSEC.datos || {};\n" +
      "LSEC.datos.grabaciones = " + JSON.stringify(normalizar(d), null, 2) + ";\n";
  }
  function migrarDelNavegador() {
    const local = exportar();
    if (hayDatos(local)) return;
    try {
      const ej = JSON.parse(localStorage.getItem("senas-ejemplos-v1") || "[]");
      const voc = JSON.parse(localStorage.getItem("senas-vocabulario-v1") || "[]");
      const ap = JSON.parse(localStorage.getItem("lsec-aprendidas-v1") || "{}");
      if (Array.isArray(ej) && ej.length) datos[CLAVES.ejemplos] = clon(ej);
      if (Array.isArray(voc) && voc.length) datos[CLAVES.vocabulario] = clon(voc);
      if (esObjeto(ap) && Object.keys(ap).length) datos[CLAVES.aprendidas] = clon(ap);
    } catch (e) {}
  }
  async function cargarRemoto() {
    if (cargandoRemoto) return cargandoRemoto;
    cargandoRemoto = (async () => {
      if (!LSEC.firebase || LSEC.firebase.faltaConfig()) { listoRemoto = false; origen = "local"; avisar(); return { ok: false, origen }; }
      try {
        const { db } = await LSEC.firebase.asegurar();
        const snap = await db.ref(RUTA).get();
        const remoto = snap.exists() ? normalizar(snap.val()) : null;
        const local = exportar();
        if (remoto && hayDatos(remoto)) {
          importar(remoto);
          origen = "firebase";
        } else if (remoto && !hayDatos(remoto) && hayDatos(local)) {
          // RTDB existe pero está vacío: conservar local; no sobrescribir remoto automáticamente.
          origen = "local";
        } else {
          origen = "local";
        }
        error = "";
        listoRemoto = true;
        avisar();
        return { ok: true, origen, hayRemoto: !!(remoto && hayDatos(remoto)) };
      } catch (e) {
        error = "No se pudo cargar desde Firebase. Se usan los datos locales.";
        listoRemoto = false;
        origen = "local";
        avisar();
        return { ok: false, error: error, origen: "local" };
      } finally { cargandoRemoto = null; }
    })();
    return cargandoRemoto;
  }
  async function guardarRemoto(metaExtra) {
    if (!LSEC.firebase || LSEC.firebase.faltaConfig()) {
      return { ok: false, msg: "Firebase no está configurado." };
    }
    const admin = LSEC.admin && await LSEC.admin.puedeEscribir().catch(() => false);
    if (!admin) return { ok: false, msg: "No tienes permisos para guardar entrenamientos." };
    try {
      const { db, auth } = await LSEC.firebase.asegurar();
      const uid = auth.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser.uid : null;
      const payload = normalizar(exportar());
      payload.meta = {
        ...(payload.meta || {}),
        ...(metaExtra || {}),
        actualizadoEn: firebase.database.ServerValue.TIMESTAMP,
        actualizadoPor: uid,
      };
      await db.ref(RUTA).set(payload);
      origen = "firebase";
      error = "";
      avisar();
      return { ok: true };
    } catch (e) {
      error = "No se pudo guardar en Firebase.";
      avisar();
      return { ok: false, msg: (e && e.code === "PERMISSION_DENIED") ? "Firebase rechazó la escritura: no tienes permisos." : "No se pudo guardar en Firebase. Revisa la conexión o permisos." };
    }
  }
  async function guardarRemotoSiAdmin(metaExtra) {
    const puede = LSEC.admin && await LSEC.admin.puedeEscribir().catch(() => false);
    if (!puede) return { ok: false, omitido: true, msg: "Solo un desarrollador autorizado puede guardar cambios." };
    return guardarRemoto(metaExtra);
  }
  function onCambio(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function estado() { return { error, origen, listoRemoto, ruta: RUTA }; }

  cargarDelPrograma();
  migrarDelNavegador();
  return {
    CLAVES, RUTA, leer, poner, exportar, importar, textoJS,
    estado, marcarError: (t) => { error = t || ""; avisar(); },
    cargarRemoto, guardarRemoto, guardarRemotoSiAdmin, hayDatos, onCambio,
  };
})();
