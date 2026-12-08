// Señalización y WebRTC del modo remoto (Fase 5).
// Firebase solo transporta: sala, participantes, ofertas/respuestas/ICE y mensajes de traducción.
// El audio y el video viajan directamente entre los navegadores con WebRTC.
window.LSEC = window.LSEC || {};
LSEC.remoto = (function () {
  const CAMPOS = ["apiKey", "authDomain", "databaseURL", "projectId", "appId"];
  const CONFIG_FALTANTE = "Falta configurar Firebase. Copia los valores de tu proyecto en js/firebaseConfig.js.";
  const LIBS_FALTANTES = "No se pudieron cargar las librerías de Firebase. Revisa la conexión a Internet.";
  const SIN_WEBRTC = "Este navegador no admite WebRTC o no permite cámara y micrófono. Usa Chrome con localhost o HTTPS.";

  const eventos = { estado() {}, mensaje() {}, error() {}, mensajeRecibido() {} };
  let app = null, aut = null, db = null, cargandoFirebase = null;
  let salaRef = null, codigoSala = null, yo = null, otro = null;
  let localStream = null, pc = null, videoLocal = null, videoRemoto = null;
  let escuchas = [], senalesPendientes = [], candidatos = [], negociadoCon = null, saliendo = false;
  let estadoActual = "sin_config";

  const azar = (n) => {
    const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", bytes = new Uint8Array(n);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => alfabeto[b % alfabeto.length]).join("");
  };
  const emitirEstado = (e, extra) => { estadoActual = e; eventos.estado(e, extra); };
  const fallar = (texto, e) => { eventos.error(texto, e); emitirEstado("error", texto); };
  const servidoresRTC = () => {
    const lista = (LSEC.rtcConfig && LSEC.rtcConfig.iceServers) || [];
    const limpia = lista.filter((s) => s && s.urls && !/ejemplo\.com/i.test(String(s.urls)));
    return limpia.length ? limpia : [{ urls: "stun:stun.l.google.com:19302" }];
  };

  function configLista() {
    const c = LSEC.firebaseConfig || {};
    return CAMPOS.every((k) => String(c[k] || "").trim()) && /^https:\/\//.test(String(c.databaseURL || ""));
  }
  function razonNoDisponible() {
    if (!window.RTCPeerConnection || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return SIN_WEBRTC;
    if (!window.firebase || !firebase.auth || !firebase.database) return LIBS_FALTANTES;
    if (!configLista()) return CONFIG_FALTANTE;
    return "";
  }

  async function iniciarFirebase() {
    if (app && aut && db) return;
    if (cargandoFirebase) return cargandoFirebase;
    cargandoFirebase = (async () => {
      const falta = configLista() ? "" : CONFIG_FALTANTE;
      if (falta) { fallar(falta); throw new Error(falta); }
      if (LSEC.firebase && LSEC.firebase.asegurar) {
        // Bootstrap compartido: conserva cualquier sesi?n existente (admin o an?nima).
        // Solo inicia sesi?n an?nima si no hay sesi?n, para no romper el modo desarrollador.
        const s = await LSEC.firebase.asegurar();
        app = s.app; aut = s.auth; db = s.db;
        if (!aut.currentUser) await aut.signInAnonymously();
      } else {
        if (!window.firebase || !firebase.auth || !firebase.database) throw new Error(LIBS_FALTANTES);
        const config = { ...LSEC.firebaseConfig };
        delete config.modo; delete config.proyecto;
        app = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(config);
        aut = firebase.auth();
        db = firebase.database();
        if (!aut.currentUser) await aut.signInAnonymously();
      }
    })().finally(() => { cargandoFirebase = null; });
    await cargandoFirebase;
  }

  async function abrirMedios() {
    localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    if (videoLocal) {
      videoLocal.srcObject = localStream;
      try { await videoLocal.play(); } catch (e) {}
    }
  }

  function crearPC() {
    pc = new RTCPeerConnection({ iceServers: servidoresRTC() });
    localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
    const remoto = new MediaStream();
    if (videoRemoto) videoRemoto.srcObject = remoto;
    pc.ontrack = (e) => {
      if (!remoto.getTracks().some((t) => t.id === e.track.id)) remoto.addTrack(e.track);
      if (videoRemoto) videoRemoto.srcObject = remoto;
    };
    pc.onicecandidate = (e) => {
      if (e.candidate && otro) enviarSenal(otro, "candidate", e.candidate.toJSON());
    };
    pc.onconnectionstatechange = () => {
      if (!pc) return;
      const s = pc.connectionState;
      if (s === "connected") emitirEstado("conectado");
      else if (s === "connecting") emitirEstado("conectando");
      else if (s === "disconnected") { emitirEstado("desconectado"); eventos.mensaje("La conexión con la otra persona se perdió."); }
      else if (s === "failed") fallar("No se pudo establecer la conexión directa. Puede hacer falta un servidor TURN.");
      else if (s === "closed") emitirEstado("desconectado");
    };
  }

  function escuchar(ref, tipo, cb) {
    ref.on(tipo, cb, (e) => fallar("No se pudo leer la sala de Firebase.", e));
    escuchas.push({ ref, tipo, cb });
  }

  async function enviarSenal(destino, tipo, datos) {
    if (!salaRef || !destino || !db) return;
    await salaRef.child("senales").push({
      de: yo, sesion: yo, para: destino.id, tipo, datos,
      fecha: firebase.database.ServerValue.TIMESTAMP,
    });
  }

  async function aplicarDescripcion(datos) {
    await pc.setRemoteDescription(new RTCSessionDescription(datos));
    while (candidatos.length) await pc.addIceCandidate(candidatos.shift());
  }

  async function crearOferta() {
    const clave = otro.id + ":" + otro.sesion;
    if (!pc || negociadoCon === clave || pc.signalingState !== "stable") return;
    negociadoCon = clave;
    try {
      const oferta = await pc.createOffer();
      await pc.setLocalDescription(oferta);
      await enviarSenal(otro, "offer", { type: oferta.type, sdp: oferta.sdp });
    } catch (e) {
      negociadoCon = null;
      fallar("No se pudo crear la oferta de conexión.", e);
    }
  }

  async function procesarSenal(s) {
    if (!s || saliendo || s.de === yo || s.para !== yo || !otro || s.de !== otro.id || s.sesion !== otro.sesion) return;
    try {
      if (s.tipo === "offer") {
        await aplicarDescripcion(s.datos);
        const respuesta = await pc.createAnswer();
        await pc.setLocalDescription(respuesta);
        await enviarSenal(otro, "answer", { type: respuesta.type, sdp: respuesta.sdp });
      } else if (s.tipo === "answer") {
        await aplicarDescripcion(s.datos);
      } else if (s.tipo === "candidate") {
        const cand = new RTCIceCandidate(s.datos);
        if (pc.remoteDescription) await pc.addIceCandidate(cand);
        else candidatos.push(cand);
      }
    } catch (e) {
      fallar("Error al intercambiar datos de conexión (WebRTC).", e);
    }
  }

  function alLlegarSenal(snap) {
    const s = snap.val();
    if (!s) return;
    if (!otro) senalesPendientes.push(s); else procesarSenal(s);
  }

  async function revisarMiembros(snap) {
    if (saliendo) return;
    const miembros = snap.val() || {}, ids = Object.keys(miembros);
    if (!ids.includes(yo)) return; // la sesión fue eliminada
    if (ids.length > 2) {
      fallar("La sala ya tiene dos participantes.");
      await salir(false);
      return;
    }
    const idOtro = ids.find((x) => x !== yo);
    if (!idOtro) {
      otro = null; negociadoCon = null; candidatos = []; senalesPendientes = [];
      emitirEstado("en_sala", { codigo: codigoSala });
      eventos.mensaje("Estás solo en la sala. Comparte el código con la otra persona.");
      return;
    }
    const info = miembros[idOtro] || {};
    const cambio = !otro || otro.id !== idOtro || otro.sesion !== info.sesion;
    otro = { id: idOtro, sesion: info.sesion || idOtro };
    emitirEstado("en_sala", { codigo: codigoSala });
    if (cambio) {
      negociadoCon = null; candidatos = [];
      eventos.mensaje("La otra persona está en la sala. Estableciendo conexión…");
      // El participante con el identificador menor crea la oferta; así se evita que ambos hablen a la vez.
      if (yo < idOtro) await crearOferta();
      const pendientes = senalesPendientes; senalesPendientes = [];
      pendientes.forEach(procesarSenal);
    }
  }

  function escucharMensajes() {
    escuchar(salaRef.child("mensajes"), "child_added", (snap) => {
      const m = snap.val();
      if (!m || saliendo || m.de === yo || !otro || m.de !== otro.id || m.sesion !== otro.sesion) return;
      eventos.mensajeRecibido(m);
    });
  }

  async function iniciar(codigo, crear) {
    const razon = razonNoDisponible();
    if (razon) { emitirEstado("error", razon); throw new Error(razon); }
    emitirEstado("conectando");
    saliendo = false;
    try {
      await iniciarFirebase();
      await abrirMedios();
      const ref = db.ref("salas/" + codigo);
      const actual = await ref.once("value");
      if (crear && actual.exists()) throw new Error("Ese código ya está en uso. Genera otra sala.");
      if (!crear && !actual.exists()) throw new Error("No existe una sala con ese código. Revísalo e inténtalo de nuevo.");
      if (!crear && Object.keys((actual.val() || {}).miembros || {}).length >= 2) throw new Error("La sala ya tiene dos participantes.");

      yo = "p" + azar(8); // única por pestaña: dos pestañas del mismo navegador también funcionan
      codigoSala = codigo;
      salaRef = ref;
      if (crear) await ref.child("creado").set(firebase.database.ServerValue.TIMESTAMP);
      crearPC();
      const miembro = salaRef.child("miembros/" + yo);
      await miembro.set({ sesion: yo, desde: firebase.database.ServerValue.TIMESTAMP });
      await miembro.onDisconnect().remove();
      escuchar(salaRef.child("miembros"), "value", revisarMiembros);
      escuchar(salaRef.child("senales"), "child_added", alLlegarSenal);
      escucharMensajes();
      emitirEstado("en_sala", { codigo });
      return codigo;
    } catch (e) {
      await salir(false);
      emitirEstado("error", e.message);
      throw e;
    }
  }

  async function crear() {
    for (let i = 0; i < 5; i++) {
      const codigo = azar(6);
      try { return await iniciar(codigo, true); }
      catch (e) { if (!/ya está en uso/.test(e.message)) throw e; }
    }
    throw new Error("No se pudo generar un código de sala libre. Inténtalo de nuevo.");
  }

  function unirse(codigo) { return iniciar(codigo, false); }

  function enviarMensaje(mensaje) {
    if (!salaRef) return Promise.reject(new Error("Todavía no estás en una sala."));
    return salaRef.child("mensajes").push({
      de: yo, sesion: yo,
      texto: String(mensaje.texto || ""),
      animacion: mensaje.animacion || null,
      pasos: Array.isArray(mensaje.pasos) ? mensaje.pasos : null,
      estado: mensaje.estado || null,
      mensaje: mensaje.mensaje || "",
      fecha: firebase.database.ServerValue.TIMESTAMP,
    });
  }

  async function salir(notificar) {
    const avisar = notificar !== false;
    if (!salaRef && !pc && !localStream) { if (avisar) emitirEstado("desconectado"); return; }
    saliendo = true;
    escuchas.forEach(({ ref, tipo, cb }) => { try { ref.off(tipo, cb); } catch (e) {} });
    escuchas = []; senalesPendientes = [];
    if (salaRef) {
      if (yo) {
        const miembro = salaRef.child("miembros/" + yo);
        try { await miembro.onDisconnect().cancel(); } catch (e) {}
        try { await miembro.remove(); } catch (e) {}
        try {
          const senales = await salaRef.child("senales").orderByChild("de").equalTo(yo).once("value");
          const borrar = {};
          senales.forEach((hijo) => { borrar["senales/" + hijo.key] = null; });
          if (Object.keys(borrar).length) await salaRef.update(borrar);
        } catch (e) {}
      }
      try {
        const miembros = await salaRef.child("miembros").once("value");
        if (!hayMiembros(miembros.val())) await salaRef.remove();
      } catch (e) {}
    }
    if (pc) { try { pc.close(); } catch (e) {} pc = null; }
    if (localStream) { localStream.getTracks().forEach((t) => t.stop()); localStream = null; }
    if (videoLocal) videoLocal.srcObject = null;
    if (videoRemoto) videoRemoto.srcObject = null;
    salaRef = null; codigoSala = null; yo = null; otro = null; negociadoCon = null; candidatos = [];
    saliendo = false;
    if (avisar) { emitirEstado("desconectado"); eventos.mensaje("Has salido de la sala y se liberaron la cámara y el micrófono."); }
  }

  const hayMiembros = (m) => !!(m && Object.keys(m).length);

  function alternar(tipo) {
    if (!localStream) return null;
    const pistas = tipo === "audio" ? localStream.getAudioTracks() : localStream.getVideoTracks();
    if (!pistas.length) return null;
    const nuevo = !pistas[0].enabled;
    pistas.forEach((t) => { t.enabled = nuevo; });
    return nuevo;
  }

  return {
    on: (nombre, cb) => { if (eventos[nombre]) eventos[nombre] = cb; },
    configLista, razonNoDisponible,
    crear, unirse, salir, enviarMensaje,
    fijarVideos: (local, remoto) => { videoLocal = local; videoRemoto = remoto; },
    medios: () => ({ local: localStream }),
    alternarAudio: () => alternar("audio"),
    alternarVideo: () => alternar("video"),
    codigo: () => codigoSala,
    estado: () => estadoActual,
  };
})();
