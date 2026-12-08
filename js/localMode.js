// Modo local: dos paneles con cámara independiente. Las demás funciones se activan en fases posteriores.
(function () {
  const cam = LSEC.camera;
  const paneles = [...document.querySelectorAll("[data-panel]")].map((el) => ({
    el, sel: el.querySelector("select"), btn: el.querySelector(".btn-cam"), video: el.querySelector("video"), canvas: el.querySelector("canvas"),
    msg: el.querySelector(".msg"), estado: el.querySelector(".estado"), et: el.querySelector(".et"), activa: false,
  }));
  const aviso = document.getElementById("aviso");
  LSEC.paneles = paneles;
  const decir = (p, t) => { p.msg.textContent = t || ""; p.msg.hidden = !t; };
  const estado = (p, t, vivo) => { p.et.textContent = t; p.estado.classList.toggle("live", !!vivo); };

  async function llenar() {
    let cams = [];
    try { cams = await cam.listar(); } catch (e) {}
    paneles.forEach((p, i) => {
      const previo = p.sel.value; p.sel.innerHTML = "";
      if (!cams.length) p.sel.add(new Option("Sin cámaras detectadas", ""));
      cams.forEach((c, k) => p.sel.add(new Option(c.label || "Cámara " + (k + 1), c.deviceId)));
      if (previo && cams.some((c) => c.deviceId === previo)) p.sel.value = previo;
      else if (i === 1 && cams.length > 1) p.sel.selectedIndex = 1; // por defecto, la segunda persona usa la segunda cámara
    });
    aviso.hidden = cams.length > 1;
    aviso.textContent = !LSEC.soporte.camara ? "Este navegador no permite usar la cámara. Abre la página con «node server.js» (localhost) o HTTPS."
      : cams.length === 0 ? "No se detectó ninguna cámara. Puedes seguir usando las funciones de texto y voz cuando estén disponibles."
      : "Solo se detectó una cámara. Las dos personas pueden compartirla, o una de ellas puede comunicarse solo con texto y voz.";
  }
  async function activar(p) {
    if (!LSEC.soporte.camara) { decir(p, "Abre la página con «node server.js» (localhost) o HTTPS para usar la cámara."); return; }
    p.btn.disabled = true; estado(p, "Cargando…"); decir(p, "");
    try {
      const s = await cam.abrir(p.video, p.sel.value);
      p.activa = true; estado(p, "Cámara activa", true); p.btn.textContent = "Detener cámara";
      if (p.alActivar) p.alActivar();
      await llenar(); const id = s.getVideoTracks()[0].getSettings().deviceId; if (id) p.sel.value = id; // ahora hay nombres de cámara
    } catch (e) { estado(p, "Cámara apagada"); decir(p, cam.mensajeError(e)); }
    p.btn.disabled = false;
  }
  function detener(p) {
    if (p.alDetener) p.alDetener(); cam.cerrar(p.video); p.activa = false; estado(p, "Cámara apagada"); decir(p, "Pulsa «Activar cámara» para empezar."); p.btn.textContent = "Activar cámara";
  }
  paneles.forEach((p) => {
    p.btn.addEventListener("click", () => (p.activa ? detener(p) : activar(p)));
    p.sel.addEventListener("change", () => { if (p.activa) { detener(p); activar(p); } });
  });
  window.addEventListener("pagehide", () => paneles.forEach((p) => cam.cerrar(p.video))); // libera la cámara al salir
  if (LSEC.soporte.camara) navigator.mediaDevices.addEventListener("devicechange", llenar);
  llenar();
})();

// Mensajes entre las dos personas, traducción y avatar (Fases 3 a 5)
(function () {
  const P = [...document.querySelectorAll("[data-panel]")].map((el) => {
    const q = (s) => el.querySelector(s), av = LSEC.avatar2D.crear(q("[data-avatar]"));
    return { el, rep: LSEC.animaciones.crearReproductor(av), input: q("input"), recibido: q(".recibido"), trad: q(".trad"), mic: q(".btn-mic"), pausa: q(".btn-pausa"), ult: "" };
  });
  const aviso = (p, t) => (p.trad.textContent = t);
  Promise.all([LSEC.traductor.cargar(), LSEC.animaciones.cargar()])
    .catch(() => P.forEach((p) => aviso(p, "No se pudieron cargar los datos de traducción. Revisa la carpeta data.")));

  // La seña se escribe abajo unos instantes y luego se devuelve el texto que hubiera escrito la persona.
  function mostrarEnCampo(p, texto) {
    const previo = p.input.dataset.autoSena === "1" ? (p.input.dataset.previo || "") : p.input.value;
    p.input.dataset.previo = previo;
    p.input.value = texto;
    p.input.dataset.autoSena = "1";
    clearTimeout(p.autoTimer);
    p.autoTimer = setTimeout(() => {
      if (p.input.dataset.autoSena === "1") p.input.value = p.input.dataset.previo || "";
      delete p.input.dataset.autoSena; delete p.input.dataset.previo; p.autoTimer = null;
    }, 900);
  }
  function limpiarCampo(p) {
    delete p.input.dataset.autoSena; delete p.input.dataset.previo;
    clearTimeout(p.autoTimer); p.autoTimer = null;
  }
  function recibir(p, txt) {
    p.ult = txt; p.recibido.textContent = txt;
    const r = LSEC.traductor.traducir(txt); aviso(p, r.mensaje);
    p.pausa.textContent = "Pausar"; // una reproducción nueva reinicia el control
    if (r.pasos && r.pasos.length > 1) {
      if (!p.rep.reproducirSecuencia(r.pasos.map((x) => x.id))) p.rep.detener();
    } else if (r.animacion) p.rep.reproducir(r.animacion.id); else p.rep.detener();
  }
  LSEC.mensajes = {
    recibir: (i, t) => recibir(P[i], t),
    enviarSena: (i, t) => {
      const p = P[i], texto = String(t || "").trim();
      if (!p || !texto) return false;
      mostrarEnCampo(p, texto);
      recibir(P[1 - i], texto);
      return true;
    },
  };
  P.forEach((p, i) => {
    const q = (s) => p.el.querySelector(s);
    const enviar = () => {
      const t = p.input.value.trim();
      limpiarCampo(p);
      if (!t) return;
      p.input.value = "";
      recibir(P[1 - i], t);
    };
    p.input.addEventListener("input", () => limpiarCampo(p));
    q(".btn-enviar").onclick = enviar;
    p.input.onkeydown = (e) => { if (e.key === "Enter") enviar(); };
    p.mic.onclick = () => LSEC.voz.escuchar({ // el texto queda en el campo para poder editarlo antes de enviar
      alTexto: (t) => { limpiarCampo(p); p.input.value = t; p.input.focus(); },
      alEstado: (s) => (p.mic.textContent = s === "escuchando" ? "Escuchando…" : "Micrófono"),
      alError: (m) => aviso(p, m),
    });


    q(".btn-oir").onclick = () => { if (!p.ult) aviso(p, "Todavía no hay un mensaje para escuchar."); else if (!LSEC.tts.hablar(p.ult, { perfil: "local-" + (i + 1) })) aviso(p, "Este navegador no admite voz sintetizada."); };
    q(".btn-rep").onclick = () => p.rep.repetir();
    p.pausa.onclick = () => { if (p.rep.estado() === "reproduciendo") { p.rep.pausar(); p.pausa.textContent = "Reanudar"; } else { p.rep.reanudar(); p.pausa.textContent = "Pausar"; } };
    q(".btn-stop").onclick = () => { p.rep.detener(); p.pausa.textContent = "Pausar"; };
  });
})();

// Reconocimiento de señas en cada panel (Fase 6)
(function () {
  const S = LSEC.senas;
  // Cargar grabaciones desde Firebase (lectura p?blica) sin bloquear la UI.
  if (LSEC.almacen && LSEC.almacen.cargarRemoto) {
    LSEC.almacen.cargarRemoto().then(() => {
      if (S && typeof S.recargar === "function") S.recargar();
    }).catch(() => {});
  }
  LSEC.paneles.forEach((p, i) => {
    const q = (s) => p.el.querySelector(s), res = q(".res");
    const rec = S.crearReconocedor(
      (e) => { res.textContent = e.frase.length ? rec.texto() : "Muestra una seña con una o dos manos."; },
      (t) => {
        if (!t) return;
        LSEC.mensajes.enviarSena(i, t);
        rec.borrarFrase();
        res.textContent = "Enviado automáticamente al retirar las manos: " + t;
      }
    );
    q(".btn-enviar-sena").hidden = true; // el envío ahora es automático
    let parar = null, n = 0;
    p.alActivar = async () => {
      const mi = ++n; p.video.classList.add("solo"); res.textContent = "Cargando el detector de manos…";
      try {
        const par = await LSEC.manos.iniciar(p.video, p.canvas, rec.procesar);
        if (mi !== n || !p.activa) { par(); return; }
        parar = par; p.video.classList.remove("solo");
        res.textContent = S.total() ? "Muestra una seña con una o dos manos." : "Todavía no hay ejemplos. Enséñalos en «Entrenar señas».";
      } catch (e) { res.textContent = "No se pudo cargar MediaPipe. Revisa tu conexión a Internet."; }
    };
    p.alDetener = () => { n++; if (parar) { parar(); parar = null; } p.video.classList.remove("solo"); rec.borrarFrase(); res.textContent = "Activa la cámara para reconocer señas."; };
    q(".btn-enviar-sena").onclick = () => { const t = rec.texto(); if (!t) { res.textContent = "Todavía no hay una seña reconocida."; return; } LSEC.mensajes.enviarSena(i, t); rec.borrarFrase(); };
    q(".btn-borrar-sena").onclick = () => rec.borrarFrase();
  });
})();
