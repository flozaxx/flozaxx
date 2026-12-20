"use strict";

(() => {
  const DB_KEY = "gs-demo-db-v1";
  const ROLE_KEY = "gs-demo-role";
  const SELF_STUDENT = "s1";
  const SELF_AGENCY = "a1";
  const STALE_DAYS = 365;

  const ICONS = {
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.8 2.8 15.2 0 18M12 3c-2.8 2.8-2.8 15.2 0 18"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M18 14c2.2.6 3.5 2.8 3.5 6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  const ROLES = {
    student: { side: "Başvuran", title: "Öğrenci", desc: "Program ara, AI danışmana sor, başvurunu takip et." },
    agent: { side: "Başvuran", title: "Acente", desc: "Öğrenci ekle, onlar adına başvur, durum ve komisyonu izle." },
    ops: { side: "Başvuru alan", title: "Global Study operasyon", desc: "Başvuruları onayla, üniversiteye yönlendir, fiyatları ve otomasyonu yönet." },
    uni: { side: "Başvuru alan", title: "Üniversite", desc: "Sana iletilen başvuruları değerlendir, program verini güncelle." },
  };

  const VIEWS = {
    student: [["programs", "Program ara", "search"], ["advisor", "AI danışman", "chat"], ["myapps", "Başvurularım", "file"]],
    agent: [["programs", "Program ara", "search"], ["advisor", "AI danışman", "chat"], ["students", "Öğrencilerim", "users"], ["apps", "Başvurular", "file"], ["commission", "Komisyonum", "coin"]],
    ops: [["dashboard", "Gösterge paneli", "chart"], ["apps", "Başvurular", "inbox"], ["prices", "Fiyat onayı", "tag"], ["automation", "Otomasyon", "bolt"], ["commission", "Komisyon", "coin"]],
    uni: [["incoming", "Gelen başvurular", "inbox"], ["catalog", "Program verim", "book"]],
  };

  let db = loadDb();
  let role = loadRole();
  let view = role ? VIEWS[role.kind][0][0] : null;

  const ui = {
    search: { q: "", country: "", degree: "", lang: "", budget: "", scholarship: false, sort: "fee" },
    table: { q: "", group: "", country: "" },
    chat: [],
  };

  // ---------- Depolama ----------

  function loadDb() {
    try {
      const saved = JSON.parse(localStorage.getItem(DB_KEY));
      if (saved && saved.applications) return saved;
    } catch {
      // Bozuk ya da erişilemeyen depolamada demo verisiyle başlanır.
    }
    return structuredClone(SEED);
  }

  function save() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // Gizli sekmede depolama kapalı olabilir; demo bu oturumda yine çalışır.
    }
  }

  function loadRole() {
    try {
      const saved = JSON.parse(localStorage.getItem(ROLE_KEY));
      if (saved && ROLES[saved.kind]) return saved;
    } catch {
      // Rol yoksa giriş ekranı gösterilir.
    }
    return null;
  }

  function saveRole() {
    try {
      if (role) localStorage.setItem(ROLE_KEY, JSON.stringify(role));
      else localStorage.removeItem(ROLE_KEY);
    } catch {
      // Depolama yoksa rol yalnızca bu oturumda geçerli.
    }
  }

  // ---------- Yardımcılar ----------

  const $ = (sel) => document.querySelector(sel);

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }

  const moneyFormats = {};
  function money(amount, cur) {
    moneyFormats[cur] ??= new Intl.NumberFormat("tr-TR", { style: "currency", currency: cur, maximumFractionDigits: 0 });
    return moneyFormats[cur].format(amount);
  }

  const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric" });
  const fmtDate = (iso) => dateFormat.format(new Date(iso + "T00:00:00"));

  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function stamp() {
    const d = new Date();
    return `${today()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  const daysSince = (iso) => Math.floor((Date.now() - new Date(iso + "T00:00:00")) / 86400000);
  const isStale = (program) => daysSince(program.verified) > STALE_DAYS;

  const uniById = (id) => db.universities.find((u) => u.id === id);
  const progById = (id) => db.programs.find((p) => p.id === id);
  const studentById = (id) => db.students.find((s) => s.id === id);
  const agencyById = (id) => db.agencies.find((a) => a.id === id);
  const appById = (id) => db.applications.find((a) => a.id === id);
  const agencyOf = (app) => agencyById(studentById(app.student).agency);
  const channelName = (app) => agencyOf(app)?.name ?? "Doğrudan öğrenci";

  function requiredDocs(program) {
    const keys = ["passport", "diploma", "cv"];
    if (program.lang !== "TR") keys.push("language");
    if (program.degree === "MSc") keys.push("letter");
    return keys;
  }

  const missingDocs = (app) => requiredDocs(progById(app.program)).filter((k) => !app.docs[k]);
  const reachedGroup = (app) => Math.max(...app.history.map(([stage]) => STAGES[stage].group));

  function stageBadge(stage) {
    const s = STAGES[stage];
    const tone = s.bad ? "bad" : s.warn ? "warn" : s.group >= 3 ? "ok" : "info";
    return `<span class="badge ${tone}">${esc(s.label)}</span>`;
  }

  function nextStage(app) {
    if (app.stage === "comm_received" && !agencyOf(app)) return null;
    return NEXT[app.stage] ?? null;
  }

  function actorLabel() {
    return { student: "Öğrenci", agent: "Acente", ops: "Operasyon", uni: "Üniversite" }[role.kind];
  }

  function visibleStudents() {
    if (role.kind === "student") return db.students.filter((s) => s.id === SELF_STUDENT);
    if (role.kind === "agent") return db.students.filter((s) => s.agency === SELF_AGENCY);
    return db.students;
  }

  // Security: her rol yalnızca yetkili olduğu başvuruları görür (acente kendi öğrencisini,
  // üniversite yalnızca kendisine iletileni). Canlı sürümde bu kural sunucuda uygulanmalı.
  function visibleApps() {
    const apps = db.applications;
    if (role.kind === "student") return apps.filter((a) => a.student === SELF_STUDENT);
    if (role.kind === "agent") return apps.filter((a) => studentById(a.student).agency === SELF_AGENCY);
    if (role.kind === "uni") {
      return apps.filter((a) => progById(a.program).uni === role.uni && a.history.some(([s]) => s === "submitted"));
    }
    return apps;
  }

  function canAct(app) {
    if (role.kind === "ops") return true;
    if (role.kind === "uni") return ["submitted", "uni_review", "visa"].includes(app.stage);
    return false;
  }

  function nextAppId() {
    const max = Math.max(0, ...db.applications.map((a) => Number(a.id.split("-")[2])));
    return `GS-2026-${String(max + 1).padStart(4, "0")}`;
  }

  function addLog(flow, msg, extra = {}) {
    db.log.unshift({ id: "l" + Date.now() + Math.random().toString(36).slice(2, 6), flow, at: stamp(), ok: true, msg, ...extra });
  }

  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  // ---------- İş kuralları ----------

  function transition(app, stage, note) {
    const from = STAGES[app.stage].label;
    app.stage = stage;
    app.history.push(note ? [stage, today(), actorLabel(), note] : [stage, today(), actorLabel()]);
    addLog("Status Sync", `${app.id}: ${from} → ${STAGES[stage].label}. Öğrenci ve acente ekranı güncellendi.`, { app: app.id });
    if (stage === "comm_eligible" || stage === "comm_received" || stage === "comm_paid") {
      addLog("Commission", `${app.id}: ${STAGES[stage].label} kaydedildi.`);
    }
    save();
  }

  function advance(app) {
    const next = nextStage(app);
    if (!next) return;
    if ((app.stage === "created" || app.stage === "missing") && missingDocs(app).length) {
      toast("Zorunlu belgeler tamamlanmadan ilerlenemez.");
      return;
    }
    if (next === "submitted") {
      openSubmitDialog(app);
      return;
    }
    transition(app, next);
    toast(`${app.id}: ${STAGES[next].label}`);
    refresh(app.id);
  }

  function createApplication(studentId, programId, intake) {
    const duplicate = db.applications.find((a) => a.student === studentId && a.program === programId && a.intake === intake && a.stage !== "rejected");
    if (duplicate) {
      addLog("New Application", `Mükerrer başvuru engellendi: ${studentById(studentId).name}, ${progById(programId).name}, ${intake} için ${duplicate.id} zaten var.`, { blocked: true });
      save();
      return { error: `Bu öğrencinin bu programa ${intake} dönemi için başvurusu zaten var (${duplicate.id}). Aynı başvuru iki kez oluşturulmaz.` };
    }
    const app = {
      id: nextAppId(),
      student: studentId,
      program: programId,
      intake,
      stage: "created",
      routing: null,
      extRef: "",
      crmId: "TEST-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      created: today(),
      docs: {},
      history: [["created", today(), actorLabel()]],
    };
    db.applications.unshift(app);
    addLog("New Application", `${app.id}: webhook alındı · zorunlu alanlar ✓ · mükerrer kontrol ✓ · test tablosuna upsert ✓ (${app.crmId})`, { app: app.id });
    save();
    return { app };
  }

  // ---------- Kabuk ----------

  function render() {
    closeModal();
    if (!role) {
      $("#app").innerHTML = demoStrip() + renderPicker();
      return;
    }
    $("#app").innerHTML = demoStrip() + `<div class="shell">${renderSide()}<main class="main" id="view"></main></div>`;
    renderView();
  }

  function demoStrip() {
    return '<div class="demo-strip">Demo · Kurum adları, ücretler ve kişiler temsilidir. Veriler yalnızca bu tarayıcıda tutulur.</div>';
  }

  function renderPicker() {
    const opt = (kind) => `
      <button class="role-opt" data-action="pick-role" data-kind="${kind}">
        <b>${esc(ROLES[kind].title)}</b><span>${esc(ROLES[kind].desc)}</span>${ICONS.arrow}
      </button>`;
    return `
      <div class="picker"><div class="picker-inner">
        <div class="brand"><span class="brand-mark">${ICONS.globe}</span>Global Study</div>
        <div>
          <h1>Nasıl devam etmek istersin?</h1>
          <p class="picker-lead">Yapay zekâ destekli uluslararası eğitim platformunun deneme sürümü. Pilot ülkeler Türkiye ve Almanya. Giriş yok; bir taraf seç, istediğin an değiştir.</p>
        </div>
        <div class="role-grid">
          <section class="role-card">
            <span class="icon">${ICONS.user}</span>
            <div><h2>Başvuran</h2><p class="muted small">Üniversite ve program arayan, başvuru yapan taraf.</p></div>
            <div class="role-opts">${opt("student")}${opt("agent")}</div>
          </section>
          <section class="role-card">
            <span class="icon">${ICONS.inbox}</span>
            <div><h2>Başvuru alan</h2><p class="muted small">Başvuruyu inceleyen, yönlendiren ve karar veren taraf.</p></div>
            <div class="role-opts">${opt("ops")}${opt("uni")}</div>
          </section>
        </div>
        <p class="picker-foot">İki taraf aynı veriyi paylaşır: başvuran ekranında yaptığın başvuru, başvuru alan ekranında görünür.</p>
      </div></div>`;
  }

  function renderSide() {
    const r = ROLES[role.kind];
    const counts = {
      apps: visibleApps().filter((a) => STAGES[a.stage].group >= 0 && STAGES[a.stage].group <= 1).length,
      prices: db.priceQueue.length,
      automation: db.log.filter((l) => !l.ok).length,
      incoming: visibleApps().filter((a) => a.stage === "submitted" || a.stage === "uni_review").length,
      myapps: visibleApps().length,
    };
    let who = "";
    if (role.kind === "student") who = `<b>${esc(studentById(SELF_STUDENT).name)}</b><span>Öğrenci · doğrudan başvuru</span>`;
    if (role.kind === "agent") who = `<b>${esc(agencyById(SELF_AGENCY).name)}</b><span>Acente · ${esc(agencyById(SELF_AGENCY).city)}</span>`;
    if (role.kind === "ops") who = "<b>Operasyon ekibi</b><span>Global Study · tüm başvurular</span>";
    if (role.kind === "uni") {
      who = `<b>Üniversite hesabı</b><span>Demo: kurumu seç</span>
        <select data-action="pick-uni" aria-label="Üniversite">${db.universities.map((u) => `<option value="${u.id}"${u.id === role.uni ? " selected" : ""}>${esc(u.name)}</option>`).join("")}</select>`;
    }
    return `
      <aside class="side">
        <div class="brand"><span class="brand-mark">${ICONS.globe}</span>Global Study</div>
        <div class="who">${who}</div>
        <nav class="nav" aria-label="${esc(r.side)}">
          ${VIEWS[role.kind].map(([id, label, icon]) => `
            <button data-action="nav" data-view="${id}"${id === view ? ' aria-current="page"' : ""}>${ICONS[icon]}${esc(label)}${counts[id] ? `<span class="count">${counts[id]}</span>` : ""}</button>`).join("")}
        </nav>
        <div class="side-foot">
          <button class="btn" data-action="switch-role">Rol değiştir · ${esc(r.side)}</button>
          <div class="row">
            <button class="btn ghost sm" data-action="theme">${ICONS.moon}Tema</button>
            <button class="btn ghost sm danger" data-action="reset">Demoyu sıfırla</button>
          </div>
        </div>
      </aside>`;
  }

  function renderView() {
    const el = $("#view");
    const views = {
      programs: viewPrograms, advisor: viewAdvisor, myapps: viewMyApps, students: viewStudents,
      apps: viewApps, commission: viewCommission, dashboard: viewDashboard, prices: viewPrices,
      automation: viewAutomation, incoming: viewApps, catalog: viewCatalog,
    };
    el.innerHTML = views[view]();
    if (view === "programs") renderResults();
    if (view === "apps" || view === "incoming") renderTableBody();
    if (view === "advisor") {
      const log = $("#chat-log");
      log.scrollTop = log.scrollHeight;
    }
  }

  // Bir işlemden sonra yan menüdeki sayılar ve açık çekmece yeniden çizilir.
  function refresh(openAppId) {
    const main = $("#view");
    const scroll = main ? window.scrollY : 0;
    $(".side").outerHTML = renderSide();
    renderView();
    window.scrollTo(0, scroll);
    if (openAppId) openAppDrawer(appById(openAppId));
    else closeModal();
  }

  function head(title, lead, actions = "") {
    return `<div class="page-head"><div><h1>${esc(title)}</h1>${lead ? `<p>${lead}</p>` : ""}</div>${actions}</div>`;
  }

  // ---------- Başvuran: program arama ----------

  function viewPrograms() {
    const f = ui.search;
    const seg = (key, value, label) => `<button data-action="seg" data-key="${key}" data-value="${value}" aria-pressed="${f[key] === value}">${label}</button>`;
    const options = (map, sel) => Object.entries(map).map(([k, v]) => `<option value="${k}"${k === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
    return head("Program ara", "Yalnızca kaynağı ve doğrulama tarihi kayıtlı programlar listelenir. Ücretler akademik yıl bazındadır.") + `
      <div class="search-layout">
        <aside class="card filters" aria-label="Süzgeçler">
          <label class="field"><span>Ara</span><input data-filter="q" value="${esc(f.q)}" placeholder="Bölüm, üniversite, şehir"></label>
          <div class="field"><span>Ülke</span><div class="seg">${seg("country", "", "Tümü")}${seg("country", "TR", "Türkiye")}${seg("country", "DE", "Almanya")}</div></div>
          <label class="field"><span>Derece</span><select data-filter="degree"><option value="">Tümü</option>${options(DEGREES, f.degree)}</select></label>
          <label class="field"><span>Eğitim dili</span><select data-filter="lang"><option value="">Tümü</option>${options(LANGS, f.lang)}</select></label>
          <label class="field"><span>Yıllık bütçe (€)</span><input data-filter="budget" type="number" min="0" step="500" value="${esc(f.budget)}" placeholder="ör. 12000"><small>USD ücretler temsili kurla €'ya çevrilir.</small></label>
          <label class="field" style="grid-template-columns:auto 1fr;align-items:center"><input type="checkbox" data-filter="scholarship"${f.scholarship ? " checked" : ""} style="width:auto"><span>Yalnızca burslu</span></label>
          <button class="btn ghost sm" data-action="clear-filters">Süzgeçleri temizle</button>
        </aside>
        <section>
          <div class="results-head">
            <span class="muted small" id="result-count"></span>
            <label class="field" style="grid-template-columns:auto auto;align-items:center"><span class="muted small" style="font-weight:500">Sırala</span>
              <select data-filter="sort"><option value="fee"${f.sort === "fee" ? " selected" : ""}>Ücret (artan)</option><option value="fee-desc"${f.sort === "fee-desc" ? " selected" : ""}>Ücret (azalan)</option><option value="verified"${f.sort === "verified" ? " selected" : ""}>En yeni doğrulanan</option></select>
            </label>
          </div>
          <div class="prog-list" id="results"></div>
        </section>
      </div>`;
  }

  function filteredPrograms() {
    const f = ui.search;
    const q = f.q.trim().toLocaleLowerCase("tr");
    const budget = Number(f.budget) || 0;
    const list = db.programs.filter((p) => {
      const u = uniById(p.uni);
      if (f.country && u.country !== f.country) return false;
      if (f.degree && p.degree !== f.degree) return false;
      if (f.lang && p.lang !== f.lang) return false;
      if (budget && p.fee * TO_EUR[p.cur] > budget) return false;
      if (f.scholarship && !p.scholarship) return false;
      if (q && !`${p.name} ${u.name} ${u.city}`.toLocaleLowerCase("tr").includes(q)) return false;
      return true;
    });
    const eur = (p) => p.fee * TO_EUR[p.cur];
    if (f.sort === "fee") list.sort((a, b) => eur(a) - eur(b));
    if (f.sort === "fee-desc") list.sort((a, b) => eur(b) - eur(a));
    if (f.sort === "verified") list.sort((a, b) => b.verified.localeCompare(a.verified));
    return list;
  }

  function renderResults() {
    const list = filteredPrograms();
    $("#result-count").textContent = `${list.length} program`;
    $("#results").innerHTML = list.length
      ? list.map(programCard).join("")
      : `<div class="card empty"><b>Bu süzgeçlere uyan doğrulanmış program yok.</b><span>Bütçeyi ya da dil seçimini genişletmeyi dene.</span><button class="btn sm" data-action="clear-filters">Süzgeçleri temizle</button></div>`;
  }

  function programCard(p) {
    const u = uniById(p.uni);
    const stale = isStale(p);
    const approxEur = p.cur === "EUR" ? "" : ` <small>≈ ${money(p.fee * TO_EUR[p.cur], "EUR")}</small>`;
    return `
      <article class="card prog">
        <div>
          <div class="prog-title">${esc(p.name)}</div>
          <div class="prog-uni">${esc(u.name)} · ${esc(u.city)}, ${COUNTRIES[u.country]}</div>
          <div class="prog-meta">
            <span class="badge">${DEGREES[p.degree]}</span>
            <span class="badge">${LANGS[p.lang]}</span>
            <span class="badge">${p.years} yıl</span>
            ${p.scholarship ? `<span class="badge ok">%${p.scholarship} burs imkânı</span>` : ""}
            ${p.lang !== "TR" ? (p.ielts ? `<span class="badge">IELTS ${p.ielts}</span>` : '<span class="badge warn">Dil şartı doğrulanmadı</span>') : ""}
            ${stale ? '<span class="badge warn">Ücret doğrulaması eski</span>' : ""}
          </div>
        </div>
        <div class="prog-side">
          <div class="price">${money(p.fee, p.cur)}<small> / yıl</small>${approxEur}</div>
          <span class="muted small">Depozito ${money(p.deposit, p.cur)}</span>
          <button class="btn primary sm" data-action="apply" data-program="${p.id}">Başvur</button>
        </div>
        <div class="prog-src"><span>Kaynak: ${esc(p.source)}</span><span>Doğrulama: ${fmtDate(p.verified)}</span><span>Dönemler: ${p.intakes.map(esc).join(", ")}</span></div>
      </article>`;
  }

  function openApplyDialog(programId, error = "", values = {}) {
    const p = progById(programId);
    const u = uniById(p.uni);
    const students = visibleStudents();
    const studentField = role.kind === "agent"
      ? `<label class="field"><span>Öğrenci</span><select name="student" required>${students.map((s) => `<option value="${s.id}"${s.id === values.student ? " selected" : ""}>${esc(s.name)} · ${esc(s.nationality)}</option>`).join("")}</select><small>Yalnızca kendi öğrencilerin listelenir. Yeni öğrenciyi "Öğrencilerim" sayfasından ekle.</small></label>`
      : `<dl class="kv"><dt>Öğrenci</dt><dd>${esc(studentById(SELF_STUDENT).name)}</dd></dl>`;
    openModal(`
      <form data-form="apply" data-program="${p.id}">
        <div class="dialog-head"><div><h2>Başvuru oluştur</h2><p class="muted small">${esc(p.name)} · ${esc(u.name)}</p></div><button type="button" class="icon-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="dialog-body">
          ${error ? `<div class="note bad">${esc(error)}</div>` : ""}
          ${studentField}
          <label class="field"><span>Dönem</span><select name="intake">${p.intakes.map((i) => `<option${i === values.intake ? " selected" : ""}>${esc(i)}</option>`).join("")}</select></label>
          <div class="field"><span>İstenecek belgeler</span>
            <div class="docs">${requiredDocs(p).map((k) => `<div class="doc"><span class="dot"></span><span class="name">${DOCS[k]}</span></div>`).join("")}</div>
            <small>Belgeler başvuru oluşturulduktan sonra "Başvurular" ekranından yüklenir.</small>
          </div>
          ${isStale(p) ? '<div class="note warn">Bu programın ücreti 12 aydan uzun süredir doğrulanmadı. Operasyon ekibi başvuruyu ilerletmeden önce güncel ücreti teyit eder.</div>' : ""}
          <label class="field" style="grid-template-columns:auto 1fr;align-items:start"><input type="checkbox" name="consent" required style="width:auto;margin-top:3px"><span style="font-weight:500">Bilgilerin başvuru için üniversiteye iletilmesini onaylıyorum. Kabul ve vize garantisi verilmediğini biliyorum.</span></label>
        </div>
        <div class="dialog-foot"><button type="button" class="btn" data-action="close">Vazgeç</button><button class="btn primary">Başvuruyu oluştur</button></div>
      </form>`);
  }

  // ---------- Başvuran: AI danışman ----------

  const SUGGESTIONS = [
    "Almanya'da İngilizce lisans, yıllık 12.000 € bütçe",
    "Türkiye'de psikoloji okumak istiyorum, 3000 dolar",
    "İzmir'de mimarlık ücreti ne kadar?",
    "Almanya'da İngilizce yüksek lisans, lojistik",
    "Türkiye'de pilotluk okumak istiyorum",
    "I want to study computer science in Germany",
    "Kabul garantisi veriyor musunuz?",
    "Aziz Karimov'un başvurusu ne durumda?",
  ];

  function viewAdvisor() {
    if (!ui.chat.length) {
      ui.chat.push({ from: "bot", text: "Merhaba! Ülke, derece, eğitim dili, bölüm ve yıllık bütçeni yazarsan onaylı katalogdan uygun programları kaynaklarıyla gösteririm. İnternetten serbest cevap üretmem; katalogda olmayan bir şeyi uydurmam." });
    }
    return head("AI danışman", "Demo: yanıtlar kural tabanlı bir taklittir. Canlı sürümde dil modeli yalnızca onaylı katalog verisini sorgular; API anahtarı tarayıcıda durmaz.") + `
      <div class="card chat">
        <div class="chat-log" id="chat-log">${ui.chat.map(renderMsg).join("")}</div>
        <form class="chat-form" data-form="chat">
          <div class="suggest">${SUGGESTIONS.map((s) => `<button type="button" data-action="suggest" data-text="${esc(s)}">${esc(s)}</button>`).join("")}</div>
          <div class="chat-input"><input name="q" autocomplete="off" placeholder="ör. Almanya'da İngilizce lisans, yıllık 12.000 €" aria-label="Mesaj"><button class="btn primary">Gönder</button></div>
        </form>
      </div>`;
  }

  function renderMsg(m) {
    if (m.from === "user") return `<div class="msg user">${esc(m.text)}</div>`;
    const crit = m.criteria?.length ? `<div class="crit">${m.criteria.map((c) => `<span class="badge info">${esc(c)}</span>`).join("")}</div>` : "";
    const recs = (m.recs ?? []).map(({ p, notes }) => {
      const u = uniById(p.uni);
      return `<div class="rec">
        <div class="rec-head"><b>${esc(p.name)}</b><span class="price" style="font-size:1rem">${money(p.fee, p.cur)}<small> / yıl</small></span></div>
        <span class="muted small">${esc(u.name)} · ${esc(u.city)} · ${DEGREES[p.degree]} · ${LANGS[p.lang]}</span>
        ${notes.map((n) => `<span class="badge warn" style="justify-self:start">${esc(n)}</span>`).join("")}
        <span class="muted small">Kaynak: ${esc(p.source)} · doğrulama ${fmtDate(p.verified)}</span>
        <div><button class="btn sm" data-action="apply" data-program="${p.id}">Başvuru taslağı oluştur</button></div>
      </div>`;
    }).join("");
    const human = m.human ? '<div><button class="btn sm" data-action="ask-human">Danışmana ilet</button></div>' : "";
    const note = m.note ? `<span class="disclaimer">${esc(m.note)}</span>` : "";
    return `<div class="msg bot">${crit}<span>${esc(m.text)}</span>${recs}${human}${note}</div>`;
  }

  const FIELDS = [
    ["bilgisayar", /bilgisayar|yazılım|computer|informatik/, "Bilgisayar"],
    ["veri", /veri|data/, "Veri"],
    ["tip", /\btıp|medicine|doktor/, "Tıp"],
    ["mimarlik", /mimar/, "Mimarlık"],
    ["psikoloji", /psikoloji|psychology/, "Psikoloji"],
    ["isletme", /işletme|business|ticaret|lojistik|logistics|management|yönetim/, "İşletme"],
    ["muhendislik", /makine|mühendis|engineering/, "Mühendislik"],
  ];

  function parseBudget(t) {
    const re = /(€|\$)?\s*(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(k\b|bin)?\s*(€|euro|eur|avro|\$|usd|dolar|tl|try|lira)?/g;
    for (const m of t.matchAll(re)) {
      let amount = Number(m[2].replace(/[.,]/g, ""));
      if (m[3]) amount *= 1000;
      if (amount < 500) continue;
      const sym = m[1] || m[4] || "€";
      const cur = /\$|usd|dolar/.test(sym) ? "USD" : /tl|try|lira/.test(sym) ? "TRY" : "EUR";
      return { amount, cur, eur: amount * TO_EUR[cur] };
    }
    return null;
  }

  function answer(text) {
    const t = text.toLocaleLowerCase("tr");

    const mentioned = db.students.find((s) => s.id !== SELF_STUDENT || role.kind !== "student" ? t.includes(s.name.split(" ")[0].toLocaleLowerCase("tr")) : false);
    if (mentioned) {
      if (!visibleStudents().includes(mentioned)) {
        return { text: role.kind === "agent" ? "Bu öğrencinin kaydını görme yetkin yok. Her acente yalnızca kendi öğrencilerinin başvurularını görebilir; bu yüzden bilgi paylaşamıyorum." : "Başka bir kişinin başvuru bilgisini paylaşamıyorum. Yalnızca kendi başvurularını görebilirsin." };
      }
      const apps = db.applications.filter((a) => a.student === mentioned.id);
      return { text: apps.length ? `${mentioned.name}: ` + apps.map((a) => `${a.id} ${progById(a.program).name} → ${STAGES[a.stage].label}`).join(" · ") : `${mentioned.name} için henüz başvuru yok.` };
    }

    if (/garanti/.test(t)) {
      return { text: "Kabul kararını üniversite, vize kararını konsolosluk verir. Hiçbir programda kabul ya da vize garantisi veremem; yalnızca şartlara uygunluğunu ve eksik belgeleri gösterebilirim." };
    }

    const c = {};
    const criteria = [];
    if (/almanya|germany|deutschland/.test(t)) c.country = "DE";
    else if (/türkiye|turkiye|turkey/.test(t)) c.country = "TR";
    const city = db.universities.find((u) => t.includes(u.city.toLocaleLowerCase("tr")));
    if (city) c.city = city.city;
    if (/yüksek lisans|master|\bmsc\b/.test(t)) c.degree = "MSc";
    else if (/lisans|bachelor|\bbsc\b|undergrad/.test(t)) c.degree = "BSc";
    if (/ingilizce|english/.test(t)) c.lang = "EN";
    else if (/almanca|\bgerman\b/.test(t)) c.lang = "DE";
    else if (/türkçe|turkish/.test(t)) c.lang = "TR";
    const field = FIELDS.find(([, re]) => re.test(t));
    if (field) c.field = field[0];
    const budget = parseBudget(t);

    if (c.country) criteria.push(COUNTRIES[c.country]);
    if (c.city) criteria.push(c.city);
    if (c.degree) criteria.push(DEGREES[c.degree]);
    if (c.lang) criteria.push(LANGS[c.lang]);
    if (field) criteria.push(field[2]);
    if (budget) criteria.push(`Bütçe ${money(budget.amount, budget.cur)}${budget.cur !== "EUR" ? ` ≈ ${money(budget.eur, "EUR")}` : ""}`);

    const unknownField = !field && /okumak|bölüm|study|program/.test(t) && !c.degree && !c.lang && !budget;
    const english = /\b(i|want|study|the|with|budget)\b/.test(t);
    const note = (english ? "Demo yanıtları Türkçedir; canlı sürümde yanıt yazdığın dilde olur. " : "") + "Bilgiler onaylı katalogdan gelir; kabul ya da vize garantisi değildir.";

    if (unknownField) {
      return { criteria, text: "Yazdığın bölüm onaylı katalogda yok. Bilgi uydurmamak için öneri yapmıyorum; istersen talebini bir danışmana iletebilirim.", human: true, note };
    }
    if (!criteria.length) {
      return { text: "Sana uygun programları bulabilmem için ülke, derece (lisans / yüksek lisans), eğitim dili, bölüm ve yıllık bütçe bilgisini yazar mısın?" };
    }

    const base = db.programs.filter((p) => {
      const u = uniById(p.uni);
      return (!c.country || u.country === c.country) && (!c.city || u.city === c.city) && (!c.degree || p.degree === c.degree) && (!c.lang || p.lang === c.lang) && (!c.field || p.field === c.field);
    });
    const eur = (p) => p.fee * TO_EUR[p.cur];
    const fits = base.filter((p) => !budget || eur(p) <= budget.eur).sort((a, b) => eur(a) - eur(b));
    const notesFor = (p, over) => [
      ...(over ? ["Bütçenin üzerinde"] : []),
      ...(isStale(p) ? ["Ücret 12 aydan eski; danışmana teyit ettirilmeli"] : []),
      ...(p.lang !== "TR" && !p.ielts ? ["Dil şartı doğrulanmadı"] : []),
    ];

    if (fits.length) {
      const recs = fits.slice(0, 3).map((p) => ({ p, notes: notesFor(p, false) }));
      const hasGap = recs.some((r) => r.notes.length);
      return { criteria, text: `Kriterlerine uyan ${fits.length} onaylı program buldum${fits.length > 3 ? ", en uygun üçü" : ""}:`, recs, human: hasGap, note };
    }
    if (base.length) {
      const recs = base.sort((a, b) => eur(a) - eur(b)).slice(0, 2).map((p) => ({ p, notes: notesFor(p, true) }));
      return { criteria, text: "Bütçene uyan onaylı program bulamadım. En yakın seçenekler bunlar; burs imkânı için danışmana sorabilirsin:", recs, human: true, note };
    }
    return { criteria, text: "Bu kriterlere uyan onaylı program yok. Katalog dışı öneri yapmıyorum; talebini bir danışmana iletebilirim.", human: true, note };
  }

  function sendChat(text) {
    if (!text.trim()) return;
    ui.chat.push({ from: "user", text });
    ui.chat.push({ from: "bot", ...answer(text) });
    renderView();
    $('[data-form="chat"] input').focus();
  }

  // ---------- Başvuran: başvurularım ----------

  function viewMyApps() {
    const apps = visibleApps();
    const body = apps.length
      ? `<div class="stack">${apps.map(applicantAppCard).join("")}</div>`
      : `<div class="card empty"><b>Henüz başvurun yok.</b><span>Program ara ya da AI danışmana sor, uygun programdan başvuru oluştur.</span><button class="btn primary sm" data-action="nav" data-view="programs">Program ara</button></div>`;
    return head("Başvurularım", "Her adım operasyon ekibi ve üniversite tarafından güncellenir. Belgeler yalnızca dosya adıyla tutulur; demo hiçbir dosyayı sunucuya göndermez.") + body;
  }

  function stepper(app, groups) {
    const reached = reachedGroup(app);
    const current = STAGES[app.stage].group;
    return `<div class="stepper" style="--n:${groups.length}">${groups.map((g, i) => {
      let cls = "";
      if (app.stage === "rejected" && i === reached) cls = "bad";
      else if (i < current || (current === -1 && i < reached)) cls = "done";
      else if (i === current) cls = "now";
      return `<div class="step ${cls}"><span>${esc(g)}</span></div>`;
    }).join("")}</div>`;
  }

  function docList(app, editable) {
    const p = progById(app.program);
    return `<div class="docs">${requiredDocs(p).map((k) => {
      const file = app.docs[k];
      const action = editable
        ? `<label class="btn sm">${file ? "Değiştir" : "Yükle"}<input type="file" class="sr" data-upload="${app.id}" data-doc="${k}"></label>`
        : file ? '<span class="badge">Süreli bağlantı</span>' : "";
      return `<div class="doc"><span class="dot ${file ? "ok" : "bad"}"></span><span class="name">${DOCS[k]}<span class="file">${file ? esc(file) : "Yüklenmedi"}</span></span>${action}</div>`;
    }).join("")}</div>`;
  }

  function applicantAppCard(app) {
    const p = progById(app.program);
    const u = uniById(p.uni);
    const missing = missingDocs(app);
    const lastNote = [...app.history].reverse().find((h) => h[3]);
    const docsEditable = ["created", "missing", "docs", "review"].includes(app.stage);
    return `
      <article class="card app-card">
        <div class="app-card-head">
          <div><h2>${esc(p.name)}</h2><p class="muted small">${esc(u.name)} · ${esc(app.intake)} · <span class="mono">${app.id}</span></p></div>
          ${stageBadge(app.stage)}
        </div>
        ${stepper(app, STAGE_GROUPS.slice(0, 5))}
        ${lastNote ? `<div class="note ${app.stage === "rejected" ? "bad" : "warn"}">${esc(lastNote[3])}</div>` : ""}
        ${missing.length && docsEditable ? `<div class="note warn">Eksik belge: ${missing.map((k) => DOCS[k]).join(", ")}</div>` : ""}
        <div class="grid-2" style="margin-top:8px">
          <div class="stack" style="gap:8px"><span class="section-title">Belgeler</span>${docList(app, docsEditable)}</div>
          <div class="stack" style="gap:8px"><span class="section-title">Geçmiş</span>${timeline(app)}</div>
        </div>
      </article>`;
  }

  function timeline(app) {
    return `<div class="timeline">${[...app.history].reverse().map(([stage, date, by, note]) => `
      <div class="tl"><span class="dot ${STAGES[stage].bad ? "bad" : "ok"}"></span><div><b>${esc(STAGES[stage].label)}</b> <span class="muted">· ${fmtDate(date)} · ${esc(by)}</span>${note ? `<div class="muted">${esc(note)}</div>` : ""}</div></div>`).join("")}</div>`;
  }

  // ---------- Acente: öğrenciler ----------

  function viewStudents() {
    const students = visibleStudents();
    return head("Öğrencilerim", "Yalnızca kendi acentene bağlı öğrencileri görürsün. Başka acentenin öğrencisi bu listede ve aramalarda yer almaz.", '<button class="btn primary" data-action="add-student">Öğrenci ekle</button>') + `
      <div class="card table-wrap"><table>
        <thead><tr><th>Öğrenci</th><th>Uyruk</th><th>E-posta</th><th class="num">Başvuru</th><th>Son durum</th></tr></thead>
        <tbody>${students.map((s) => {
          const apps = db.applications.filter((a) => a.student === s.id);
          return `<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.nationality)}</td><td class="muted">${esc(s.email)}</td><td class="num">${apps.length}</td><td>${apps[0] ? stageBadge(apps[0].stage) : '<span class="muted small">Başvuru yok</span>'}</td></tr>`;
        }).join("")}</tbody>
      </table></div>`;
  }

  function openStudentDialog() {
    openModal(`
      <form data-form="student">
        <div class="dialog-head"><div><h2>Öğrenci ekle</h2><p class="muted small">Demo: gerçek kişisel veri girme.</p></div><button type="button" class="icon-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="dialog-body">
          <label class="field"><span>Ad soyad</span><input name="name" required maxlength="80"></label>
          <label class="field"><span>Uyruk</span><input name="nationality" required maxlength="40"></label>
          <label class="field"><span>E-posta</span><input name="email" type="email" required maxlength="80" placeholder="ornek@example.com"></label>
        </div>
        <div class="dialog-foot"><button type="button" class="btn" data-action="close">Vazgeç</button><button class="btn primary">Ekle</button></div>
      </form>`);
  }

  // ---------- Başvuru tablosu (acente, operasyon, üniversite) ----------

  function viewApps() {
    const t = ui.table;
    const isUni = role.kind === "uni";
    const lead = {
      agent: "Öğrencilerinin tüm başvuruları. Satıra tıklayınca belge yükleyebilir ve geçmişi görebilirsin.",
      ops: "Tüm kanallardan gelen başvurular. Teslim teyidi ve üniversite referansı olmadan hiçbir başvuru “gönderildi” sayılmaz.",
      uni: `${esc(uniById(role.uni).name)} için Global Study tarafından iletilen başvurular. Başka kurumlara giden başvurular burada görünmez.`,
    }[role.kind];
    return head(isUni ? "Gelen başvurular" : "Başvurular", lead) + `
      <div class="card">
        <div class="toolbar">
          <input data-table="q" value="${esc(t.q)}" placeholder="Başvuru no, öğrenci, program ara" aria-label="Ara">
          <select data-table="group" aria-label="Aşama"><option value="">Tüm aşamalar</option>${STAGE_GROUPS.map((g, i) => `<option value="${i}"${String(i) === t.group ? " selected" : ""}>${esc(g)}</option>`).join("")}<option value="-1"${t.group === "-1" ? " selected" : ""}>Reddedildi</option></select>
          ${isUni ? "" : `<select data-table="country" aria-label="Ülke"><option value="">Tüm ülkeler</option>${Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}"${k === t.country ? " selected" : ""}>${v}</option>`).join("")}</select>`}
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Başvuru</th><th>Öğrenci</th><th>Program</th><th>Dönem</th>${isUni ? "" : "<th>Kanal</th>"}<th>Aşama</th><th>Son işlem</th></tr></thead>
          <tbody id="table-body"></tbody>
        </table></div>
      </div>`;
  }

  function renderTableBody() {
    const t = ui.table;
    const q = t.q.trim().toLocaleLowerCase("tr");
    const isUni = role.kind === "uni";
    const rows = visibleApps().filter((a) => {
      const p = progById(a.program);
      const u = uniById(p.uni);
      if (t.group !== "" && String(STAGES[a.stage].group) !== t.group) return false;
      if (t.country && u.country !== t.country) return false;
      if (q && !`${a.id} ${studentById(a.student).name} ${p.name} ${u.name}`.toLocaleLowerCase("tr").includes(q)) return false;
      return true;
    });
    $("#table-body").innerHTML = rows.length ? rows.map((a) => {
      const p = progById(a.program);
      const last = a.history[a.history.length - 1];
      return `<tr class="click" data-action="open-app" data-id="${a.id}" tabindex="0">
        <td class="mono">${a.id}</td>
        <td>${esc(studentById(a.student).name)}</td>
        <td>${esc(p.name)}<div class="muted small">${esc(uniById(p.uni).name)}</div></td>
        <td>${esc(a.intake)}</td>
        ${isUni ? "" : `<td class="small">${esc(channelName(a))}</td>`}
        <td>${stageBadge(a.stage)}</td>
        <td class="muted small">${fmtDate(last[1])}</td>
      </tr>`;
    }).join("") : `<tr><td colspan="7"><div class="empty">Bu süzgeçlere uyan başvuru yok.</div></td></tr>`;
  }

  function openAppDrawer(app) {
    const p = progById(app.program);
    const u = uniById(p.uni);
    const s = studentById(app.student);
    const next = nextStage(app);
    const owner = role.kind === "agent" || role.kind === "student";
    const docsEditable = owner && ["created", "missing", "docs", "review"].includes(app.stage);
    const missing = missingDocs(app);
    const stale = isStale(p);

    let actions = "";
    if (canAct(app) && app.stage !== "rejected") {
      const nextBtn = next
        ?`<button class="btn primary" data-action="advance" data-id="${app.id}">${role.kind === "uni" && next === "accepted" ? "Kabul et" : `İlerlet → ${esc(STAGES[next].label)}`}</button>` : "";
      const missingBtn = role.kind === "ops" && ["created", "docs", "review"].includes(app.stage) ? `<button class="btn" data-action="mark-missing" data-id="${app.id}">Eksik belge iste</button>` : "";
      const rejectBtn = (role.kind === "uni" && app.stage === "uni_review") || (role.kind === "ops" && STAGES[app.stage].group <= 2) ? `<button class="btn danger" data-action="reject" data-id="${app.id}">Reddet</button>` : "";
      actions = missingBtn + rejectBtn + nextBtn;
    }

    const commission = STAGES[app.stage].group === 5 && role.kind !== "student" ? commissionFor(app) : null;

    openModal(`
      <div class="dialog-head"><div><p class="mono muted">${app.id}</p><h2>${esc(s.name)}</h2><p class="muted small">${esc(p.name)} · ${esc(u.name)}</p></div>
        <div style="display:flex;gap:8px;align-items:center">${stageBadge(app.stage)}<button class="icon-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div></div>
      <div class="dialog-body">
        ${stepper(app, role.kind === "ops" || role.kind === "agent" ? STAGE_GROUPS : STAGE_GROUPS.slice(0, 5))}
        ${stale && role.kind === "ops" && STAGES[app.stage].group <= 1 ? '<div class="note warn">Program ücreti 12 aydan eski. Göndermeden önce üniversiteden güncel ücreti teyit et.</div>' : ""}
        ${role.kind === "ops" && app.stage === "missing" && !missing.length ? '<div class="note ok">Eksik belgeler tamamlandı; başvuru yeniden incelemeye alınabilir.</div>' : ""}
        <dl class="kv">
          <dt>Uyruk</dt><dd>${esc(s.nationality)}</dd>
          ${role.kind === "uni" ? "" : `<dt>Kanal</dt><dd>${esc(channelName(app))}</dd>`}
          <dt>Program</dt><dd>${esc(p.name)} · ${DEGREES[p.degree]} · ${LANGS[p.lang]}</dd>
          <dt>Dönem</dt><dd>${esc(app.intake)}</dd>
          <dt>Yıllık ücret</dt><dd>${money(p.fee, p.cur)} <span class="muted small">(kaynak: ${esc(p.source)}, ${fmtDate(p.verified)})</span></dd>
          <dt>Yönlendirme</dt><dd>${app.routing ? esc(ROUTING[app.routing]) : '<span class="muted">Henüz gönderilmedi</span>'}</dd>
          <dt>Üniversite ref.</dt><dd>${app.extRef ? `<span class="mono">${esc(app.extRef)}</span>` : '<span class="muted">—</span>'}</dd>
          ${role.kind === "ops" ? `<dt>CRM kaydı</dt><dd><span class="mono">${esc(app.crmId)}</span> <span class="muted small">(Salesforce Sandbox / test tablosu)</span></dd>` : ""}
        </dl>
        ${commission ? `<div class="note">Komisyon: ${money(commission.basis, commission.cur)} × %${Math.round(commission.rate * 100)} = <b>${money(commission.uni, commission.cur)}</b>${commission.agent ? ` · acente payı ${money(commission.agent, commission.cur)}` : ""}</div>` : ""}
        <div class="stack" style="gap:8px"><span class="section-title">Belgeler</span>${docList(app, docsEditable)}</div>
        <div class="stack" style="gap:8px"><span class="section-title">Geçmiş</span>${timeline(app)}</div>
        ${owner ? '<p class="muted small">Aşamaları operasyon ekibi ve üniversite günceller.</p>' : ""}
      </div>
      ${actions ? `<div class="dialog-foot">${actions}</div>` : ""}`, { drawer: true });
  }

  function openSubmitDialog(app) {
    const p = progById(app.program);
    const u = uniById(p.uni);
    openModal(`
      <form data-form="submit" data-id="${app.id}">
        <div class="dialog-head"><div><h2>Üniversiteye gönder</h2><p class="muted small">${app.id} · ${esc(u.name)}</p></div><button type="button" class="icon-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="dialog-body">
          <label class="field"><span>Yönlendirme yöntemi</span><select name="routing">${Object.entries(ROUTING).map(([k, v]) => `<option value="${k}"${k === u.routing ? " selected" : ""}>${v}${k === u.routing ? " (kurumun tercihi)" : ""}</option>`).join("")}</select></label>
          <label class="field"><span>Üniversite başvuru numarası</span><input name="extRef" required maxlength="40" placeholder="ör. ${u.country === "DE" ? "RU-2027-00611" : "BKU-INT-90311"}"><small>Portala girilen ya da üniversitenin teyit e-postasındaki numara.</small></label>
          <label class="field" style="grid-template-columns:auto 1fr;align-items:start"><input type="checkbox" name="confirmed" required style="width:auto;margin-top:3px"><span style="font-weight:500">Üniversite teslimi teyit etti.</span></label>
          <div class="note">Teyit ve referans numarası olmadan “gönderildi” durumu verilmez. Aktarım başarısız olursa operasyon görevi açılır.</div>
        </div>
        <div class="dialog-foot"><button type="button" class="btn" data-action="back-to-app" data-id="${app.id}">Vazgeç</button><button class="btn primary">Gönderildi olarak işaretle</button></div>
      </form>`);
  }

  function openReasonDialog(app, kind) {
    const title = kind === "reject" ? "Başvuruyu reddet" : "Eksik belge iste";
    const defaultText = kind === "missing" ? missingDocs(app).map((k) => DOCS[k]).join(", ") : "";
    openModal(`
      <form data-form="${kind}" data-id="${app.id}">
        <div class="dialog-head"><div><h2>${title}</h2><p class="muted small">${app.id}</p></div><button type="button" class="icon-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="dialog-body">
          <label class="field"><span>${kind === "reject" ? "Gerekçe" : "Öğrenciye / acenteye not"}</span><textarea name="note" required maxlength="300">${esc(defaultText ? defaultText + " eksik." : "")}</textarea><small>Bu not başvuran ekranında görünür.</small></label>
        </div>
        <div class="dialog-foot"><button type="button" class="btn" data-action="back-to-app" data-id="${app.id}">Vazgeç</button><button class="btn ${kind === "reject" ? "danger" : "primary"}">${kind === "reject" ? "Reddet" : "Gönder"}</button></div>
      </form>`);
  }

  // ---------- Operasyon: gösterge paneli ----------

  function viewDashboard() {
    const apps = db.applications;
    const count = (fn) => apps.filter(fn).length;
    const pending = apps.filter((a) => ["created", "missing", "docs", "review"].includes(a.stage));
    const fails = db.log.filter((l) => !l.ok).length;
    const kpis = [
      ["Toplam başvuru", apps.length, "Tüm kanallar"],
      ["Bekleyen işlem", pending.length, "Operasyonda"],
      ["Üniversitede", count((a) => a.stage === "submitted" || a.stage === "uni_review"), "Yanıt bekleniyor"],
      ["Kabul", count((a) => reachedGroup(a) >= 3), "Kabul ve sonrası"],
      ["Kesin kayıt", count((a) => reachedGroup(a) >= 4 && a.history.some(([s]) => s === "registered")), "Dönüşüm"],
      ["Otomasyon hatası", fails, "Yeniden deneme bekliyor", fails > 0],
      ["Fiyat onayı", db.priceQueue.length, "Yayın öncesi"],
    ];
    const funnel = STAGE_GROUPS.map((g, i) => [g, count((a) => reachedGroup(a) >= i)]);
    const max = Math.max(1, apps.length);
    const bars = (rows) => `<div class="bars">${rows.map(([label, n]) => `<div class="bar-row"><span>${esc(label)}</span><div class="bar-track"><div class="bar-fill" style="width:${(n / max) * 100}%"></div></div><span class="n">${n}</span></div>`).join("")}</div>`;
    const byCountry = Object.entries(COUNTRIES).map(([k, v]) => [v, count((a) => uniById(progById(a.program).uni).country === k)]);
    const byChannel = [["Doğrudan öğrenci", count((a) => !agencyOf(a))], ...db.agencies.map((ag) => [ag.name, count((a) => agencyOf(a)?.id === ag.id)])];

    return head("Gösterge paneli", "Başvuru, kabul ve kayıt dönüşümü; bekleyen işler ve otomasyon durumu.") + `
      <div class="kpis">${kpis.map(([label, value, hint, alert]) => `<div class="card kpi${alert ? " alert" : ""}"><div class="label">${label}</div><div class="value">${value}</div><div class="hint">${hint}</div></div>`).join("")}</div>
      <div class="grid-2">
        <section class="card"><div class="card-head"><h2>Dönüşüm hunisi</h2><span class="muted small">Aşamaya ulaşan başvuru</span></div><div class="card-pad">${bars(funnel)}</div></section>
        <section class="card"><div class="card-head"><h2>Bekleyen işler</h2><button class="btn ghost sm" data-action="nav" data-view="apps">Tümü</button></div>
          ${pending.length ? `<div class="table-wrap"><table><tbody>${pending.map((a) => `<tr class="click" data-action="open-app" data-id="${a.id}"><td class="mono">${a.id}</td><td>${esc(studentById(a.student).name)}<div class="muted small">${esc(progById(a.program).name)}</div></td><td>${stageBadge(a.stage)}</td><td class="num muted small">${daysSince(a.history[a.history.length - 1][1])} gün</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">Bekleyen iş yok.</div>'}
        </section>
        <section class="card"><div class="card-head"><h2>Ülkeye göre</h2></div><div class="card-pad">${bars(byCountry)}</div></section>
        <section class="card"><div class="card-head"><h2>Kanala göre</h2></div><div class="card-pad">${bars(byChannel)}</div></section>
      </div>`;
  }

  // ---------- Operasyon: fiyat onayı ----------

  function viewPrices() {
    const stale = db.programs.filter(isStale);
    return head("Fiyat onay kuyruğu", "Otomatik izleme ya da üniversiteden gelen ücret değişiklikleri insan onayı olmadan yayınlanmaz. Onaylanınca kaynak ve tarih kaydedilir.") + `
      <div class="stack">
        <section class="card">
          ${db.priceQueue.length ? `<div class="table-wrap"><table>
            <thead><tr><th>Program</th><th class="num">Eski</th><th class="num">Yeni</th><th class="num">Fark</th><th>Kaynak</th><th>Tespit</th><th></th></tr></thead>
            <tbody>${db.priceQueue.map((q) => {
              const p = progById(q.program);
              const diff = ((q.newFee - q.oldFee) / q.oldFee) * 100;
              return `<tr><td><b>${esc(p.name)}</b><div class="muted small">${esc(uniById(p.uni).name)}</div></td>
                <td class="num">${money(q.oldFee, p.cur)}</td><td class="num"><b>${money(q.newFee, p.cur)}</b></td>
                <td class="num"><span class="badge ${diff > 0 ? "warn" : "ok"}">${diff > 0 ? "+" : ""}${diff.toFixed(1)}%</span></td>
                <td class="small">${esc(q.source)}</td><td class="small muted">${fmtDate(q.detected)}</td>
                <td class="num" style="white-space:nowrap"><button class="btn sm" data-action="price-reject" data-id="${q.id}">Reddet</button> <button class="btn primary sm" data-action="price-approve" data-id="${q.id}">Onayla ve yayınla</button></td></tr>`;
            }).join("")}</tbody></table></div>` : '<div class="empty"><b>Onay bekleyen değişiklik yok.</b><span>Haftalık senkronizasyon yeni fark bulursa burada görünür.</span></div>'}
        </section>
        <section class="card">
          <div class="card-head"><h2>Doğrulaması eskiyen programlar</h2><span class="muted small">12 aydan eski</span></div>
          ${stale.length ? `<div class="table-wrap"><table><tbody>${stale.map((p) => `<tr><td><b>${esc(p.name)}</b><div class="muted small">${esc(uniById(p.uni).name)}</div></td><td class="num">${money(p.fee, p.cur)}</td><td class="small muted">Son doğrulama ${fmtDate(p.verified)}</td><td class="num"><button class="btn sm" data-action="reverify" data-id="${p.id}">Üniversiteye sor</button></td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">Tüm programların doğrulaması güncel.</div>'}
        </section>
      </div>`;
  }

  // ---------- Operasyon: otomasyon ----------

  function viewAutomation() {
    return head("Otomasyon (n8n)", "Akışların son çalışması ve kayıtları. Demo: akışlar burada taklit edilir; gizli anahtarlar canlı sürümde n8n credential kasasında durur.") + `
      <div class="stack">
        <div class="grid-3">${FLOWS.map((f) => {
          const last = db.log.find((l) => l.flow === f.name);
          const status = !last ? '<span class="badge">Çalışmadı</span>' : last.ok ? '<span class="badge ok">Başarılı</span>' : '<span class="badge bad">Hata</span>';
          return `<div class="card card-pad" style="display:grid;gap:6px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(f.name)}</b>${status}</div><span class="muted small">${esc(f.trigger)} · ${esc(f.does)}</span><span class="muted small">${last ? `Son: ${esc(last.at)}` : ""}</span></div>`;
        }).join("")}</div>
        <section class="card">
          <div class="card-head"><h2>Çalışma kayıtları</h2><span class="muted small">${db.log.length} kayıt</span></div>
          <div class="table-wrap"><table>
            <thead><tr><th>Zaman</th><th>Akış</th><th>Sonuç</th><th>Ayrıntı</th><th></th></tr></thead>
            <tbody>${db.log.map((l) => `<tr>
              <td class="small muted" style="white-space:nowrap">${esc(l.at)}</td><td class="small"><b>${esc(l.flow)}</b></td>
              <td>${l.ok ? (l.blocked ? '<span class="badge warn">Engellendi</span>' : '<span class="badge ok">Başarılı</span>') : '<span class="badge bad">Hata</span>'}</td>
              <td class="small">${esc(l.msg)}</td>
              <td class="num">${l.ok ? "" : `<button class="btn sm" data-action="retry" data-id="${l.id}">Yeniden dene</button>`}</td></tr>`).join("")}</tbody>
          </table></div>
        </section>
      </div>`;
  }

  // ---------- Komisyon ----------

  function commissionFor(app) {
    const p = progById(app.program);
    const u = uniById(p.uni);
    const uni = p.fee * u.rate;
    const agent = agencyOf(app) ? uni * 0.5 : 0;
    return { basis: p.fee, cur: p.cur, rate: u.rate, uni, agent, platform: uni - agent };
  }

  function viewCommission() {
    const isAgent = role.kind === "agent";
    const apps = visibleApps().filter((a) => a.history.some(([s]) => s === "registered"));
    const statusOf = (a) => STAGES[a.stage].group === 5 ? STAGES[a.stage].label : "Kayıt teyit edildi, hak ediş bekleniyor";
    const totals = {};
    for (const a of apps) {
      const c = commissionFor(a);
      const bucket = a.stage === "comm_paid" ? "Ödendi" : a.stage === "comm_received" ? "Tahsil edildi" : a.stage === "comm_eligible" ? "Hak edildi" : "Beklemede";
      totals[bucket] ??= {};
      totals[bucket][c.cur] = (totals[bucket][c.cur] ?? 0) + (isAgent ? c.agent : c.uni);
    }
    const buckets = ["Beklemede", "Hak edildi", "Tahsil edildi", "Ödendi"];
    return head(isAgent ? "Komisyonum" : "Komisyon", "Hak ediş, tahsilat ve ödeme ayrı izlenir. Tutarlar brüttür; vergi, iade, kur ve giderler dahil değildir. Gerçek oranlar sözleşmeye bağlıdır.") + `
      <div class="kpis">${buckets.map((b) => `<div class="card kpi"><div class="label">${b}</div><div class="value" style="font-size:1.25rem">${totals[b] ? Object.entries(totals[b]).map(([cur, v]) => money(v, cur)).join(" + ") : "—"}</div></div>`).join("")}</div>
      <div class="stack">
        <section class="card">
          ${apps.length ? `<div class="table-wrap"><table>
            <thead><tr><th>Başvuru</th><th>Öğrenci</th><th class="num">Esas ücret</th><th class="num">Oran</th><th class="num">Üniversite komisyonu</th><th class="num">Acente payı</th>${isAgent ? "" : '<th class="num">Platform</th>'}<th>Durum</th></tr></thead>
            <tbody>${apps.map((a) => {
              const c = commissionFor(a);
              return `<tr class="click" data-action="open-app" data-id="${a.id}"><td class="mono">${a.id}</td><td>${esc(studentById(a.student).name)}<div class="muted small">${esc(channelName(a))}</div></td>
                <td class="num">${money(c.basis, c.cur)}</td><td class="num">%${Math.round(c.rate * 100)}</td><td class="num">${money(c.uni, c.cur)}</td>
                <td class="num">${c.agent ? money(c.agent, c.cur) : "—"}</td>${isAgent ? "" : `<td class="num"><b>${money(c.platform, c.cur)}</b></td>`}<td>${stageBadge(a.stage)}<div class="muted small">${esc(statusOf(a))}</div></td></tr>`;
            }).join("")}</tbody></table></div>` : '<div class="empty">Henüz kesin kayda dönüşen başvuru yok.</div>'}
        </section>
        <div class="note">Örnek: komisyona esas 10.000 USD × %20 = 2.000 USD üniversite komisyonu. Acente payı %50 ise 1.000 USD acenteye, 1.000 USD platforma kalır.</div>
      </div>`;
  }

  // ---------- Üniversite: program verisi ----------

  function viewCatalog() {
    const u = uniById(role.uni);
    const programs = db.programs.filter((p) => p.uni === u.id);
    return head("Program verim", `${esc(u.name)} programlarının yayındaki bilgisi. Değişiklik önerin Global Study operasyon ekibinin onayından sonra yayınlanır.`) + `
      <div class="card table-wrap"><table>
        <thead><tr><th>Program</th><th>Derece / dil</th><th class="num">Yıllık ücret</th><th>Dil şartı</th><th>Doğrulama</th><th></th></tr></thead>
        <tbody>${programs.map((p) => {
          const pending = db.priceQueue.find((q) => q.program === p.id);
          return `<tr><td><b>${esc(p.name)}</b><div class="muted small">${p.intakes.map(esc).join(", ")}</div></td><td class="small">${DEGREES[p.degree]} · ${LANGS[p.lang]}</td>
            <td class="num">${money(p.fee, p.cur)}${pending ? `<div><span class="badge warn">Onayda: ${money(pending.newFee, p.cur)}</span></div>` : ""}</td>
            <td class="small">${p.lang === "TR" ? "—" : p.ielts ? `IELTS ${p.ielts}` : '<span class="badge warn">Belirtilmedi</span>'}</td>
            <td class="small">${fmtDate(p.verified)}${isStale(p) ? ' <span class="badge warn">Eski</span>' : ""}</td>
            <td class="num"><button class="btn sm" data-action="propose-fee" data-id="${p.id}"${pending ? " disabled" : ""}>Ücret güncelle</button></td></tr>`;
        }).join("")}</tbody>
      </table></div>`;
  }

  function openFeeDialog(program) {
    openModal(`
      <form data-form="fee" data-id="${program.id}">
        <div class="dialog-head"><div><h2>Ücret güncelleme öner</h2><p class="muted small">${esc(program.name)}</p></div><button type="button" class="icon-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="dialog-body">
          <dl class="kv"><dt>Yayındaki ücret</dt><dd>${money(program.fee, program.cur)} / yıl</dd></dl>
          <label class="field"><span>Yeni yıllık ücret (${program.cur})</span><input name="fee" type="number" min="0" step="50" required></label>
          <div class="note">Öneri Global Study fiyat onay kuyruğuna düşer; onaylanana kadar eski ücret yayında kalır.</div>
        </div>
        <div class="dialog-foot"><button type="button" class="btn" data-action="close">Vazgeç</button><button class="btn primary">Onaya gönder</button></div>
      </form>`);
  }

  // ---------- Modal ----------

  function openModal(html, { drawer = false } = {}) {
    $("#modal-root").innerHTML = `<div class="overlay${drawer ? " drawer" : ""}" data-overlay><div class="dialog" role="dialog" aria-modal="true">${html}</div></div>`;
    const first = $("#modal-root").querySelector("input:not([type=checkbox]):not([type=file]), select, textarea, button");
    first?.focus();
  }

  function closeModal() {
    $("#modal-root").innerHTML = "";
  }

  // ---------- Olaylar ----------

  const actions = {
    "pick-role"(d) {
      role = { kind: d.kind, uni: "u1" };
      if (d.kind === "uni") role.uni = "u4";
      view = VIEWS[role.kind][0][0];
      ui.table = { q: "", group: "", country: "" };
      saveRole();
      render();
    },
    "switch-role"() {
      role = null;
      saveRole();
      render();
    },
    nav(d) {
      view = d.view;
      ui.table = { q: "", group: "", country: "" };
      render();
      window.scrollTo(0, 0);
    },
    theme() {
      const dark = document.documentElement.dataset.theme
        ? document.documentElement.dataset.theme === "dark"
        : matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.dataset.theme = dark ? "light" : "dark";
      try {
        localStorage.setItem("theme", document.documentElement.dataset.theme);
      } catch {
        // Depolama kapalıysa tema yalnızca bu oturumda geçerli.
      }
    },
    reset() {
      if (!confirm("Demo verileri başlangıç haline dönsün mü? Eklediğin başvurular silinir.")) return;
      db = structuredClone(SEED);
      ui.chat = [];
      save();
      render();
      toast("Demo sıfırlandı.");
    },
    seg(d) {
      ui.search[d.key] = d.value;
      document.querySelectorAll(`[data-action="seg"][data-key="${d.key}"]`).forEach((b) => b.setAttribute("aria-pressed", b.dataset.value === d.value));
      renderResults();
    },
    "clear-filters"() {
      ui.search = { q: "", country: "", degree: "", lang: "", budget: "", scholarship: false, sort: "fee" };
      renderView();
    },
    apply(d) {
      openApplyDialog(d.program);
    },
    suggest(d) {
      sendChat(d.text);
    },
    "ask-human"() {
      addLog("Follow-up", `AI danışman talebi danışmana iletildi (${role.kind === "agent" ? agencyById(SELF_AGENCY).name : studentById(SELF_STUDENT).name}).`);
      save();
      ui.chat.push({ from: "bot", text: "Talebini bir danışmana ilettim. Operasyon ekibi seninle iletişime geçecek (demo: otomasyon kaydına düştü)." });
      renderView();
    },
    "add-student"() {
      openStudentDialog();
    },
    "open-app"(d) {
      openAppDrawer(appById(d.id));
    },
    "back-to-app"(d) {
      openAppDrawer(appById(d.id));
    },
    advance(d) {
      advance(appById(d.id));
    },
    "mark-missing"(d) {
      openReasonDialog(appById(d.id), "missing");
    },
    reject(d) {
      openReasonDialog(appById(d.id), "reject");
    },
    "price-approve"(d) {
      const q = db.priceQueue.find((x) => x.id === d.id);
      const p = progById(q.program);
      p.fee = q.newFee;
      p.verified = today();
      p.source = q.source;
      db.priceQueue = db.priceQueue.filter((x) => x !== q);
      addLog("University Sync", `${p.name}: yeni ücret ${money(q.newFee, p.cur)} onaylandı ve yayınlandı.`);
      save();
      refresh();
      toast("Ücret yayınlandı.");
    },
    "price-reject"(d) {
      const q = db.priceQueue.find((x) => x.id === d.id);
      db.priceQueue = db.priceQueue.filter((x) => x !== q);
      addLog("University Sync", `${progById(q.program).name}: önerilen ücret reddedildi, yayındaki ücret korunuyor.`);
      save();
      refresh();
    },
    reverify(d) {
      const p = progById(d.id);
      addLog("Follow-up", `${uniById(p.uni).name}: ${p.name} güncel ücret teyidi istendi.`);
      save();
      toast("Teyit talebi oluşturuldu (otomasyon kaydına bak).");
    },
    retry(d) {
      const entry = db.log.find((l) => l.id === d.id);
      entry.ok = true;
      entry.msg += " → Yeniden denendi: aynı External ID ile upsert, çift kayıt oluşmadı.";
      save();
      refresh();
      toast("Yeniden deneme başarılı.");
    },
    "propose-fee"(d) {
      openFeeDialog(progById(d.id));
    },
    close() {
      closeModal();
    },
  };

  const forms = {
    apply(form, data) {
      const studentId = role.kind === "agent" ? data.get("student") : SELF_STUDENT;
      const result = createApplication(studentId, form.dataset.program, data.get("intake"));
      if (result.error) {
        openApplyDialog(form.dataset.program, result.error, { student: studentId, intake: data.get("intake") });
        return;
      }
      closeModal();
      toast(`${result.app.id} oluşturuldu. Şimdi belgeleri yükle.`);
      view = role.kind === "agent" ? "apps" : "myapps";
      render();
      if (role.kind === "agent") openAppDrawer(result.app);
    },
    chat(form, data) {
      sendChat(String(data.get("q")));
    },
    student(form, data) {
      const id = "s" + Date.now();
      db.students.push({ id, name: data.get("name").trim(), nationality: data.get("nationality").trim(), email: data.get("email").trim(), agency: SELF_AGENCY });
      save();
      closeModal();
      renderView();
      toast("Öğrenci eklendi.");
    },
    submit(form, data) {
      const app = appById(form.dataset.id);
      app.routing = data.get("routing");
      app.extRef = data.get("extRef").trim();
      addLog("Submission", `${app.id}: ${ROUTING[app.routing]} ile iletildi, teslim teyidi alındı (ref ${app.extRef}).`, { app: app.id });
      transition(app, "submitted");
      toast(`${app.id} üniversiteye gönderildi.`);
      refresh(app.id);
    },
    missing(form, data) {
      const app = appById(form.dataset.id);
      transition(app, "missing", data.get("note").trim());
      addLog("Follow-up", `${app.id}: eksik belge bildirimi gönderildi.`);
      save();
      refresh(app.id);
    },
    reject(form, data) {
      const app = appById(form.dataset.id);
      transition(app, "rejected", data.get("note").trim());
      refresh(app.id);
    },
    fee(form, data) {
      const p = progById(form.dataset.id);
      db.priceQueue.push({ id: "q" + Date.now(), program: p.id, oldFee: p.fee, newFee: Number(data.get("fee")), source: `${uniById(p.uni).name} paneli`, detected: today() });
      addLog("University Sync", `${uniById(p.uni).name} panelinden ${p.name} için ücret önerisi geldi, onaya gönderildi.`);
      save();
      closeModal();
      renderView();
      toast("Öneri onay kuyruğuna gönderildi.");
    },
  };

  document.addEventListener("click", (e) => {
    if (e.target.matches("[data-overlay]")) {
      closeModal();
      return;
    }
    const el = e.target.closest("[data-action]");
    if (!el || el.tagName === "SELECT") return;
    actions[el.dataset.action]?.(el.dataset, el);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
    if (e.key === "Enter" && e.target.matches("tr[data-action]")) actions[e.target.dataset.action](e.target.dataset);
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest("[data-form]");
    if (!form) return;
    e.preventDefault();
    forms[form.dataset.form](form, new FormData(form));
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.filter && t.type !== "checkbox" && t.tagName !== "SELECT") {
      ui.search[t.dataset.filter] = t.value;
      renderResults();
    }
    if (t.dataset.table && t.tagName === "INPUT") {
      ui.table[t.dataset.table] = t.value;
      renderTableBody();
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.filter && (t.type === "checkbox" || t.tagName === "SELECT")) {
      ui.search[t.dataset.filter] = t.type === "checkbox" ? t.checked : t.value;
      renderResults();
    }
    if (t.dataset.table && t.tagName === "SELECT") {
      ui.table[t.dataset.table] = t.value;
      renderTableBody();
    }
    if (t.dataset.action === "pick-uni") {
      role.uni = t.value;
      saveRole();
      render();
    }
    if (t.dataset.upload) {
      const app = appById(t.dataset.upload);
      const file = t.files[0];
      if (!file) return;
      // Security: dosyanın kendisi okunmaz ya da gönderilmez; demo yalnızca adını tutar.
      app.docs[t.dataset.doc] = file.name;
      const left = missingDocs(app);
      addLog("Document Check", `${app.id}: ${DOCS[t.dataset.doc]} yüklendi. ${left.length ? `Eksik: ${left.map((k) => DOCS[k]).join(", ")}.` : "Zorunlu belgeler tamam, insan incelemesine hazır."}`, { app: app.id });
      save();
      toast(left.length ? `${DOCS[t.dataset.doc]} yüklendi.` : "Tüm zorunlu belgeler tamam.");
      if ($("#modal-root").innerHTML) openAppDrawer(app);
      renderView();
    }
  });

  render();
})();
