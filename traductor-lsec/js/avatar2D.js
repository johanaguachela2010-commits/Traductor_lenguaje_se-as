// Avatar 2D en SVG: cabeza, torso, dos brazos articulados y manos con cinco dedos.
// Ángulos en grados. hombro 0 = brazo colgando; positivo = separa el brazo del cuerpo.
// codo y muneca positivos = doblan hacia arriba. dedos: 0 = abierto, 1 = cerrado (orden: pulgar, índice, medio, anular, meñique).
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  G.LSEC = G.LSEC || {};
  const PIEL = "#F1C9A5", ROPA = "#3B3FD8", PELO = "#2B2230", LINEA = "#1B1F3B";
  const mano0 = () => ({ hombro: 4, codo: 8, muneca: 0, dedos: [0.2, 0.2, 0.2, 0.2, 0.2] });
  const NEUTRAL = { cabeza: 0, boca: 0.1, der: mano0(), izq: mano0() }; // der/izq = derecha/izquierda del avatar

  // Un valor NaN/Infinity en una transformación SVG rompe el dibujo completo. Todo se sanea aquí.
  const LIMITES = { cabeza: [-35, 35], boca: [0, 1], hombro: [-180, 180], codo: [-180, 180], muneca: [-150, 150] };
  const finito = (v) => typeof v === "number" && Number.isFinite(v);
  const lim = (v, a, b) => Math.min(b, Math.max(a, v));
  const clon = (v) => JSON.parse(JSON.stringify(v));
  const sano = (clave, v, base) => {
    if (!finito(v)) return base;
    if (clave === "dedos") return lim(v, 0, 1);
    const r = LIMITES[clave];
    return r ? lim(v, r[0], r[1]) : v;
  };
  function fusion(base, p, clave) { // completa una pose parcial con la pose neutral y descarta valores inválidos
    if (p === undefined || p === null) return clon(base);
    const obj = typeof p === "object" && !Array.isArray(p) ? p : null;
    if (Array.isArray(base)) return base.map((v, i) => sano(clave, Array.isArray(p) ? p[i] : undefined, v));
    if (typeof base === "object") { const o = {}; for (const k in base) o[k] = fusion(base[k], obj ? obj[k] : undefined, k); return o; }
    return sano(clave, p, base);
  }

  const trazo = `stroke="${LINEA}" stroke-width="1.5"`;
  const seg = (w, l, c) => `<rect x="${-w / 2}" y="-6" width="${w}" height="${l + 12}" rx="${w / 2}" fill="${c}" ${trazo}/>`;
  const dedo = (x, y, l1, l2, w, c, s, rot) => {
    const a = l1 * (1 - 0.3 * c), b = l2 * (1 - 0.4 * c);
    return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="0" width="${w}" height="${a}" rx="${w / 2}" fill="${PIEL}" ${trazo}/><g transform="translate(0 ${a}) rotate(${s * c * 55})"><rect x="${-w / 2}" y="0" width="${w}" height="${b}" rx="${w / 2}" fill="${PIEL}" ${trazo}/></g></g>`;
  };
  const mano = (a, s) => { const d = a.dedos, X = (v) => v * s;
    return dedo(X(-18), 14, 20, 14, 8, d[0], s, 30 * s) + dedo(X(-12), 34, 26, 18, 8, d[1], s, 0) + dedo(X(-4), 36, 29, 20, 8, d[2], s, 0) +
      dedo(X(4), 34, 26, 18, 8, d[3], s, 0) + dedo(X(12), 30, 20, 14, 7, d[4], s, 0) +
      `<rect x="-17" y="-2" width="34" height="38" rx="12" fill="${PIEL}" ${trazo}/>`; };
  const brazo = (a, sx, sy, s) => `<g transform="translate(${sx} ${sy}) rotate(${s * a.hombro})">${seg(26, 92, ROPA)}<g transform="translate(0 92) rotate(${s * a.codo})">${seg(22, 84, PIEL)}<g transform="translate(0 84) rotate(${s * a.muneca}) scale(1.35)">${mano(a, s)}</g></g></g>`;

  function svg(p) {
    const q = fusion(NEUTRAL, p);
    const cara = `<g transform="rotate(${q.cabeza} 200 120)"><circle cx="200" cy="108" r="50" fill="${PIEL}" ${trazo}/><path d="M150 100a50 50 0 0 1 100 0q-50-26-100 0z" fill="${PELO}"/><circle cx="184" cy="112" r="4.5" fill="${LINEA}"/><circle cx="216" cy="112" r="4.5" fill="${LINEA}"/><ellipse cx="200" cy="136" rx="11" ry="${2 + q.boca * 9}" fill="${LINEA}"/></g>`;
    return `<svg viewBox="0 0 400 520" role="img" aria-label="Avatar 2D" xmlns="http://www.w3.org/2000/svg"><rect x="130" y="165" width="140" height="235" rx="38" fill="${ROPA}" ${trazo}/><rect x="185" y="148" width="30" height="32" fill="${PIEL}" ${trazo}/>${brazo(q.der, 140, 205, 1)}${brazo(q.izq, 260, 205, -1)}${cara}</svg>`;
  }
  function crear(cont) {
    let pose = fusion(NEUTRAL);
    const dibujar = () => (cont.innerHTML = svg(pose));
    dibujar();
    return { poner(p) { pose = fusion(NEUTRAL, p); dibujar(); }, pose: () => pose, neutral() { pose = fusion(NEUTRAL); dibujar(); } };
  }
  G.LSEC.avatar2D = { crear, svg, fusion, NEUTRAL };
})();
