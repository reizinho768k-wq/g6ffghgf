/* LOADER VPN — front-end do painel Happ Proxy */
(function () {
  // ============ config ============
  const API_BASE_URL = "https://seu-servidor.onrender.com"; // ajuste para o backend
  const HAPP_SCHEME = "happproxy";
  const HAPP_PACKAGE = "com.happroxy.app";
  const HAPP_PLAYSTORE = "https://play.google.com/store/apps/details?id=" + HAPP_PACKAGE;
  const HAPP_APPSTORE = "https://apps.apple.com";

  // ============ estado ============
  const state = {
    connected: false,
    ping: 0,
    uptimeStart: null,
    config: {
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
      deviceLinked: null,
      updatedAt: null,
    },
    features: { aimbot: true, esp: true, risk: false, config: false },
  };

  // ============ elementos ============
  const els = {
    statusDot: document.getElementById("statusDot"),
    statusText: document.getElementById("statusText"),
    subline: document.getElementById("subline"),
    btnConnect: document.getElementById("btnConnect"),
    pingVal: document.getElementById("pingVal"),
    timeVal: document.getElementById("timeVal"),
    gameVal: document.getElementById("gameVal"),
    swAimbot: document.getElementById("swAimbot"),
    swEsp: document.getElementById("swEsp"),
    swRisk: document.getElementById("swRisk"),
    swConfig: document.getElementById("swConfig"),
    btnInstall: document.getElementById("btnInstall"),
    installHint: document.getElementById("installHint"),
    installFallback: document.getElementById("installFallback"),
    btnDownloadHpc: document.getElementById("btnDownloadHpc"),
    btnSaveSettings: document.getElementById("btnSaveSettings"),
    settingsHint: document.getElementById("settingsHint"),
    setName: document.getElementById("setName"),
    setServer: document.getElementById("setServer"),
    setPort: document.getElementById("setPort"),
    setUuid: document.getElementById("setUuid"),
    setSni: document.getElementById("setSni"),
    setPath: document.getElementById("setPath"),
    setHost: document.getElementById("setHost"),
  };

  // status dot duplicado nas páginas internas (id com sufixo)
  const pageEls = {};
  ["A", "E", "R", "C"].forEach((s) => {
    pageEls[s] = {
      dot: document.getElementById("statusDot" + s),
      text: document.getElementById("statusText" + s),
      btn: document.getElementById("btnConnect" + s),
    };
  });

  // ============ api ============
  async function apiGet(path) {
    try {
      const r = await fetch(API_BASE_URL + path, { cache: "no-store" });
      if (!r.ok) throw new Error("http " + r.status);
      return await r.json();
    } catch (e) {
      return null;
    }
  }

  async function apiPost(path, body) {
    try {
      const r = await fetch(API_BASE_URL + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error("http " + r.status);
      return await r.json();
    } catch (e) {
      return null;
    }
  }

  // ============ render ============
  function setStatus(connected) {
    state.connected = connected;
    const cls = connected ? "connected" : "";
    [els.statusDot, ...Object.values(pageEls).map((p) => p.dot)].forEach((d) => {
      if (d) d.className = "status-dot" + (cls ? " " + cls : "");
    });
    [els.statusText, ...Object.values(pageEls).map((p) => p.text)].forEach((t) => {
      if (t) t.textContent = connected ? "Conectado" : "Aguardando";
    });
    [els.btnConnect, ...Object.values(pageEls).map((p) => p.btn)].forEach((b) => {
      if (b) {
        b.textContent = connected ? "Desconectar" : "Conectar";
        b.classList.toggle("active", connected);
      }
    });
    if (els.subline)
      els.subline.textContent = connected
        ? "Tráfego passando pelo Happ Proxy"
        : "Abra o app para conectar.";
  }

  function setPing(ms) {
    state.ping = ms;
    if (els.pingVal) els.pingVal.textContent = ms + " ms";
  }

  let uptimeTimer = null;
  function startUptime() {
    if (uptimeTimer) clearInterval(uptimeTimer);
    state.uptimeStart = Date.now();
    uptimeTimer = setInterval(() => {
      if (!state.connected) return;
      const s = Math.floor((Date.now() - state.uptimeStart) / 1000);
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      const txt = (h > 0 ? h + "h " : "") + String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
      if (els.timeVal) els.timeVal.textContent = txt;
      Object.values(pageEls).forEach((p) => {
        if (p.text && p.text.id?.endsWith("TimeVal")) p.text.textContent = txt;
      });
    }, 1000);
  }
  function stopUptime() {
    if (uptimeTimer) clearInterval(uptimeTimer);
    uptimeTimer = null;
    if (els.timeVal) els.timeVal.textContent = "00:00:00";
  }

  // ============ toggles ============
  function syncToggles() {
    if (els.swAimbot) els.swAimbot.checked = state.features.aimbot;
    if (els.swEsp) els.swEsp.checked = state.features.esp;
    if (els.swRisk) els.swRisk.checked = state.features.risk;
    if (els.swConfig) els.swConfig.checked = state.features.config;
    const map = {
      swAimbot: "aimbot",
      swEsp: "esp",
      swRisk: "risk",
      swConfig: "config",
    };
    Object.entries(map).forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("change", () => {
        state.features[key] = el.checked;
        persistFeatures();
        syncSub(key, el.checked);
      });
    });
    // páginas internas (sujeito a existirem)
    ["AimbotA", "EspA", "RiskR", "ConfigC"].forEach((id) => {
      const el = document.getElementById("sw" + id);
      if (!el) return;
      const key = id.replace(/^sw/, "").replace(/[AERC]$/, "").toLowerCase();
      el.checked = state.features[key] === undefined ? false : state.features[key];
      el.addEventListener("change", () => {
        state.features[key] = el.checked;
        persistFeatures();
      });
    });
  }

  function persistFeatures() {
    try {
      localStorage.setItem("hpp_features", JSON.stringify(state.features));
    } catch (e) {}
    apiPost("/api/config", { features: state.features });
  }

  function loadFeatures() {
    try {
      const raw = localStorage.getItem("hpp_features");
      if (raw) state.features = { ...state.features, ...JSON.parse(raw) };
    } catch (e) {}
  }

  function syncSub(key, checked) {
    const map = {
      aimbot: { on: "Ativo", off: "Inativo" },
      esp: { on: "Ativo", off: "Inativo" },
      risk: { on: "Nenhuma ativa", off: "Nenhuma ativa" },
      config: { on: "Ativo", off: "Inativo" },
    };
    const el = document.getElementById("sub" + key.charAt(0).toUpperCase() + key.slice(1));
    if (el) el.textContent = checked ? map[key].on : map[key].off;
  }

  // ============ config ============
  function loadSettingsIntoInputs() {
    const c = state.config;
    if (els.setName) els.setName.value = c.name;
    if (els.setServer) els.setServer.value = c.server;
    if (els.setPort) els.setPort.value = c.port;
    if (els.setUuid) els.setUuid.value = c.uuid;
    if (els.setSni) els.setSni.value = c.sni;
    if (els.setPath) els.setPath.value = c.wsPath;
    if (els.setHost) els.setHost.value = c.host;
    if (els.gameVal) els.gameVal.textContent = c.name;
  }

  async function saveSettings() {
    const c = {
      name: els.setName.value || state.config.name,
      server: els.setServer.value || state.config.server,
      port: parseInt(els.setPort.value, 10) || state.config.port,
      uuid: els.setUuid.value || "",
      sni: els.setSni.value || state.config.sni,
      wsPath: els.setPath.value || state.config.wsPath,
      host: els.setHost.value || state.config.host,
    };
    state.config = { ...state.config, ...c, updatedAt: new Date().toISOString() };
    const saved = await apiPost("/api/config", state.config);
    if (saved) state.config = saved;
    loadSettingsIntoInputs();
    if (els.settingsHint) {
      els.settingsHint.textContent = "Configurações salvas no servidor.";
      els.settingsHint.style.color = "#2ee66b";
      setTimeout(() => { els.settingsHint.textContent = ""; }, 2500);
    }
  }

  // ============ install config -> Happ Proxy ============
  function buildHappConfig() {
    const c = state.config;
    return {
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
      site: window.location.origin,
      updatedAt: c.updatedAt,
    };
  }

  async function downloadHpcFile() {
    const cfg = buildHappConfig();
    try {
      const r = await fetch(API_BASE_URL + "/api/config/download");
      if (r.ok) {
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "config.hpc";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return true;
      }
    } catch (e) {}
    // fallback: data uri
    const data = "data:application/json;base64," + btoa(JSON.stringify(cfg, null, 2));
    const a = document.createElement("a");
    a.href = data;
    a.download = "config.hpc";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  }

  function openHappProxyDeepLink(configObj) {
    const params = new URLSearchParams();
    params.set("config", btoa(JSON.stringify(configObj)));
    params.set("site", window.location.origin);
    const url = HAPP_SCHEME + "://install-config?" + params.toString();
    const intent =
      "intent://install-config?" + params.toString() +
      "#Intent;scheme=" + HAPP_SCHEME + ";package=" + HAPP_PACKAGE + ";end";
    // tenta o intent primeiro (android), depois esquema direto
    window.location.href = intent;
    setTimeout(() => {
      window.location.href = url;
    }, 400);
  }

  els.btnInstall.addEventListener("click", async () => {
    const cfg = buildHappConfig();
    els.btnInstall.textContent = "Abrindo HappProxy...";
    els.btnInstall.disabled = true;
    openHappProxyDeepLink(cfg);
    // se não abrir, mostra fallback de download após 2s
    setTimeout(() => {
      els.btnInstall.disabled = false;
      els.btnInstall.textContent = "Install Config";
      if (els.installFallback) els.installFallback.style.display = "block";
      if (els.installHint) els.installHint.textContent =
        "Baixe config.hpc e abra com o HappProxy, ou instale o app.";
    }, 2000);
  });

  els.btnDownloadHpc.addEventListener("click", async () => {
    await downloadHpcFile();
    if (els.settingsHint) {
      els.settingsHint.textContent = "config.hpc baixado — abra com o HappProxy.";
      els.settingsHint.style.color = "#2ee66b";
      setTimeout(() => { els.settingsHint.textContent = ""; }, 2500);
    }
  });

  // ============ connect ============
  els.btnConnect.addEventListener("click", async () => {
    if (state.connected) {
      await apiPost("/api/disconnect");
      setStatus(false);
      stopUptime();
      setPing(0);
      return;
    }
    const ok = await apiPost("/api/connect", state.config);
    if (ok !== null) {
      setStatus(true);
      startUptime();
      // simula ping leve do servidor
      setPing(state.config.ping || "--");
      const pingTimer = setInterval(() => {
        if (!state.connected) { clearInterval(pingTimer); return; }
        setPing(Math.floor(55 + Math.random() * 8));
      }, 3000);
    } else {
      if (els.settingsHint) {
        els.settingsHint.textContent = "Não foi possível conectar ao servidor de config.";
        els.settingsHint.style.color = "#ff4d4d";
        setTimeout(() => { els.settingsHint.textContent = ""; }, 3000);
      }
    }
  });

  // ============ navegação ============
  function showPage(pageId) {
    document.querySelectorAll(".page").forEach((p) => (p.style.display = "none"));
    const target = document.getElementById("page-" + pageId);
    if (target) target.style.display = "block";
    document.querySelectorAll(".nav-item").forEach((n) => {
      n.classList.toggle("active", n.dataset.page === pageId);
    });
  }
  document.querySelectorAll(".nav-item").forEach((n) => {
    n.addEventListener("click", (e) => {
      e.preventDefault();
      showPage(n.dataset.page);
    });
  });
  document.querySelectorAll(".nav-back").forEach((b) => {
    b.addEventListener("click", (e) => {
      e.preventDefault();
      showPage(b.dataset.page);
    });
  });

  // ============ init ============
  async function init() {
    loadFeatures();
    syncToggles();

    const remote = await apiGet("/api/config");
    if (remote) {
      state.config = remote;
      if (remote.features) state.features = remote.features;
      syncToggles();
    }
    loadSettingsIntoInputs();

    if (els.btnSaveSettings) {
      els.btnSaveSettings.addEventListener("click", saveSettings);
    }

    // status inicial
    const st = await apiGet("/api/status");
    if (st && st.connected) {
      setStatus(true);
      startUptime();
      setPing(state.config.ping || 61);
    }

    // PWA
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }

  init();
})();
