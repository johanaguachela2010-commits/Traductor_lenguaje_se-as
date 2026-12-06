// Módulo de cámara: lista dispositivos, abre y cierra cámaras. No depende de ninguna página.
window.LSEC = window.LSEC || {};
LSEC.camera = (function () {
  function mensajeError(e) {
    const m = {
      NotAllowedError: "Permiso denegado. Permite la cámara desde el candado de la barra de direcciones y vuelve a intentar.",
      NotFoundError: "No se encontró ninguna cámara.",
      NotReadableError: "Otra aplicación está usando esa cámara. Ciérrala e inténtalo de nuevo.",
      OverconstrainedError: "La cámara elegida ya no está disponible. Elige otra.",
    };
    return m[e.name] || "No se pudo activar la cámara (" + e.name + ").";
  }
  async function listar() {
    if (!LSEC.soporte.camara) return [];
    const d = await navigator.mediaDevices.enumerateDevices();
    return d.filter((x) => x.kind === "videoinput");
  }
  async function abrir(video, deviceId) {
    const v = deviceId ? { deviceId: { exact: deviceId } } : true;
    const s = await navigator.mediaDevices.getUserMedia({ video: v, audio: false });
    video.srcObject = s; await video.play();
    return s;
  }
  function cerrar(video) {
    const s = video.srcObject;
    if (s) s.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  }
  return { listar, abrir, cerrar, mensajeError };
})();
