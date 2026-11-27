// Reproduce secuencias de poses (data/animationMappings.json) en el avatar: reproducir, pausar, repetir y detener.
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
  function crearReproductor(avatar) {
    const N = LSEC.avatar2D.NEUTRAL, F = LSEC.avatar2D.fusion;
    let id = null, cuadros = [], t0 = 0, trans = 0, raf = 0, estado = "detenido";
    function paso(ahora) {
      const t = (ahora - t0) / 1000, ult = cuadros[cuadros.length - 1];
      let i = 0; while (i < cuadros.length - 2 && t >= cuadros[i + 1].t) i++;
      const a = cuadros[i], b = cuadros[Math.min(i + 1, cuadros.length - 1)];
      const u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1;
      avatar.poner(mezclar(a.pose, b.pose, u * u * (3 - 2 * u)));
      if (t >= ult.t) { estado = "detenido"; return; }
      raf = requestAnimationFrame(paso);
    }
    return {
      reproducir(nuevo) {
        const an = obtener(nuevo);
        if (!an || !an.cuadros.length) return false;
        cancelAnimationFrame(raf); id = nuevo;
        cuadros = an.cuadros.map((c) => ({ t: c.t, pose: F(N, c.pose) }));
        t0 = performance.now(); estado = "reproduciendo"; raf = requestAnimationFrame(paso); return true;
      },
      pausar() { if (estado !== "reproduciendo") return; cancelAnimationFrame(raf); trans = performance.now() - t0; estado = "pausado"; },
      reanudar() { if (estado !== "pausado") return; t0 = performance.now() - trans; estado = "reproduciendo"; raf = requestAnimationFrame(paso); },
      repetir() { if (id) this.reproducir(id); },
      detener() { cancelAnimationFrame(raf); estado = "detenido"; avatar.neutral(); },
      estado: () => estado,
    };
  }
  return { cargar, obtener, crearReproductor };
})();
