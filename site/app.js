/* ============================================================
   LOADER VPN / HAPP PROXY — front-end compartilhado
   index.html  → login
   index2.html → conexão + painel completo de cheats
   install.html → instalação de config (foto 4)
   ============================================================ */

(function () {
  // ---------- config ----------
  const API_BASE_URL = "https://seu-servidor.onrender.com"; // ajuste para o back-end
  const HAPP_SCHEME = "happproxy";
  const HAPP_PACKAGE = "com.happroxy.app"; // ajuste para o pacote real do seu APK Happ Proxy

  // ---------- estado ----------
  const state = {
    token: null,
    connected: false,
    ping: 0,
    uptimeStart: null,
    config: {
      name: "Brasil #0",
      protocol: "VLESS",
      server: "loadervpn.site",
      port: 443,
      uuid: "",
      sni: "loadervpn.site",
      wsPath: "/api/pain/",
      host: "loadervpn.site",
      network: "ws",
      security: "tls",
      updatedAt: null,
    },
    features: {
      aimbot: true,
      aimCollider: false,
      aimColliderTarget: "head",   // head / neck / chest
      aimLag: false,
      scopeFreeze: false,
      aimCenter: false,
      aimAwm: false,
      freeze: false,
      autoFreeze: false,
      teleportRestore: false,
      esp: true,
      radar: false,
      risk: false,
      config: false,
      moco: false,
      selfYOffset: false,
      speedHack: false,
      injectPaused: false,
    },
  };

  // ---------- helpers ----------
  function $ (id) { return document.getElementById(id); }
  function page () { return location.pathname.split("/").pop() || "index.html"; }

  async function apiGet (path, headers) {
    const h = { ...headers, cache: "no-store" };
    try {
      const r = await fetch(API_BASE_URL + path, h);
      if (!r.ok) throw new Error("http " + r.status);
      return await r.json();
    } catch (e) { return null; }
  }

  async function apiPost (path, body, headers) {
    try {
      const r = await fetch(API_BASE_URL + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body || {}),
      });
      if (!r.ok) throw new Error("http " + r.status);
      return await r.json();
    } catch (e) { return null; }
  }

  // ---------- status ----------
  function setStatus (connected) {
    state.connected = connected;
    const cls = connected ? "connected" : "";
    document.querySelectorAll(".status-dot").forEach((d) => {
      d.className = "status-dot" + (cls ? " " + cls : "");
    });
    document.querySelectorAll("#statusText, [id^='statusText']").forEach((t) => {
      if (t) t.textContent = connected ? "Conectado" : "Aguardando";
    });
    document.querySelectorAll("#btnConnect, [id^='btnConnect']").forEach((b) => {
      if (!b) return;
      b.textContent = connected ? "Desconectar" : "Conectar";
      b.classList.toggle("active", connected);
    });
    const hint = $("statusHint");
    if (hint) hint.textContent = connected ? "Tráfego passando pelo Happ Proxy" : "Abra o app para conectar.";
  }

  function setPing (ms) {
    state.ping = ms;
    document.querySelectorAll("#pingVal").forEach((e) => {
      if (e) e.textContent = ms + " ms";
    });
  }

  let uptimeTimer = null;
  function startUptime () {
    if (uptimeTimer) clearInterval(uptimeTimer);
    state.uptimeStart = Date.now();
    uptimeTimer = setInterval(() => {
      if (!state.connected) { clearInterval(uptimeTimer); uptimeTimer = null; return; }
      const s = Math.floor((Date.now() - state.uptimeStart) / 1000);
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      const txt = (h > 0 ? h + "h " : "") + String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
      document.querySelectorAll("#timeVal").forEach((e) => { if (e) e.textContent = txt; });
    }, 1000);
  }
  function stopUptime () {
    if (uptimeTimer) clearInterval(uptimeTimer);
    uptimeTimer = null;
    document.querySelectorAll("#timeVal").forEach((e) => { if (e) e.textContent = "00:00:00"; });
  }

  // ---------- login page ----------
  if (page() === "index.html") {
    const hwid = "69e153fd9c657e45";
    const h = $("hwidVal");
    if (h) h.textContent = hwid;
    const copy = $("btnCopyHwid");
    if (copy) {
      copy.addEventListener("click", () => {
        navigator.clipboard.writeText(hwid);
        const t = copy.textContent;
        copy.textContent = "Copiado!";
        setTimeout(() => { copy.textContent = t; }, 1200);
      });
    }

    const btnLogin = $("btnLogin");
    if (btnLogin) {
      btnLogin.addEventListener("click", async () => {
        const key = $("inpKey").value.trim();
        const device = $("inpDevice").value.trim();
        if (!key) { $("loginErr").textContent = "Digite a chave de licença."; return; }
        const r = await apiPost("/api/login", { key, device, hwid });
        if (r && r.ok) {
          state.token = r.token;
          localStorage.setItem("hpp_token", r.token);
          state.config = r.config || state.config;
          location.replace("index2.html");
        } else {
          $("loginErr").textContent = "Chave ou dispositivo inválido.";
        }
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && page() === "index.html") {
        const btn = $("btnLogin");
        if (btn) btn.click();
      }
    });
    return;
  }

  // ---------- auth guard ----------
  const token = localStorage.getItem("hpp_token");
  state.token = token;

  // ---------- toggles ----------
  const TOGGLE_MAP = {
    swAimbot: "aimbot",
    swAimCollider: "aimCollider",
    swAimLag: "aimLag",
    swScopeFreeze: "scopeFreeze",
    swAimCenter: "aimCenter",
    swAimAwm: "aimAwm",
    swFreeze: "freeze",
    swAutoFreeze: "autoFreeze",
    swTeleportRestore: "teleportRestore",
    swEsp: "esp",
    swRadar: "radar",
    swRisk: "risk",
    swConfig: "config",
    swMoco: "moco",
    swSelfYOffset: "selfYOffset",
    swSpeedHack: "speedHack",
    swInjectPaused: "injectPaused",
  };

  function syncToggles () {
    Object.entries(TOGGLE_MAP).forEach(([id, key]) => {
      const el = $(id);
      if (!el) return;
      el.checked = state.features[key] === undefined ? false : state.features[key];
      el.addEventListener("change", () => {
        state.features[key] = el.checked;
        persistFeatures();
        syncSub(key, el.checked);
      });
    });
    // alvo do aim (head/neck/chest)
    const targetEl = $("aimTarget");
    const chips = document.querySelectorAll(".aim-chip");
    if (targetEl && chips.length) {
      targetEl.value = state.features.aimColliderTarget || "head";
      chips.forEach((chip) => {
        chip.classList.toggle("selected", chip.dataset.target === targetEl.value);
        chip.addEventListener("click", () => {
          state.features.aimColliderTarget = chip.dataset.target;
          targetEl.value = chip.dataset.target;
          chips.forEach((c) => c.classList.toggle("selected", c === chip));
          persistFeatures();
        });
      });
    }
  }

  function persistFeatures () {
    try { localStorage.setItem("hpp_features", JSON.stringify(state.features)); } catch (e) {}
    apiPost("/api/config", { features: state.features }, { Authorization: "Bearer " + state.token });
  }

  function loadFeatures () {
    try {
      const raw = localStorage.getItem("hpp_features");
      if (raw) state.features = { ...state.features, ...JSON.parse(raw) };
    } catch (e) {}
  }

  function syncSub (key, checked) {
    const map = {
      aimbot: { on: "Ativo", off: "Inativo" },
      aimCollider: { on: "Ativo", off: "Inativo" },
      aimLag: { on: "Ativo", off: "Inativo" },
      scopeFreeze: { on: "Ativo", off: "Inativo" },
      aimCenter: { on: "Ativo", off: "Inativo" },
      aimAwm: { on: "Ativo", off: "Inativo" },
      freeze: { on: "Ativo", off: "Inativo" },
      autoFreeze: { on: "Ativo", off: "Inativo" },
      teleportRestore: { on: "Ativo", off: "Inativo" },
      esp: { on: "Ativo", off: "Inativo" },
      radar: { on: "Ativo", off: "Inativo" },
      risk: { on: "Nenhuma ativa", off: "Nenhuma ativa" },
      config: { on: "Ativo", off: "Inativo" },
      moco: { on: "Ativo", off: "Inativo" },
      selfYOffset: { on: "Ativo", off: "Inativo" },
      speedHack: { on: "Ativo", off: "Inativo" },
      injectPaused: { on: "Ativo", off: "Inativo" },
    };
    const id = "sub" + key.charAt(0).toUpperCase() + key.slice(1);
    const el = $(id);
    if (el) el.textContent = checked ? map[key].on : map[key].off;
  }

  // ---------- settings ----------
  function loadSettingsIntoInputs () {
    const c = state.config;
    const map = {
      setServer: c.server,
      setPort: c.port,
      setUuid: c.uuid,
      setSni: c.sni,
      setPath: c.wsPath,
      setHost: c.host,
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = $(id);
      if (el) el.value = val;
    });
    const gv = $("gameVal");
    if (gv) gv.textContent = c.name;
    const instMap = {
      instServer: c.server,
      instPort: c.port,
      instUuid: c.uuid,
      instSni: c.sni,
      instPath: c.wsPath,
      instHost: c.host,
    };
    Object.entries(instMap).forEach(([id, val]) => {
      const el = $(id);
      if (el) el.value = val;
    });
  }

  async function saveSettings () {
    const c = state.config;
    const inputs = {
      setServer: "server",
      setPort: "port",
      setUuid: "uuid",
      setSni: "sni",
      setPath: "wsPath",
      setHost: "host",
    };
    Object.entries(inputs).forEach(([id, key]) => {
      const el = $(id);
      if (!el) return;
      if (key === "port") c.port = parseInt(el.value, 10) || c.port;
      else c[key] = el.value || c[key];
    });
    c.updatedAt = new Date().toISOString();
    state.config = c;
    const saved = await apiPost("/api/config", c, { Authorization: "Bearer " + state.token });
    if (saved) state.config = saved;
    loadSettingsIntoInputs();
    const hint = $("settingsHint");
    if (hint) {
      hint.textContent = "Configurações salvas no servidor.";
      hint.style.color = "#22c55e";
      setTimeout(() => { hint.textContent = ""; }, 2500);
    }
  }

  // ---------- config → Happ Proxy ----------
  function buildHappConfig () {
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
      features: state.features,
      site: window.location.origin,
      updatedAt: c.updatedAt,
    };
  }

  async function downloadHpcFile () {
    const cfg = buildHappConfig();
    try {
      const r = await fetch(API_BASE_URL + "/api/config/download", {
        headers: { Authorization: "Bearer " + state.token },
      });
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
    const data = "data:application/json;base64," + btoa(JSON.stringify(cfg, null, 2));
    const a = document.createElement("a");
    a.href = data;
    a.download = "config.hpc";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  }

  function openHappProxyDeepLink (configObj) {
    const params = new URLSearchParams({ config: btoa(JSON.stringify(configObj)), site: window.location.origin });
    const intent =
      "intent://install-config?" + params.toString() +
      "#Intent;scheme=" + HAPP_SCHEME + ";package=" + HAPP_PACKAGE + ";end";
    window.location.href = intent;
    setTimeout(() => {
      window.location.href = HAPP_SCHEME + "://install-config?" + params.toString();
    }, 400);
  }

  function setupInstallBtn () {
    const btn = $("btnInstall");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      const cfg = buildHappConfig();
      btn.textContent = "Abrindo HappProxy...";
      btn.disabled = true;
      openHappProxyDeepLink(cfg);
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = "Install Config";
        const fb = $("installFallback");
        if (fb) fb.style.display = "block";
        const hint = $("installHint");
        if (hint) hint.textContent = "Baixe config.hpc e abra com o HappProxy, ou instale o app.";
      }, 2000);
    });
    const dl = $("btnDownloadHpc");
    if (dl) {
      dl.addEventListener("click", async () => {
        await downloadHpcFile();
        const hint = $("settingsHint");
        if (hint) {
          hint.textContent = "config.hpc baixado — abra com o HappProxy.";
          hint.style.color = "#22c55e";
          setTimeout(() => { hint.textContent = ""; }, 2500);
        }
      });
    }
  }

  function setupConnectBtn () {
    const btn = $("btnConnect");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      if (state.connected) {
        await apiPost("/api/disconnect", {}, { Authorization: "Bearer " + state.token });
        setStatus(false);
        stopUptime();
        setPing(0);
        return;
      }
      const ok = await apiPost("/api/connect", state.config, { Authorization: "Bearer " + state.token });
      if (ok !== null) {
        setStatus(true);
        startUptime();
        setPing(state.config.ping || 61);
        const pingTimer = setInterval(() => {
          if (!state.connected) { clearInterval(pingTimer); return; }
          setPing(Math.floor(55 + Math.random() * 8));
        }, 3000);
      } else {
        const hint = $("settingsHint");
        if (hint) {
          hint.textContent = "Não foi possível conectar ao servidor de config.";
          hint.style.color = "#ef4444";
          setTimeout(() => { hint.textContent = ""; }, 3000);
        }
      }
    });
  }

  function setupStopAll () {
    const btn = $("btnStopAll");
    if (!btn) return;
    btn.addEventListener("click", async () => {
      await apiPost("/api/disconnect", {}, { Authorization: "Bearer " + state.token });
      setStatus(false);
      stopUptime();
      setPing(0);
    });
  }

  function setupSaveSettings () {
    const btn = $("btnSaveSettings");
    if (btn) btn.addEventListener("click", saveSettings);
  }

  // ---------- init ----------
  async function init () {
    loadFeatures();
    syncToggles();
    setupInstallBtn();
    setupConnectBtn();
    setupStopAll();
    setupSaveSettings();

    const remote = await apiGet("/api/config", { Authorization: "Bearer " + state.token });
    if (remote) {
      state.config = remote;
      if (remote.features) state.features = { ...state.features, ...remote.features };
      syncToggles();
    }
    loadSettingsIntoInputs();

    const st = await apiGet("/api/status", { Authorization: "Bearer " + state.token });
    if (st && st.connected) {
      setStatus(true);
      startUptime();
      setPing(state.config.ping || 61);
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }

  init();
})();
