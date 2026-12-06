// Reproduce secuencias de poses (data/animationMappings.json) en el avatar: reproducir, pausar, repetir y detener.
// reproducirSecuencia encadena varias señas: conserva la velocidad de cada grabación y solo
// salta la bajada de la mano cuando la seña siguiente usa la misma mano en la misma posición.
window.LSEC = window.LSEC || {};
LSEC.animaciones = (function () {
  let datos = null;
  async function cargar() { // los datos llegan por data/animationMappings.js, sin necesidad de servidor
    if (datos) return datos;
    datos = LSEC.datos && LSEC.datos.animaciones;
    if (!datos) throw new Error("Falta data/animationMappings.js");
    return datos;
  }
  const obtener = (id) => (datos && datos.animaciones.find((a) => a.id === id)) || (LSEC.aprendidas && LSEC.aprendidas.obtener(id)) || null;
  const ANGULOS = { hombro: 1, codo: 1, muneca: 1, cabeza: 1 };
  const envolver = (a) => { while (a > 180) a -= 360; while (a < -180) a += 360; return a; };
  function mezclar(a, b, t, clave) { // interpola entre dos poses completas; los ángulos giran por el camino corto
    if (Array.isArray(a)) return a.map((v, i) => mezclar(v, Array.isArray(b) ? b[i] : v, t, clave));
    if (typeof a === "object") {
      const o = {}; for (const k in a) o[k] = mezclar(a[k], b ? b[k] : a[k], t, k); return o;
    }
    if (!Number.isFinite(a) || !Number.isFinite(b)) return a;
    if (ANGULOS[clave]) return envolver(a + ((((b - a + 540) % 360) - 180) * t));
    return a + (b - a) * t;
  }
  // Las grabaciones viejas pueden tener un salto de un fotograma al siguiente por ruido de la cámara.
  // Se limita el avance por fotograma; el movimiento normal va mucho más despacio y no se toca.
  const LIMITE = { hombro: 30, codo: 30, muneca: 24, cabeza: 18 };
  function recortar(a, b, clave) {
    if (Array.isArray(b)) return b.map((v, i) => recortar(Array.isArray(a) ? a[i] : v, v, clave));
    if (b && typeof b === "object") { const o = {}; for (const k in b) o[k] = recortar(a ? a[k] : b[k], b[k], k); return o; }
    const max = LIMITE[clave];
    if (!max || !Number.isFinite(a) || !Number.isFinite(b)) return b;
    const d = Math.abs(((b - a + 540) % 360) - 180);
    return d > max ? envolver(a + ((((b - a + 540) % 360) - 180) * (max / d))) : b;
  }
  // Ajustes de la línea de tiempo al reproducir. No tocan los datos guardados: compactar() devuelve
  // una copia de los cuadros con otros tiempos y se puede volver a ejecutar con otros valores.
  const AJUSTES = {
    umbralQuieto: 3,       // grados (o cambio de dedo) por debajo de los cuales el tramo se considera quieto
    esperaMax: 0.25,       // duración total máxima de un grupo de tramos quietos seguidos
    recorteExtremos: 0.15, // duración máxima de la espera al principio o al final
    minFija: 0.5,          // una animación de una sola pose no baja de aquí
  };
  function diferencia(a, b) {
    const N = LSEC.avatar2D.NEUTRAL, F = LSEC.avatar2D.fusion, A = F(N, a), B = F(N, b);
    let d = Math.abs(A.cabeza - B.cabeza), boca = Math.abs(A.boca - B.boca) * 100;
    d = Math.max(d, boca);
    ["der", "izq"].forEach((lado) => {
      ["hombro", "codo", "muneca"].forEach((k) => { d = Math.max(d, Math.abs(envolver(A[lado][k] - B[lado][k]))); });
      A[lado].dedos.forEach((v, i) => { d = Math.max(d, Math.abs(v - B[lado].dedos[i])); });
    });
    return d;
  }
  // Acorta solo los tramos en que la pose casi no cambia. Los tramos con movimiento conservan
  // su duración exacta. Los tramos quietos consecutivos se tratan como un único grupo: se limita
  // la suma de todos ellos, no cada uno por separado, y se reparte el tiempo proporcionalmente.
  function compactar(cuadros) {
    const original = Array.isArray(cuadros) ? cuadros : [];
    const copia = () => original.map((c) => ({ t: c.t, pose: c.pose }));
    if (original.length < 2) return copia();
    const quieto = [];
    for (let i = 0; i < original.length - 1; i++) quieto.push(diferencia(original[i].pose, original[i + 1].pose) <= AJUSTES.umbralQuieto);
    if (!quieto.some(Boolean)) return copia(); // movimiento continuo: se deja igual
    if (quieto.every(Boolean)) { // pose fija: se vea lo suficiente
      return [{ t: original[0].t, pose: original[0].pose },
        { t: +(original[0].t + AJUSTES.minFija).toFixed(3), pose: original[original.length - 1].pose }];
    }
    const factores = new Array(quieto.length).fill(1);
    let i = 0;
    while (i < quieto.length) {
      if (!quieto[i]) { i++; continue; }
      let j = i; while (j + 1 < quieto.length && quieto[j + 1]) j++;
      const total = original[j + 1].t - original[i].t;
      const tope = (i === 0 || j === quieto.length - 1) ? AJUSTES.recorteExtremos : AJUSTES.esperaMax;
      const f = total > tope && total > 0 ? tope / total : 1;
      for (let k = i; k <= j; k++) factores[k] = f;
      i = j + 1;
    }
    const salida = [{ t: original[0].t, pose: original[0].pose }];
    let t = original[0].t;
    for (let k = 0; k < quieto.length; k++) {
      t += (original[k + 1].t - original[k].t) * factores[k];
      salida.push({ t: +t.toFixed(3), pose: original[k + 1].pose });
    }
    return salida;
  }
  function crearReproductor(avatar) {
    const N = LSEC.avatar2D.NEUTRAL, F = LSEC.avatar2D.fusion;
    let id = null, cuadros = [], t0 = 0, trans = 0, raf = 0, estado = "detenido", ultima = null;
    function paso(ahora) {
      const t = (ahora - t0) / 1000, ult = cuadros[cuadros.length - 1];
      let i = 0; while (i < cuadros.length - 2 && t >= cuadros[i + 1].t) i++;
      const a = cuadros[i], b = cuadros[Math.min(i + 1, cuadros.length - 1)];
      const u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1;
      ultima = recortar(ultima, mezclar(a.pose, b.pose, u * u * (3 - 2 * u)));
      avatar.poner(ultima);
      if (t >= ult.t) { estado = "detenido"; return; }
      raf = requestAnimationFrame(paso);
    }
    function iniciar(lista, identificador) {
      if (!lista || !lista.length) return false;
      cancelAnimationFrame(raf);
      id = identificador; trans = 0; ultima = null;
      cuadros = lista.map((c) => ({ t: c.t, pose: F(N, c.pose) }));
      t0 = performance.now(); estado = "reproduciendo"; raf = requestAnimationFrame(paso);
      return true;
    }
    function reproducir(nuevo) {
      const an = obtener(nuevo);
      return an && an.cuadros.length ? iniciar(compactar(an.cuadros), nuevo) : false;
    }
    function reproducirSecuencia(ids) {
      const lista = Array.isArray(ids) ? ids : [], unidos = [];
      const anims = lista.map((id) => {
        const an = obtener(id);
        return an && an.cuadros && an.cuadros.length ? { cuadros: compactar(an.cuadros) } : null;
      }).filter(Boolean);
      if (!anims.length) return false;
      const neutro = JSON.stringify(F(N, {}));
      const esNeutro = (pose) => JSON.stringify(F(N, pose)) === neutro;
      const primeroActivo = (cs) => cs.findIndex((c) => !esNeutro(c.pose));
      const ultimoActivo = (cs) => { for (let i = cs.length - 1; i >= 0; i--) if (!esNeutro(cs[i].pose)) return i; return -1; };
      const giroMano = (M, base) => ["hombro", "codo", "muneca"].reduce((s, k) => s + Math.abs(envolver(M[k] - base[k])), 0);
      const distanciaMano = (a, b, lado) => {
        const A = F(N, a)[lado], B = F(N, b)[lado], base = N[lado];
        const usaA = giroMano(A, base) > 25, usaB = giroMano(B, base) > 25;
        if (usaA !== usaB) return Infinity; // una mano se usa y la otra no: es otra seña
        if (!usaA) return 0;
        return ["hombro", "codo", "muneca"].reduce((s, k) => s + Math.abs(envolver(A[k] - B[k])), 0);
      };
      // Se compara la pose principal de cada seña: los cuadros casi neutros del principio y del final
      // no representan la seña y pueden parecerse aunque las señas sean distintas.
      const pico = (cs) => {
        let mejor = -1, mayor = -1;
        cs.forEach((c, i) => {
          const q = F(N, c.pose), v = giroMano(q.der, N.der) + giroMano(q.izq, N.izq);
          if (v > mayor) { mayor = v; mejor = i; }
        });
        return mejor;
      };
      // Misma mano en la misma posición: la mano sigue arriba. Si la seña cambia, baja como antes.
      const mismaPosicion = (an1, an2) => {
        const p = pico(an1.cuadros), q = pico(an2.cuadros);
        if (p < 0 || q < 0) return false;
        const a = an1.cuadros[p].pose, b = an2.cuadros[q].pose;
        return ["der", "izq"].every((lado) => distanciaMano(a, b, lado) < 60);
      };
      const seguirArriba = anims.slice(0, -1).map((an, i) => mismaPosicion(an, anims[i + 1]));
      let t = 0;
      anims.forEach((an, k) => {
        const cs = an.cuadros;
        const ini = k > 0 && seguirArriba[k - 1] ? Math.max(0, primeroActivo(cs)) : 0;
        const fin = k < anims.length - 1 && seguirArriba[k] ? Math.max(0, ultimoActivo(cs)) : cs.length - 1;
        if (fin < ini) return;
        const base = cs[ini].t;
        cs.slice(ini, fin + 1).forEach((c) => unidos.push({ t: +(t + c.t - base).toFixed(3), pose: c.pose }));
        t = +(t + cs[fin].t - base).toFixed(3);
        if (k < anims.length - 1) {
          if (seguirArriba[k]) t = +(t + 0.1).toFixed(3); // puente corto sin bajar la mano
          else { unidos.push({ t: +(t + 0.12).toFixed(3), pose: {} }); t = +(t + 0.42).toFixed(3); } // bajada original
        }
      });
      return iniciar(unidos, lista.slice());
    }
    return {
      reproducir,
      reproducirSecuencia,
      pausar() { if (estado !== "reproduciendo") return; cancelAnimationFrame(raf); trans = performance.now() - t0; estado = "pausado"; },
      reanudar() { if (estado !== "pausado") return; t0 = performance.now() - trans; estado = "reproduciendo"; raf = requestAnimationFrame(paso); },
      repetir() { return Array.isArray(id) ? reproducirSecuencia(id) : (id ? reproducir(id) : false); },
      detener() { cancelAnimationFrame(raf); estado = "detenido"; ultima = null; avatar.neutral(); },
      estado: () => estado,
    };
  }
  return { cargar, obtener, crearReproductor, compactar, ajustes: AJUSTES };
})();
