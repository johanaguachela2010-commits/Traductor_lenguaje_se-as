window.LSEC = window.LSEC || {};
LSEC.firebase = (function () {
  const CAMPOS = ["apiKey", "authDomain", "databaseURL", "projectId", "appId"];
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  const SCRIPTS = ["firebase-app-compat.js", "firebase-auth-compat.js", "firebase-database-compat.js"];
  let app = null, auth = null, db = null, cargando = null;

  function config() {
    const c = LSEC.firebaseConfig || {};
    return CAMPOS.every((k) => typeof c[k] === "string" && c[k] && !/TU_/.test(c[k])) ? c : null;
  }
  function faltaConfig() { return !config(); }
  function cargarScript(src) {
    return new Promise((ok, no) => {
      const actual = [...document.scripts].find((s) => s.src === src);
      if (actual && (actual.dataset.listo === "1" || (window.firebase && src.includes("app-compat") ? firebase.app : true))) {
        // if script tag exists and firebase already present, consider loaded
      }
      const existente = [...document.scripts].find((s) => s.src === src);
      if (existente) {
        if (existente.dataset.listo === "1") return ok();
        existente.addEventListener("load", () => { existente.dataset.listo = "1"; ok(); }, { once: true });
        existente.addEventListener("error", () => no(new Error("No se pudo cargar " + src)), { once: true });
        return;
      }
      const s = document.createElement("script");
      s.src = src; s.async = false; document.head.appendChild(s);
      s.addEventListener("load", () => { s.dataset.listo = "1"; ok(); }, { once: true });
      s.addEventListener("error", () => no(new Error("No se pudo cargar " + src)), { once: true });
    });
  }
  async function cargarSDK() {
    if (window.firebase && firebase.auth && firebase.database) return;
    for (const nombre of SCRIPTS) await cargarScript(SDK + nombre);
  }
  async function asegurar() {
    if (app && auth && db) return { app, auth, db };
    const c = config();
    if (!c) throw new Error("Falta configurar Firebase. Revisa js/firebaseConfig.js.");
    if (cargando) return cargando;
    cargando = (async () => {
      await cargarSDK();
      app = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(c);
      auth = firebase.auth();
      db = firebase.database();
      return { app, auth, db };
    })();
    try { return await cargando; } finally { cargando = null; }
  }
  async function asegurarAnonimo() {
    const s = await asegurar();
    if (!s.auth.currentUser) await s.auth.signInAnonymously();
    return s;
  }
  return { CAMPOS, config, faltaConfig, asegurar, asegurarAnonimo, obtener: () => ({ app, auth, db }) };
})();
