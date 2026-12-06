// Avatar 2D en SVG: cuerpo completo, brazos articulados, manos con cinco dedos y rostro expresivo.
// Ángulos en grados. hombro 0 = brazo colgando; positivo = separa el brazo del cuerpo.
// codo y muneca positivos = doblan hacia arriba. dedos: 0 = abierto, 1 = cerrado (pulgar, índice, medio, anular, meñique).
// Los hombros siguen anclados en (140,205) y (260,205) y la cabeza en (200,108) para no romper el mapeo de manos.
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  G.LSEC = G.LSEC || {};

  const NEUTRAL = {
    cabeza: 0, boca: 0.1,
    der: { hombro: 4, codo: 8, muneca: 0, dedos: [0.2, 0.2, 0.2, 0.2, 0.2] },
    izq: { hombro: 4, codo: 8, muneca: 0, dedos: [0.2, 0.2, 0.2, 0.2, 0.2] },
  };
  const ESTILOS = [
    { nombre: "Azul", piel: "#F1C9A5", pielOsc: "#D8A57D", ropa: "#3B3FD8", ropaOsc: "#292DA6", pantalon: "#262A55", pelo: "#2B2230", ojo: "#22203A", zapato: "#1B1F3B" },
    { nombre: "Verde", piel: "#C88D63", pielOsc: "#A96E48", ropa: "#0F8A62", ropaOsc: "#0A6347", pantalon: "#1D3A34", pelo: "#1C1518", ojo: "#171320", zapato: "#162B26" },
    { nombre: "Violeta", piel: "#8D5524", pielOsc: "#70411C", ropa: "#8A4FD8", ropaOsc: "#6537A8", pantalon: "#2A1F3D", pelo: "#120E12", ojo: "#0F0C14", zapato: "#211932" },
    { nombre: "Coral", piel: "#F4D2B6", pielOsc: "#D9AC8C", ropa: "#E4576B", ropaOsc: "#B23A50", pantalon: "#3A2740", pelo: "#4A2C24", ojo: "#2A1B1B", zapato: "#2B1D28" },
  ];

  // Un NaN/Infinity en una transformación SVG rompe el dibujo completo. Todo se sanea aquí.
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
  function fusion(base, p, clave) { // completa una pose parcial con la neutra y descarta valores inválidos
    if (p === undefined || p === null) return clon(base);
    const obj = typeof p === "object" && !Array.isArray(p) ? p : null;
    if (Array.isArray(base)) return base.map((v, i) => sano(clave, Array.isArray(p) ? p[i] : undefined, v));
    if (typeof base === "object") { const o = {}; for (const k in base) o[k] = fusion(base[k], obj ? obj[k] : undefined, k); return o; }
    return sano(clave, p, base);
  }

  const trazo = (c) => `stroke="${c}" stroke-width="1.5" stroke-linejoin="round"`;
  let contador = 0;

  function svgInterno(p, estilo, id) {
    const q = fusion(NEUTRAL, p);
    const E = ESTILOS[lim(estilo | 0, 0, ESTILOS.length - 1)] || ESTILOS[0];
    const piel = `url(#${id}-piel)`, ropa = `url(#${id}-ropa)`, pantalon = `url(#${id}-pantalon)`;

    // Los dedos van en color sólido: un degradado objectBoundingBox no se pinta en trazos verticales
    // (la caja tiene ancho cero) y en algunos navegadores los dedos desaparecían por completo.
    const dedo = (x, y, l1, l2, w, c, s, rot) => {
      const dir = x < 0 ? -1 : 1;                  // dirección hacia el centro de la palma
      // La curvatura pequeña es ruido de la cámara: por debajo de 0.18 el dedo se dibuja recto.
      const giro = Math.max(0, (c - 0.18) / 0.82);
      const a = +(l1 * (1 - 0.1 * giro)).toFixed(2), b = +(l2 * (1 - 0.1 * giro)).toFixed(2);
      const base = +(rot + dir * giro * 10).toFixed(2); // nudillo casi recto hasta que se cierra de verdad
      const punta = +(dir * giro * 160).toFixed(2);    // la falange vuelve sobre la palma: puño compacto
      const segmento = (n) =>
        `<path d="M0 0 L0 ${n}" stroke="${E.pielOsc}" stroke-width="${w + 1.2}" stroke-linecap="round" opacity=".5"/>` +
        `<path d="M0 0 L0 ${n}" stroke="${E.piel}" stroke-width="${w}" stroke-linecap="round"/>`;
      return `<g transform="translate(${x} ${y}) rotate(${base})">` + segmento(a) +
        `<g transform="translate(0 ${a}) rotate(${punta})"><circle cx="0" cy="0" r="${w / 2 + 0.6}" fill="${E.piel}" stroke="${E.pielOsc}" stroke-width="1"/>` +
        segmento(b) + `</g></g>`;
    };
    const mano = (a, s) => {
      const d = a.dedos, X = (v) => v * s;
      const palma = `<path d="M-17 -2 Q0 -12 17 -2 L18 24 Q0 40 -18 24 Z" fill="${piel}" ${trazo(E.pielOsc)}/>` +
        `<path d="M-11 9 Q0 16 11 9" fill="none" stroke="${E.pielOsc}" stroke-width="1.2" opacity=".55"/>`;
      return palma +
        dedo(X(-18), 12, 16, 10, 7.5, d[0], s, 30 * s) + dedo(X(-12), 28, 20, 13, 7.5, d[1], s, 0) +
        dedo(X(-4), 30, 22, 14, 7.5, d[2], s, 0) + dedo(X(4), 30, 20, 13, 7.5, d[3], s, 0) +
        dedo(X(12), 28, 16, 10, 7, d[4], s, 0);
    };
    const brazo = (a, sx, s) =>
      `<g transform="translate(${sx} 205) rotate(${s * a.hombro})">` +
      `<circle cx="0" cy="0" r="18" fill="${ropa}" ${trazo(E.ropaOsc)}/>` +
      `<rect x="-13" y="-6" width="26" height="100" rx="13" fill="${ropa}" ${trazo(E.ropaOsc)}/>` +
      `<path d="M-5 12 L-5 76" stroke="#fff" stroke-width="3" opacity=".18" stroke-linecap="round"/>` +
      `<g transform="translate(0 92) rotate(${s * a.codo})">` +
      `<circle cx="0" cy="0" r="12" fill="${piel}" ${trazo(E.pielOsc)}/>` +
      `<rect x="-10" y="-4" width="20" height="92" rx="10" fill="${piel}" ${trazo(E.pielOsc)}/>` +
      `<path d="M-3 14 L-3 68" stroke="#fff" stroke-width="2.5" opacity=".2" stroke-linecap="round"/>` +
      `</g></g>`;
    // La mano se dibuja aparte, al final del SVG: si fuera hija del antebrazo, el torso y la cabeza
    // se pintarían encima y taparían la seña. La mano levantada va encima de la que está abajo.
    const manoEnMundo = (a, sx, s) =>
      `<g transform="translate(${sx} 205) rotate(${s * a.hombro}) translate(0 92) rotate(${s * a.codo}) ` +
      `translate(0 84) rotate(${s * a.muneca}) scale(1.25)">${mano(a, s)}</g>`;
    const lados = [
      { a: q.der, sx: 140, s: 1, alto: q.der.hombro + q.der.codo },
      { a: q.izq, sx: 260, s: -1, alto: q.izq.hombro + q.izq.codo },
    ].sort((x, y) => x.alto - y.alto); // el brazo levantado se pinta encima del otro
    const brazos = lados.map((m) => brazo(m.a, m.sx, m.s)).join("");
    const manos = lados.map((m) => manoEnMundo(m.a, m.sx, m.s)).join("");

    const ojo = (x) => `<g transform="translate(${x} 112)"><ellipse rx="9" ry="7.5" fill="#fff" opacity=".96" ${trazo(E.pielOsc)}/>` +
      `<circle cx="1.5" cy="1" r="3.6" fill="${E.ojo}"/><circle cx="0.4" cy="-0.6" r="1.3" fill="#fff" opacity=".9"/></g>`;
    const boca = q.boca > 0.18
      ? `<ellipse cx="200" cy="140" rx="${(5 + q.boca * 7).toFixed(1)}" ry="${(2 + q.boca * 8).toFixed(1)}" fill="#7A3B46" ${trazo(E.pielOsc)}/>` +
        `<ellipse cx="200" cy="${(144 + q.boca * 4).toFixed(1)}" rx="${(2.6 + q.boca * 3).toFixed(1)}" ry="2" fill="#E88792" opacity=".9"/>`
      : `<path d="M187 139 Q200 ${(142 + q.boca * 3).toFixed(1)} 213 139" fill="none" stroke="#7A3B46" stroke-width="2.6" stroke-linecap="round"/>`;
    const cabeza = `<g transform="rotate(${q.cabeza} 200 120)">` +
      `<ellipse cx="151" cy="117" rx="9" ry="14" fill="${piel}" ${trazo(E.pielOsc)}/>` +
      `<ellipse cx="249" cy="117" rx="9" ry="14" fill="${piel}" ${trazo(E.pielOsc)}/>` +
      `<path d="M200 62 C232 62 250 84 250 116 C250 147 228 166 200 166 C172 166 150 147 150 116 C150 84 168 62 200 62 Z" fill="${piel}" ${trazo(E.pielOsc)}/>` +
      `<path d="M152 108 Q150 66 186 60 Q222 54 246 86 Q250 98 248 110 Q240 90 224 84 Q204 100 176 94 Q160 96 152 108 Z" fill="${E.pelo}"/>` +
      `<path d="M172 101 Q183 96 194 101" fill="none" stroke="${E.pelo}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M206 101 Q217 96 228 101" fill="none" stroke="${E.pelo}" stroke-width="3" stroke-linecap="round"/>` +
      ojo(184) + ojo(216) +
      `<path d="M199 118 Q196 128 201 130 Q204 130 205 128" fill="none" stroke="${E.pielOsc}" stroke-width="2" stroke-linecap="round"/>` +
      boca +
      `<circle cx="170" cy="132" r="7" fill="#E88792" opacity=".18"/><circle cx="230" cy="132" r="7" fill="#E88792" opacity=".18"/></g>`;

    const piernas = `<g stroke-linecap="round">` +
      `<path d="M174 386 L168 468" stroke="${pantalon}" stroke-width="30"/>` +
      `<path d="M226 386 L232 468" stroke="${pantalon}" stroke-width="30"/>` +
      `<ellipse cx="164" cy="480" rx="26" ry="11" fill="${E.zapato}"/>` +
      `<ellipse cx="236" cy="480" rx="26" ry="11" fill="${E.zapato}"/></g>`;

    const torso = `<path d="M150 200 Q200 184 250 200 L248 286 Q246 342 232 392 Q200 405 168 392 Q154 342 152 286 Z" fill="${ropa}" ${trazo(E.ropaOsc)}/>` +
      `<path d="M200 202 L200 386" stroke="#fff" stroke-width="2" opacity=".08"/>` +
      `<path d="M182 178 L200 196 L218 178" fill="none" stroke="${E.pielOsc}" stroke-width="3" stroke-linecap="round"/>` +
      `<rect x="188" y="150" width="24" height="34" rx="10" fill="${piel}" ${trazo(E.pielOsc)}/>`;

    return `<svg viewBox="-120 -100 640 660" role="img" aria-label="Avatar 2D con cuerpo completo, brazos articulados y rostro expresivo" xmlns="http://www.w3.org/2000/svg">` +
      `<defs>` +
      `<linearGradient id="${id}-piel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${E.piel}"/><stop offset="1" stop-color="${E.pielOsc}"/></linearGradient>` +
      `<linearGradient id="${id}-ropa" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${E.ropa}"/><stop offset="1" stop-color="${E.ropaOsc}"/></linearGradient>` +
      `<linearGradient id="${id}-pantalon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${E.pantalon}"/><stop offset="1" stop-color="${E.zapato}"/></linearGradient>` +
      `</defs>` +
      `<ellipse cx="200" cy="500" rx="94" ry="12" fill="#1B1F3B" opacity=".10"/>` +
      piernas + torso + cabeza + brazos + manos + `</svg>`;
  }

  function svg(p, estilo) { return svgInterno(p, estilo == null ? 0 : estilo, "av" + ++contador); }

  function crear(cont, opciones) {
    if (!cont) return { poner() {}, pose: () => clon(NEUTRAL), neutral() {}, cambiarEstilo() {} };
    let estilo = opciones && finito(opciones.estilo) ? opciones.estilo : 0;
    try {
      const guardado = localStorage.getItem("lsec-avatar-estilo");
      if (guardado != null && finito(+guardado)) estilo = +guardado;
    } catch (e) {}
    estilo = lim(estilo, 0, ESTILOS.length - 1);
    const id = "av" + ++contador;
    let pose = fusion(NEUTRAL);
    const dibujar = () => (cont.innerHTML = svgInterno(pose, estilo, id));
    dibujar();
    const api = {
      poner(p) { pose = fusion(NEUTRAL, p); dibujar(); },
      pose: () => pose,
      neutral() { pose = fusion(NEUTRAL); dibujar(); },
      cambiarEstilo(n) { estilo = lim(n | 0, 0, ESTILOS.length - 1); dibujar(); return estilo; },
      estilo: () => estilo,
    };
    cont.__avatar = api; // lo usa el botón de apariencia de app.js
    return api;
  }

  G.LSEC.avatar2D = { crear, svg, fusion, NEUTRAL, estilos: () => ESTILOS.map((e) => e.nombre) };
})();
