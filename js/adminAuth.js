/* Admin auth/permissions for training mode.
 * - Email/password sign-in.
 * - Developer permission is granted ONLY when /admins/{uid} === true in RTDB.
 * - No passwords stored.
 */
window.LSEC = window.LSEC || {};
LSEC.admin = (function () {
  const UID_ADMIN_PRINCIPAL = "cwV8i9GdrGZVW6y8mFBPCWXbsjo2"; // referencia; la autorización real viene de /admins/{uid}
  const SESION_CLAVE = "lsec-admin-sesion";
  let actual = { uid: null, email: null, esAdmin: false, listo: false, error: "" };
  const listeners = new Set();

  function estado() { return { ...actual }; }
  function avisar() { const e = estado(); listeners.forEach((fn) => { try { fn(e); } catch (err) {} }); }
  function guardarSesion(s) { try { if (s) localStorage.setItem(SESION_CLAVE, "1"); else localStorage.removeItem(SESION_CLAVE); } catch (e) {} }
  function huboSesion() { try { return localStorage.getItem(SESION_CLAVE) === "1"; } catch (e) { return false; } }
  function onCambio(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  async function consultarAdmin(uid) {
    if (!uid) return false;
    const { db } = await LSEC.firebase.asegurar();
    const snap = await db.ref("admins/" + uid).get();
    return snap.val() === true;
  }

  async function refrescar() {
    const { auth } = await LSEC.firebase.asegurar();
    const u = auth.currentUser;
    if (!u || u.isAnonymous) {
      actual = { uid: null, email: null, esAdmin: false, listo: true, error: "" };
      avisar(); return actual;
    }
    let esAdmin = false, error = "";
    try { esAdmin = await consultarAdmin(u.uid); }
    catch (e) { error = "No se pudo comprobar permisos. Revisa la conexión."; }
    actual = { uid: u.uid, email: u.email || null, esAdmin, listo: true, error };
    guardarSesion(true);
    avisar();
    return actual;
  }

  async function iniciar() {
    const { auth } = await LSEC.firebase.asegurar();
    auth.onAuthStateChanged(async (u) => {
      if (!u) {
        guardarSesion(false);
        actual = { uid: null, email: null, esAdmin: false, listo: true, error: "" };
        avisar();
        return;
      }
      if (u.isAnonymous) {
        // Sesión anónima del modo remoto: no es sesión de desarrollador.
        if (!huboSesion()) { actual = { uid: null, email: null, esAdmin: false, listo: true, error: "" }; avisar(); }
        return;
      }
      await refrescar();
    });
    await refrescar().catch(() => {});
    return estado();
  }

  async function entrar(correo, clave) {
    if (LSEC.firebase.faltaConfig()) throw new Error("Falta configurar Firebase en js/firebaseConfig.js.");
    const email = String(correo || "").trim();
    const pass = String(clave || "");
    if (!email || !pass) throw new Error("Escribe correo y contraseña.");
    const { auth } = await LSEC.firebase.asegurar();
    await auth.signInWithEmailAndPassword(email, pass);
    const e = await refrescar();
    if (!e.esAdmin) {
      await auth.signOut();
      actual = { uid: null, email: null, esAdmin: false, listo: true, error: "" };
      guardarSesion(false);
      avisar();
      throw new Error("Esta cuenta no tiene permisos de desarrollador.");
    }
    return e;
  }

  async function salir() {
    const { auth } = await LSEC.firebase.asegurar();
    await auth.signOut();
    guardarSesion(false);
    actual = { uid: null, email: null, esAdmin: false, listo: true, error: "" };
    avisar();
  }

  async function puedeEscribir() {
    const e = await refrescar().catch(() => estado());
    return !!(e && e.esAdmin && e.uid);
  }

  return { UID_ADMIN_PRINCIPAL, estado, onCambio, iniciar, entrar, salir, refrescar, puedeEscribir, huboSesion };
})();
