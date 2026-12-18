const fs = require("fs"),
  os = require("os"),
  crypto = require("crypto"),
  forge = require("node-forge"),
  QR = require("qrcode"),
  { WebSocketServer } = require("ws");
process.chdir(__dirname);
const ip =
  process.env.LAN_IP ||
  Object.values(os.networkInterfaces())
    .flat()
    .filter(
      (n) =>
        n.family === "IPv4" &&
        !n.internal &&
        /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address),
    )
    .sort(
      (a, b) =>
        Number(b.address.startsWith("192.168.")) -
        Number(a.address.startsWith("192.168.")),
    )[0]?.address ||
  "127.0.0.1";
const token = crypto.randomBytes(18).toString("hex"),
  desktop = "http://127.0.0.1:5173",
  mobile = "https://" + ip + ":8443";
function certificate() {
  const p = forge.pki,
    keys = p.rsa.generateKeyPair(2048),
    c = p.createCertificate();
  c.publicKey = keys.publicKey;
  c.serialNumber = "01" + crypto.randomBytes(12).toString("hex");
  c.validity.notBefore = new Date(Date.now() - 86400000);
  c.validity.notAfter = new Date(Date.now() + 30 * 86400000);
  c.setSubject([{ name: "commonName", value: ip }]);
  c.setIssuer(c.subject.attributes);
  c.setExtensions([{ name: "subjectAltName", altNames: [{ type: 7, ip }] }]);
  c.sign(keys.privateKey, forge.md.sha256.create());
  return {
    key: p.privateKeyToPem(keys.privateKey),
    cert: p.certificateToPem(c),
  };
}
const routes = {
  "/": "index.html",
  "/flight.js": "flight.js",
  "/three.module.js": "node_modules/three/build/three.module.js",
  "/three.core.js": "node_modules/three/build/three.core.js",
  "/style.css": "style.css",
};
function serve(phone) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.headers.host !== new URL(phone ? mobile : desktop).host) {
      res.writeHead(403);
      return res.end();
    }
    if (!phone && req.url === "/pair") {
      const url = mobile + "/#" + token;
      return res.end(
        JSON.stringify({
          url,
          qr: await QR.toDataURL(url, {
            margin: 3,
            width: 400,
            color: { dark: "#091f31" },
          }),
        }),
      );
    }
    const file = phone
      ? req.url === "/"
        ? "phone.html"
        : null
      : Object.hasOwn(routes, req.url) && routes[req.url];
    if (!file) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      file.endsWith("js")
        ? "application/javascript"
        : file.endsWith("css")
          ? "text/css"
          : "text/html; charset=utf-8",
    );
    fs.createReadStream(file).pipe(res);
  };
}
const pc = require("http").createServer(serve(false)),
  remote = require("https").createServer(certificate(), serve(true));
let controller;
const screens = new Set();
function broadcast(data) {
  for (const s of screens) if (s.readyState === 1) s.send(data);
}
for (const server of [pc, remote]) {
  const phone = server === remote;
  const wss = new WebSocketServer({
    server,
    maxPayload: 512,
    verifyClient: ({ origin, req }) =>
      origin === (phone ? mobile : desktop) && req.url === "/" + token,
  });
  wss.on("connection", (s) => {
    if (!phone) {
      screens.add(s);
      s.send(controller ? "online" : "offline");
      s.on("close", () => screens.delete(s));
      return;
    }
    controller?.close(4001);
    controller = s;
    broadcast("online");
    s.on("message", (buf) => {
      if (controller !== s) return;
      try {
        const a = JSON.parse(buf);
        if (
          Array.isArray(a) &&
          (a.length === 3 || (a.length === 4 && [0, 1].includes(a[3]))) &&
          a.every((v) => Number.isFinite(v) && Math.abs(v) <= 1) &&
          a[2] >= 0
        )
          broadcast(JSON.stringify(a));
      } catch {}
    });
    s.on("close", () => {
      if (controller === s) {
        controller = null;
        broadcast("offline");
      }
    });
  });
}
remote.listen(8443, ip, () => console.log("Phone", mobile));
pc.listen(5173, "127.0.0.1", () => console.log("Open", desktop));
