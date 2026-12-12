/* LOADER VPN — backend da configuração Happ Proxy */
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data.json");

app.use(cors());
app.use(express.json());

// estado padrão (espelha a config nativa do APK: VLESS via libserver.so)
let config = {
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

let connected = false;
let connectStarted = null;

function load() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    config = { ...config, ...JSON.parse(raw) };
  } catch (e) {
    // sem arquivo ainda: usa o padrão
  }
}
function save() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(config, null, 2));
}
load();

// ---- rotas ----

// configuração atual (site lê para preencher campos e gerar .hpc)
app.get("/api/config", (_req, res) => {
  res.json(config);
});

// salva configuração (site escreve ao salvar / ao alternar toggles)
app.post("/api/config", (req, res) => {
  const next = req.body || {};
  config = {
    ...config,
    ...next,
    updatedAt: new Date().toISOString(),
  };
  save();
  res.json(config);
});

// download do arquivo de configuração para o Happ Proxy (.hpc)
app.get("/api/config/download", (_req, res) => {
  const happ = {
    happProxyVersion: 1,
    name: config.name,
    protocol: config.protocol,
    server: config.server,
    port: config.port,
    uuid: config.uuid,
    sni: config.sni,
    wsPath: config.wsPath,
    host: config.host,
    network: config.network,
    security: config.security,
    site: req.get("origin") || "",
    updatedAt: config.updatedAt,
  };
  res.set("Content-Disposition", 'attachment; filename="config.hpc"');
  res.set("Content-Type", "application/json");
  res.send(JSON.stringify(happ, null, 2));
});

// status da conexão (simulada; o túnel real sobe no Happ Proxy APK)
app.get("/api/status", (_req, res) => {
  res.json({
    connected,
    ping: config.ping,
    uptime: connectStarted ? Date.now() - connectStarted : 0,
    server: config.server,
  });
});

// conectar / desconectar
app.post("/api/connect", (req, res) => {
  if (req.body && req.body.server) config.server = req.body.server;
  connected = true;
  connectStarted = Date.now();
  save();
  res.json({ ok: true, connected });
});

app.post("/api/disconnect", (_req, res) => {
  connected = false;
  connectStarted = null;
  save();
  res.json({ ok: true, connected: false });
});

app.listen(PORT, () => {
  console.log("LOADER VPN API escutando na porta " + PORT);
});
