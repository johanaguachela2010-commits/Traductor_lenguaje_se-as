// Sección «Voz»: diez perfiles suaves sobre las voces en español que ofrezca el navegador.
// No usa servicios externos: solo speechSynthesis del equipo. Las voces reales dependen del navegador.
window.LSEC = window.LSEC || {};
LSEC.vozAjustes = (function () {
  const FRASE_PRUEBA = "Hola, ¿cómo estás? Esta es mi voz.";
  const PERFILES = [
    { id: "tranquila", nombre: "Tranquila", descripcion: "Pausada y suave.", velocidad: 0.88, tono: 0.95 },
    { id: "relajada", nombre: "Relajada", descripcion: "Calmada, ritmo lento.", velocidad: 0.85, tono: 0.92 },
    { id: "calida", nombre: "Cálida", descripcion: "Cercana y amable.", velocidad: 0.94, tono: 1.02 },
    { id: "amable", nombre: "Amable", descripcion: "Clara y sonriente.", velocidad: 1.0, tono: 1.06 },
    { id: "serena", nombre: "Serena", descripcion: "Neutra y estable.", velocidad: 0.95, tono: 0.98 },
    { id: "clara", nombre: "Clara", descripcion: "Dicción nítida, ritmo normal.", velocidad: 1.0, tono: 1.0 },
    { id: "energica", nombre: "Enérgica", descripcion: "Animada, un poco más rápida.", velocidad: 1.1, tono: 1.08 },
    { id: "firme", nombre: "Firme", descripcion: "Segura y directa.", velocidad: 1.02, tono: 0.94 },
    { id: "directa", nombre: "Directa", descripcion: "Serie, ritmo constante.", velocidad: 1.05, tono: 0.9 },
    { id: "profunda", nombre: "Profunda", descripcion: "Tono más grave y pausado.", velocidad: 0.87, tono: 0.9 },
  ];
  const LATAM = ["es-ec", "es-mx", "es-co", "es-us", "es-ar", "es-pe", "es-cl", "es-uy", "es-py",
    "es-bo", "es-ve", "es-cr", "es-pa", "es-do", "es-gt", "es-hn", "es-ni", "es-sv", "es-cu"];
  const LIMITES = { velocidad: [0.85, 1.1], tono: [0.9, 1.1] };
  const contenedores = {}, estados = {};

  const limitar = (n, min, max, defecto) => {
    const x = Number(n);
    return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : defecto;
  };
  const lang = (v) => String((v && v.lang) || "").toLowerCase().replace("_", "-");
  const esSpanish = (v) => lang(v).startsWith("es");
  const esLatam = (v) => LATAM.indexOf(lang(v)) >= 0;
  const esNatural = (v) => /natural|neural|online|google/i.test(String((v && v.name) || "") + " " + String((v && v.voiceURI) || ""));
  const GENEROS = ["masculina", "femenina"];
  const FEMENINAS = /female|mujer|femenin|woman|zira|sabina|aria|jenny|ava|samantha|victoria|karen|moira|tessa|linda|elvira|ximena|lucia|catalina|helena|monica|maria|sofia|paulina|camila|valeria|nora|iris|alba/;
  const MASCULINAS = /male|hombre|masculin|raul|david|mark|george|guy|ryan|alex|jorge|carlos|andres|mateo|diego|javier|pablo|luis|miguel|antonio|juan|pedro|steve|richard|gabriel|hugo|ivan|omar/;
  // speechSynthesis no expone el género: solo se estima por el nombre de la voz, sin garantizarlo.
  function genero(v) {
    const n = String((v && v.name) || "").toLowerCase();
    if (FEMENINAS.test(n)) return "femenina";
    if (MASCULINAS.test(n)) return "masculina";
    return "desconocido";
  }
  function preferirGenero(lista, preferencia) {
    if (GENEROS.indexOf(preferencia) < 0 || !lista.length) return { lista, coincidencias: 0 };
    const si = lista.filter((v) => genero(v) === preferencia);
    if (!si.length) return { lista, coincidencias: 0 }; // sin coincidencias se conservan todas
    return { lista: si, coincidencias: si.length };
  }

  // Naturales primero; dentro de cada grupo, latinoamericanas antes que es-ES y básicas del sistema.
  function ordenar(lista) {
    const original = Array.isArray(lista) ? lista : [];
    return original.map((v, i) => ({ v, i })).filter((x) => esSpanish(x.v)).sort((a, b) => {
      const na = esNatural(a.v) ? 0 : 1, nb = esNatural(b.v) ? 0 : 1;
      if (na !== nb) return na - nb;
      const la = esLatam(a.v) ? 0 : 1, lb = esLatam(b.v) ? 0 : 1;
      if (la !== lb) return la - lb;
      return a.i - b.i;
    }).map((x) => x.v);
  }
  function voces() {
    let lista = [];
    try { lista = (window.speechSynthesis && window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || []; } catch (e) {}
    return ordenar(lista);
  }
  const clave = (id) => "lsec-voz-" + id;
  function leer(id) {
    try { return JSON.parse(window.localStorage.getItem(clave(id)) || "{}") || {}; } catch (e) { return {}; }
  }
  function guardar(id, valor) {
    try { window.localStorage.setItem(clave(id), JSON.stringify(valor)); } catch (e) {}
  }
  function visibles(ocultos) {
    const lista = PERFILES.filter((p) => (ocultos || []).indexOf(p.id) < 0);
    return lista.length ? lista : PERFILES.slice();
  }
  function estado(id) {
    if (!estados[id]) {
      const g = leer(id), ocultos = Array.isArray(g.ocultos) ? g.ocultos : [];
      const lista = visibles(ocultos);
      let indice = lista.findIndex((p) => p.id === g.perfil);
      if (indice < 0) indice = 0; // perfil guardado inexistente u oculto: vuelve al primero
      const actuales = voces();
      if (g.vozURI && actuales.length && !actuales.some((v) => v.voiceURI === g.vozURI)) indice = 0; // la voz guardada ya no existe
      estados[id] = {
        perfil: lista[indice].id,
        ocultos: ocultos.filter((x) => PERFILES.some((p) => p.id === x)),
        volumen: limitar(g.volumen, 0, 1, 1),
        genero: GENEROS.indexOf(g.genero) >= 0 ? g.genero : "auto",
      };
    }
    return estados[id];
  }
  function obtener(id) {
    const e = estado(id), base = voces(), preferencia = preferirGenero(base, e.genero), voices = preferencia.lista;
    const perfil = PERFILES.find((p) => p.id === e.perfil) || PERFILES[0];
    const posicion = PERFILES.indexOf(perfil);
    const voz = voices.length ? voices[posicion % voices.length] : null; // reparto cíclico
    return {
      id, perfilId: perfil.id, nombre: perfil.nombre, descripcion: perfil.descripcion,
      velocidad: perfil.velocidad, tono: perfil.tono, volumen: e.volumen,
      voz, vozNombre: voz ? (voz.name || voz.voiceURI || "Voz del sistema") : "Voz predeterminada del navegador",
      natural: !!voz && esNatural(voz),
      genero: e.genero, generoVoz: voz ? genero(voz) : "desconocido", coincidenciasGenero: preferencia.coincidencias,
      posicionVoz: voz ? posicion % voices.length : -1, totalVoces: base.length, preferidas: voices.length,
      ocultos: e.ocultos.slice(),
    };
  }
  function persistir(id) {
    const e = estado(id), a = obtener(id);
    guardar(id, { perfil: e.perfil, ocultos: e.ocultos, volumen: e.volumen, genero: e.genero, vozURI: a.voz ? a.voz.voiceURI : "" });
  }
  function setGenero(id, valor) {
    estado(id).genero = GENEROS.indexOf(valor) >= 0 ? valor : "auto";
    persistir(id);
    return obtener(id);
  }
  function setPerfil(id, perfilId) {
    if (!PERFILES.some((p) => p.id === perfilId)) perfilId = visibles(estado(id).ocultos)[0].id;
    estado(id).perfil = perfilId;
    persistir(id);
    return obtener(id);
  }
  function setVolumen(id, valor) {
    estado(id).volumen = limitar(valor, 0, 1, 1);
    persistir(id);
    return estado(id).volumen;
  }
  function ocultar(id, perfilId, oculto) {
    const e = estado(id);
    if (!PERFILES.some((p) => p.id === perfilId)) return false;
    if (oculto && visibles(e.ocultos).length === 1 && e.ocultos.indexOf(perfilId) < 0) return false; // siempre queda una
    e.ocultos = e.ocultos.filter((x) => x !== perfilId);
    if (oculto) e.ocultos.push(perfilId);
    if (e.ocultos.indexOf(e.perfil) >= 0) e.perfil = visibles(e.ocultos)[0].id;
    persistir(id);
    return true;
  }

  function el(tag, clase, texto) {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto !== undefined) n.textContent = texto;
    return n;
  }
  function avisos(a) {
    const salida = [];
    if (!a.totalVoces) salida.push("No hay voces en español en este equipo. Se usará la voz predeterminada del navegador.");
    else if (a.totalVoces === 1) salida.push("Solo hay una voz en español: las diferencias entre perfiles son solo de ritmo y tono.");
    else if (a.totalVoces < PERFILES.length) salida.push("Hay " + a.totalVoces + " voces en español: los 10 perfiles las reutilizan con ajustes suaves.");
    if (a.genero !== "auto" && a.totalVoces && !a.coincidenciasGenero) salida.push("No se encontró una voz " + a.genero + " entre las disponibles; se usará otra.");
    if (a.totalVoces && !a.natural) salida.push("Para voces más naturales prueba Microsoft Edge.");
    return salida;
  }
  function dibujar(contenedor) {
    const id = contenedor.getAttribute("data-voz") || "principal";
    contenedores[id] = contenedor;
    const a = obtener(id), e = estado(id);
    contenedor.classList.add("voz-box");
    contenedor.replaceChildren();

    contenedor.append(el("h3", "voz-titulo", "Voz"));
    const fila = el("div", "voz-fila");
    const etiqueta = el("label", "h", "Perfil de voz");
    etiqueta.htmlFor = "voz-perfil-" + id;
    const sel = el("select", "in voz-select");
    sel.id = etiqueta.htmlFor;
    visibles(e.ocultos).forEach((p) => {
      const opciones = el("option", "", p.nombre + " · " + p.descripcion);
      opciones.value = p.id;
      opciones.selected = p.id === a.perfilId;
      sel.append(opciones);
    });
    sel.addEventListener("change", () => { setPerfil(id, sel.value); redibujar(id, "#" + sel.id); });
    const probar = el("button", "btn alt voz-probar", "Probar voz");
    probar.type = "button";
    probar.addEventListener("click", () => {
      if (!(LSEC.tts && LSEC.tts.disponible)) {
        let aviso = contenedor.querySelector(".voz-aviso");
        if (!aviso) { aviso = el("p", "voz-aviso"); contenedor.append(aviso); }
        aviso.textContent = "Este navegador no admite voz sintetizada.";
        return;
      }
      LSEC.tts.hablar(FRASE_PRUEBA, { perfil: id });
    });
    fila.append(etiqueta, sel, probar);
    contenedor.append(fila);

    const filaGenero = el("div", "voz-fila");
    const etiquetaGenero = el("label", "h", "Género de voz");
    etiquetaGenero.htmlFor = "voz-genero-" + id;
    const selGenero = el("select", "in voz-select");
    selGenero.id = etiquetaGenero.htmlFor;
    [["auto", "Sin preferencia"], ["femenina", "Femenina"], ["masculina", "Masculina"]].forEach(([valor, texto]) => {
      const opcionGenero = el("option", "", texto);
      opcionGenero.value = valor;
      opcionGenero.selected = valor === a.genero;
      selGenero.append(opcionGenero);
    });
    selGenero.addEventListener("change", () => { setGenero(id, selGenero.value); redibujar(id, "#" + selGenero.id); });
    filaGenero.append(etiquetaGenero, selGenero);
    contenedor.append(filaGenero);

    contenedor.append(el("p", "voz-desc", a.descripcion + " Velocidad " + a.velocidad.toFixed(2) + "; tono " + a.tono.toFixed(2) + "."));

    const volFila = el("div", "voz-volumen");
    const volLabel = el("label", "h", "Volumen");
    volLabel.htmlFor = "voz-vol-" + id;
    const rango = document.createElement("input");
    rango.type = "range"; rango.id = volLabel.htmlFor; rango.min = "0"; rango.max = "1"; rango.step = "0.05"; rango.value = String(a.volumen);
    rango.addEventListener("input", () => setVolumen(id, rango.value));
    const volNumero = el("span", "voz-vol-numero", Math.round(a.volumen * 100) + "%");
    volFila.append(volLabel, rango, volNumero);
    contenedor.append(volFila);

    const indicador = el("p", "voz-indicador", "Voz del sistema: " + a.vozNombre + ".");
    indicador.setAttribute("role", "status");
    indicador.append(el("span", "chip voz-etiqueta", a.natural ? "Natural" : "Básica"));
    if (!a.totalVoces) indicador.lastChild.textContent = "Sin voces en español";
    contenedor.append(indicador);

    avisos(a).forEach((t) => contenedor.append(el("p", "voz-aviso", t)));

    const detalle = document.createElement("details");
    detalle.className = "voz-detalle";
    detalle.append(el("summary", "", "Ocultar perfiles que no te gusten"));
    const lista = el("div", "voz-ocultos");
    PERFILES.forEach((p) => {
      const opcion = document.createElement("label");
      const caja = document.createElement("input");
      caja.type = "checkbox"; caja.checked = e.ocultos.indexOf(p.id) >= 0;
      caja.setAttribute("aria-label", "Ocultar perfil " + p.nombre);
      caja.addEventListener("change", () => {
        if (!ocultar(id, p.id, caja.checked)) { caja.checked = false; return; }
        redibujar(id, ".voz-detalle summary");
      });
      opcion.append(caja, document.createTextNode(p.nombre));
      lista.append(opcion);
    });
    detalle.append(lista);
    contenedor.append(detalle);
  }
  function redibujar(id, foco) {
    const c = contenedores[id];
    if (!c) return;
    dibujar(c);
    try { const n = foco && c.querySelector(foco); if (n) n.focus(); } catch (e) {}
  }
  function actualizar() {
    Object.keys(estados).forEach((id) => {
      const guardado = leer(id);
      if (guardado.vozURI && !voces().some((v) => v.voiceURI === guardado.vozURI)) {
        estados[id].perfil = visibles(estados[id].ocultos)[0].id; // la voz guardada ya no existe
        persistir(id);
      }
      redibujar(id);
    });
  }
  function instalar() {
    if (typeof document === "undefined" || !document.querySelectorAll) return;
    document.querySelectorAll("[data-voz]").forEach(dibujar);
    const s = window.speechSynthesis;
    if (s && s.addEventListener) s.addEventListener("voiceschanged", actualizar);
    else if (s) s.onvoiceschanged = actualizar;
  }
  if (typeof document !== "undefined" && document.readyState === "loading") document.addEventListener("DOMContentLoaded", instalar);
  else instalar();

  return {
    PERFILES, FRASE_PRUEBA, LIMITES, ordenar, voces, obtener, setPerfil, setVolumen, setGenero,
    ocultar, actualizar, instalar, esNatural, esLatam, genero,
  };
})();
