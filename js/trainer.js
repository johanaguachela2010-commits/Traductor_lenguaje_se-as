(function () {
  const $ = (id) => document.getElementById(id);
  const S = LSEC.senas;
  const A = LSEC.almacen;
  const estadoAuth = $("estadoAuth");
  const avisoAuth = $("avisoAuth");
  const panel = $("panelDev");
  const login = $("loginDev");
  const meta = $("metaAdmin");
  const form = $("formLogin");
  const correo = $("correoAdmin");
  const clave = $("claveAdmin");
  const btnSalir = $("btnSalir");
  const btnRefrescar = $("btnRefrescar");
  let refrescarLocal = null;

  function msg(el, t, tipo) { if (!el) return; el.textContent = t || ""; el.className = tipo === "err" ? "msg-err" : tipo === "ok" ? "msg-ok" : "msg-info"; }
  function mostrar(autenticado) {
    if (login) login.hidden = !!autenticado;
    if (panel) panel.hidden = !autenticado;
  }

  async function cargarDatos() {
    msg(estadoAuth, "Cargando datos de entrenamiento...", "info");
    const r = await A.cargarRemoto().catch(() => ({ ok: false }));
    if (S && typeof S.recargar === "function") S.recargar();
    if (refrescarLocal) refrescarLocal();
    const est = A.estado();
    if (r && r.ok) msg(estadoAuth, est.origen === "firebase" ? "Datos cargados desde Firebase." : "Datos locales cargados (Firebase vacío o no disponible).", "info");
    else msg(estadoAuth, (r && r.error) || "No se pudo conectar a Firebase. Se usan datos locales.", "err");
  }

  function aplicarEstado(e) {
    const auth = e || LSEC.admin.estado();
    if (!auth.listo) { msg(avisoAuth, "Comprobando sesión...", "info"); return; }
    if (auth.esAdmin) {
      mostrar(true);
      msg(avisoAuth, "Acceso de desarrollador autorizado.", "ok");
      if (meta) meta.textContent = "Cuenta: " + (auth.email || auth.uid);
      return;
    }
    mostrar(false);
    if (meta) meta.textContent = "";
    if (auth.email) msg(avisoAuth, "Esta cuenta no tiene permisos de desarrollador.", "err");
    else msg(avisoAuth, "Inicia sesión con una cuenta de desarrollador para administrar entrenamientos.", "info");
  }

  async function iniciar() {
    if (!LSEC.firebase || LSEC.firebase.faltaConfig()) {
      mostrar(false);
      msg(avisoAuth, "Firebase no está configurado. Revisa js/firebaseConfig.js.", "err");
      await cargarDatos();
      return;
    }
    LSEC.admin.onCambio(aplicarEstado);
    await LSEC.admin.iniciar();
    aplicarEstado();
    await cargarDatos();
  }

  if (form) form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    msg(avisoAuth, "Iniciando sesión...", "info");
    try {
      await LSEC.admin.entrar(correo.value, clave.value);
      clave.value = "";
      aplicarEstado();
      await cargarDatos();
      if (refrescarLocal) refrescarLocal("Sesión de desarrollador activa. ");
    } catch (e) {
      mostrar(false);
      msg(avisoAuth, e.message || "No se pudo iniciar sesión.", "err");
    }
  });

  if (btnSalir) btnSalir.addEventListener("click", async () => {
    try { await LSEC.admin.salir(); msg(avisoAuth, "Sesión cerrada.", "info"); }
    catch (e) { msg(avisoAuth, "No se pudo cerrar la sesión.", "err"); }
  });

  if (btnRefrescar) btnRefrescar.addEventListener("click", async () => {
    await cargarDatos();
    const ok = await LSEC.admin.refrescar().catch(() => null);
    aplicarEstado(ok);
  });

  // ---------- panel de entrenamiento (solo visible para admin) ----------
  const cam = LSEC.camera;
  const video = $("video"), btn = $("btnCam"), sel = $("selCam"), selPal = $("selPal");
  let parar = null, activa = false, n = 0;
  const estado = (t, vivo) => { $("et").textContent = t; $("estado").classList.toggle("live", !!vivo); };
  const mensaje = (t) => { $("msg").textContent = t || ""; $("msg").hidden = !t; };
  const av = LSEC.avatar2D.crear($("avatar")), rep = LSEC.animaciones.crearReproductor(av);
  const rec = S.crearReconocedor((e) => { $("actual").textContent = e.actual ? S.etiqueta(e.actual) : "Sin seña"; });
  function lista() {
    const previo = selPal.value; selPal.innerHTML = "";
    S.vocab().forEach((v) => selPal.add(new Option(v.label, v.id)));
    if (previo && S.vocab().some((v) => v.id === previo)) selPal.value = previo;
    contar();
  }
  const contar = (pre = "") => {
    const est = A.estado();
    const aviso = est.error ? " - " + est.error : "";
    const origen = est.origen === "firebase" ? "Firebase" : "local";
    $("cuenta").textContent = pre + "Origen: " + origen + ". Ejemplos: " + S.vocab().map((v) => v.label + " " + S.cantidad(v.id)).join(" | ") + aviso;
  };
  const estadoArchivo = (r) => {
    if (!r) return;
    if (r.ok) $("estadoGuardado").textContent = r.origen === "firebase" ? "Guardado en Firebase correctamente." : "Guardado en servidor local correctamente.";
    else $("estadoGuardado").textContent = r.msg || "No se pudo guardar.";
  };
  async function activarCamara() {
    if (activa) { if (parar) parar(); cam.cerrar(video); video.classList.remove("solo"); activa = false; LSEC.mapeo.reiniciar(); btn.textContent = "Activar cámara"; estado("Cámara apagada"); return; }
    btn.disabled = true; estado("Cargando..."); mensaje("");
    try {
      await cam.abrir(video, sel.value); activa = true; btn.textContent = "Detener cámara"; estado("Cámara activa", true); video.classList.add("solo");
      const mi = ++n; parar = await LSEC.manos.iniciar(video, $("lienzo"), (f, extra) => {
        const vio = !!(extra && (extra.manos || []).length);
        if (vio) av.poner(LSEC.mapeo.suavizado(f, extra));
        else av.poner(LSEC.mapeo.soltar());
        rec.procesar(f, extra);
      });
      if (mi !== n) { parar(); parar = null; }
    } catch (e) { estado("Cámara apagada"); mensaje(cam.mensajeError(e)); }
    btn.disabled = false;
  }
  async function guardarArchivos() {
    $("estadoGuardado").textContent = "Guardando en Firebase...";
    const r = await LSEC.respaldo.guardar();
    estadoArchivo(r);
    contar();
    return r;
  }
  async function agregarPalabra() {
    const r = S.agregarPalabra($("nueva").value);
    $("aviso").textContent = r.msg || "Palabra agregada.";
    if (!r.ok) return;
    $("nueva").value = ""; lista();
    await guardarArchivos();
  }
  function reprobar() {
    if (!LSEC.senas.total()) { $("actual").textContent = "No hay ejemplos guardados todavía."; return; }
    const mano = LSEC.mapeo.mano && LSEC.mapeo.mano();
    const pred = mano ? LSEC.senas.clasificar(mano) : null;
    $("actual").textContent = pred ? S.etiqueta(pred) : "No se reconoció ninguna seña.";
  }
  async function borrarEjemplos() {
    if (!confirm("¿Borrar todos los ejemplos y señas aprendidas? Esta acción no se puede deshacer.")) return;
    S.borrarEjemplos();
    contar("Ejemplos borrados. ");
    await guardarArchivos();
  }
  async function quitarPalabra() {
    const id = selPal.value, nombre = selPal.options[selPal.selectedIndex] ? selPal.options[selPal.selectedIndex].text : id;
    if (!id) return;
    if (!confirm("¿Quitar la palabra '" + nombre + "' y sus ejemplos?")) return;
    S.quitarPalabra(id); lista();
    await guardarArchivos();
  }

  refrescarLocal = (pre = "") => { lista(); contar(pre); };
  $("btnAgregar").onclick = agregarPalabra;
  $("nueva").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); agregarPalabra(); } });
  $("btnGrab").onclick = async () => {
    const id = selPal.value; if (!id) return;
    $("btnGrab").disabled = true;
    $("estadoGuardado").textContent = "Grabando ejemplos...";
    rec.grabar(id, 3000, (nEj, avatar) => {
      $("btnGrab").disabled = false;
      contar("Guardado: " + nEj + " ejemplos" + (avatar ? " y seña del avatar." : ". "));
      guardarArchivos();
    });
  };
  const btnProbar = $("btnProbar");
  if (btnProbar) btnProbar.onclick = reprobar;
  $("btnVer").onclick = () => {
    const id = selPal.value; if (!id) return;
    rep.reproducir("aprendida-" + id);
  };
  $("btnBorrar").onclick = borrarEjemplos;
  $("btnQuitar").onclick = quitarPalabra;
  $("btnCam").onclick = activarCamara;

  async function cargarCamaras() {
    try {
      const cams = await cam.listar();
      const previo = sel.value; sel.innerHTML = "";
      cams.forEach((c, i) => sel.add(new Option(c.label || ("Cámara " + (i + 1)), c.deviceId)));
      if (previo) sel.value = previo;
    } catch (e) {}
  }
  cargarCamaras();
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener("devicechange", cargarCamaras);

  async function probarAvatar() {
    const txt = $("txtProbar").value;
    const r = LSEC.traductor.traducir(txt);
    $("avisoProbar").textContent = r.mensaje || "";
    if (r.pasos && r.pasos.length) rep.reproducirSecuencia(r.pasos.map((p) => p.id));
    else if (r.animacion) rep.reproducir(r.animacion.id);
  }
  $("btnProbarAvatar").onclick = probarAvatar;
  $("txtProbar").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); probarAvatar(); } });

  function descargar(nombre, contenido, tipo) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    a.download = nombre; a.click(); URL.revokeObjectURL(a.href);
  }
  $("btnExportar").onclick = () => {
    const d = A.exportar();
    descargar("lsec-grabaciones.json", JSON.stringify(d, null, 2), "application/json");
    $("avisoRespaldo").textContent = "Respaldo JSON descargado.";
  };
  $("btnExportarJS").onclick = () => {
    descargar("recordings.js", A.textoJS(A.exportar()), "text/javascript");
    $("avisoRespaldo").textContent = "Archivo recordings.js descargado.";
  };
  $("importar").addEventListener("change", async (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!A.importar(d)) throw new Error("formato");
      if (LSEC.aprendidas && d.aprendidas) LSEC.aprendidas.importar ? LSEC.aprendidas.importar(d.aprendidas) : null;
      lista();
      const r = await guardarArchivos();
      $("avisoRespaldo").textContent = r.ok ? "Respaldo importado y guardado." : "Respaldo importado localmente, pero no se pudo guardar: " + (r.msg || "");
    } catch (e) {
      $("avisoRespaldo").textContent = "No se pudo importar el archivo. Verifica que sea un JSON válido.";
    }
    ev.target.value = "";
  });
  $("btnRestablecer").onclick = async () => {
    if (!confirm("¿Restablecer datos locales a los incluidos en la app? Los datos de Firebase no se borran automáticamente.")) return;
    const base = (LSEC.datos && LSEC.datos.grabaciones) ? LSEC.datos.grabaciones : { ejemplos: [], vocabulario: [], aprendidas: {} };
    A.importar(base);
    lista();
    await guardarArchivos();
    $("avisoRespaldo").textContent = "Datos restablecidos al respaldo local de la app.";
  };

  iniciar();
})();
