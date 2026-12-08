// Reconocimiento de señas: vocabulario, ejemplos en memoria, clasificador KNN y texto reconocido.
// Los ejemplos se guardan en los archivos del programa mediante LSEC.almacen / LSEC.respaldo.
window.LSEC = window.LSEC || {};
LSEC.senas = (function () {
  const A = LSEC.almacen;
  const K = 5, UMBRAL = 2.2;
  const DECIR = { uno: "uno", dos: "dos", tres: "tres" };
  const ejemplos = A.leer(A.CLAVES.ejemplos, []);
  const base = ((LSEC.datos && LSEC.datos.vocabulario && LSEC.datos.vocabulario.palabras) || []).map((p) => ({ id: p.id, label: p.palabra, say: DECIR[p.id] || p.palabra }));
  const vocab = base.concat(A.leer(A.CLAVES.vocabulario, []));
  const etiqueta = (id) => (vocab.find((v) => v.id === id) || { label: id }).label;
  const decir = (id) => (vocab.find((v) => v.id === id) || { say: id }).say;

  function agregarPalabra(txt) {
    const t = txt.trim().replace(/\s+/g, " "), k = LSEC.lenguaje.normalizar(t);
    if (!k) return { ok: false, msg: "Escribe una palabra." };
    if (vocab.some((v) => v.id === k)) return { ok: false, msg: "Esa palabra ya está en la lista." };
    const v = { id: k, label: t.charAt(0).toUpperCase() + t.slice(1), say: t };
    vocab.push(v);
    A.poner(A.CLAVES.vocabulario, vocab.slice(base.length));
    return { ok: true, v };
  }
  function quitarPalabra(id) {
    const i = vocab.findIndex((v) => v.id === id);
    if (i < base.length) return false; // las palabras del vocabulario base no se quitan
    vocab.splice(i, 1);
    const actuales = A.leer(A.CLAVES.ejemplos, []).filter((e) => e.w !== id);
    ejemplos.splice(0, ejemplos.length, ...actuales);
    A.poner(A.CLAVES.ejemplos, ejemplos);
    A.poner(A.CLAVES.vocabulario, vocab.slice(base.length));
    if (LSEC.aprendidas) LSEC.aprendidas.borrar(id);
    return true;
  }
  const cantidad = (id) => ejemplos.filter((e) => e.w === id).length;
  const agregarEjemplo = (w, f) => {
    ejemplos.push({ w, f: f.map((v) => +v.toFixed(3)) });
    A.poner(A.CLAVES.ejemplos, ejemplos); // queda listo para escribirse en data/recordings.js
  };
  function borrarEjemplos() {
    ejemplos.length = 0;
    A.poner(A.CLAVES.ejemplos, ejemplos);
    if (LSEC.aprendidas) LSEC.aprendidas.borrarTodo();
  }

  // Distancia media por mano: conserva el umbral de 42 valores y admite ejemplos antiguos de una mano.
  const TAM = 42, MAX = 2;
  const tieneMano = (v, ini) => { for (let i = ini; i < ini + TAM; i++) if (v[i]) return true; return false; };
  const dist = (a, b) => {
    const ds = [];
    for (let k = 0; k < MAX; k++) {
      const ini = k * TAM, ta = tieneMano(a, ini), tb = tieneMano(b, ini);
      if (!ta && !tb) continue;
      if (ta !== tb) return Infinity;
      let s = 0;
      for (let i = ini; i < ini + TAM; i++) s += ((a[i] || 0) - (b[i] || 0)) ** 2;
      ds.push(Math.sqrt(s));
    }
    return ds.length ? ds.reduce((x, y) => x + y, 0) / ds.length : Infinity;
  };
  function clasificar(f) {
    if (ejemplos.length < K) return null;
    const v = ejemplos.map((m) => ({ w: m.w, d: dist(m.f, f) })).sort((a, b) => a.d - b.d).slice(0, K);
    const votos = {}; v.forEach((x) => (votos[x.w] = (votos[x.w] || 0) + 1));
    const w = Object.keys(votos).sort((a, b) => votos[b] - votos[a])[0], ds = v.filter((x) => x.w === w).map((x) => x.d);
    return votos[w] >= 3 && ds.reduce((a, b) => a + b, 0) / ds.length < UMBRAL ? w : null;
  }

  const ESPERA_SIN_MANOS = 400; // ms sin ver manos para considerar que la frase terminó

  // alRetirar es opcional: avisa cuando las manos desaparecen y hay una frase reconocida.
  function crearReconocedor(alCambiar, alRetirar) {
    let hist = [], actual = null, ultima = null, tNull = 0, frase = [], grab = null, ult = 0, ultK = 0;
    let vioManos = false, retirado = false, tSinManos = 0;
    const emitir = () => alCambiar({ actual, frase: frase.slice(), grabando: !!grab });
    return {
      procesar(f, extra) {
        const t = performance.now();
        const manos = extra && extra.manos ? extra.manos.length : (f ? 1 : 0);
        if (grab) {
          if (f && t - ult > 100) { agregarEjemplo(grab.w, f); grab.n++; ult = t; }
          if (f && extra && extra.manos && extra.manos.length && t - ultK > 150) { grab.cuadros.push({ t: +((t - grab.ini) / 1000).toFixed(2), pose: LSEC.mapeo.suavizado(f, extra) }); ultK = t; }
          if (t > grab.fin) {
            const g = grab; grab = null;
            const avatar = g.cuadros.length >= 3 && LSEC.aprendidas ? LSEC.aprendidas.guardar(g.w, g.cuadros) : false;
            g.cb(g.n, avatar);
            emitir();
          }
        } else if (manos > 0) {
          vioManos = true; retirado = false; tSinManos = 0;
        } else if (vioManos && !retirado) {
          if (!tSinManos) tSinManos = t;
          else if (t - tSinManos >= ESPERA_SIN_MANOS) {
            retirado = true; tSinManos = 0;
            if (frase.length && typeof alRetirar === "function") alRetirar(frase.map(etiqueta).join(" "));
          }
        }
        hist.push(f && !grab ? clasificar(f) : null); if (hist.length > 8) hist.shift();
        const c = {}; hist.forEach((h) => { if (h) c[h] = (c[h] || 0) + 1; });
        const top = Object.keys(c).find((k) => c[k] >= 5) || null;
        if (top !== actual) {
          actual = top;
          if (top) { if (!(top === ultima && t - tNull < 1500)) { ultima = top; frase.push(top); } } else tNull = t;
          emitir();
        }
      },
      grabar(id, ms, alTerminar) { const t0 = performance.now(); grab = { w: id, ini: t0, fin: t0 + ms, n: 0, cuadros: [], cb: alTerminar }; emitir(); },
      texto: () => frase.map(etiqueta).join(" "),
      voz: () => frase.map(decir).join(", "),
      borrarFrase() { frase = []; ultima = null; retirado = false; tSinManos = 0; emitir(); },
    };
  }
  function recargar() {
    const ej = A.leer(A.CLAVES.ejemplos, []);
    ejemplos.splice(0, ejemplos.length, ...(Array.isArray(ej) ? ej : []));
    const extras = A.leer(A.CLAVES.vocabulario, []);
    const nuevo = base.concat(Array.isArray(extras) ? extras : []);
    vocab.splice(0, vocab.length, ...nuevo);
  }
  return {
    esBase: (id) => base.some((b) => b.id === id),
    vocab: () => vocab,
    agregarPalabra,
    quitarPalabra,
    cantidad,
    agregarEjemplo,
    borrarEjemplos,
    clasificar,
    total: () => ejemplos.length,
    etiqueta,
    crearReconocedor,
    recargar,
  };
})();
