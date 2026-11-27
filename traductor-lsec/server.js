// Servidor local mínimo: sirve la app y escribe las grabaciones directamente en data/.
// Así el navegador no necesita mostrar ningún diálogo para elegir dónde guardar.
const http = require("http");
const fs = require("fs");
const fsp = fs.promises;
const path = require("path");

const ROOT = __dirname;
const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT) || 5500;
const MAX_CUERPO = 25 * 1024 * 1024;

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function rutaSegura(urlPath) {
  const limpio = decodeURIComponent(urlPath.split("?")[0]);
  const destino = path.resolve(ROOT, "." + limpio);
  return destino === ROOT || destino.startsWith(ROOT + path.sep) ? destino : null;
}

function leerCuerpo(req) {
  return new Promise((resolver, rechazar) => {
    const partes = [];
    let tam = 0;
    req.on("data", (parte) => {
      tam += parte.length;
      if (tam > MAX_CUERPO) {
        rechazar(new Error("El archivo enviado es demasiado grande."));
        req.destroy();
        return;
      }
      partes.push(parte);
    });
    req.on("end", () => resolver(Buffer.concat(partes).toString("utf8")));
    req.on("error", rechazar);
  });
}

function textoJS(d) {
  return "// Grabaciones de señas incluidas en el programa. Generadas desde «Entrenar señas».\n" +
    "// Mantén sincronizado con recordings.json. No son señas validadas de LSEC.\n" +
    "window.LSEC = window.LSEC || {};\n" +
    "LSEC.datos = LSEC.datos || {};\n" +
    "LSEC.datos.grabaciones = " + JSON.stringify(d, null, 2) + ";\n";
}

function validar(d) {
  if (!d || d.formato !== "lsec-grabaciones") throw new Error("Formato de grabaciones no reconocido.");
  if (!Array.isArray(d.ejemplos) || !Array.isArray(d.vocabulario)) throw new Error("Faltan ejemplos o vocabulario.");
  if (!d.aprendidas || typeof d.aprendidas !== "object" || Array.isArray(d.aprendidas)) throw new Error("Faltan las señas aprendidas.");
  return d;
}

function json(res, estado, cuerpo) {
  res.writeHead(estado, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(cuerpo));
}

async function guardar(req, res) {
  try {
    const d = validar(JSON.parse(await leerCuerpo(req)));
    const data = path.join(ROOT, "data");
    await fsp.mkdir(data, { recursive: true });
    await Promise.all([
      fsp.writeFile(path.join(data, "recordings.json"), JSON.stringify(d, null, 2), "utf8"),
      fsp.writeFile(path.join(data, "recordings.js"), textoJS(d), "utf8"),
    ]);
    json(res, 200, { ok: true, msg: "Guardado directo en data/recordings.js y data/recordings.json." });
    console.log("Grabaciones guardadas en data/");
  } catch (e) {
    json(res, 400, { ok: false, msg: e && e.message ? e.message : String(e) });
  }
}

function servir(req, res) {
  const url = new URL(req.url, "http://" + (req.headers.host || "localhost"));
  if (url.pathname === "/api/recordings") {
    if (req.method === "POST") return guardar(req, res);
    if (req.method === "HEAD") { res.writeHead(200, { "Cache-Control": "no-store" }); return res.end(); }
    res.writeHead(405, { Allow: "POST, HEAD" });
    return res.end();
  }
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }

  let archivo = rutaSegura(url.pathname);
  if (!archivo) { res.writeHead(403); return res.end("Fuera de la carpeta del proyecto."); }
  if (url.pathname === "/" || url.pathname === "") archivo = path.join(ROOT, "index.html");

  fs.stat(archivo, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end("No encontrado."); }
    res.writeHead(200, {
      "Content-Type": TIPOS[path.extname(archivo).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(archivo).pipe(res);
  });
}

http.createServer(servir).listen(PORT, HOST, () => {
  console.log("Traductor LSEC listo en http://localhost:" + PORT);
  console.log("Las grabaciones se escriben solas en data/ sin pedir ninguna carpeta.");
});
