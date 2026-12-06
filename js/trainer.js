// Página «Entrenar señas»: graba ejemplos de cada palabra con la cámara.
(function () {
  const $ = (id) => document.getElementById(id), S = LSEC.senas, cam = LSEC.camera;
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
    const est = LSEC.almacen.estado();
    const aviso = est.error ? " ⚠ " + est.error : "";
    $("cuenta").textContent = pre + "Ejemplos: " + S.vocab().map((v) => v.label + " " + S.cantidad(v.id)).join(" · ") + aviso;
  };
  const estadoArchivo = (r) => { $("estadoGuardado").textContent = r.msg; };

  async function activar() {
    if (!LSEC.soporte.camara) { mensaje("Abre la página con «node server.js» (localhost) o HTTPS para usar la cámara."); return; }
    btn.disabled = true; estado("Cargando…"); mensaje("Activando la cámara…"); const mi = ++n; let s;
    try { s = await cam.abrir(video, sel.value); } catch (e) { estado("Cámara apagada"); mensaje(cam.mensajeError(e)); btn.disabled = false; return; }
    activa = true; video.classList.add("solo"); mensaje("Cargando el detector de manos…");
    try {
      const cams = await cam.listar(), id = s.getVideoTracks()[0].getSettings().deviceId;
      sel.innerHTML = ""; cams.forEach((c, k) => sel.add(new Option(c.label || "Cámara " + (k + 1), c.deviceId))); if (id) sel.value = id;
      LSEC.mapeo.reiniciar();
      const par = await LSEC.manos.iniciar(video, $("lienzo"), (f, extra) => {
        rec.procesar(f, extra);
        if (rep.estado() === "reproduciendo") return; // no pisar la animación que se está viendo
        const vio = !!(f && extra && extra.manos && extra.manos.length);
        if (extra && extra.aviso && $("avisoPostura").textContent !== extra.aviso) $("avisoPostura").textContent = extra.aviso;
        if (vio) av.poner(LSEC.mapeo.suavizado(f, extra)); // el avatar copia hombro, codo, muñeca y dedos
        else av.poner(LSEC.mapeo.soltar()); // baja la mano poco a poco; reiniciar() es solo al apagar la cámara
      });
      if (mi !== n || !activa) { par(); return; }
      parar = par; video.classList.remove("solo"); mensaje(""); estado("Cámara activa", true); btn.textContent = "Detener cámara";
    } catch (e) { mensaje("No se pudo cargar MediaPipe. Revisa tu conexión a Internet."); estado("Cámara apagada"); }
    btn.disabled = false;
  }
  function detener() {
    n++; activa = false; LSEC.mapeo.reiniciar(); if (parar) { parar(); parar = null; }
    cam.cerrar(video); video.classList.remove("solo"); estado("Cámara apagada"); mensaje("Pulsa «Activar cámara» para empezar."); btn.textContent = "Activar cámara";
  }
  btn.onclick = () => (activa ? detener() : activar());
  sel.onchange = () => { if (activa) { detener(); activar(); } };
  $("btnGrab").onclick = () => {
    if (!activa || !parar) { contar("Primero activa la cámara. "); return; }
    $("btnGrab").disabled = true; $("btnGrab").textContent = "Grabando… mantén la seña";
    rec.grabar(selPal.value, 3000, async (cant, avatar) => {
      $("btnGrab").disabled = false; $("btnGrab").textContent = "Grabar ejemplos (3 s)";
      const texto = !cant ? "No vi tus manos, inténtalo de nuevo. "
        : avatar ? "Ejemplo y avatar guardados. " : "Ejemplo guardado; faltaron cuadros para el avatar. ";
      const r = await LSEC.respaldo.guardar();
      estadoArchivo(r);
      contar(texto + (r.ok ? "" : " ⚠ " + r.msg));
    });
  };
  function agregar() {
    const r = S.agregarPalabra($("nueva").value);
    $("aviso").textContent = r.ok ? "Agregada. Ahora graba sus ejemplos con la cámara." : r.msg;
    if (r.ok) { $("nueva").value = ""; lista(); selPal.value = r.v.id; }
    return r;
  }
  async function agregarYGuardar() {
    const r = agregar();
    if (!r.ok) return;
    estadoArchivo(await LSEC.respaldo.guardar());
    contar();
  }
  $("btnVer").onclick = () => {
    if (!LSEC.aprendidas.tiene(selPal.value)) { $("aviso").textContent = "Todavía no hay una seña grabada para esta palabra."; return; }
    $("aviso").textContent = ""; rep.reproducir("aprendida-" + selPal.value);
  };
  $("btnAgregar").onclick = agregarYGuardar;
  $("nueva").onkeydown = (e) => { if (e.key === "Enter") agregarYGuardar(); };

  // Probador de texto: reproduce en orden todas las señas del mensaje que haya aprendido la app.
  function probarTexto() {
    const texto = $("txtProbar").value.trim();
    if (!texto) { $("avisoProbar").textContent = "Escribe un mensaje para verlo en el avatar."; return; }
    const r = LSEC.traductor.traducir(texto);
    $("avisoProbar").textContent = r.mensaje + (r.estado === "no_disponible" ? " Primero graba esas palabras con la cámara." : "");
    if (r.pasos && r.pasos.length > 1) {
      if (!rep.reproducirSecuencia(r.pasos.map((x) => x.id))) $("avisoProbar").textContent = "No hay animaciones disponibles para ese mensaje.";
    } else if (r.animacion) {
      if (!rep.reproducir(r.animacion.id)) $("avisoProbar").textContent = "La animación no está disponible en este equipo.";
    } else rep.detener();
  }
  $("btnProbar").onclick = probarTexto;
  $("txtProbar").onkeydown = (e) => { if (e.key === "Enter") probarTexto(); };
  Promise.all([LSEC.traductor.cargar(), LSEC.animaciones.cargar()])
    .then(() => { $("avisoProbar").textContent = "Escribe un mensaje, por ejemplo «hola 1», y pulsa «Ver en el avatar»."; })
    .catch(() => { $("avisoProbar").textContent = "No se pudieron cargar las animaciones. Revisa la carpeta data."; });
  $("btnBorrar").onclick = async () => {
    if (confirm("¿Borrar todos los ejemplos guardados?")) {
      S.borrarEjemplos();
      estadoArchivo(await LSEC.respaldo.guardar());
      contar();
    }
  };
  $("btnQuitar").onclick = async () => {
    const v = S.vocab().find((x) => x.id === selPal.value);
    if (!v) return;
    if (S.esBase(v.id)) { $("aviso").textContent = "Las palabras del vocabulario base no se pueden quitar."; return; }
    if (confirm("¿Quitar «" + v.label + "» y sus ejemplos?")) {
      S.quitarPalabra(v.id); $("aviso").textContent = ""; lista();
      estadoArchivo(await LSEC.respaldo.guardar());
      contar();
    }
  };
  window.addEventListener("pagehide", () => cam.cerrar(video));
  lista();
  LSEC.respaldo.estadoTexto().then((t) => { $("estadoGuardado").textContent = t; });
})();
