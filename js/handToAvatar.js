// Convierte manos + postura del cuerpo en poses del avatar 2D.
// La altura se mide contra cabeza/pecho y el brazo se calcula con hombro, codo y muñeca reales cuando están visibles.
// Si la postura falla, se mantiene la cinemática inversa anterior como respaldo.
window.LSEC = window.LSEC || {};
LSEC.mapeo = (function () {
  const L1 = 92, L2 = 84, ANCHO = 400, ALTO = 520, HOMBRO_Y = 205, TAM = 42;
  const CENTRO_X = 200, CABEZA_Y = 108;
  const HOMBRO_X = { der: 140, izq: 260 }, SIGNO = { der: 1, izq: -1 };
  const PUNTA = [4, 8, 12, 16, 20], BASE = [2, 5, 9, 13, 17], PIP = [3, 6, 10, 14, 19];
  const MANO = { hombro: 4, codo: 8, muneca: 0, dedos: [0.2, 0.2, 0.2, 0.2, 0.2] };
  const ALPHA = 0.55; // sigue la mano de cerca: en unos 4 fotogramas ya alcanza la pose objetivo
  // Un salto grande de un fotograma a otro se recorta en vez de aplicarse de golpe: evita el tirón
  // cuando MediaPipe cambia de brazo, pierde la postura o cruza las manos, sin arrastrar el movimiento.
  const PASO = { hombro: 55, codo: 55, muneca: 45, cabeza: 30, dedo: 0.45 };
  const lim = (v, a, b) => Math.min(b, Math.max(a, v));
  const finito = (v) => typeof v === "number" && Number.isFinite(v);
  const num = (v, defecto) => (finito(v) ? v : defecto);
  const grados = (r) => (r * 180) / Math.PI;
  const envolver = (a) => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };
  const clon = (v) => JSON.parse(JSON.stringify(v));

  // 0 = dedo extendido, 1 = doblado. Se combinan dos señales para que el puño se detecte mejor:
  // qué cerca queda la punta del nudillo y cuánto se pliega la articulación intermedia.
  function dedos(f) {
    const punto = (i) => [num(f && f[2 * i], 0), num(f && f[2 * i + 1], 0)];
    return PUNTA.map((t, k) => {
      const m = punto(BASE[k]), pip = punto(PIP[k]), tip = punto(t);
      const r = Math.hypot(tip[0], tip[1]) / (Math.hypot(m[0], m[1]) || 1);
      const cerca = lim((k === 0 ? 1.65 - r : 2.05 - r) / (k === 0 ? 0.85 : 1.05), 0, 1);
      const v1 = [pip[0] - m[0], pip[1] - m[1]], v2 = [tip[0] - pip[0], tip[1] - pip[1]];
      const den = Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1;
      const cos = lim((v1[0] * v2[0] + v1[1] * v2[1]) / den, -1, 1);
      const plegue = lim(((Math.acos(cos) * 180) / Math.PI - 25) / 100, 0, 1);
      return +lim(k === 0 ? 0.75 * cerca + 0.25 * plegue : 0.6 * cerca + 0.4 * plegue, 0, 1).toFixed(2);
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
  let ultimoLadoDer = null;
  function aPose(f, extra, estable) {
    if (!f || !f.length) return {};
    const ref = extra && extra.cuerpo ? extra.cuerpo : null;
    const brazos = extra && Array.isArray(extra.brazos) ? extra.brazos : [];
    const manos = extra && Array.isArray(extra.manos) ? extra.manos : [];
    if (!manos.length) {
      return unaPose(f.slice(0, TAM), ref, brazos[0], { x: num(extra && extra.x, 0.5), y: num(extra && extra.y, 0.5) });
    }
    if (manos.length < 2) { ultimoLadoDer = null; return unaPose(f.slice(0, TAM), ref, brazos[0], manos[0]); }
    let der = manos[0].x <= manos[1].x ? 0 : 1;
    // Con las manos juntas, una mínima variación de x no debe intercambiar los brazos.
    if (estable && ultimoLadoDer !== null && Math.abs(manos[0].x - manos[1].x) < 0.12) der = ultimoLadoDer;
    ultimoLadoDer = der;
    const lado1 = der === 0 ? "der" : "izq", lado2 = der === 0 ? "izq" : "der";
    return Object.assign(
      {},
      unaPose(f.slice(0, TAM), ref, brazos[0], manos[0], lado1),
      unaPose(f.slice(TAM, TAM * 2), ref, brazos[1], manos[1], lado2)
    );
  }

  const angulo = (a, b, t) => envolver(a + ((((b - a + 540) % 360) - 180) * t));
  const delta = (a, b) => Math.abs(((b - a + 540) % 360) - 180); // distancia por el camino corto
  // Interpola por el camino corto, pero limita cuánto puede avanzar un solo fotograma:
  // antes un cambio grande se aplicaba de golpe y el avatar daba un tirón.
  const pasoAngulo = (a, b, t, max) => {
    const d = delta(a, b);
    return angulo(a, b, d > max ? t * (max / d) : t);
  };
  function mezclarMano(a, b, t) {
    const A = a || MANO, B = b || MANO, td = Math.min(1, t * 1.5); // el cierre de los dedos debe notarse pronto
    return {
      hombro: +pasoAngulo(num(A.hombro, 4), num(B.hombro, 4), t, PASO.hombro).toFixed(1),
      codo: +pasoAngulo(num(A.codo, 8), num(B.codo, 8), t, PASO.codo).toFixed(1),
      muneca: +lim(pasoAngulo(num(A.muneca, 0), num(B.muneca, 0), t, PASO.muneca), -150, 150).toFixed(1),
      dedos: A.dedos.map((v, i) => {
        const d = (num(B.dedos[i], 0.2) - num(v, 0.2)) * td;
        return +lim(num(v, 0.2) + lim(d, -PASO.dedo, PASO.dedo), 0, 1).toFixed(2);
      }),
    };
  }
  function mezclarPose(a, b, t) {
    return {
      der: mezclarMano(a && a.der, b && b.der, t),
      izq: mezclarMano(a && a.izq, b && b.izq, t),
      boca: +lim(num(a && a.boca, 0.1) + (num(b && b.boca, 0.1) - num(a && a.boca, 0.1)) * t, 0, 1).toFixed(2),
      cabeza: +pasoAngulo(num(a && a.cabeza, 0), num(b && b.cabeza, 0), t, PASO.cabeza).toFixed(1),
    };
  }

  let prev = null;
  function reiniciar() { prev = null; ultimoLadoDer = null; }
  const NEUTRA = { der: MANO, izq: MANO, boca: 0.1, cabeza: 0 };
  // Al perder las manos baja rápido, pero sin caer de golpe. Se conserva la pose neutra para que,
  // al volver a ver la mano, el avatar no aparezca de un salto.
  function soltar() {
    if (!prev) return {};
    prev = mezclarPose(prev, NEUTRA, 0.5);
    const quieto = ["der", "izq"].every((k) =>
      delta(prev[k].hombro, MANO.hombro) < 3 &&
      delta(prev[k].codo, MANO.codo) < 3 &&
      delta(prev[k].muneca, MANO.muneca) < 3);
    if (quieto) ultimoLadoDer = null;
    return clon(prev);
  }
  function suavizado(f, extra) {
    const manos = extra && Array.isArray(extra.manos) ? extra.manos : [];
    if (!f || !f.length || !manos.length) return soltar();
    const objetivo = aPose(f, extra, true);
    if (!objetivo.der && !objetivo.izq) return soltar();
    prev = prev ? mezclarPose(prev, objetivo, ALPHA) : clon(objetivo);
    return clon(prev);
  }

  return { aPose, dedos, posicion, suavizado, soltar, reiniciar };
})();
