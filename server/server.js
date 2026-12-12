/* LOADER VPN — back-end da configuração Happ Proxy */
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data.json");

app.use(cors());
app.use(express.json());

function load () {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch (e) {
    return { config: {}, licenses: {} };
  }
}
function save (data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}
let data = load();

// estado padrão (espelha a config nativa do APK: VLESS via libserver.so)
const DEFAULT_CONFIG = {
  id: "cfg_1",
  name: "Brasil #0",
  ping: "61ms",
  protocol: "VLESS",
  server: "loadervpn.site",
  port: 443,
  uuid: "",
  sni: "loadervpn.site",
  wsPath: "/api/pain/",
  host: "loadervpn.site",
  network: "ws",
  security: "tls",
  features: { aimbot: true, esp: true, risk: false, config: false },
  deviceLinked: null,
  updatedAt: null,
};

// ---- rotas ----

// licenças válidas (igual ao login do APK)
app.post("/api/login", (req, res) => {
  const { key, device, hwid } = req.body || {};
  const lic = data.licenses[key];
  if (!lic) return res.status(401).json({ ok: false, error: "Chave inválida." });
  // opcional: vincular dispositivo/HWID
  const token = "tok_" + key + "_" + Date.now();
  res.json({
    ok: true,
    token,
    key,
    hwid: hwid || lic.hwid || "",
    device: device || lic.device || "",
    config: data.config || DEFAULT_CONFIG,
    expiry: lic.expiry,
  });
});

app.get("/api/auth", (req, res) => {
  const token = req.headers.authorization;
  const ok = Boolean(token && token.startsWith("Bearer tok_"));
  res.json({ ok });
});

app.post("/api/logout", (_req, res) => {
  res.json({ ok: true });
});

// configuração atual
app.get("/api/config", (_req, res) => {
  res.json(data.config || DEFAULT_CONFIG);
});

// salva configuração (site escreve ao salvar / ao alternar toggles)
app.post("/api/config", (req, res) => {
  const next = req.body || {};
  data.config = {
    ...(data.config || DEFAULT_CONFIG),
    ...next,
    updatedAt: new Date().toISOString(),
  };
  save(data);
  res.json(data.config);
});

// download do arquivo de configuração para o Happ Proxy (.hpc)
app.get("/api/config/download", (_req, res) => {
  const c = data.config || DEFAULT_CONFIG;
  const happ = {
    happProxyVersion: 1,
    name: c.name,
    protocol: c.protocol,
    server: c.server,
    port: c.port,
    uuid: c.uuid,
    sni: c.sni,
    wsPath: c.wsPath,
    host: c.host,
    network: c.network,
    security: c.security,
    site: _req.get("origin") || "",
    updatedAt: c.updatedAt,
  };
  res.set("Content-Disposition", 'attachment; filename="config.hpc"');
  res.set("Content-Type", "application/json");
  res.send(JSON.stringify(happ, null, 2));
});

// status da conexão (simulada; o túnel real sobe no Happ Proxy APK)
let connected = false;
let connectStarted = null;
app.get("/api/status", (_req, res) => {
  res.json({
    connected,
    ping: (data.config || DEFAULT_CONFIG).ping,
    uptime: connectStarted ? Date.now() - connectStarted : 0,
    server: (data.config || DEFAULT_CONFIG).server,
  });
});

app.post("/api/connect", (req, res) => {
  if (req.body && req.body.server) {
    if (!data.config) data.config = {};
    data.config.server = req.body.server;
  }
  connected = true;
  connectStarted = Date.now();
  save(data);
  res.json({ ok: true, connected });
});

app.post("/api/disconnect", (_req, res) => {
  connected = false;
  connectStarted = null;
  save(data);
  res.json({ ok: true, connected: false });
});

app.listen(PORT, () => {
  console.log("LOADER VPN API escutando na porta " + PORT);
});
