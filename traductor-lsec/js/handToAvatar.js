// Convierte manos + postura del cuerpo en poses del avatar 2D.
// La altura se mide contra cabeza/pecho y el brazo se calcula con hombro, codo y muñeca reales cuando están visibles.
// Si la postura falla, se mantiene la cinemática inversa anterior como respaldo.
window.LSEC = window.LSEC || {};
LSEC.mapeo = (function () {
  const L1 = 92, L2 = 84, ANCHO = 400, ALTO = 520, HOMBRO_Y = 205, TAM = 42;
  const CENTRO_X = 200, CABEZA_Y = 108;
  const HOMBRO_X = { der: 140, izq: 260 }, SIGNO = { der: 1, izq: -1 };
  const PUNTA = [4, 8, 12, 16, 20], BASE = [2, 5, 9, 13, 17];
  const MANO = { hombro: 4, codo: 8, muneca: 0, dedos: [0.2, 0.2, 0.2, 0.2, 0.2] };
  const ALPHA = 0.38;
  const lim = (v, a, b) => Math.min(b, Math.max(a, v));
  const finito = (v) => typeof v === "number" && Number.isFinite(v);
  const num = (v, defecto) => (finito(v) ? v : defecto);
  const grados = (r) => (r * 180) / Math.PI;
  const envolver = (a) => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };
  const clon = (v) => JSON.parse(JSON.stringify(v));

  function dedos(f) { // 0 = dedo extendido, 1 = doblado, según qué tan lejos queda la punta de la muñeca
    return PUNTA.map((t, k) => {
      const r = Math.hypot(num(f && f[2 * t], 0), num(f && f[2 * t + 1], 0)) /
        (Math.hypot(num(f && f[2 * BASE[k]], 0), num(f && f[2 * BASE[k] + 1], 0)) || 1);
      return +lim(k === 0 ? (2.3 - r) / 0.8 : (1.95 - r) / 1.2, 0, 1).toFixed(2);
    });
  }

  // Pasa de coordenadas normalizadas de la cámara a coordenadas del avatar usando pecho/cabeza como referencia.
  function posicion(punto, ref) {
    const x = num(punto && punto.x, 0.5), y = num(punto && punto.y, 0.5);
    if (!ref || !finito(ref.escalaX) || ref.escalaX <= 0.04) {
      return { x: lim(x * ANCHO, 10, 390), y: lim(y * ALTO, 20, 450) };
    }
    const k = 120 / ref.escalaX; // la separación real de hombros equivale a 120 px en el avatar
    const px = num(ref.pecho && ref.pecho.x, 0.5), py = num(ref.pecho && ref.pecho.y, 0.5);
    const tx = CENTRO_X + (x - px) * k;
    // Nariz = altura de la cabeza; pecho = altura de los hombros. Se limita el factor para no amplificar temblores.
    const ky = finito(ref.escalaY) && ref.escalaY > 0.03
      ? lim((HOMBRO_Y - CABEZA_Y) / ref.escalaY, 120, 900) : k;
    const ty = HOMBRO_Y + (y - py) * ky;
    return { x: lim(tx, 10, 390), y: lim(ty, 20, 450) };
  }

  function desdeBrazo(b, ref, lado) { // usa hombro, codo y muñeca detectados: imita el brazo completo
    const H = posicion(b.hombro, ref), E = posicion(b.codo, ref), W = posicion(b.muneca, ref);
    const phi1 = Math.atan2(E.y - H.y, E.x - H.x), phi2 = Math.atan2(W.y - E.y, W.x - E.x);
    const alpha = phi1 - Math.PI / 2, beta = phi2 - phi1; // SVG: el segmento crece hacia +y
    return {
      hombro: grados(alpha) * SIGNO[lado], codo: grados(beta) * SIGNO[lado],
      base: grados(alpha + beta), objetivo: W,
    };
  }

  function ik(tx, ty, sx, s) { // respaldo: solo se conoce la muñeca
    const dx0 = tx - sx, dy0 = ty - HOMBRO_Y;
    const d0 = Math.hypot(dx0, dy0);
    const ux = d0 > 0.001 ? dx0 / d0 : 0, uy = d0 > 0.001 ? dy0 / d0 : 1;
    const d = d0 > 0.001 ? d0 : 1;
    const dm = lim(d, Math.abs(L1 - L2) + 6, L1 + L2 - 4);
    const wx = sx + ux * dm, wy = HOMBRO_Y + uy * dm;
    const ang = Math.atan2(uy, ux);
    const g = Math.acos(lim((L1 * L1 + dm * dm - L2 * L2) / (2 * L1 * dm), -1, 1));
    const opciones = [ang + g, ang - g].map((p) => {
      const ex = sx + L1 * Math.cos(p), ey = HOMBRO_Y + L1 * Math.sin(p);
      return { p, ex, ey, puntos: (sx - ex) * s * 1.6 + ey * 0.25 };
    }).sort((a, b) => b.puntos - a.puntos)[0];
    const psi = Math.atan2(wy - opciones.ey, wx - opciones.ex);
    const alpha = opciones.p - Math.PI / 2, beta = psi - opciones.p;
    return { hombro: grados(alpha) * s, codo: grados(beta) * s, base: grados(alpha + beta), objetivo: { x: wx, y: wy } };
  }

  function unaPose(f, ref, brazo, muneca, lado) {
    const m = muneca || {};
    const objetivo = posicion(m, ref);
    lado = lado || (objetivo.x < CENTRO_X ? "der" : "izq");
    const s = SIGNO[lado];
    const sol = brazo && ref ? desdeBrazo(brazo, ref, lado) : ik(objetivo.x, objetivo.y, HOMBRO_X[lado], s);
    const mx = -num(f && f[18], 0), my = num(f && f[19], 0); // dirección de la mano con x espejada
    const a3 = Math.hypot(mx, my) > 0.04 ? Math.atan2(my, mx) - Math.PI / 2 : 0;
    const munecaAng = lim(envolver((grados(a3) - sol.base) * s), -150, 150);
    return {
      [lado]: {
        hombro: +envolver(sol.hombro).toFixed(1),
        codo: +envolver(sol.codo).toFixed(1),
        muneca: +munecaAng.toFixed(1),
        dedos: dedos(f),
      },
    };
  }

  // f: vector de hasta dos manos (42 valores cada una); extra.manos, extra.brazos y extra.cuerpo van en el mismo orden.
  function aPose(f, extra) {
    if (!f || !f.length) return {};
    const ref = extra && extra.cuerpo ? extra.cuerpo : null;
    const brazos = extra && Array.isArray(extra.brazos) ? extra.brazos : [];
    const manos = extra && Array.isArray(extra.manos) ? extra.manos : [];
    if (!manos.length) {
      return unaPose(f.slice(0, TAM), ref, brazos[0], { x: num(extra && extra.x, 0.5), y: num(extra && extra.y, 0.5) });
    }
    if (manos.length < 2) return unaPose(f.slice(0, TAM), ref, brazos[0], manos[0]);
    const lado1 = manos[0].x <= manos[1].x ? "der" : "izq", lado2 = lado1 === "der" ? "izq" : "der";
    return Object.assign(
      {},
      unaPose(f.slice(0, TAM), ref, brazos[0], manos[0], lado1),
      unaPose(f.slice(TAM, TAM * 2), ref, brazos[1], manos[1], lado2)
    );
  }

  const angulo = (a, b, t) => envolver(a + ((((b - a + 540) % 360) - 180) * t));
  function mezclarMano(a, b, t) {
    const A = a || MANO, B = b || MANO;
    return {
      hombro: +angulo(num(A.hombro, 4), num(B.hombro, 4), t).toFixed(1),
      codo: +angulo(num(A.codo, 8), num(B.codo, 8), t).toFixed(1),
      muneca: +lim(angulo(num(A.muneca, 0), num(B.muneca, 0), t), -150, 150).toFixed(1),
      dedos: A.dedos.map((v, i) => +lim(num(v, 0.2) + (num(B.dedos[i], 0.2) - num(v, 0.2)) * t, 0, 1).toFixed(2)),
    };
  }
  function mezclarPose(a, b, t) {
    return {
      der: mezclarMano(a && a.der, b && b.der, t),
      izq: mezclarMano(a && a.izq, b && b.izq, t),
      boca: +lim(num(a && a.boca, 0.1) + (num(b && b.boca, 0.1) - num(a && a.boca, 0.1)) * t, 0, 1).toFixed(2),
      cabeza: +angulo(num(a && a.cabeza, 0), num(b && b.cabeza, 0), t).toFixed(1),
    };
  }
  function cambioBrusco(a, b) {
    return ["der", "izq"].some((k) => {
      if (!a[k] || !b[k]) return false;
      return Math.abs(angulo(a[k].hombro, b[k].hombro, 1)) > 110 || Math.abs(angulo(a[k].codo, b[k].codo, 1)) > 110;
    });
  }

  let prev = null;
  function reiniciar() { prev = null; }
  function suavizado(f, extra) {
    const manos = extra && Array.isArray(extra.manos) ? extra.manos : [];
    if (!f || !f.length || !manos.length) { reiniciar(); return {}; }
    const objetivo = aPose(f, extra);
    if (!objetivo.der && !objetivo.izq) { reiniciar(); return {}; }
    if (!prev || cambioBrusco(prev, objetivo)) prev = objetivo;
    else prev = mezclarPose(prev, objetivo, ALPHA);
    return clon(prev);
  }

  return { aPose, dedos, posicion, suavizado, reiniciar };
})();
