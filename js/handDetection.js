// Detección con MediaPipe: manos + postura del brazo. Dibuja el video y los puntos en un mismo lienzo para que siempre coincidan.
// Detecta hasta dos manos (42 valores cada una) y usa hombro/codo/muñeca y cabeza/pecho para mapear el brazo completo.
window.LSEC = window.LSEC || {};
LSEC.manos = (function () {
  const BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  const MODELO_MANOS = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
  const MODELO_CUERPO = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
  const HUESOS = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
  const BRAZOS = [[11, 13, 15], [12, 14, 16]]; // hombro, codo y muñeca de cada brazo en el modelo de postura
  const MAX = 2, TAM = 42;
  const COLORES = ["#5FE3B8", "#7AA2FF"];
  let modulo = null, detManos = null, detCuerpo = null, avisoCuerpo = "";

  async function crearDetectores() {
    if (!modulo) modulo = import(BASE + "/vision_bundle.mjs").catch((e) => { modulo = null; throw e; });
    const { HandLandmarker, PoseLandmarker, FilesetResolver } = await modulo;
    const vision = await FilesetResolver.forVisionTasks(BASE + "/wasm");
    const manos = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODELO_MANOS }, runningMode: "VIDEO", numHands: MAX,
    });
    let cuerpo = null;
    try {
      cuerpo = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODELO_CUERPO }, runningMode: "VIDEO", numPoses: 1,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
    } catch (e) { avisoCuerpo = "No se pudo cargar la postura; el avatar usará solo las manos."; }
    return { manos, cuerpo };
  }

  // Los 21 puntos relativos a la muñeca y escalados por el tamaño de la palma (no dependen de dónde esté la mano)
  function caract(lm, W, H) {
    const p = lm.map((q) => [q.x * W, q.y * H]);
    const e = Math.hypot(p[9][0] - p[0][0], p[9][1] - p[0][1]) || 1;
    return p.flatMap((q) => [(q[0] - p[0][0]) / e, (q[1] - p[0][1]) / e]);
  }
  function dibujar(ctx, lm, W, H, color) {
    ctx.strokeStyle = ctx.fillStyle = color || COLORES[0]; ctx.lineWidth = 3;
    HUESOS.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(lm[a].x * W, lm[a].y * H); ctx.lineTo(lm[b].x * W, lm[b].y * H); ctx.stroke(); });
    lm.forEach((q) => { ctx.beginPath(); ctx.arc(q.x * W, q.y * H, 5, 0, 7); ctx.fill(); });
  }
  const espejo = (q) => ({ x: 1 - q.x, y: q.y, v: q.visibility == null ? 1 : q.visibility });
  const visible = (p, min) => !!p && p.v >= (min == null ? 0.5 : min);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const medio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });

  function referencias(pose) {
    if (!pose || !pose.length) return null;
    const P = pose.map(espejo), h1 = P[11], h2 = P[12];
    if (!visible(h1) || !visible(h2)) return null;
    const pecho = medio(h1, h2);
    const cabeza = visible(P[0]) ? P[0] : (visible(P[7]) && visible(P[8]) ? medio(P[7], P[8]) : null);
    const cadera = visible(P[23]) && visible(P[24]) ? medio(P[23], P[24]) : null;
    return { puntos: P, pecho, cabeza, cadera, escalaX: dist(h1, h2), escalaY: cabeza ? Math.abs(pecho.y - cabeza.y) : 0 };
  }
  function brazosDe(ref, manos) {
    if (!ref || !manos.length) return [];
    // Cada brazo se asigna como máximo a una mano; la mano más cercana se queda con él.
    const candidatos = manos.map((m) => {
      let mejor = null;
      for (const [i, c, mz] of BRAZOS) {
        const H = ref.puntos[i], E = ref.puntos[c], W = ref.puntos[mz];
        if (!visible(H) || !visible(E) || !visible(W)) continue;
        const d = dist(W, m);
        if (!mejor || d < mejor.d) mejor = { d, i, hombro: H, codo: E, muneca: W };
      }
      return mejor && mejor.d < 0.45 ? mejor : null;
    });
    const salida = new Array(manos.length).fill(null), usados = new Set();
    candidatos.map((c, i) => ({ c, i })).filter((x) => x.c).sort((a, b) => a.c.d - b.c.d)
      .forEach(({ c, i }) => { if (!usados.has(c.i)) { usados.add(c.i); salida[i] = { hombro: c.hombro, codo: c.codo, muneca: c.muneca }; } });
    return salida;
  }

  // Inicia la detección sobre un video en reproducción. alResultado recibe las características de hasta dos manos
  // (42 valores por mano, ceros si falta una; null si no hay ninguna) y las muñecas, brazos y referencias del cuerpo.
  // Devuelve la función para detenerla.
  async function iniciar(video, lienzo, alResultado) {
    if (!detManos) {
      const detectores = await crearDetectores();
      detManos = detectores.manos; detCuerpo = detectores.cuerpo;
    }
    const ctx = lienzo.getContext("2d"); let activo = true, ult = -1, ref = null, ultRef = -Infinity, ultRefValida = -Infinity;
    (function bucle() {
      if (!activo) return;
      if (video.readyState >= 2 && video.videoWidth > 0 && video.currentTime !== ult) {
        ult = video.currentTime; const W = video.videoWidth, H = video.videoHeight, t = performance.now();
        if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
        const lms = (detManos.detectForVideo(video, t).landmarks || [])
          .slice(0, MAX).sort((a, b) => a[0].x - b[0].x); // orden fijo: izquierda → derecha en la imagen original
        // La postura se actualiza cada ~90 ms: basta para seguir el brazo y no satura la cámara.
        if (detCuerpo && t - ultRef > 90) {
          ultRef = t;
          const nueva = referencias((detCuerpo.detectForVideo(video, t).landmarks || [])[0]);
          if (nueva) { ref = nueva; ultRefValida = t; }
          // Un fotograma sin postura no debe cambiar la escala de golpe: se conserva la última referencia un instante.
          else if (t - ultRefValida > 350) ref = null;
        }
        const manos = lms.map((lm) => ({ x: 1 - lm[0].x, y: lm[0].y })); // x espejada: igual que se ve el video
        const brazos = brazosDe(ref, manos);
        ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0, W, H);
        brazos.forEach((b, i) => {
          if (!b) return;
          ctx.strokeStyle = COLORES[i % COLORES.length]; ctx.globalAlpha = 0.5; ctx.lineWidth = 4;
          ctx.beginPath();
          // Los puntos de postura ya están reflejados en x; se devuelve el espejo para dibujarlos sobre el video.
          [[b.hombro, false], [b.codo, true], [b.muneca, true]].forEach(([q, mover]) => {
            const X = (1 - q.x) * W, Y = q.y * H;
            if (mover) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
          });
          ctx.stroke(); ctx.globalAlpha = 1;
        });
        lms.forEach((lm, i) => dibujar(ctx, lm, W, H, COLORES[i % COLORES.length]));
        ctx.restore();
        const f = manos.length
          ? lms.reduce((v, lm) => v.concat(caract(lm, W, H)), []).concat(new Array((MAX - manos.length) * TAM).fill(0))
          : null;
        alResultado(f, {
          x: manos[0] ? manos[0].x : 0.5, y: manos[0] ? manos[0].y : 0.5, manos,
          cuerpo: ref ? { pecho: ref.pecho, cabeza: ref.cabeza, cadera: ref.cadera, escalaX: ref.escalaX, escalaY: ref.escalaY } : null,
          brazos,
          aviso: avisoCuerpo,
        });
      }
      requestAnimationFrame(bucle);
    })();
    return () => {
      activo = false;
      try { detManos.close(); } catch (e) {}
      try { if (detCuerpo) detCuerpo.close(); } catch (e) {}
      detManos = null; detCuerpo = null;
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    };
  }
  return { iniciar, caract, max: MAX, tam: TAM };
})();
