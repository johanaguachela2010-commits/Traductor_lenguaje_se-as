// Guarda grabaciones: Firebase RTDB para producción (admin) y servidor local como respaldo de desarrollo.
window.LSEC = window.LSEC || {};
LSEC.respaldo = (function () {
  const API = "/api/recordings";
  let servidorOK = null; // null = no comprobado
  let temporizador = null;

  function contenidos(d) {
    return {
      "recordings.js": LSEC.almacen.textoJS(d),
      "recordings.json": JSON.stringify(d, null, 2),
    };
  }

  async function actualizarCache(archivos) {
    try {
      const claves = (await caches.keys()).filter((k) => k.indexOf("lsec-") === 0).sort();
      if (!claves.length) return;
      const c = await caches.open(claves[claves.length - 1]);
      for (const nombre of Object.keys(archivos)) {
        const tipo = nombre.endsWith(".js") ? "text/javascript" : "application/json";
        await c.put(new URL("../data/" + nombre, location.href).href, new Response(archivos[nombre], { headers: { "Content-Type": tipo } }));
      }
    } catch (e) {}
  }

  async function guardarLocalServidor() {
    try {
      const d = LSEC.almacen.exportar();
      const r = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(d),
      });
      if (!r.ok) throw new Error();
      const data = await r.json().catch(() => ({}));
      if (!data.ok) throw new Error();
      servidorOK = true;
      await actualizarCache(contenidos(d));
      return { ok: true, origen: "local" };
    } catch (e) {
      servidorOK = false;
      return { ok: false, origen: "local", msg: "No se pudo guardar en el servidor local. En GitHub Pages usa Firebase con una cuenta de desarrollador." };
    }
  }

  async function guardar() {
    // 1) Firebase (producción / admin)
    if (LSEC.firebase && !LSEC.firebase.faltaConfig() && LSEC.admin) {
      const puede = await LSEC.admin.puedeEscribir().catch(() => false);
      if (puede) {
        const r = await LSEC.almacen.guardarRemoto();
        if (r.ok) {
          await actualizarCache(contenidos(LSEC.almacen.exportar()));
          // Intento opcional de espejo local en desarrollo; no bloquea.
          guardarLocalServidor().catch(() => {});
          return { ok: true, origen: "firebase" };
        }
        // Si admin pero falló Firebase, intentar servidor local como respaldo de desarrollo.
        const local = await guardarLocalServidor();
        if (local.ok) return { ok: true, origen: "local", aviso: r.msg };
        return { ok: false, msg: r.msg || local.msg };
      }
    }

    // 2) Servidor local (desarrollo)
    const local = await guardarLocalServidor();
    if (local.ok) return local;

    // 3) Sin backend de escritura
    if (LSEC.firebase && LSEC.firebase.faltaConfig()) {
      return { ok: false, msg: "No se pudo guardar. Configura Firebase para producción o inicia con \"node server.js\" en desarrollo." };
    }
    if (LSEC.admin && LSEC.admin.estado && !LSEC.admin.estado().esAdmin) {
      return { ok: false, msg: "Solo un desarrollador autorizado puede guardar cambios en Firebase." };
    }
    return { ok: false, msg: "No se pudo guardar. Inicia sesión como desarrollador (Firebase) o usa \"node server.js\" en desarrollo." };
  }

  function programar(ms) {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { guardar().then((r) => { if (!r.ok) LSEC.almacen.marcarError(r.msg); }).catch(() => {}); }, typeof ms === "number" ? ms : 600);
  }

  async function comprobarServidor() {
    try {
      const r = await fetch(API, { method: "HEAD" });
      servidorOK = r.ok;
    } catch (e) { servidorOK = false; }
    return servidorOK;
  }

  async function estadoTexto() {
    if (LSEC.firebase && !LSEC.firebase.faltaConfig()) {
      const admin = LSEC.admin ? LSEC.admin.estado() : null;
      if (admin && admin.esAdmin) return "Sesión de desarrollador activa. Los cambios se guardan en Firebase.";
      if (admin && admin.email && !admin.esAdmin) return "Sesión iniciada sin permisos de desarrollador. No puedes guardar cambios.";
      return "Modo lectura. Inicia sesión como desarrollador para guardar en Firebase.";
    }
    const ok = await comprobarServidor();
    if (ok) return "Guardado automático activo en esta carpeta (servidor local).";
    return "Para guardar en desarrollo, inicia con \"node server.js\". En producción, configura Firebase e inicia sesión como desarrollador.";
  }

  return { guardar, programar, estadoTexto, comprobarServidor, guardarLocalServidor };
})();
