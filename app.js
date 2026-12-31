/* app.js - Senior-friendly Telugu & English PWA with Sidebar, URL Auto-Sync & Logo Hard Refresh */
(function () {
  "use strict";

  const STORAGE_KEYS = {
    data: "appa_pwa_snapshot_v1",
    lang: "appa_pwa_lang",
    font: "appa_pwa_font",
    mask: "appa_pwa_mask",
    theme: "appa_pwa_theme",
    sourceUrl: "appa_pwa_source_url",
    sourceType: "appa_pwa_source_type",
    fetchedAt: "appa_pwa_fetched_at",
  };

  const FONT_LEVELS = ["font-normal", "font-large", "font-xlarge", "font-xxlarge"];

  const state = {
    lang: localStorage.getItem(STORAGE_KEYS.lang) || "te",
    fontIdx: Math.max(0, FONT_LEVELS.indexOf(localStorage.getItem(STORAGE_KEYS.font) || "font-large")),
    maskAccounts: localStorage.getItem(STORAGE_KEYS.mask) !== "0",
    darkTheme: localStorage.getItem(STORAGE_KEYS.theme) === "dark",
    sourceUrl: localStorage.getItem(STORAGE_KEYS.sourceUrl) || "",
    sourceType: localStorage.getItem(STORAGE_KEYS.sourceType) || "",
    fetchedAt: localStorage.getItem(STORAGE_KEYS.fetchedAt) || "",
    snapshot: null,
    pendingEncrypted: null,
    activeTab: "summary",
    invFilter: "all",
    searchTerm: "",
    revealedKeys: new Set(),
  };

  const $ = (id) => document.getElementById(id);

  function t(key) {
    const dict = (window.APPA_I18N && window.APPA_I18N[state.lang]) || window.APPA_I18N.te;
    return dict[key] || (window.APPA_I18N.en && window.APPA_I18N.en[key]) || key;
  }

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeFloat(val) {
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
  }

  function formatINR(num) {
    const n = safeFloat(num);
    const hasDec = Math.abs(n % 1) > 0.004;
    const abs = Math.abs(n).toLocaleString("en-IN", {
      minimumFractionDigits: hasDec ? 2 : 0,
      maximumFractionDigits: 2,
    });
    return (n < 0 ? "-₹" : "₹") + abs;
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const s = String(iso).slice(0, 10);
    const parts = s.split("-");
    if (parts.length !== 3) return esc(iso);
    const monthsTe = ["జన", "ఫిబ్ర", "మార్చి", "ఏప్రిల్", "మే", "జూన్", "జులై", "ఆగ", "సెప్టెం", "అక్టో", "నవం", "డిసెం"];
    const monthsEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const m = parseInt(parts[1], 10) - 1;
    const mName = state.lang === "te" ? (monthsTe[m] || parts[1]) : (monthsEn[m] || parts[1]);
    return `${parts[2]} ${mName} ${parts[0]}`;
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    const s = String(iso).replace("T", " ").slice(0, 16);
    const [dPart, tPart] = s.split(" ");
    const dateStr = formatDate(dPart);
    return tPart ? `${dateStr} ${tPart}` : dateStr;
  }

  // Smart URL normalizer for Google Drive & GitHub share links
  function normalizeFetchUrl(rawUrl) {
    const u = String(rawUrl || "").trim();
    if (!u || !/^https?:\/\//i.test(u)) return "";

    // Google Drive file link: /file/d/<ID>/view...
    const gdFileMatch = u.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
    if (gdFileMatch && gdFileMatch[1]) {
      return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(gdFileMatch[1])}`;
    }

    // Google Drive open?id=<ID>
    const gdOpenMatch = u.match(/drive\.google\.com\/open\?.*?id=([^&#]+)/i);
    if (gdOpenMatch && gdOpenMatch[1]) {
      return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(gdOpenMatch[1])}`;
    }

    // GitHub blob link -> raw.githubusercontent.com
    const ghBlobMatch = u.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i);
    if (ghBlobMatch) {
      return `https://raw.githubusercontent.com/${ghBlobMatch[1]}/${ghBlobMatch[2]}/${ghBlobMatch[3]}/${ghBlobMatch[4]}`;
    }

    return u;
  }

  function maskAccountString(raw) {
    const s = String(raw || "").trim();
    if (!s || s.length <= 4) return s;
    return "XXXXX" + s.slice(-4);
  }

  function renderAccountBox(raw, uniqueKey) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const isRevealed = !state.maskAccounts || state.revealedKeys.has(uniqueKey);
    const display = isRevealed ? s : maskAccountString(s);
    const showEyeBtn = state.maskAccounts && s.length > 4;

    return `
      <div class="acct-box">
        <span class="detail-label">${esc(t("accountNo"))}:</span>
        <span class="acct-num">${esc(display)}</span>
        ${showEyeBtn ? `
          <button type="button" class="acct-eye-btn" data-reveal-key="${esc(uniqueKey)}">
            ${isRevealed ? `🙈 ${esc(t("hideOne"))}` : `👁️ ${esc(t("showOne"))}`}
          </button>
        ` : ""}
      </div>
    `;
  }

  function showToast(msg) {
    const toast = $("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 3000);
  }

  function setUrlStatus(msg, kind) {
    const box = $("url-status-box");
    if (!box) return;
    if (!msg) {
      box.hidden = true;
      box.textContent = "";
      box.className = "alert-box";
      return;
    }
    box.textContent = msg;
    box.className = `alert-box ${kind === "ok" ? "alert-ok" : "alert-error"}`;
    box.hidden = false;
  }

  function showImportError(msg) {
    const box = $("import-error");
    if (!box) return;
    if (!msg) {
      box.hidden = true;
      box.textContent = "";
      return;
    }
    box.textContent = msg;
    box.hidden = false;
  }

  function setLoading(isLoading) {
    $("loading-banner").hidden = !isLoading;
    $("brand-logo-img").classList.toggle("spinning", isLoading);
  }

  function matchesSearch(...fields) {
    if (!state.searchTerm) return true;
    const q = state.searchTerm.toLowerCase();
    return fields.some((f) => String(f || "").toLowerCase().includes(q));
  }

  function isClosedStatus(status) {
    return ["CLOSED", "MATURED", "SURRENDERED", "CANCELLED"].includes(String(status || "").toUpperCase());
  }

  // Sidebar Drawer Controls
  function openSidebar() {
    $("sidebar").classList.add("open");
    $("sidebar-backdrop").hidden = false;
    $("btn-menu-toggle").setAttribute("aria-expanded", "true");
  }

  function closeSidebar() {
    $("sidebar").classList.remove("open");
    $("sidebar-backdrop").hidden = true;
    $("btn-menu-toggle").setAttribute("aria-expanded", "false");
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll(".side-tab").forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      const active = panel.id === `panel-${tabId}`;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });

    const isDataTab = tabId !== "settings" && !!state.snapshot;
    $("search-wrap").hidden = !isDataTab;
    $("status-strip").hidden = !isDataTab;

    closeSidebar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Crypto helpers for encrypted handover backups
  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function decryptEnvelope(envelope, password) {
    if (!window.crypto || !window.crypto.subtle) throw new Error(t("errReadFile"));
    const kdf = envelope.kdf || {};
    const iterations = Number(kdf.iterations || 250000);
    const salt = base64ToBytes(kdf.salt);
    const iv = base64ToBytes(envelope.iv);
    const ciphertext = base64ToBytes(envelope.ciphertext);

    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), { name: "PBKDF2" }, false, ["deriveKey"]);
    const aesKey = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, aesKey, ciphertext);
    return JSON.parse(new TextDecoder().decode(plainBuf));
  }

  function normalizeInvestmentsRegister(rawObj) {
    const invMap = rawObj.investments || {};
    const invItems = Array.isArray(invMap) ? invMap : Object.values(invMap);
    const investments = invItems
      .filter((i) => i && typeof i === "object")
      .map((inv) => ({
        id: String(inv.investment_id || ""),
        type: String(inv.type || "INVESTMENT"),
        title: String(inv.plan_or_series || inv.provider || inv.tally_ledger || "Investment"),
        provider: String(inv.provider || ""),
        account_ref: String(inv.account_ref || ""),
        tally_ledger: String(inv.tally_ledger || ""),
        principal: safeFloat(inv.principal),
        maturity_amount: safeFloat(inv.maturity_amount),
        live_ledger_balance: null,
        roi: safeFloat(inv.rate_percent),
        start_date: String(inv.start_date || ""),
        maturity_date: String(inv.maturity_date || ""),
        payout_frequency: String(inv.payout_frequency || ""),
        holder_name: String(inv.holder_name || ""),
        nominee: String(inv.nominee || ""),
        status: String(inv.status || "ACTIVE"),
        notes: String(inv.narration || ""),
      }));

    const titleById = {};
    investments.forEach((i) => {
      if (i.id) titleById[i.id] = `${i.provider} ${i.title}`.trim();
    });

    const evMap = rawObj.events || {};
    const evItems = Array.isArray(evMap) ? evMap : Object.values(evMap);
    const upcoming_events = evItems
      .filter((e) => e && typeof e === "object" && !isClosedStatus(e.status))
      .map((ev) => ({
        investment_id: String(ev.investment_id || ""),
        investment_title: titleById[ev.investment_id] || String(ev.investment_id || ""),
        event_type: String(ev.event_type || ""),
        due_date: String(ev.due_date || ""),
        frequency: String(ev.frequency || "ONCE"),
        amount: safeFloat(ev.amount),
        beneficiary: String(ev.beneficiary_ref || ""),
        status: String(ev.status || "ACTIVE"),
      }))
      .sort((a, b) => (a.due_date || "9999").localeCompare(b.due_date || "9999"));

    const active = investments.filter((i) => !isClosedStatus(i.status));
    const totalInv = active.reduce((sum, i) => sum + safeFloat(i.principal), 0);
    const firstVal = Object.values(rawObj.investments || {})[0] || {};

    return {
      schema: "esamsara-family-handover",
      version: 1,
      generated_at: new Date().toISOString().slice(0, 19),
      company: firstVal.tally_company || "Appa-2027",
      summary: {
        total_cash_and_bank: 0,
        total_investments: totalInv,
        total_receivables: 0,
        total_liabilities: 0,
        net_worth_estimate: totalInv,
        active_investments_count: active.length,
        cash_bank_count: 0,
        receivables_count: 0,
        liabilities_count: 0,
        recurring_count: 0,
      },
      cash_and_bank: [],
      investments,
      upcoming_events,
      receivables: [],
      liabilities: [],
      recurring_rules: [],
      family_members: [],
      emergency_contacts: [],
      emergency_notes: "",
      data_counts: { vouchers: 0, ledgers: 0, date_from: "", date_to: "" },
    };
  }

  function validateAndNormalizeSnapshot(parsed) {
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.schema === "esamsara-family-handover" || Array.isArray(parsed.cash_and_bank)) {
      return parsed;
    }
    if (parsed.investments && typeof parsed.investments === "object") {
      return normalizeInvestmentsRegister(parsed);
    }
    return null;
  }

  function getLocalTimestamp() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }

  function saveSnapshot(snap, sourceType) {
    state.snapshot = snap;
    state.sourceType = sourceType || "local";
    state.fetchedAt = getLocalTimestamp();
    state.revealedKeys.clear();
    try {
      localStorage.setItem(STORAGE_KEYS.data, JSON.stringify(snap));
      localStorage.setItem(STORAGE_KEYS.sourceType, state.sourceType);
      localStorage.setItem(STORAGE_KEYS.fetchedAt, state.fetchedAt);
    } catch (e) {
      // Storage quota fallback
    }
    renderAll();
  }

  // Fetch fresh JSON from saved URL (with cache busting!)
  async function fetchFromUrl(rawUrl, options) {
    const opts = options || {};
    const fetchUrl = normalizeFetchUrl(rawUrl);
    if (!fetchUrl) {
      if (!opts.silent) setUrlStatus(t("errInvalidUrl"), "error");
      return false;
    }

    const sep = fetchUrl.includes("?") ? "&" : "?";
    const bustUrl = `${fetchUrl}${sep}_t=${Date.now()}`;

    setLoading(true);
    if (!opts.silent) setUrlStatus("", "ok");
    showImportError("");

    try {
      const resp = await fetch(bustUrl, { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        throw new Error(t("errInvalidJson"));
      }

      if (parsed && parsed.format === "esamsara-encrypted-handover") {
        state.sourceUrl = String(rawUrl).trim();
        localStorage.setItem(STORAGE_KEYS.sourceUrl, state.sourceUrl);
        $("input-source-url").value = state.sourceUrl;
        state.pendingEncrypted = parsed;
        $("unlock-file-name").textContent = `🔒 ${t("sourceUrl")}`;
        $("unlock-password").value = "";
        $("unlock-box").hidden = false;
        switchTab("settings");
        $("unlock-password").focus();
        return false;
      }

      const normalized = validateAndNormalizeSnapshot(parsed);
      if (!normalized) throw new Error(t("errInvalidJson"));

      state.sourceUrl = String(rawUrl).trim();
      localStorage.setItem(STORAGE_KEYS.sourceUrl, state.sourceUrl);
      $("input-source-url").value = state.sourceUrl;

      saveSnapshot(normalized, "url");
      if (!opts.silent) {
        setUrlStatus(t("loadedMsg"), "ok");
        showToast(t("refreshedMsg"));
      }
      if (opts.goSummary) switchTab("summary");
      return true;
    } catch (err) {
      const isDriveUrl = /drive\.google\.com/i.test(fetchUrl);
      const errMsg = isDriveUrl ? t("errDriveCors") : t("errFetchUrl");
      if (!opts.silent) {
        setUrlStatus(errMsg, "error");
        showToast(errMsg);
      }
      return false;
    } finally {
      setLoading(false);
    }
  }

  // Hard Refresh on Logo Click
  async function handleLogoHardRefresh() {
    setLoading(true);
    showToast(t("refreshingMsg"));
    try {
      // Clear SW caches so next load gets latest app shell
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
    } catch (e) {
      // Ignore cache clear issues
    }

    if (state.sourceUrl) {
      const ok = await fetchFromUrl(state.sourceUrl, { silent: false, goSummary: false });
      if (ok) return;
    } else {
      showToast(t("noUrlRefreshMsg"));
    }
    setLoading(false);
  }

  // Preferences & static text
  function applyPreferences() {
    document.documentElement.lang = state.lang;
    document.body.classList.remove(...FONT_LEVELS);
    document.body.classList.add(FONT_LEVELS[state.fontIdx]);
    document.body.classList.toggle("dark-theme", state.darkTheme);
    $("btn-theme").textContent = state.darkTheme ? "☀️" : "🌙";
    $("chk-mask-accounts").checked = state.maskAccounts;
    updateStaticTexts();
  }

  function updateStaticTexts() {
    const companyTitle = (state.snapshot && state.snapshot.company) || "e-Samsara";
    $("ui-app-title").textContent = companyTitle;
    document.title = companyTitle;
    $("lbl-lang-switch").textContent = t("langSwitch");
    $("ui-menu-heading").textContent = t("menuHeading");
    $("ui-loading-text").textContent = t("loadingText");
    $("btn-logo-refresh").title = t("logoRefreshTip");

    $("lbl-tab-summary").textContent = t("tabSummary");
    $("lbl-tab-banks").textContent = t("tabBanks");
    $("lbl-tab-investments").textContent = t("tabInvestments");
    $("lbl-tab-dues").textContent = t("tabDues");
    $("lbl-tab-contacts").textContent = t("tabContacts");
    $("lbl-tab-settings").textContent = t("tabSettings");

    $("lbl-mask-mode").textContent = state.maskAccounts ? t("maskOn") : t("maskOff");
    $("ui-btn-print").textContent = t("btnPrint");
    $("search-input").placeholder = t("searchPlaceholder");

    $("ui-settings-title").textContent = t("settingsTitle");
    $("ui-url-title").textContent = t("urlTitle");
    $("ui-url-hint").textContent = t("urlHint");
    $("input-source-url").placeholder = t("urlPlaceholder");
    $("ui-btn-save-fetch").textContent = t("btnSaveFetch");
    $("ui-btn-refresh-now").textContent = t("btnRefreshNow");
    $("ui-url-tip").textContent = t("urlTip");
    $("ui-local-title").textContent = t("localTitle");
    $("ui-local-hint").textContent = t("localHint");
    $("ui-drop-title").textContent = t("dropTitle");
    $("ui-drop-sub").textContent = t("dropSub");
    $("ui-btn-choose").textContent = t("btnChoose");
    $("ui-unlock-hint").textContent = t("unlockHint");
    $("unlock-password").placeholder = t("pwPlaceholder");
    $("ui-btn-unlock").textContent = t("btnUnlock");
    $("ui-data-info-title").textContent = t("dataInfoTitle");
    $("ui-btn-clear").textContent = t("btnClear");
    $("ui-footer-text").textContent = t("footerText");
  }

  // Rendering
  function isEquityGroup(group) {
    const g = String(group || "").toLowerCase();
    return g.includes("capital account") || g.includes("reserves & surplus");
  }

  function renderAll() {
    const data = state.snapshot;
    const companyTitle = (data && data.company) || "e-Samsara";
    $("ui-app-title").textContent = companyTitle;
    document.title = companyTitle;

    if (!data) {
      $("cnt-banks").textContent = "0";
      $("cnt-investments").textContent = "0";
      $("cnt-dues").textContent = "0";
      $("cnt-contacts").textContent = "0";
      $("status-strip").hidden = true;
      $("search-wrap").hidden = true;
      $("sidebar-updated-info").innerHTML = "";
      renderWelcomePanels();
      renderSettingsInfo();
      return;
    }

    const isNonZero = (val) => Math.abs(safeFloat(val)) >= 0.01;
    const banks = (data.cash_and_bank || []).filter((b) => isNonZero(b.balance));
    const invs = (data.investments || []).filter((inv) =>
      isNonZero(safeFloat(inv.principal) > 0 ? inv.principal : inv.live_ledger_balance)
    );
    const recs = (data.receivables || []).filter((r) => isNonZero(r.amount));
    const lias = (data.liabilities || []).filter((l) => !isEquityGroup(l.group) && isNonZero(l.amount));
    const rrules = data.recurring_rules || [];
    const contacts = data.emergency_contacts || [];

    $("cnt-banks").textContent = banks.length;
    $("cnt-investments").textContent = invs.length;
    $("cnt-dues").textContent = recs.length + lias.length + rrules.length;
    $("cnt-contacts").textContent = contacts.length;

    const isDataTab = state.activeTab !== "settings";
    $("status-strip").hidden = !isDataTab;
    $("search-wrap").hidden = !isDataTab;

    renderMeta(data);
    renderSummary(data);
    renderBanks(data);
    renderInvestments(data);
    renderDues(data);
    renderContacts(data);
    renderSettingsInfo();
  }

  function renderWelcomePanels() {
    const welcomeHtml = `
      <div class="section-card welcome-card">
        <div style="font-size:2.6rem; margin-bottom:8px;">📂</div>
        <h2>${esc(t("welcomeTitle"))}</h2>
        <p>${esc(t("welcomeDesc"))}</p>
        <button type="button" class="btn-primary btn-big" id="btn-go-settings">
          ⚙️ ${esc(t("openSettingsBtn"))}
        </button>
      </div>
    `;
    $("panel-summary").innerHTML = welcomeHtml;
    $("panel-banks").innerHTML = welcomeHtml;
    $("panel-investments").innerHTML = welcomeHtml;
    $("panel-dues").innerHTML = welcomeHtml;
    $("panel-contacts").innerHTML = welcomeHtml;
  }

  function renderMeta(data) {
    const counts = data.data_counts || {};
    const parts = [
      `<span><strong>${esc(t("metaCompany"))}:</strong> ${esc(data.company || "Appa-2027")}</span>`,
    ];
    if (data.generated_at) {
      parts.push(`<span><strong>${esc(t("metaUpdated"))}:</strong> ${formatDateTime(data.generated_at)}</span>`);
    }
    if (state.fetchedAt) {
      parts.push(`<span><strong>${esc(t("metaFetched"))}:</strong> ${formatDateTime(state.fetchedAt)}</span>`);
    }
    if (counts.ledgers) {
      parts.push(`<span><strong>${esc(t("metaLedgers"))}:</strong> ${esc(counts.ledgers)}</span>`);
    }
    if (counts.vouchers) {
      parts.push(`<span><strong>${esc(t("metaVouchers"))}:</strong> ${esc(counts.vouchers)}</span>`);
    }
    $("meta-strip").innerHTML = parts.join("");

    const sideInfo = [];
    if (data.generated_at) sideInfo.push(`<div><strong>${esc(t("metaUpdated"))}:</strong><br>${formatDateTime(data.generated_at)}</div>`);
    if (state.sourceType === "url") sideInfo.push(`<div style="margin-top:4px;">☁️ ${esc(t("sourceUrl"))}</div>`);
    else sideInfo.push(`<div style="margin-top:4px;">📁 ${esc(t("sourceLocal"))}</div>`);
    $("sidebar-updated-info").innerHTML = sideInfo.join("");
  }

  function renderSettingsInfo() {
    const box = $("settings-data-info");
    if (!state.snapshot) {
      box.innerHTML = `<span>${esc(t("noData"))}</span>`;
      return;
    }
    const d = state.snapshot;
    const counts = d.data_counts || {};
    const lines = [
      `<div><strong>${esc(t("metaCompany"))}:</strong> ${esc(d.company || "Appa-2027")}</div>`,
      `<div><strong>${esc(t("metaSource"))}:</strong> ${esc(state.sourceType === "url" ? t("sourceUrl") : t("sourceLocal"))}</div>`,
      `<div><strong>${esc(t("metaUpdated"))}:</strong> ${formatDateTime(d.generated_at)}</div>`,
      `<div><strong>${esc(t("metaFetched"))}:</strong> ${formatDateTime(state.fetchedAt)}</div>`,
      `<div><strong>${esc(t("metaLedgers"))}:</strong> ${esc(counts.ledgers || 0)} &nbsp;|&nbsp; <strong>${esc(t("metaVouchers"))}:</strong> ${esc(counts.vouchers || 0)}</div>`,
    ];
    if (state.sourceUrl) {
      lines.push(`<div style="margin-top:6px; font-size:0.8rem; color:var(--text-soft);"><strong>URL:</strong> ${esc(state.sourceUrl)}</div>`);
    }
    box.innerHTML = lines.join("");
  }

  function renderSummary(data) {
    const s = data.summary || {};
    const nonZeroBanksCount = (data.cash_and_bank || []).filter((b) => Math.abs(safeFloat(b.balance)) >= 0.01).length;
    const nonZeroInvs = (data.investments || []).filter((i) =>
      Math.abs(safeFloat(i.principal) > 0 ? safeFloat(i.principal) : safeFloat(i.live_ledger_balance)) >= 0.01
    );
    const nonZeroRecsCount = (data.receivables || []).filter((r) => Math.abs(safeFloat(r.amount)) >= 0.01).length;
    const realLias = (data.liabilities || []).filter((l) => !isEquityGroup(l.group) && Math.abs(safeFloat(l.amount)) >= 0.01);
    const realLiasTotal = realLias.reduce((sum, l) => sum + safeFloat(l.amount), 0);
    const realLiasCount = realLias.length;
    const realNetWorth =
      safeFloat(s.total_cash_and_bank) +
      safeFloat(s.total_investments) +
      safeFloat(s.total_receivables) -
      realLiasTotal;
    const upcoming = (data.upcoming_events || []).slice(0, 6);
    const notes = String(data.emergency_notes || "").trim();

    let html = `
      <div class="kpi-grid">
        <div class="kpi-card kpi-net">
          <div class="kpi-label">${esc(t("kpiNetWorth"))}</div>
          <div class="kpi-value">${formatINR(realNetWorth)}</div>
          <div class="kpi-sub">${esc(data.company || "Appa-2027")}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">🏦 ${esc(t("kpiCashBank"))}</div>
          <div class="kpi-value pos">${formatINR(s.total_cash_and_bank)}</div>
          <div class="kpi-sub">${esc(nonZeroBanksCount)} ${esc(t("accountsCount"))}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">💰 ${esc(t("kpiInvestments"))}</div>
          <div class="kpi-value">${formatINR(s.total_investments)}</div>
          <div class="kpi-sub">${esc(nonZeroInvs.filter((i) => !isClosedStatus(i.status)).length)} ${esc(t("activeCount"))}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">📥 ${esc(t("kpiReceivables"))}</div>
          <div class="kpi-value pos">${formatINR(s.total_receivables)}</div>
          <div class="kpi-sub">${esc(nonZeroRecsCount)} ${esc(t("itemsCount"))}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">📤 ${esc(t("kpiLiabilities"))}</div>
          <div class="kpi-value neg">${formatINR(realLiasTotal)}</div>
          <div class="kpi-sub">${esc(realLiasCount)} ${esc(t("itemsCount"))}</div>
        </div>
      </div>
    `;

    if (upcoming.length) {
      html += `
        <div class="section-card">
          <div class="section-header">
            <h2 class="section-title">📅 ${esc(t("upcomingTitle"))}</h2>
          </div>
          <div class="cards-list">
            ${upcoming.map((ev) => `
              <div class="item-card inv-card">
                <div class="item-top">
                  <div>
                    <h3 class="item-title">${esc(ev.investment_title || ev.event_type)}</h3>
                    <div class="item-sub">${esc(ev.event_type)} ${ev.frequency ? `• ${esc(ev.frequency)}` : ""}</div>
                  </div>
                  <div class="item-amount pos">${formatINR(ev.amount)}</div>
                </div>
                <div class="detail-grid">
                  <div class="detail-row">
                    <span class="detail-label">${esc(t("dueDate"))}</span>
                    <span class="detail-value">${formatDate(ev.due_date)}</span>
                  </div>
                  ${ev.beneficiary ? `
                    <div class="detail-row">
                      <span class="detail-label">${esc(t("beneficiary"))}</span>
                      <span class="detail-value">${esc(ev.beneficiary)}</span>
                    </div>
                  ` : ""}
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    if (notes) {
      html += `
        <div class="section-card">
          <div class="section-header">
            <h2 class="section-title">⚠️ ${esc(t("emergencyNotesTitle"))}</h2>
          </div>
          <div class="notes-box">${esc(notes)}</div>
        </div>
      `;
    }

    $("panel-summary").innerHTML = html;
  }

  function renderBanks(data) {
    const items = (data.cash_and_bank || []).filter(
      (b) => Math.abs(safeFloat(b.balance)) >= 0.01 && matchesSearch(b.name, b.group, b.balance)
    );
    if (!items.length) {
      $("panel-banks").innerHTML = `
        <div class="section-card">
          <h2 class="section-title">🏦 ${esc(t("banksTitle"))}</h2>
          <p class="empty-state">${esc(state.searchTerm ? t("noMatch") : t("noData"))}</p>
        </div>
      `;
      return;
    }

    const total = items.reduce((sum, i) => sum + safeFloat(i.balance), 0);
    $("panel-banks").innerHTML = `
      <div class="section-card">
        <div class="section-header">
          <h2 class="section-title">🏦 ${esc(t("banksTitle"))} (${items.length})</h2>
          <div class="section-total">${esc(t("totalShown"))}: ${formatINR(total)}</div>
        </div>
        <div class="cards-list">
          ${items.map((b, idx) => `
            <div class="item-card bank-card">
              <div class="item-top">
                <div>
                  <h3 class="item-title">${esc(b.name)}</h3>
                  <div class="item-sub">${esc(b.group || "")}</div>
                </div>
                <div class="item-amount ${safeFloat(b.balance) < 0 ? "neg" : "pos"}">${formatINR(b.balance)}</div>
              </div>
              ${b.account_number ? renderAccountBox(b.account_number, `bank-${idx}`) : ""}
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderInvestments(data) {
    const allInvs = (data.investments || []).filter((inv) => {
      const amt = safeFloat(inv.principal) > 0 ? safeFloat(inv.principal) : safeFloat(inv.live_ledger_balance);
      return Math.abs(amt) >= 0.01;
    });
    const filtered = allInvs.filter((inv) => {
      const closed = isClosedStatus(inv.status);
      if (state.invFilter === "active" && closed) return false;
      if (state.invFilter === "closed" && !closed) return false;
      return matchesSearch(inv.title, inv.provider, inv.type, inv.account_ref, inv.tally_ledger, inv.holder_name, inv.nominee, inv.status, inv.notes);
    });

    const filterHtml = `
      <div class="filter-row">
        <button type="button" class="pill-btn ${state.invFilter === "all" ? "active" : ""}" data-inv-filter="all">${esc(t("filterAll"))} (${allInvs.length})</button>
        <button type="button" class="pill-btn ${state.invFilter === "active" ? "active" : ""}" data-inv-filter="active">${esc(t("filterActive"))}</button>
        <button type="button" class="pill-btn ${state.invFilter === "closed" ? "active" : ""}" data-inv-filter="closed">${esc(t("filterClosed"))}</button>
      </div>
    `;

    let listHtml = "";
    if (!filtered.length) {
      listHtml = `<p class="empty-state">${esc(state.searchTerm ? t("noMatch") : t("noData"))}</p>`;
    } else {
      listHtml = `
        <div class="cards-list">
          ${filtered.map((inv, idx) => {
            const amt = safeFloat(inv.principal) > 0 ? inv.principal : (inv.live_ledger_balance || 0);
            const closed = isClosedStatus(inv.status);
            return `
              <div class="item-card inv-card ${closed ? "closed" : ""}">
                <div class="item-top">
                  <div>
                    <h3 class="item-title">${esc(inv.title)}</h3>
                    <div class="item-sub">
                      ${esc(inv.provider || "")}
                      ${inv.type ? `<span class="badge badge-type" style="margin-left:4px;">${esc(inv.type)}</span>` : ""}
                    </div>
                  </div>
                  <div style="text-align:right;">
                    <div class="item-amount">${formatINR(amt)}</div>
                    <span class="badge ${closed ? "badge-closed" : "badge-active"}">${esc(closed ? t("statusClosed") : t("statusActive"))}</span>
                  </div>
                </div>
                ${inv.account_ref ? renderAccountBox(inv.account_ref, `inv-${idx}-${inv.id || inv.title}`) : ""}
                <div class="detail-grid">
                  ${inv.holder_name ? `
                    <div class="detail-row">
                      <span class="detail-label">${esc(t("holder"))}</span>
                      <span class="detail-value">${esc(inv.holder_name)}</span>
                    </div>
                  ` : ""}
                  <div class="detail-row">
                    <span class="detail-label">${esc(t("nominee"))}</span>
                    <span class="detail-value">${esc(inv.nominee || "—")}</span>
                  </div>
                  ${inv.start_date ? `
                    <div class="detail-row">
                      <span class="detail-label">${esc(t("startDate"))}</span>
                      <span class="detail-value">${formatDate(inv.start_date)}</span>
                    </div>
                  ` : ""}
                  ${inv.maturity_date ? `
                    <div class="detail-row">
                      <span class="detail-label">${esc(t("maturityDate"))}</span>
                      <span class="detail-value">${formatDate(inv.maturity_date)}</span>
                    </div>
                  ` : ""}
                  ${safeFloat(inv.roi) > 0 ? `
                    <div class="detail-row">
                      <span class="detail-label">${esc(t("roi"))}</span>
                      <span class="detail-value">${esc(inv.roi)}% ${inv.payout_frequency ? `(${esc(inv.payout_frequency)})` : ""}</span>
                    </div>
                  ` : ""}
                  ${inv.maturity_amount && safeFloat(inv.maturity_amount) !== safeFloat(amt) ? `
                    <div class="detail-row">
                      <span class="detail-label">${esc(t("maturityAmt"))}</span>
                      <span class="detail-value">${formatINR(inv.maturity_amount)}</span>
                    </div>
                  ` : ""}
                  ${inv.tally_ledger ? `
                    <div class="detail-row">
                      <span class="detail-label">${esc(t("ledgerLabel"))}</span>
                      <span class="detail-value">${esc(inv.tally_ledger)}</span>
                    </div>
                  ` : ""}
                </div>
                ${inv.notes ? `<div class="item-sub"><strong>${esc(t("notesLabel"))}:</strong> ${esc(inv.notes)}</div>` : ""}
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    const totalShown = filtered.reduce((sum, i) => sum + (safeFloat(i.principal) > 0 ? safeFloat(i.principal) : safeFloat(i.live_ledger_balance)), 0);
    $("panel-investments").innerHTML = `
      <div class="section-card">
        <div class="section-header">
          <h2 class="section-title">💰 ${esc(t("invTitle"))} (${filtered.length})</h2>
          <div class="section-total">${esc(t("totalShown"))}: ${formatINR(totalShown)}</div>
        </div>
        ${filterHtml}
        ${listHtml}
      </div>
    `;
  }

  function renderDues(data) {
    const recs = (data.receivables || []).filter((r) => Math.abs(safeFloat(r.amount)) >= 0.01 && matchesSearch(r.name, r.group, r.amount));
    const lias = (data.liabilities || []).filter((l) => !isEquityGroup(l.group) && Math.abs(safeFloat(l.amount)) >= 0.01 && matchesSearch(l.name, l.group, l.amount));
    const rrules = (data.recurring_rules || []).filter((rr) => matchesSearch(rr.title, rr.narration, rr.debit_ledger, rr.credit_ledger, rr.flow_type));

    const recTotal = recs.reduce((s, r) => s + safeFloat(r.amount), 0);
    const liaTotal = lias.reduce((s, l) => s + safeFloat(l.amount), 0);

    let html = `
      <div class="section-card">
        <div class="section-header">
          <h2 class="section-title">📥 ${esc(t("receivablesTitle"))} (${recs.length})</h2>
          <div class="section-total" style="color:var(--pos);">${formatINR(recTotal)}</div>
        </div>
        ${recs.length ? `
          <div class="cards-list">
            ${recs.map((r) => `
              <div class="item-card rec-card">
                <div class="item-top">
                  <div>
                    <h3 class="item-title">${esc(r.name)}</h3>
                    <div class="item-sub">${esc(r.group || "")}</div>
                  </div>
                  <div class="item-amount pos">${formatINR(r.amount)}</div>
                </div>
              </div>
            `).join("")}
          </div>
        ` : `<p class="empty-state">${esc(t("noData"))}</p>`}
      </div>

      <div class="section-card">
        <div class="section-header">
          <h2 class="section-title">📤 ${esc(t("liabilitiesTitle"))} (${lias.length})</h2>
          <div class="section-total" style="color:var(--neg);">${formatINR(liaTotal)}</div>
        </div>
        ${lias.length ? `
          <div class="cards-list">
            ${lias.map((l) => `
              <div class="item-card lia-card">
                <div class="item-top">
                  <div>
                    <h3 class="item-title">${esc(l.name)}</h3>
                    <div class="item-sub">${esc(l.group || "")}</div>
                  </div>
                  <div class="item-amount neg">${formatINR(l.amount)}</div>
                </div>
              </div>
            `).join("")}
          </div>
        ` : `<p class="empty-state">${esc(t("noData"))}</p>`}
      </div>
    `;

    if (rrules.length) {
      html += `
        <div class="section-card">
          <div class="section-header">
            <h2 class="section-title">🔁 ${esc(t("recurringTitle"))} (${rrules.length})</h2>
          </div>
          <div class="cards-list">
            ${rrules.map((rr) => {
              const isIn = String(rr.flow_type || "").toUpperCase() === "INFLOW";
              return `
                <div class="item-card ${isIn ? "rec-card" : "lia-card"}">
                  <div class="item-top">
                    <div>
                      <h3 class="item-title">${esc(rr.title)}</h3>
                      <div class="item-sub">
                        <span class="badge ${isIn ? "badge-active" : "badge-warn"}">${esc(isIn ? t("flowIn") : t("flowOut"))}</span>
                        ${esc(rr.frequency || "Monthly")} • ${esc(t("everyMonthDay"))} ${esc(rr.due_day)}
                      </div>
                    </div>
                    <div class="item-amount ${isIn ? "pos" : "neg"}">${formatINR(rr.amount)}</div>
                  </div>
                  ${rr.narration ? `<div class="item-sub">${esc(rr.narration)}</div>` : ""}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    $("panel-dues").innerHTML = html;
  }

  function renderContacts(data) {
    const contacts = (data.emergency_contacts || []).filter((c) => matchesSearch(c.name, c.role, c.phone, c.email, c.notes));
    const members = data.family_members || [];
    const notes = String(data.emergency_notes || "").trim();

    let html = `
      <div class="section-card">
        <div class="section-header">
          <h2 class="section-title">📞 ${esc(t("contactsTitle"))} (${contacts.length})</h2>
        </div>
        ${contacts.length ? `
          <div class="cards-list">
            ${contacts.map((c) => `
              <div class="item-card contact-card">
                <h3 class="item-title">${esc(c.name || "—")}</h3>
                ${c.role ? `<div class="item-sub">${esc(c.role)}</div>` : ""}
                ${c.email ? `<div class="item-sub">✉️ ${esc(c.email)}</div>` : ""}
                ${c.notes ? `<div class="item-sub">📝 ${esc(c.notes)}</div>` : ""}
                ${c.phone ? `
                  <a href="tel:${esc(String(c.phone).replace(/[^+\d]/g, ""))}" class="call-btn">
                    📞 ${esc(t("callNow"))}: ${esc(c.phone)}
                  </a>
                ` : ""}
              </div>
            `).join("")}
          </div>
        ` : `<p class="empty-state">${esc(t("noData"))}</p>`}
      </div>
    `;

    if (members.length) {
      html += `
        <div class="section-card">
          <div class="section-header">
            <h2 class="section-title">👨‍👩‍👧‍👦 ${esc(t("familyTitle"))}</h2>
          </div>
          <div class="filter-row">
            ${members.map((m) => `<span class="badge badge-type" style="font-size:0.92rem; padding:7px 12px;">${esc(m)}</span>`).join("")}
          </div>
        </div>
      `;
    }

    if (notes) {
      html += `
        <div class="section-card">
          <div class="section-header">
            <h2 class="section-title">⚠️ ${esc(t("emergencyNotesTitle"))}</h2>
          </div>
          <div class="notes-box">${esc(notes)}</div>
        </div>
      `;
    }

    $("panel-contacts").innerHTML = html;
  }

  // Local JSON file import
  async function handleJsonFile(file) {
    if (!file) return;
    showImportError("");
    state.pendingEncrypted = null;
    $("unlock-box").hidden = true;

    try {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        showImportError(t("errInvalidJson"));
        return;
      }

      if (parsed && parsed.format === "esamsara-encrypted-handover") {
        state.pendingEncrypted = parsed;
        $("unlock-file-name").textContent = `🔒 ${file.name}`;
        $("unlock-password").value = "";
        $("unlock-box").hidden = false;
        switchTab("settings");
        $("unlock-password").focus();
        return;
      }

      const normalized = validateAndNormalizeSnapshot(parsed);
      if (!normalized) {
        showImportError(t("errInvalidJson"));
        return;
      }

      saveSnapshot(normalized, "local");
      showToast(t("loadedMsg"));
      switchTab("summary");
    } catch (e) {
      showImportError(t("errReadFile"));
    }
  }

  async function handleUnlock() {
    if (!state.pendingEncrypted) return;
    const pw = $("unlock-password").value;
    if (!pw) {
      showImportError(t("errNeedPassword"));
      return;
    }
    showImportError("");
    $("btn-unlock-submit").disabled = true;
    try {
      const decrypted = await decryptEnvelope(state.pendingEncrypted, pw);
      const normalized = validateAndNormalizeSnapshot(decrypted);
      if (!normalized) {
        showImportError(t("errInvalidJson"));
        return;
      }
      state.pendingEncrypted = null;
      $("unlock-box").hidden = true;
      saveSnapshot(normalized, state.sourceUrl ? "url" : "local");
      showToast(t("loadedMsg"));
      switchTab("summary");
    } catch (e) {
      showImportError(t("errWrongPassword"));
    } finally {
      $("btn-unlock-submit").disabled = false;
    }
  }

  function initEvents() {
    // Sidebar Drawer
    $("btn-menu-toggle").addEventListener("click", openSidebar);
    $("btn-sidebar-close").addEventListener("click", closeSidebar);
    $("sidebar-backdrop").addEventListener("click", closeSidebar);

    // Logo click -> Hard Refresh + fetch fresh data from URL
    $("btn-logo-refresh").addEventListener("click", handleLogoHardRefresh);

    // Language toggle
    $("btn-lang").addEventListener("click", () => {
      state.lang = state.lang === "te" ? "en" : "te";
      localStorage.setItem(STORAGE_KEYS.lang, state.lang);
      updateStaticTexts();
      renderAll();
    });

    // Font size
    $("btn-font-dec").addEventListener("click", () => {
      if (state.fontIdx > 0) {
        state.fontIdx -= 1;
        localStorage.setItem(STORAGE_KEYS.font, FONT_LEVELS[state.fontIdx]);
        applyPreferences();
        showToast(`${t("fontSizeToast")}: ${state.fontIdx + 1}/${FONT_LEVELS.length}`);
      }
    });
    $("btn-font-inc").addEventListener("click", () => {
      if (state.fontIdx < FONT_LEVELS.length - 1) {
        state.fontIdx += 1;
        localStorage.setItem(STORAGE_KEYS.font, FONT_LEVELS[state.fontIdx]);
        applyPreferences();
        showToast(`${t("fontSizeToast")}: ${state.fontIdx + 1}/${FONT_LEVELS.length}`);
      }
    });

    // Theme
    $("btn-theme").addEventListener("click", () => {
      state.darkTheme = !state.darkTheme;
      localStorage.setItem(STORAGE_KEYS.theme, state.darkTheme ? "dark" : "light");
      applyPreferences();
    });

    // Mask Account Numbers
    $("chk-mask-accounts").addEventListener("change", (e) => {
      state.maskAccounts = e.target.checked;
      state.revealedKeys.clear();
      localStorage.setItem(STORAGE_KEYS.mask, state.maskAccounts ? "1" : "0");
      $("lbl-mask-mode").textContent = state.maskAccounts ? t("maskOn") : t("maskOff");
      if (state.snapshot) renderAll();
    });

    // Print
    $("btn-print").addEventListener("click", () => window.print());

    // URL Save & Fetch
    $("input-source-url").value = state.sourceUrl;
    $("btn-save-fetch-url").addEventListener("click", () => {
      const raw = $("input-source-url").value.trim();
      fetchFromUrl(raw, { silent: false, goSummary: true });
    });
    $("btn-hard-refresh-settings").addEventListener("click", handleLogoHardRefresh);

    // Local File Upload
    const fileInput = $("json-file-input");
    const openPicker = () => {
      fileInput.value = "";
      fileInput.click();
    };
    $("btn-choose-file").addEventListener("click", openPicker);

    const dropZone = $("drop-zone");
    dropZone.addEventListener("click", openPicker);
    dropZone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openPicker();
      }
    });
    dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.classList.add("dragover");
    });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
    dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleJsonFile(file);
    });
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (file) handleJsonFile(file);
    });

    // Encrypted unlock
    $("btn-toggle-pw").addEventListener("click", () => {
      const pw = $("unlock-password");
      pw.type = pw.type === "password" ? "text" : "password";
    });
    $("btn-unlock-submit").addEventListener("click", handleUnlock);
    $("unlock-password").addEventListener("keydown", (e) => {
      if (e.key === "Enter") handleUnlock();
    });

    // Clear Data
    $("btn-clear-data").addEventListener("click", () => {
      if (!confirm(t("confirmClear"))) return;
      state.snapshot = null;
      state.fetchedAt = "";
      state.revealedKeys.clear();
      localStorage.removeItem(STORAGE_KEYS.data);
      localStorage.removeItem(STORAGE_KEYS.fetchedAt);
      renderAll();
      showToast(t("clearedMsg"));
    });

    // Search
    const searchInput = $("search-input");
    const clearSearch = $("btn-clear-search");
    searchInput.addEventListener("input", () => {
      state.searchTerm = searchInput.value.trim();
      clearSearch.hidden = !state.searchTerm;
      if (state.snapshot) renderAll();
    });
    clearSearch.addEventListener("click", () => {
      searchInput.value = "";
      state.searchTerm = "";
      clearSearch.hidden = true;
      if (state.snapshot) renderAll();
      searchInput.focus();
    });

    // Sidebar Tabs
    document.querySelectorAll(".side-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Delegated clicks
    document.addEventListener("click", (e) => {
      if (e.target.closest("#btn-go-settings")) {
        switchTab("settings");
        return;
      }
      const revealBtn = e.target.closest("[data-reveal-key]");
      if (revealBtn) {
        const key = revealBtn.dataset.revealKey;
        if (state.revealedKeys.has(key)) state.revealedKeys.delete(key);
        else state.revealedKeys.add(key);
        renderAll();
        return;
      }
      const filterBtn = e.target.closest("[data-inv-filter]");
      if (filterBtn) {
        state.invFilter = filterBtn.dataset.invFilter;
        renderInvestments(state.snapshot);
      }
    });
  }

  function registerSW() {
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  // Boot
  applyPreferences();
  initEvents();
  registerSW();

  try {
    const saved = localStorage.getItem(STORAGE_KEYS.data);
    if (saved) {
      const normalized = validateAndNormalizeSnapshot(JSON.parse(saved));
      if (normalized) state.snapshot = normalized;
    }
  } catch (e) {
    // Ignore corrupted storage
  }

  renderAll();

  // Auto-fetch fresh copy silently from saved URL on startup
  if (state.sourceUrl) {
    fetchFromUrl(state.sourceUrl, { silent: true, goSummary: false });
  } else if (!state.snapshot) {
    switchTab("settings");
  }
})();
