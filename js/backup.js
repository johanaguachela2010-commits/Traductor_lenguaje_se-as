// Escribe las grabaciones directamente en data/recordings.js y data/recordings.json.
// Lo hace el servidor local (server.js), así el navegador no muestra opciones de guardado.
window.LSEC = window.LSEC || {};
LSEC.respaldo = (function () {
  const API = "/api/recordings";
  let servidorOK = false;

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

  async function guardar() {
    try {
      const d = LSEC.almacen.exportar();
      const r = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(d),
        cache: "no-store",
      });
      if (!r.ok) throw new Error("HTTP " + r.status);
      servidorOK = true;
      await actualizarCache(contenidos(d));
      LSEC.almacen.marcarError("");
      return { ok: true, msg: "Guardado directo en data/recordings.js y data/recordings.json." };
    } catch (e) {
      const msg = "No se pudo guardar. Abre la app con «node server.js» en http://localhost:5500.";
      LSEC.almacen.marcarError(msg);
      return { ok: false, msg };
    }
  }

  async function estadoTexto() {
    if (servidorOK) return "Guardado directo activo: cada seña se escribe sola en data/recordings.js y data/recordings.json.";
    try {
      const r = await fetch(API, { method: "HEAD", cache: "no-store" });
      if (r.ok) {
        servidorOK = true;
        return "Guardado directo activo: cada seña se escribe sola en data/recordings.js y data/recordings.json.";
      }
    } catch (e) {}
    return "Para guardar sin elegir carpetas, inicia la app con «node server.js» y abre http://localhost:5500.";
  }

  return { guardar, estadoTexto };
})();
