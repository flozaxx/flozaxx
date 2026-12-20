"use strict";

(() => {
  const DB_KEY = "gs-demo-db-v1";
  const ROLE_KEY = "gs-demo-role";
  const SELF_STUDENT = "s1";
  const SELF_AGENCY = "a1";
  const STALE_DAYS = 365;

  const svg = (body, sw = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const ICONS = {
    search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
    file: svg('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>'),
    users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M18 14c2.2.6 3.5 2.8 3.5 6"/>'),
    inbox: svg('<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>'),
    chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    tag: svg('<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    bolt: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
    coin: svg('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>'),
    book: svg('<path d="M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z"/>'),
    arrow: svg('<path d="M9 5l7 7-7 7"/>', 2),
    swap: svg('<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>'),
    moon: svg('<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>'),
    reset: svg('<path d="M4 4v6h6M20 20v-6h-6"/><path d="M20 10a8 8 0 00-14.5-3.5L4 10M4 14a8 8 0 0014.5 3.5L20 14"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>', 2),
    check: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/>'),
    circle: svg('<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 2),
  };

  const LOGO_MARK = '<svg class="logo-mark" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#e4572e"/><path d="M9 21a8 8 0 1 1 14 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="13.5" r="3.2" fill="#fff"/></svg>';
  const LOGO = `<span class="logo">${LOGO_MARK}<span><b>global</b><span>study</span></span></span>`;

  const ROLES = {
    student: { side: "Başvuran", title: "Öğrenci" },
    agent: { side: "Başvuran", title: "Acente" },
    ops: { side: "Başvuru alan", title: "Operasyon" },
    uni: { side: "Başvuru alan", title: "Üniversite" },
  };

  const VIEWS = {
    student: [["programs", "Programlar", "search"], ["advisor", "Danışman", "chat"], ["myapps", "Başvurularım", "file"]],
    agent: [["programs", "Programlar", "search"], ["advisor", "Danışman", "chat"], ["students", "Öğrenciler", "users"], ["apps", "Başvurular", "file"], ["commission", "Komisyon", "coin"]],
    ops: [["dashboard", "Genel bakış", "chart"], ["apps", "Başvurular", "inbox"], ["prices", "Fiyat onayı", "tag"], ["automation", "Otomasyon", "bolt"], ["commission", "Komisyon", "coin"]],
    uni: [["incoming", "Başvurular", "inbox"], ["catalog", "Programlar", "book"]],
  };

  const TABS = [["", "Tümü"], ["op", "Operasyonda"], ["2", "Üniversitede"], ["3", "Kabul"], ["4", "Vize ve kayıt"], ["5", "Komisyon"], ["-1", "Reddedildi"]];
  const HUES = ["#31507e", "#2f6b5c", "#7d4a2b", "#5a4280", "#7c3043", "#2c6280", "#5f6b2d"];

  let db = loadDb();
  let role = loadRole();
  let view = role ? VIEWS[role.kind][0][0] : null;

  const emptySearch = () => ({ q: "", country: "", degree: "", lang: "", budget: "", scholarship: false, sort: "fee" });
  const ui = { search: emptySearch(), table: { q: "", tab: "", country: "" }, chat: [] };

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
      // Rol yoksa seçim ekranı gösterilir.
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
  const shortDate = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" });
  const fmtDate = (iso) => dateFormat.format(new Date(iso + "T00:00:00"));
  const fmtShort = (iso) => shortDate.format(new Date(iso + "T00:00:00"));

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

  function initials(name) {
    return name.split(/\s+/).filter((w) => /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w[0]).join("");
  }

  function hue(key) {
    let h = 0;
    for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return HUES[h % HUES.length];
  }

  const uniById = (id) => db.universities.find((u) => u.id === id);
  const progById = (id) => db.programs.find((p) => p.id === id);
  const studentById = (id) => db.students.find((s) => s.id === id);
  const agencyById = (id) => db.agencies.find((a) => a.id === id);
  const appById = (id) => db.applications.find((a) => a.id === id);
  const agencyOf = (app) => agencyById(studentById(app.student).agency);
  const channelName = (app) => agencyOf(app)?.name ?? "Doğrudan";

  function requiredDocs(program) {
    const keys = ["passport", "diploma", "cv"];
    if (program.lang !== "TR") keys.push("language");
    if (program.degree === "MSc") keys.push("letter");
    return keys;
  }

  const missingDocs = (app) => requiredDocs(progById(app.program)).filter((k) => !app.docs[k]);
  const reachedGroup = (app) => Math.max(...app.history.map(([stage]) => STAGES[stage].group));

  function status(stage) {
    const s = STAGES[stage];
    const tone = s.bad ? "red" : s.warn ? "amber" : s.group >= 3 ? "green" : "blue";
    return `<span class="status ${tone}">${esc(s.label)}</span>`;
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
    if (stage.startsWith("comm_")) addLog("Commission", `${app.id}: ${STAGES[stage].label} kaydedildi.`);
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
    toast(`${app.id} · ${STAGES[next].label}`);
    refresh(app.id);
  }

  function createApplication(studentId, programId, intake) {
    const duplicate = db.applications.find((a) => a.student === studentId && a.program === programId && a.intake === intake && a.stage !== "rejected");
    if (duplicate) {
      addLog("New Application", `Mükerrer başvuru engellendi: ${studentById(studentId).name}, ${progById(programId).name}, ${intake} için ${duplicate.id} zaten var.`, { blocked: true });
      save();
      return { error: `Bu öğrencinin ${intake} dönemi için bu programa başvurusu zaten var (${duplicate.id}).` };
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
      $("#app").innerHTML = renderPicker();
      return;
    }
    $("#app").innerHTML = `<div class="shell">${renderSide()}<main class="main" id="view"></main></div>`;
    renderView();
  }

  // Yalnızca demoda var; gerçek üründe burada giriş ekranı olacak.
  function renderPicker() {
    const opt = (kind) => `<button class="entry-opt" data-action="pick-role" data-kind="${kind}">${esc(ROLES[kind].title)}${ICONS.arrow}</button>`;
    return `
      <div class="entry"><div class="entry-box">
        ${LOGO}
        <h1>Demo · rol seç</h1>
        <div class="entry-group">Başvuran</div>${opt("student")}${opt("agent")}
        <div class="entry-group">Başvuru alan</div>${opt("ops")}${opt("uni")}
      </div></div>`;
  }

  function persona() {
    if (role.kind === "student") {
      const s = studentById(SELF_STUDENT);
      return { name: s.name, sub: "Öğrenci" };
    }
    if (role.kind === "agent") return { name: agencyById(SELF_AGENCY).name, sub: "Acente" };
    if (role.kind === "uni") return { name: uniById(role.uni).name, sub: "Üniversite" };
    return { name: "Global Study", sub: "Operasyon" };
  }

  function renderSide() {
    const p = persona();
    const apps = visibleApps();
    const counts = {
      apps: [apps.filter((a) => STAGES[a.stage].group >= 0 && STAGES[a.stage].group <= 1).length, role.kind === "ops"],
      prices: [db.priceQueue.length, true],
      automation: [db.log.filter((l) => !l.ok).length, true],
      incoming: [apps.filter((a) => a.stage === "submitted" || a.stage === "uni_review").length, true],
      myapps: [apps.length, false],
    };
    const uniPick = role.kind === "uni"
      ? `<div class="uni-pick"><select data-action="pick-uni" aria-label="Kurum (demo)">${db.universities.map((u) => `<option value="${u.id}"${u.id === role.uni ? " selected" : ""}>${esc(u.name)}</option>`).join("")}</select></div>`
      : "";
    return `
      <aside class="side">
        <div class="side-top">${LOGO}<span class="demo-pill">DEMO</span></div>
        <button class="ws" data-action="switch-role" title="Rol değiştir">
          <span class="av" style="--h:${hue(p.name)}">${esc(initials(p.name))}</span>
          <span><b>${esc(p.name)}</b><small>${esc(p.sub)}</small></span>${ICONS.swap}
        </button>
        ${uniPick}
        <nav class="nav">
          ${VIEWS[role.kind].map(([id, label, icon]) => {
            const [n, hot] = counts[id] ?? [0];
            return `<button data-action="nav" data-view="${id}"${id === view ? ' aria-current="page"' : ""}>${ICONS[icon]}${esc(label)}${n ? `<span class="count${hot ? " hot" : ""}">${n}</span>` : ""}</button>`;
          }).join("")}
        </nav>
        <div class="side-foot">
          <button data-action="theme">${ICONS.moon}Tema</button>
          <button data-action="reset">${ICONS.reset}Sıfırla</button>
        </div>
      </aside>`;
  }

  function topbar(title, actions = "", count = null) {
    return `<header class="topbar"><h1>${esc(title)}${count !== null ? ` <span class="t3" id="topcount">${count}</span>` : ""}</h1><div class="topbar-actions">${actions}</div></header>`;
  }

  function renderView() {
    const views = {
      programs: viewPrograms, advisor: viewAdvisor, myapps: viewMyApps, students: viewStudents,
      apps: viewApps, commission: viewCommission, dashboard: viewDashboard, prices: viewPrices,
      automation: viewAutomation, incoming: viewApps, catalog: viewCatalog,
    };
    $("#view").innerHTML = views[view]();
    if (view === "programs") renderResults();
    if (view === "apps" || view === "incoming") renderTableBody();
    if (view === "advisor") {
      const scroll = $(".chat-scroll");
      scroll.scrollTop = scroll.scrollHeight;
    }
  }

  // Bir işlemden sonra yan menüdeki sayılar ve açık çekmece yeniden çizilir.
  function refresh(openAppId) {
    const scroll = window.scrollY;
    $(".side").outerHTML = renderSide();
    renderView();
    window.scrollTo(0, scroll);
    if (openAppId) openAppDrawer(appById(openAppId));
    else closeModal();
  }

  const sec = (title, body, aside = "") => `<section class="sec"><div class="sec-head"><h2>${esc(title)}</h2>${aside}</div>${body}</section>`;

  // ---------- Programlar ----------

  function viewPrograms() {
    const f = ui.search;
    const options = (map, sel, all) => `<option value="">${all}</option>` + Object.entries(map).map(([k, v]) => `<option value="${k}"${k === sel ? " selected" : ""}>${esc(v)}</option>`).join("");
    return topbar("Programlar", "", 0) + `
      <div class="bar">
        <label class="search">${ICONS.search}<input data-filter="q" value="${esc(f.q)}" placeholder="Bölüm, üniversite, şehir" aria-label="Ara"></label>
        <select class="sel" data-filter="country" aria-label="Ülke">${options(COUNTRIES, f.country, "Tüm ülkeler")}</select>
        <select class="sel" data-filter="degree" aria-label="Derece">${options(DEGREES, f.degree, "Tüm dereceler")}</select>
        <select class="sel" data-filter="lang" aria-label="Eğitim dili">${options(LANGS, f.lang, "Tüm diller")}</select>
        <label class="budget"><span>€</span><input data-filter="budget" type="number" min="0" step="500" value="${esc(f.budget)}" placeholder="Yıllık bütçe" aria-label="Yıllık bütçe (€)"></label>
        <label class="toggle"><input type="checkbox" data-filter="scholarship"${f.scholarship ? " checked" : ""}>Burslu</label>
        <span class="spacer"></span>
        <select class="sel" data-filter="sort" aria-label="Sırala">
          <option value="fee"${f.sort === "fee" ? " selected" : ""}>Ücret: artan</option>
          <option value="fee-desc"${f.sort === "fee-desc" ? " selected" : ""}>Ücret: azalan</option>
          <option value="verified"${f.sort === "verified" ? " selected" : ""}>Son doğrulanan</option>
        </select>
      </div>
      <div class="plist" id="results"></div>`;
  }

  const toEur = (p) => p.fee * TO_EUR[p.cur];

  function filteredPrograms() {
    const f = ui.search;
    const q = f.q.trim().toLocaleLowerCase("tr");
    const budget = Number(f.budget) || 0;
    const list = db.programs.filter((p) => {
      const u = uniById(p.uni);
      return (!f.country || u.country === f.country)
        && (!f.degree || p.degree === f.degree)
        && (!f.lang || p.lang === f.lang)
        && (!budget || toEur(p) <= budget)
        && (!f.scholarship || p.scholarship)
        && (!q || `${p.name} ${u.name} ${u.city}`.toLocaleLowerCase("tr").includes(q));
    });
    if (f.sort === "fee") list.sort((a, b) => toEur(a) - toEur(b));
    if (f.sort === "fee-desc") list.sort((a, b) => toEur(b) - toEur(a));
    if (f.sort === "verified") list.sort((a, b) => b.verified.localeCompare(a.verified));
    return list;
  }

  function renderResults() {
    const list = filteredPrograms();
    $("#topcount").textContent = list.length;
    $("#results").innerHTML = list.length
      ? list.map(programRow).join("")
      : `<div class="empty"><b>Eşleşen program yok</b><button class="btn small" data-action="clear-filters">Süzgeçleri temizle</button></div>`;
  }

  function programRow(p) {
    const u = uniById(p.uni);
    const stale = isStale(p);
    const lang = p.lang === "TR" ? "" : p.ielts ? `<span>IELTS ${p.ielts}</span>` : '<span class="warn">Dil şartı belirsiz</span>';
    return `
      <div class="prow">
        <span class="mono-badge" style="--h:${hue(u.name)}">${esc(initials(u.name))}</span>
        <div>
          <div class="prow-title">${esc(p.name)}</div>
          <div class="prow-uni">${esc(u.name)} · ${esc(u.city)}</div>
        </div>
        <div class="prow-meta-col">
          <div class="prow-meta"><span>${DEGREES[p.degree]}</span><span>${LANGS[p.lang]}</span><span>${p.years} yıl</span>${lang}${p.scholarship ? `<span class="good">%${p.scholarship} burs</span>` : ""}</div>
          <div class="verified${stale ? " old" : ""}" title="Kaynak: ${esc(p.source)}">${stale ? "Ücret doğrulaması eski · " : "Doğrulandı · "}${fmtDate(p.verified)}</div>
        </div>
        <div class="prow-price"><b>${money(p.fee, p.cur)}</b><small>yıllık${p.cur === "EUR" ? "" : ` · ≈ ${money(toEur(p), "EUR")}`}</small></div>
        <button class="btn small" data-action="apply" data-program="${p.id}">Başvur</button>
      </div>`;
  }

  function openApplyDialog(programId, error = "", values = {}) {
    const p = progById(programId);
    const u = uniById(p.uni);
    const studentField = role.kind === "agent"
      ? `<label class="field"><span>Öğrenci</span><select name="student" required>${visibleStudents().map((s) => `<option value="${s.id}"${s.id === values.student ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>`
      : "";
    openModal(`
      <form data-form="apply" data-program="${p.id}">
        <div class="d-head"><div><h2>${esc(p.name)}</h2><p class="t2 sm">${esc(u.name)} · ${money(p.fee, p.cur)} yıllık</p></div><button type="button" class="x-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="d-body">
          ${error ? `<div class="callout red">${esc(error)}</div>` : ""}
          ${studentField}
          <label class="field"><span>Dönem</span><select name="intake">${p.intakes.map((i) => `<option${i === values.intake ? " selected" : ""}>${esc(i)}</option>`).join("")}</select></label>
          <div><div class="label">Gerekli belgeler</div>${requiredDocs(p).map((k) => `<div class="doc"><span class="doc-ic">${ICONS.circle}</span><span class="name">${DOCS[k]}</span></div>`).join("")}</div>
          ${isStale(p) ? '<div class="callout">Ücret 12 aydan eski; gönderimden önce teyit edilir.</div>' : ""}
          <label class="check"><input type="checkbox" name="consent" required><span>Bilgilerimin üniversiteye iletilmesini onaylıyorum. Kabul ve vize garantisi verilmez.</span></label>
        </div>
        <div class="d-foot"><button type="button" class="btn quiet" data-action="close">Vazgeç</button><button class="btn primary">Başvuru oluştur</button></div>
      </form>`);
  }

  // ---------- Danışman ----------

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
      ui.chat.push({ from: "bot", text: "Merhaba. Ülke, derece, dil, bölüm ve yıllık bütçeni yaz; onaylı katalogdan uygun programları kaynaklarıyla göstereyim." });
    }
    return topbar("Danışman", '<span class="tag">Demo · kural tabanlı</span>') + `
      <div class="chat">
        <div class="chat-scroll"><div class="chat-col">${ui.chat.map(renderMsg).join("")}</div></div>
        <form class="chat-foot" data-form="chat"><div class="chat-foot-inner">
          <div class="chips">${SUGGESTIONS.map((s) => `<button type="button" data-action="suggest" data-text="${esc(s)}">${esc(s)}</button>`).join("")}</div>
          <div class="composer"><input name="q" autocomplete="off" placeholder="Bir şey sor…" aria-label="Mesaj"><button class="btn primary small">Gönder</button></div>
        </div></form>
      </div>`;
  }

  function renderMsg(m) {
    if (m.from === "user") return `<div class="m-user">${esc(m.text)}</div>`;
    const crit = m.criteria?.length ? `<div class="m-crit">${m.criteria.map((c) => `<span class="tag">${esc(c)}</span>`).join("")}</div>` : "";
    const recs = m.recs?.length ? `<div class="m-recs">${m.recs.map(({ p, notes }) => {
      const u = uniById(p.uni);
      return `<div class="m-rec">
        <b>${esc(p.name)}</b>
        <div class="prow-price"><b>${money(p.fee, p.cur)}</b><small>yıllık</small></div>
        <span class="t2 sm">${esc(u.name)} · ${DEGREES[p.degree]} · ${LANGS[p.lang]} · <span class="t3">${esc(p.source)}, ${fmtDate(p.verified)}</span></span>
        <div class="acts">${notes.map((n) => `<span class="tag amber">${esc(n)}</span>`).join("")}<button class="btn small" data-action="apply" data-program="${p.id}">Başvuru taslağı</button></div>
      </div>`;
    }).join("")}</div>` : "";
    const human = m.human ? '<div><button class="btn small" data-action="ask-human">Danışmana ilet</button></div>' : "";
    const fine = m.note ? `<span class="m-fine">${esc(m.note)}</span>` : "";
    return `<div class="m-bot">${LOGO_MARK}<div class="m-bot-body">${crit}<span>${esc(m.text)}</span>${recs}${human}${fine}</div></div>`;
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

    const mentioned = db.students.find((s) => (role.kind !== "student" || s.id !== SELF_STUDENT) && t.includes(s.name.split(" ")[0].toLocaleLowerCase("tr")));
    if (mentioned) {
      if (!visibleStudents().includes(mentioned)) {
        return { text: role.kind === "agent" ? "Bu öğrencinin kaydını görme yetkin yok; her acente yalnızca kendi öğrencilerini görür." : "Başka bir kişinin başvuru bilgisini paylaşamam." };
      }
      const apps = db.applications.filter((a) => a.student === mentioned.id);
      return { text: apps.length ? `${mentioned.name}: ` + apps.map((a) => `${a.id} ${progById(a.program).name} → ${STAGES[a.stage].label}`).join(" · ") : `${mentioned.name} için henüz başvuru yok.` };
    }

    if (/garanti/.test(t)) {
      return { text: "Kabul kararını üniversite, vize kararını konsolosluk verir. Garanti veremem; şartlara uygunluğu ve eksik belgeleri gösterebilirim." };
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
    if (budget) criteria.push(`≤ ${money(budget.amount, budget.cur)}${budget.cur !== "EUR" ? ` (≈ ${money(budget.eur, "EUR")})` : ""}`);

    const unknownField = !field && /okumak|bölüm|study|program/.test(t) && !c.degree && !c.lang && !budget;
    const english = /\b(i|want|study|the|with|budget)\b/.test(t);
    const note = (english ? "Demo yanıtları Türkçedir; canlı sürüm yazdığın dilde yanıt verir. " : "") + "Onaylı katalog verisi · kabul ya da vize garantisi değildir.";

    if (unknownField) return { criteria, text: "Bu bölüm onaylı katalogda yok. Tahminde bulunmuyorum; istersen talebini bir danışmana iletebilirim.", human: true, note };
    if (!criteria.length) return { text: "Ülke, derece, dil, bölüm ya da bütçeden en az birini yazar mısın?" };

    const base = db.programs.filter((p) => {
      const u = uniById(p.uni);
      return (!c.country || u.country === c.country) && (!c.city || u.city === c.city) && (!c.degree || p.degree === c.degree) && (!c.lang || p.lang === c.lang) && (!c.field || p.field === c.field);
    });
    const fits = base.filter((p) => !budget || toEur(p) <= budget.eur).sort((a, b) => toEur(a) - toEur(b));
    const notesFor = (p, over) => [
      ...(over ? ["Bütçe üstü"] : []),
      ...(isStale(p) ? ["Ücret 12 aydan eski"] : []),
      ...(p.lang !== "TR" && !p.ielts ? ["Dil şartı belirsiz"] : []),
    ];

    if (fits.length) {
      const recs = fits.slice(0, 3).map((p) => ({ p, notes: notesFor(p, false) }));
      return { criteria, text: `${fits.length} program uyuyor${fits.length > 3 ? "; en uygun üçü:" : ":"}`, recs, human: recs.some((r) => r.notes.length), note };
    }
    if (base.length) {
      const recs = [...base].sort((a, b) => toEur(a) - toEur(b)).slice(0, 2).map((p) => ({ p, notes: notesFor(p, true) }));
      return { criteria, text: "Bütçene uyan program yok. En yakın seçenekler:", recs, human: true, note };
    }
    return { criteria, text: "Bu kriterlere uyan onaylı program yok. Talebini bir danışmana iletebilirim.", human: true, note };
  }

  function sendChat(text) {
    if (!text.trim()) return;
    ui.chat.push({ from: "user", text });
    ui.chat.push({ from: "bot", ...answer(text) });
    renderView();
    $('[data-form="chat"] input').focus();
  }

  // ---------- Başvurularım (öğrenci) ----------

  function viewMyApps() {
    const apps = visibleApps();
    const body = apps.length
      ? apps.map(applicantBlock).join("")
      : `<div class="empty"><b>Henüz başvurun yok</b><button class="btn primary small" data-action="nav" data-view="programs">Program ara</button></div>`;
    return topbar("Başvurularım") + `<div class="content">${body}</div>`;
  }

  function steps(app, groups) {
    const reached = reachedGroup(app);
    const current = STAGES[app.stage].group;
    return `<div class="steps" style="--n:${groups.length}">${groups.map((g, i) => {
      let cls = "";
      if (app.stage === "rejected") cls = i < reached ? "done" : i === reached ? "bad" : "";
      else if (i < current) cls = "done";
      else if (i === current) cls = "now";
      return `<div class="st ${cls}"><span>${esc(g)}</span></div>`;
    }).join("")}</div>`;
  }

  function docList(app, editable) {
    return requiredDocs(progById(app.program)).map((k) => {
      const file = app.docs[k];
      const action = editable
        ? `<label class="btn small">${file ? "Değiştir" : "Yükle"}<input type="file" class="sr" data-upload="${app.id}" data-doc="${k}"></label>`
        : "";
      return `<div class="doc"><span class="doc-ic ${file ? "ok" : "miss"}">${file ? ICONS.check : ICONS.circle}</span><span class="name">${DOCS[k]}<span class="file">${file ? esc(file) : "Yüklenmedi"}</span></span>${action}</div>`;
    }).join("");
  }

  function activity(app) {
    return `<div class="activity">${[...app.history].reverse().map(([stage, date, by, note]) => `
      <div class="act"><time>${fmtShort(date)}</time><div>${esc(STAGES[stage].label)} <span class="by">· ${esc(by)}</span>${note ? `<span class="note">${esc(note)}</span>` : ""}</div></div>`).join("")}</div>`;
  }

  const docsEditableFor = (app) => (role.kind === "student" || role.kind === "agent") && ["created", "missing", "docs", "review"].includes(app.stage);

  function applicantBlock(app) {
    const p = progById(app.program);
    const u = uniById(p.uni);
    const missing = missingDocs(app);
    const lastNote = [...app.history].reverse().find((h) => h[3]);
    const editable = docsEditableFor(app);
    return `
      <article class="app-block">
        <div class="app-block-head">
          <div><h2>${esc(p.name)}</h2><p class="t2">${esc(u.name)} · ${esc(app.intake)} · <span class="mono t3">${app.id}</span></p></div>
          ${status(app.stage)}
        </div>
        ${steps(app, STAGE_GROUPS.slice(0, 5))}
        ${lastNote && (app.stage === "missing" || app.stage === "rejected") ? `<div class="callout ${app.stage === "rejected" ? "red" : ""}">${esc(lastNote[3])}</div>` : ""}
        ${missing.length && editable && app.stage !== "missing" ? `<div class="callout">Eksik: ${missing.map((k) => DOCS[k]).join(", ")}</div>` : ""}
        <div class="cols" style="margin-top:28px">
          <div><div class="label">Belgeler</div>${docList(app, editable)}</div>
          <div><div class="label">Geçmiş</div>${activity(app)}</div>
        </div>
      </article>`;
  }

  // ---------- Öğrenciler (acente) ----------

  function viewStudents() {
    const students = visibleStudents();
    return topbar("Öğrenciler", `<button class="btn primary" data-action="add-student">${ICONS.plus}Öğrenci ekle</button>`) + `
      <div class="content flush"><div class="tbl-wrap"><table>
        <thead><tr><th>Ad</th><th>Uyruk</th><th>E-posta</th><th class="r">Başvuru</th><th>Son durum</th></tr></thead>
        <tbody>${students.map((s) => {
          const apps = db.applications.filter((a) => a.student === s.id);
          return `<tr><td>${esc(s.name)}</td><td class="t2">${esc(s.nationality)}</td><td class="t2">${esc(s.email)}</td><td class="r num">${apps.length}</td><td>${apps[0] ? status(apps[0].stage) : '<span class="t3">—</span>'}</td></tr>`;
        }).join("")}</tbody>
      </table></div></div>`;
  }

  function openStudentDialog() {
    openModal(`
      <form data-form="student">
        <div class="d-head"><h2>Öğrenci ekle</h2><button type="button" class="x-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="d-body">
          <label class="field"><span>Ad soyad</span><input name="name" required maxlength="80"></label>
          <label class="field"><span>Uyruk</span><input name="nationality" required maxlength="40"></label>
          <label class="field"><span>E-posta</span><input name="email" type="email" required maxlength="80" placeholder="ornek@example.com"></label>
        </div>
        <div class="d-foot"><button type="button" class="btn quiet" data-action="close">Vazgeç</button><button class="btn primary">Ekle</button></div>
      </form>`);
  }

  // ---------- Başvuru listesi ----------

  function tabMatch(app, tab) {
    const g = STAGES[app.stage].group;
    if (tab === "") return true;
    if (tab === "op") return g === 0 || g === 1;
    return String(g) === tab;
  }

  function viewApps() {
    const t = ui.table;
    const isUni = role.kind === "uni";
    const apps = visibleApps();
    const tabs = TABS.filter(([k]) => !(isUni && (k === "op" || k === "5")) && !(role.kind === "agent" && k === "5"));
    const action = role.kind === "agent" ? `<button class="btn primary" data-action="nav" data-view="programs">${ICONS.plus}Yeni başvuru</button>` : "";
    return topbar("Başvurular", action) + `
      <div class="tabs" role="tablist">${tabs.map(([k, label]) => `<button role="tab" data-action="tab" data-tab="${k}" aria-selected="${t.tab === k}">${label}<span class="n">${apps.filter((a) => tabMatch(a, k)).length}</span></button>`).join("")}</div>
      <div class="bar">
        <label class="search">${ICONS.search}<input data-table="q" value="${esc(t.q)}" placeholder="No, öğrenci, program" aria-label="Ara"></label>
        ${isUni ? "" : `<select class="sel" data-table="country" aria-label="Ülke"><option value="">Tüm ülkeler</option>${Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}"${k === t.country ? " selected" : ""}>${v}</option>`).join("")}</select>`}
      </div>
      <div class="content flush"><div class="tbl-wrap"><table>
        <thead><tr><th>No</th><th>Öğrenci</th><th>Program</th><th>Dönem</th>${isUni ? "" : "<th>Kanal</th>"}<th>Durum</th><th class="r">Güncelleme</th></tr></thead>
        <tbody id="table-body"></tbody>
      </table></div></div>`;
  }

  function renderTableBody() {
    const t = ui.table;
    const q = t.q.trim().toLocaleLowerCase("tr");
    const isUni = role.kind === "uni";
    const rows = visibleApps().filter((a) => {
      const p = progById(a.program);
      const u = uniById(p.uni);
      return tabMatch(a, t.tab)
        && (!t.country || u.country === t.country)
        && (!q || `${a.id} ${studentById(a.student).name} ${p.name} ${u.name}`.toLocaleLowerCase("tr").includes(q));
    });
    $("#table-body").innerHTML = rows.length ? rows.map((a) => {
      const p = progById(a.program);
      const last = a.history[a.history.length - 1];
      return `<tr class="click" data-action="open-app" data-id="${a.id}" tabindex="0">
        <td class="mono t2">${a.id}</td>
        <td>${esc(studentById(a.student).name)}</td>
        <td>${esc(p.name)}<span class="sub">${esc(uniById(p.uni).name)}</span></td>
        <td class="t2">${esc(a.intake)}</td>
        ${isUni ? "" : `<td class="t2">${esc(channelName(a))}</td>`}
        <td>${status(a.stage)}</td>
        <td class="r t3 num">${fmtShort(last[1])}</td>
      </tr>`;
    }).join("") : `<tr><td colspan="7"><div class="empty">Kayıt yok</div></td></tr>`;
  }

  function openAppDrawer(app) {
    const p = progById(app.program);
    const u = uniById(p.uni);
    const s = studentById(app.student);
    const next = nextStage(app);
    const missing = missingDocs(app);
    const g = STAGES[app.stage].group;

    let actions = "";
    if (canAct(app) && app.stage !== "rejected") {
      const label = role.kind === "uni" && next === "accepted" ? "Kabul et" : next ? STAGES[next].label : "";
      const missingBtn = role.kind === "ops" && ["created", "docs", "review"].includes(app.stage) ? `<button class="btn" data-action="mark-missing" data-id="${app.id}">Eksik belge iste</button>` : "";
      const rejectBtn = (role.kind === "uni" && app.stage === "uni_review") || (role.kind === "ops" && g <= 2) ? `<button class="btn danger left" data-action="reject" data-id="${app.id}">Reddet</button>` : "";
      const nextBtn = next ? `<button class="btn primary" data-action="advance" data-id="${app.id}">${esc(label)} ${ICONS.arrow}</button>` : "";
      actions = rejectBtn + missingBtn + nextBtn;
    }

    const c = g === 5 && role.kind !== "student" ? commissionFor(app) : null;
    const lastNote = [...app.history].reverse().find((h) => h[3]);
    const callouts = [
      isStale(p) && role.kind === "ops" && g <= 1 ? '<div class="callout">Ücret 12 aydan eski; göndermeden önce üniversiteden teyit et.</div>' : "",
      role.kind === "ops" && app.stage === "missing" && !missing.length ? '<div class="callout green">Eksik belgeler tamamlandı.</div>' : "",
      lastNote && (app.stage === "missing" || app.stage === "rejected") ? `<div class="callout ${app.stage === "rejected" ? "red" : ""}">${esc(lastNote[3])}</div>` : "",
    ].join("");

    openModal(`
      <div class="d-head">
        <div><div class="mono t3">${app.id}</div><h2>${esc(s.name)}</h2><p class="t2 sm">${esc(p.name)} · ${esc(u.name)}</p></div>
        <div style="display:flex;gap:10px;align-items:center">${status(app.stage)}<button class="x-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
      </div>
      <div class="d-body">
        ${steps(app, role.kind === "ops" || role.kind === "agent" ? STAGE_GROUPS : STAGE_GROUPS.slice(0, 5))}
        ${callouts}
        <dl class="kv">
          <dt>Uyruk</dt><dd>${esc(s.nationality)}</dd>
          ${role.kind === "uni" ? "" : `<dt>Kanal</dt><dd>${esc(channelName(app))}</dd>`}
          <dt>Program</dt><dd>${DEGREES[p.degree]} · ${LANGS[p.lang]} · ${esc(app.intake)}</dd>
          <dt>Yıllık ücret</dt><dd>${money(p.fee, p.cur)} <span class="t3 sm">${esc(p.source)}, ${fmtDate(p.verified)}</span></dd>
          <dt>Yönlendirme</dt><dd>${app.routing ? esc(ROUTING[app.routing]) : '<span class="t3">—</span>'}</dd>
          <dt>Üniversite no</dt><dd>${app.extRef ? `<span class="mono">${esc(app.extRef)}</span>` : '<span class="t3">—</span>'}</dd>
          ${role.kind === "ops" ? `<dt>CRM</dt><dd><span class="mono">${esc(app.crmId)}</span> <span class="t3 sm">Sandbox</span></dd>` : ""}
          ${c ? `<dt>Komisyon</dt><dd>${money(c.uni, c.cur)} <span class="t3 sm">%${Math.round(c.rate * 100)}${c.agent ? ` · acente ${money(c.agent, c.cur)}` : ""}</span></dd>` : ""}
        </dl>
        <div><div class="label">Belgeler</div>${docList(app, docsEditableFor(app))}</div>
        <div><div class="label">Geçmiş</div>${activity(app)}</div>
      </div>
      ${actions ? `<div class="d-foot">${actions}</div>` : ""}`, { drawer: true });
  }

  function openSubmitDialog(app) {
    const u = uniById(progById(app.program).uni);
    openModal(`
      <form data-form="submit" data-id="${app.id}">
        <div class="d-head"><div><h2>Üniversiteye gönder</h2><p class="t2 sm">${app.id} · ${esc(u.name)}</p></div><button type="button" class="x-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="d-body">
          <label class="field"><span>Yöntem</span><select name="routing">${Object.entries(ROUTING).map(([k, v]) => `<option value="${k}"${k === u.routing ? " selected" : ""}>${v}${k === u.routing ? " · kurumun tercihi" : ""}</option>`).join("")}</select></label>
          <label class="field"><span>Üniversite başvuru no</span><input name="extRef" required maxlength="40" placeholder="${u.country === "DE" ? "RU-2027-00611" : "BKU-INT-90311"}"></label>
          <label class="check"><input type="checkbox" name="confirmed" required><span>Üniversite teslimi teyit etti.</span></label>
        </div>
        <div class="d-foot"><button type="button" class="btn quiet" data-action="back-to-app" data-id="${app.id}">Vazgeç</button><button class="btn primary">Gönderildi</button></div>
      </form>`);
  }

  function openReasonDialog(app, kind) {
    const reject = kind === "reject";
    const preset = !reject && missingDocs(app).length ? missingDocs(app).map((k) => DOCS[k]).join(", ") + " eksik." : "";
    openModal(`
      <form data-form="${kind}" data-id="${app.id}">
        <div class="d-head"><div><h2>${reject ? "Reddet" : "Eksik belge iste"}</h2><p class="t2 sm">${app.id}</p></div><button type="button" class="x-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="d-body">
          <label class="field"><span>${reject ? "Gerekçe" : "Not"}</span><textarea name="note" required maxlength="300">${esc(preset)}</textarea><small>Başvuran bu notu görür.</small></label>
        </div>
        <div class="d-foot"><button type="button" class="btn quiet" data-action="back-to-app" data-id="${app.id}">Vazgeç</button><button class="btn ${reject ? "danger" : "primary"}">${reject ? "Reddet" : "Gönder"}</button></div>
      </form>`);
  }

  // ---------- Genel bakış (operasyon) ----------

  function viewDashboard() {
    const apps = db.applications;
    const count = (fn) => apps.filter(fn).length;
    const pending = apps.filter((a) => ["created", "missing", "docs", "review"].includes(a.stage));
    const fails = db.log.filter((l) => !l.ok).length;
    const accepted = count((a) => reachedGroup(a) >= 3);
    const registered = count((a) => a.history.some(([s]) => s === "registered"));
    const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

    const metrics = [
      ["Başvuru", apps.length, "tüm kanallar"],
      ["Operasyonda", pending.length, `${count((a) => a.stage === "missing")} eksik belge`],
      ["Üniversitede", count((a) => a.stage === "submitted" || a.stage === "uni_review"), "yanıt bekleniyor"],
      ["Kabul", accepted, `%${pct(accepted, apps.length)} dönüşüm`],
      ["Kesin kayıt", registered, `%${pct(registered, accepted)} kabulden`],
      ["Otomasyon hatası", fails, fails ? "yeniden deneme bekliyor" : "sorun yok", fails > 0],
    ];

    const funnel = STAGE_GROUPS.map((g, i) => [g, count((a) => reachedGroup(a) >= i)]);
    const funnelRows = funnel.map(([label, n], i) => `
      <div class="funnel-row"><span>${esc(label)}</span><div class="funnel-bar"><i style="width:${pct(n, apps.length)}%"></i></div><span class="num">${n}</span><span class="num t3">${i ? `%${pct(n, funnel[i - 1][1])}` : ""}</span></div>`).join("");

    const breakdown = (rows) => `<div class="tbl-wrap"><table>
      <thead><tr><th></th><th class="r">Başvuru</th><th class="r">Kabul</th><th class="r">Kayıt</th></tr></thead>
      <tbody>${rows.map(([label, fn]) => {
        const list = apps.filter(fn);
        return `<tr><td>${esc(label)}</td><td class="r num">${list.length}</td><td class="r num">${list.filter((a) => reachedGroup(a) >= 3).length}</td><td class="r num">${list.filter((a) => a.history.some(([s]) => s === "registered")).length}</td></tr>`;
      }).join("")}</tbody></table></div>`;

    const pendingRows = pending.length
      ? `<div class="tbl-wrap"><table><tbody>${pending.map((a) => `<tr class="click" data-action="open-app" data-id="${a.id}"><td>${esc(studentById(a.student).name)}<span class="sub">${esc(progById(a.program).name)}</span></td><td>${status(a.stage)}</td><td class="r t3 num">${daysSince(a.history[a.history.length - 1][1])} g</td></tr>`).join("")}</tbody></table></div>`
      : '<div class="empty">Bekleyen iş yok</div>';

    return topbar("Genel bakış") + `
      <div class="content">
        <div class="metrics" style="--n:${metrics.length}">${metrics.map(([k, v, s, alert]) => `<div class="metric${alert ? " alert" : ""}"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`).join("")}</div>
        <div class="cols-7-5 sec">
          ${sec("Dönüşüm", funnelRows, '<span class="t3">ulaşan · önceki aşamaya oran</span>')}
          ${sec("Bekleyen işler", pendingRows, `<button class="link" data-action="nav" data-view="apps">Tümü</button>`)}
        </div>
        <div class="cols sec">
          ${sec("Kanal", breakdown([["Doğrudan", (a) => !agencyOf(a)], ...db.agencies.map((ag) => [ag.name, (a) => agencyOf(a)?.id === ag.id])]))}
          ${sec("Ülke", breakdown(Object.entries(COUNTRIES).map(([k, v]) => [v, (a) => uniById(progById(a.program).uni).country === k])))}
        </div>
      </div>`;
  }

  // ---------- Fiyat onayı ----------

  function viewPrices() {
    const stale = db.programs.filter(isStale);
    const queue = db.priceQueue.length ? `<div class="tbl-wrap"><table>
      <thead><tr><th>Program</th><th class="r">Yayında</th><th class="r">Önerilen</th><th class="r">Fark</th><th>Kaynak</th><th></th></tr></thead>
      <tbody>${db.priceQueue.map((q) => {
        const p = progById(q.program);
        const diff = ((q.newFee - q.oldFee) / q.oldFee) * 100;
        return `<tr><td>${esc(p.name)}<span class="sub">${esc(uniById(p.uni).name)}</span></td>
          <td class="r num t2">${money(q.oldFee, p.cur)}</td><td class="r num">${money(q.newFee, p.cur)}</td>
          <td class="r num" style="color:var(--${diff > 0 ? "amber" : "green"})">${diff > 0 ? "+" : ""}${diff.toFixed(1)}%</td>
          <td class="t2">${esc(q.source)}<span class="sub">${fmtDate(q.detected)}</span></td>
          <td class="r" style="white-space:nowrap"><button class="btn quiet small" data-action="price-reject" data-id="${q.id}">Reddet</button> <button class="btn small" data-action="price-approve" data-id="${q.id}">Onayla</button></td></tr>`;
      }).join("")}</tbody></table></div>` : '<div class="empty">Onay bekleyen değişiklik yok</div>';

    const staleList = stale.length ? `<div class="tbl-wrap"><table><tbody>${stale.map((p) => `<tr><td>${esc(p.name)}<span class="sub">${esc(uniById(p.uni).name)}</span></td><td class="r num">${money(p.fee, p.cur)}</td><td class="t3">${fmtDate(p.verified)}</td><td class="r"><button class="btn small" data-action="reverify" data-id="${p.id}">Teyit iste</button></td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">Hepsi güncel</div>';

    return topbar("Fiyat onayı") + `<div class="content">
      ${sec("Onay bekleyen", queue, `<span class="t3">${db.priceQueue.length}</span>`)}
      ${sec("12 aydan eski doğrulama", staleList, `<span class="t3">${stale.length}</span>`)}
    </div>`;
  }

  // ---------- Otomasyon ----------

  function viewAutomation() {
    const flows = `<div class="tbl-wrap"><table>
      <thead><tr><th>Akış</th><th>Tetikleyici</th><th>Görev</th><th>Son çalışma</th><th>Durum</th></tr></thead>
      <tbody>${FLOWS.map((f) => {
        const last = db.log.find((l) => l.flow === f.name);
        const st = !last ? '<span class="status">Çalışmadı</span>' : last.ok ? '<span class="status green">Başarılı</span>' : '<span class="status red">Hata</span>';
        return `<tr><td class="mono">${esc(f.name)}</td><td class="t2">${esc(f.trigger)}</td><td class="t2">${esc(f.does)}</td><td class="t3 num">${last ? esc(last.at) : "—"}</td><td>${st}</td></tr>`;
      }).join("")}</tbody></table></div>`;

    const log = `<div class="tbl-wrap"><table>
      <thead><tr><th>Zaman</th><th>Akış</th><th>Sonuç</th><th>Ayrıntı</th><th></th></tr></thead>
      <tbody>${db.log.map((l) => `<tr>
        <td class="t3 num" style="white-space:nowrap">${esc(l.at)}</td><td class="mono">${esc(l.flow)}</td>
        <td>${l.ok ? (l.blocked ? '<span class="status amber">Engellendi</span>' : '<span class="status green">Başarılı</span>') : '<span class="status red">Hata</span>'}</td>
        <td class="t2">${esc(l.msg)}</td>
        <td class="r">${l.ok ? "" : `<button class="btn small" data-action="retry" data-id="${l.id}">Yeniden dene</button>`}</td></tr>`).join("")}</tbody></table></div>`;

    return topbar("Otomasyon", '<span class="tag">n8n · test çalışma alanı</span>') + `<div class="content">
      ${sec("Akışlar", flows)}
      ${sec("Kayıtlar", log, `<span class="t3">${db.log.length}</span>`)}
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
    const bucketOf = (a) => ({ comm_paid: "Ödendi", comm_received: "Tahsil edildi", comm_eligible: "Hak edildi" })[a.stage] ?? "Beklemede";
    const buckets = ["Beklemede", "Hak edildi", "Tahsil edildi", "Ödendi"];
    const totals = {};
    for (const a of apps) {
      const c = commissionFor(a);
      const b = bucketOf(a);
      totals[b] ??= {};
      totals[b][c.cur] = (totals[b][c.cur] ?? 0) + (isAgent ? c.agent : c.uni);
    }
    const table = apps.length ? `<div class="tbl-wrap"><table>
      <thead><tr><th>No</th><th>Öğrenci</th><th class="r">Esas ücret</th><th class="r">Oran</th><th class="r">Üniversite kom.</th><th class="r">Acente</th>${isAgent ? "" : '<th class="r">Platform</th>'}<th>Durum</th></tr></thead>
      <tbody>${apps.map((a) => {
        const c = commissionFor(a);
        return `<tr class="click" data-action="open-app" data-id="${a.id}"><td class="mono t2">${a.id}</td><td>${esc(studentById(a.student).name)}<span class="sub">${esc(channelName(a))}</span></td>
          <td class="r num">${money(c.basis, c.cur)}</td><td class="r num t2">%${Math.round(c.rate * 100)}</td><td class="r num">${money(c.uni, c.cur)}</td>
          <td class="r num">${c.agent ? money(c.agent, c.cur) : '<span class="t3">—</span>'}</td>${isAgent ? "" : `<td class="r num">${money(c.platform, c.cur)}</td>`}<td>${STAGES[a.stage].group === 5 ? status(a.stage) : '<span class="status">Hak ediş bekleniyor</span>'}</td></tr>`;
      }).join("")}</tbody></table></div>` : '<div class="empty">Kesin kayda dönüşen başvuru yok</div>';

    return topbar("Komisyon") + `<div class="content">
      <div class="metrics" style="--n:4">${buckets.map((b) => `<div class="metric"><div class="k">${b}</div><div class="v sm-v">${totals[b] ? Object.entries(totals[b]).map(([cur, v]) => money(v, cur)).join(" + ") : "—"}</div></div>`).join("")}</div>
      <div class="sec">${table}</div>
      <p class="t3 sm" style="margin-top:14px">Brüt tutarlar; vergi, iade, kur ve giderler hariç. Oranlar sözleşmeye bağlıdır.</p>
    </div>`;
  }

  // ---------- Programlar (üniversite) ----------

  function viewCatalog() {
    const programs = db.programs.filter((p) => p.uni === role.uni);
    return topbar("Programlar", "", programs.length) + `
      <div class="content flush"><div class="tbl-wrap"><table>
        <thead><tr><th>Program</th><th>Derece · dil</th><th class="r">Yıllık ücret</th><th>Dil şartı</th><th>Doğrulama</th><th></th></tr></thead>
        <tbody>${programs.map((p) => {
          const pending = db.priceQueue.find((q) => q.program === p.id);
          const stale = isStale(p);
          return `<tr><td>${esc(p.name)}<span class="sub">${p.intakes.map(esc).join(", ")}</span></td><td class="t2">${DEGREES[p.degree]} · ${LANGS[p.lang]}</td>
            <td class="r num">${money(p.fee, p.cur)}${pending ? `<span class="sub" style="color:var(--amber)">Onayda: ${money(pending.newFee, p.cur)}</span>` : ""}</td>
            <td class="t2">${p.lang === "TR" ? "—" : p.ielts ? `IELTS ${p.ielts}` : '<span style="color:var(--amber)">Belirtilmedi</span>'}</td>
            <td class="${stale ? "" : "t3"}"${stale ? ' style="color:var(--amber)"' : ""}>${fmtDate(p.verified)}</td>
            <td class="r"><button class="btn small" data-action="propose-fee" data-id="${p.id}"${pending ? " disabled" : ""}>Ücret güncelle</button></td></tr>`;
        }).join("")}</tbody>
      </table></div></div>`;
  }

  function openFeeDialog(program) {
    openModal(`
      <form data-form="fee" data-id="${program.id}">
        <div class="d-head"><div><h2>Ücret güncelle</h2><p class="t2 sm">${esc(program.name)} · yayında ${money(program.fee, program.cur)}</p></div><button type="button" class="x-btn" data-action="close" aria-label="Kapat">${ICONS.close}</button></div>
        <div class="d-body">
          <label class="field"><span>Yeni yıllık ücret (${program.cur})</span><input name="fee" type="number" min="0" step="50" required><small>Global Study onaylayana kadar mevcut ücret yayında kalır.</small></label>
        </div>
        <div class="d-foot"><button type="button" class="btn quiet" data-action="close">Vazgeç</button><button class="btn primary">Onaya gönder</button></div>
      </form>`);
  }

  // ---------- Modal ----------

  function openModal(html, { drawer = false } = {}) {
    $("#modal-root").innerHTML = `<div class="overlay${drawer ? " drawer" : ""}" data-overlay><div class="dialog" role="dialog" aria-modal="true">${html}</div></div>`;
    $("#modal-root").querySelector("input:not([type=checkbox]):not([type=file]), select, textarea, button")?.focus();
  }

  function closeModal() {
    $("#modal-root").innerHTML = "";
  }

  // ---------- Olaylar ----------

  const actions = {
    "pick-role"(d) {
      role = { kind: d.kind, uni: d.kind === "uni" ? "u4" : "u1" };
      view = VIEWS[role.kind][0][0];
      ui.table = { q: "", tab: "", country: "" };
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
      ui.table = { q: "", tab: "", country: "" };
      render();
      window.scrollTo(0, 0);
    },
    tab(d) {
      ui.table.tab = d.tab;
      document.querySelectorAll('[data-action="tab"]').forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === d.tab));
      renderTableBody();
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
      if (!confirm("Demo verileri başlangıç haline dönsün mü?")) return;
      db = structuredClone(SEED);
      ui.chat = [];
      save();
      render();
      toast("Demo sıfırlandı.");
    },
    "clear-filters"() {
      ui.search = emptySearch();
      renderView();
    },
    apply(d) {
      openApplyDialog(d.program);
    },
    suggest(d) {
      sendChat(d.text);
    },
    "ask-human"() {
      addLog("Follow-up", `Danışman talebi iletildi (${persona().name}).`);
      save();
      ui.chat.push({ from: "bot", text: "Talebini bir danışmana ilettim; operasyon ekibi seninle iletişime geçecek." });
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
      toast("Teyit talebi oluşturuldu.");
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
      toast(`${result.app.id} oluşturuldu. Belgeleri yükle.`);
      view = role.kind === "agent" ? "apps" : "myapps";
      render();
      if (role.kind === "agent") openAppDrawer(result.app);
    },
    chat(form, data) {
      sendChat(String(data.get("q")));
    },
    student(form, data) {
      db.students.push({ id: "s" + Date.now(), name: data.get("name").trim(), nationality: data.get("nationality").trim(), email: data.get("email").trim(), agency: SELF_AGENCY });
      save();
      closeModal();
      renderView();
      toast("Öğrenci eklendi.");
    },
    submit(form, data) {
      const app = appById(form.dataset.id);
      app.routing = data.get("routing");
      app.extRef = data.get("extRef").trim();
      addLog("Submission", `${app.id}: ${ROUTING[app.routing]} ile iletildi, teslim teyidi alındı (no ${app.extRef}).`, { app: app.id });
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
      refresh();
      toast("Onaya gönderildi.");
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
      refresh($("#modal-root").innerHTML ? app.id : null);
    }
  });

  render();
})();
