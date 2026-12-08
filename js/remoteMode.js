// Interfaz del modo remoto: sala, videollamada, mensajes, voz y avatar (Fase 5).
(function () {
  const d = (id) => document.getElementById(id);
  const R = LSEC.remoto;
  if (!R) return;

  const ui = {
    estado: d("estadoRemoto"), aviso: d("avisoRemoto"), entrada: d("entrada"), sala: d("salaActiva"),
    codigo: d("codigoSala"), copiar: d("btnCopiar"), salir: d("btnSalir"), micro: d("btnMicro"), camara: d("btnCamara"),
    crear: d("btnCrear"), formUnir: d("formUnir"), codigoUnir: d("codigo"), msgCodigo: d("msgCodigo"),
    videoLocal: d("videoLocal"), videoRemoto: d("videoRemoto"), camLocal: d("camLocal"), lienzo: d("lienzoLocal"),
    resena: d("resena"), enviarSena: d("btnEnviarSena"), borrarSena: d("btnBorrarSena"),
    mensaje: d("txtMensaje"), enviar: d("btnEnviar"), voz: d("btnVoz"), enviado: d("enviado"),
    recibido: d("recibido"), trad: d("traduccion"), oir: d("btnOir"), rep: d("btnRep"), pausa: d("btnPausa"), stop: d("btnStop"),
    avatar: d("avatarRemoto"), llamada: d("llamada"), panelTrad: d("panelTraduccion"),
  };
  const ETIQUETAS = {
    sin_config: "Sin configurar", conectando: "Conectando…", en_sala: "En sala, esperando a la otra persona",
    conectado: "Conectado", desconectado: "Desconectado", error: "Error",
  };
  let rep = null, datosListos = false, pararDetector = null, ultimoRecibido = "", colaSenas = [];
  ui.enviarSena.hidden = true; // el envío de señas ahora es automático

  const ponerEstado = (e, extra) => {
    ui.estado.textContent = ETIQUETAS[e] || e;
    ui.estado.classList.toggle("live", e === "conectado");
    ui.estado.classList.toggle("bad", e === "error");
    const enSala = e === "en_sala" || e === "conectado" || ((e === "conectando" || e === "error" || e === "desconectado") && !!R.codigo());
    ui.entrada.hidden = enSala;
    ui.sala.hidden = !enSala;
    ui.llamada.hidden = !enSala;
    if (ui.panelTrad) ui.panelTrad.hidden = !enSala; // por compatibilidad con versiones anteriores
    if (enSala) ui.codigo.textContent = R.codigo() || (extra && extra.codigo) || "";
  };
  const avisar = (t, tipo) => {
    ui.aviso.textContent = t || "";
    ui.aviso.className = tipo === "err" ? "msg-err" : "msg-info";
  };
  const deshabilitar = (v) => {
    ui.crear.disabled = v;
    ui.formUnir.querySelector("button").disabled = v;
    ui.codigoUnir.disabled = v;
  };

  function traducir(texto) {
    if (!datosListos) return { estado: "error", mensaje: "Los datos de traducción no están cargados. Revisa la carpeta data." };
    return LSEC.traductor.traducir(texto);
  }
  const conectado = () => R.estado() === "conectado" && !!R.codigo();

  function limpiarAuto() {
    delete ui.mensaje.dataset.autoSena; delete ui.mensaje.dataset.previo;
    clearTimeout(ui.autoTimer); ui.autoTimer = null;
  }
  // Muestra la seña en el campo de abajo y devuelve el texto que la persona hubiera escrito.
  function enviarSenaAutomatica(texto) {
    const t = String(texto || "").trim();
    if (!t) return { ok: false };
    const previo = ui.mensaje.dataset.autoSena === "1" ? (ui.mensaje.dataset.previo || "") : ui.mensaje.value;
    ui.mensaje.dataset.previo = previo;
    ui.mensaje.value = t;
    ui.mensaje.dataset.autoSena = "1";
    clearTimeout(ui.autoTimer);
    ui.autoTimer = setTimeout(() => {
      if (ui.mensaje.dataset.autoSena === "1") ui.mensaje.value = ui.mensaje.dataset.previo || "";
      limpiarAuto();
    }, 900);
    return enviarTexto(t, { conservar: true, encolar: true });
  }
  function enviarTexto(texto, opciones) {
    const o = opciones || {}, t = String(texto || "").trim();
    if (!t) return { ok: false };
    const r = traducir(t);
    if (!o.conservar) ui.mensaje.value = "";
    ui.enviado.textContent = t;
    if (o.encolar && !conectado()) {
      colaSenas.push(t);
      ui.trad.textContent = "Seña guardada: se enviará cuando se conecte la otra persona.";
      return { ok: true, enCola: true };
    }
    Promise.resolve(R.enviarMensaje({ texto: t, animacion: r.animacion && r.animacion.id,
      pasos: r.pasos && r.pasos.map((x) => x.id), estado: r.estado, mensaje: r.mensaje }))
      .catch((e) => avisar(e.message || "No se pudo enviar el mensaje.", "err"));
    return { ok: true, enCola: false };
  }
  function vaciarCola() {
    if (!colaSenas.length || !conectado()) return;
    const pendientes = colaSenas.slice(); colaSenas = [];
    pendientes.forEach((t) => enviarTexto(t, { conservar: true }));
    avisar(pendientes.length === 1 ? "Se envió la seña pendiente." : `Se enviaron ${pendientes.length} señas pendientes.`);
  }
  function recibir(m) {
    ultimoRecibido = m.texto || "";
    ui.recibido.textContent = ultimoRecibido || "(mensaje vacío)";
    ui.trad.textContent = m.mensaje || (m.estado === "validada" ? "Frase validada de la biblioteca." : "Animación de prueba, sin validar.");
    ui.pausa.textContent = "Pausar";
    ui.oir.disabled = !ultimoRecibido;
    if (Array.isArray(m.pasos) && m.pasos.length > 1 && rep && rep.reproducirSecuencia(m.pasos)) return;
    if (m.animacion && rep && rep.reproducir(m.animacion)) return;
    rep && rep.detener();
    if (m.animacion) ui.trad.textContent = "El mensaje llegó, pero su animación no está disponible en este equipo.";
  }

  // Reconocimiento de señas sobre la cámara local; el video que ve la otra persona no se modifica.
  const rec = LSEC.senas && LSEC.senas.crearReconocedor(
    (e) => {
      ui.resena.textContent = e.frase.length ? rec.texto() : e.grabando ? "Grabando ejemplo…" : "Muestra una seña con una o dos manos.";
    },
    (t) => {
      const resultado = enviarSenaAutomatica(t);
      rec.borrarFrase();
      ui.resena.textContent = (resultado && resultado.enCola)
        ? "Seña guardada; se enviará al conectar: " + t
        : "Seña enviada automáticamente al retirar las manos: " + t;
    }
  );
  async function iniciarDetector() {
    if (pararDetector || !rec || !LSEC.manos) return;
    if (!R.medios().local) return;
    ui.resena.textContent = "Cargando el detector de manos…";
    try {
      pararDetector = await LSEC.manos.iniciar(ui.videoLocal, ui.lienzo, rec.procesar);
      ui.camLocal.classList.add("detectando");
      ui.resena.textContent = LSEC.senas.total() ? "Muestra una seña con una o dos manos." : "Todavía no hay ejemplos. Enséñalos en «Entrenar señas».";
    } catch (e) {
      ui.resena.textContent = "No se pudo cargar MediaPipe. La videollamada sigue funcionando.";
    }
  }
  function detenerDetector() {
    if (pararDetector) { pararDetector(); pararDetector = null; }
    ui.camLocal.classList.remove("detectando");
    if (rec) rec.borrarFrase();
  }

  async function entrar(codigo, crear) {
    const razon = R.razonNoDisponible();
    if (razon) { avisar(razon, "err"); return; }
    R.fijarVideos(ui.videoLocal, ui.videoRemoto);
    deshabilitar(true);
    avisar(crear ? "Creando la sala y activando cámara y micrófono…" : "Uniéndose a la sala y activando cámara y micrófono…");
    try {
      await (crear ? R.crear() : R.unirse(codigo));
      await iniciarDetector();
    } catch (e) {
      avisar(e.message || "No se pudo entrar en la sala.", "err");
    } finally {
      deshabilitar(false);
    }
  }

  R.on("estado", (e, extra) => { ponerEstado(e, extra); if (e === "conectado") vaciarCola(); });
  R.on("mensaje", (t) => avisar(t));
  R.on("error", (t) => avisar(t, "err"));
  R.on("mensajeRecibido", recibir);

  ui.crear.addEventListener("click", () => entrar(null, true));
  ui.codigoUnir.addEventListener("input", () => {
    ui.codigoUnir.value = ui.codigoUnir.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    ui.msgCodigo.textContent = "";
  });
  ui.formUnir.addEventListener("submit", (e) => {
    e.preventDefault();
    const c = ui.codigoUnir.value.trim();
    if (c.length !== 6) {
      ui.msgCodigo.className = "msg-err";
      ui.msgCodigo.textContent = "El código tiene 6 letras o números.";
      return;
    }
    ui.msgCodigo.className = "msg-info";
    ui.msgCodigo.textContent = "Comprobando la sala…";
    entrar(c, false);
  });
  ui.copiar.addEventListener("click", () => {
    const c = ui.codigo.textContent;
    if (!navigator.clipboard) { avisar("Selecciona y copia el código manualmente."); return; }
    navigator.clipboard.writeText(c).then(() => avisar("Código copiado. Compártelo con la otra persona."))
      .catch(() => avisar("No se pudo copiar. Selecciona el código manualmente."));
  });
  ui.salir.addEventListener("click", async () => {
    detenerDetector();
    colaSenas = []; limpiarAuto();
    await R.salir();
    ui.enviado.textContent = "";
    ui.recibido.textContent = "Aún no hay mensajes.";
    ui.trad.textContent = "";
    ui.mensaje.value = "";
    ui.oir.disabled = true;
    ui.micro.textContent = "Silenciar micrófono";
    ui.camara.textContent = "Apagar cámara";
  });
  ui.micro.addEventListener("click", () => {
    const activo = R.alternarAudio();
    if (activo === null) { avisar("Todavía no hay micrófono activo.", "err"); return; }
    ui.micro.textContent = activo ? "Silenciar micrófono" : "Activar micrófono";
  });
  ui.camara.addEventListener("click", () => {
    const activo = R.alternarVideo();
    if (activo === null) { avisar("Todavía no hay cámara activa.", "err"); return; }
    ui.camara.textContent = activo ? "Apagar cámara" : "Encender cámara";
  });

  ui.enviar.addEventListener("click", () => { limpiarAuto(); enviarTexto(ui.mensaje.value); });
  ui.mensaje.addEventListener("input", limpiarAuto);
  ui.mensaje.addEventListener("keydown", (e) => { if (e.key === "Enter") { limpiarAuto(); enviarTexto(ui.mensaje.value); } });
  ui.voz.addEventListener("click", () => LSEC.voz.escuchar({
    alTexto: (t) => { limpiarAuto(); ui.mensaje.value = t; ui.mensaje.focus(); },
    alEstado: (s) => { ui.voz.textContent = s === "escuchando" ? "Escuchando…" : "Micrófono"; },
    alError: (m) => avisar(m, "err"),
  }));
  ui.enviarSena.addEventListener("click", () => {
    if (!rec) return;
    const t = rec.texto();
    if (!t) { ui.resena.textContent = "Todavía no hay una seña reconocida."; return; }
    enviarSenaAutomatica(t);
    rec.borrarFrase();
  });
  ui.borrarSena.addEventListener("click", () => { if (rec) rec.borrarFrase(); });
  ui.oir.addEventListener("click", () => {
    if (!ultimoRecibido) { avisar("Todavía no hay un mensaje para escuchar."); return; }
    if (!LSEC.tts.hablar(ultimoRecibido, { perfil: "remoto" })) avisar("Este navegador no admite voz sintetizada.", "err");
  });
  ui.rep.addEventListener("click", () => rep && rep.repetir());
  ui.pausa.addEventListener("click", () => {
    if (!rep) return;
    if (rep.estado() === "reproduciendo") { rep.pausar(); ui.pausa.textContent = "Reanudar"; }
    else { rep.reanudar(); ui.pausa.textContent = "Pausar"; }
  });
  ui.stop.addEventListener("click", () => { if (rep) rep.detener(); ui.pausa.textContent = "Pausar"; });

  if (LSEC.avatar2D && LSEC.animaciones) rep = LSEC.animaciones.crearReproductor(LSEC.avatar2D.crear(ui.avatar));
  Promise.all([LSEC.traductor.cargar(), LSEC.animaciones.cargar()])
    .then(() => { datosListos = true; })
    .catch(() => avisar("No se pudieron cargar los datos de traducción. Revisa la carpeta data.", "err"));

  // Cargar grabaciones desde Firebase (lectura p?blica) sin afectar WebRTC/salas.
  if (LSEC.almacen && LSEC.almacen.cargarRemoto) {
    LSEC.almacen.cargarRemoto().then(() => {
      if (LSEC.senas && typeof LSEC.senas.recargar === "function") LSEC.senas.recargar();
    }).catch(() => {});
  }

  const razon = R.razonNoDisponible();
  if (razon) avisar(razon, "err");
  else if (!R.configLista()) avisar(CONFIG_MSJ_LOCAL(), "err");
  else avisar("Firebase está configurado. Crea una sala o únete con un código.");
  function CONFIG_MSJ_LOCAL() { return "Falta configurar Firebase. Copia los datos de tu proyecto en js/firebaseConfig.js."; }

  window.addEventListener("pagehide", () => { detenerDetector(); colaSenas = []; limpiarAuto(); R.salir(false); });
})();
