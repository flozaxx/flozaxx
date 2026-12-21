"use strict";

(() => {
  const DB_KEY = "kp-demo-db-v1";
  const SESSION_KEY = "kp-demo-session";
  const NAV_KEY = "kp-demo-nav";
  const { iso, mondayOf, addDays } = window.KP_SEED;

  const svg = (body, sw = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICONS = {
    calendar: svg('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
    exam: svg('<path d="M7 3h10v18H7z"/><path d="M10 8h4M10 12h4M10 16h2"/>'),
    chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
    users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M18 14c2.2.6 3.5 2.8 3.5 6"/>'),
    edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 2),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>', 2),
    left: svg('<path d="M15 5l-7 7 7 7"/>', 2),
    right: svg('<path d="M9 5l7 7-7 7"/>', 2),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 2),
    send: svg('<path d="M4 12l16-8-6 16-2.5-6.5z"/>'),
    logout: svg('<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', 2),
    empty: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 14h4l1.5 2h5L16 14h4"/>'),
    copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>'),
    reset: svg('<path d="M4 4v6h6"/><path d="M20 12a8 8 0 10-2.3 5.7M4 10a8 8 0 011.2-2"/>'),
  };

  const LEVELS = [
    { n: 3, name: "Eminim", hint: "Cevaptan tamamen eminim" },
    { n: 2, name: "Şüpheliyim", hint: "İki şık arasında kaldım, biraz şüphe var" },
    { n: 1, name: "Salladım", hint: "Aklıma bir şey gelmedi, tahminle işaretledim" },
    { n: 0, name: "Boş", hint: "Boş bıraktım" },
  ];

  const KINDS = { soru: "Soru çözümü", konu: "Konu çalışması", tekrar: "Tekrar", deneme: "Deneme" };
  const STATUS = {
    done: { label: "Tamamlandı", cls: "chip-ok" },
    partial: { label: "Yarım", cls: "chip-warn" },
    skipped: { label: "Yapılmadı", cls: "chip-danger" },
  };
  const DAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const DAY_LONG = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  const SUBJ_COLORS = ["#1f3a5f", "#2d6a46", "#7a4b23", "#5a4280", "#7c3043", "#2c6280", "#5f6b2d", "#4f5b6b"];

  const NAV = {
    student: [
      { id: "program", label: "Ders Programım", short: "Program", icon: "calendar" },
      { id: "sonuclar", label: "Sonuçlarım", short: "Sonuçlar", icon: "chart" },
      { id: "sinavlar", label: "Sınavlarım", short: "Sınavlar", icon: "exam" },
      { id: "sohbet", label: "Koçumla Sohbet", short: "Sohbet", icon: "chat" },
    ],
    coach: [
      { id: "ogrenciler", label: "Öğrencilerim", short: "Öğrenciler", icon: "users" },
      { id: "programlar", label: "Ders Programları", short: "Programlar", icon: "edit" },
      { id: "sonuclar", label: "Sonuçlar", short: "Sonuçlar", icon: "chart" },
      { id: "sinavlar", label: "Sınavlar", short: "Sınavlar", icon: "exam" },
      { id: "sohbet", label: "Sohbet", short: "Sohbet", icon: "chat" },
    ],
  };

  // ---------- Durum ----------

  const loadJson = (store, key) => {
    try { return JSON.parse(store.getItem(key)); } catch { return null; }
  };
  const saveDb = () => localStorage.setItem(DB_KEY, JSON.stringify(db));
  const freshDb = () => window.KP_SEED.build(new Date());

  let db = loadJson(localStorage, DB_KEY);
  if (!db || db.version !== 1) { db = freshDb(); saveDb(); }

  let session = loadJson(sessionStorage, SESSION_KEY) || loadJson(localStorage, SESSION_KEY);
  const todayIdx = () => (new Date().getDay() + 6) % 7;

  const ui = {
    nav: localStorage.getItem(NAV_KEY) === "drawer" ? "drawer" : "tabs",
    loginRole: "student",
    weekOffset: 0,
    day: todayIdx(),
    studentId: db.students[0].id,
    resultsRange: "4w",
    resultsSubject: "",
    resultsStudent: "all",
    chatWith: null,
    examFilter: "all",
  };

  // ---------- Yardımcılar ----------

  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const $ = (sel, root = document) => root.querySelector(sel);
  const parseIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fmtDay = (date, opts = { day: "numeric", month: "short" }) => date.toLocaleDateString("tr-TR", opts);
  const fmtTime = (ts) => new Date(ts).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const initials = (name) => name.split(" ").map((p) => p[0]).slice(0, 2).join("").toLocaleUpperCase("tr-TR");
  const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const net = (d, y) => Math.round((d - y / 4) * 100) / 100;
  const fmtNet = (n) => n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });

  const allSubjects = () => [...new Set([...db.subjects.yks, ...db.subjects.lgs])];
  const subjColor = (subject) => SUBJ_COLORS[allSubjects().indexOf(subject) % SUBJ_COLORS.length] || SUBJ_COLORS[0];
  const student = (id) => db.students.find((s) => s.id === id);
  const me = () => (session.role === "coach" ? db.coach : student(session.userId));
  const weekStartIso = (offset) => iso(addDays(mondayOf(new Date()), offset * 7));
  const weekLabel = (offset) => {
    const start = parseIso(weekStartIso(offset));
    const end = addDays(start, 6);
    return `${fmtDay(start, { day: "numeric" })}–${fmtDay(end)}`;
  };
  const planFor = (studentId, weekIso) => db.plans.find((p) => p.studentId === studentId && p.weekStart === weekIso);
  const findItem = (itemId) => {
    for (const plan of db.plans) {
      const item = plan.items.find((i) => i.id === itemId);
      if (item) return { plan, item };
    }
    return null;
  };

  const emptyCounts = () => ({ 3: { d: 0, y: 0 }, 2: { d: 0, y: 0 }, 1: { d: 0, y: 0 }, 0: 0 });
  const addCounts = (acc, c) => {
    if (!c) return acc;
    [3, 2, 1].forEach((n) => { acc[n].d += c[n].d; acc[n].y += c[n].y; });
    acc[0] += c[0];
    return acc;
  };
  const countTotal = (c) => (c ? c[3].d + c[3].y + c[2].d + c[2].y + c[1].d + c[1].y + c[0] : 0);
  const countCorrect = (c) => c[3].d + c[2].d + c[1].d;
  const countWrong = (c) => c[3].y + c[2].y + c[1].y;

  const weekProgress = (studentId, offset) => {
    const plan = planFor(studentId, weekStartIso(offset));
    if (!plan || plan.status !== "published") return { total: 0, done: 0, due: 0 };
    const limit = offset < 0 ? 7 : offset > 0 ? 0 : todayIdx() + 1;
    const due = plan.items.filter((i) => i.day < limit);
    const done = plan.items.filter((i) => db.logs[i.id] && db.logs[i.id].status !== "skipped");
    return { total: plan.items.length, done: done.length, due: due.length };
  };

  const collectCounts = (studentId, range, subject) => {
    const acc = emptyCounts();
    const bySubject = {};
    const weeks = range === "1w" ? [0] : range === "4w" ? [0, -1, -2, -3] : null;
    const allowed = weeks && new Set(weeks.map(weekStartIso));
    db.plans
      .filter((p) => p.studentId === studentId && (!allowed || allowed.has(p.weekStart)))
      .forEach((plan) => plan.items.forEach((item) => {
        const log = db.logs[item.id];
        if (!log || !log.counts || (subject && item.subject !== subject)) return;
        addCounts(acc, log.counts);
        bySubject[item.subject] = addCounts(bySubject[item.subject] || emptyCounts(), log.counts);
      }));
    return { acc, bySubject };
  };

  const unreadFor = (userId, studentId) => {
    const since = db.reads[userId] || 0;
    return db.messages.filter((m) => m.studentId === studentId && m.from !== userId && m.at > since).length;
  };
  const totalUnread = () => (session.role === "coach"
    ? db.students.reduce((s, st) => s + unreadFor("c1", st.id), 0)
    : unreadFor(session.userId, session.userId));

  // ---------- Bildirim ----------

  let toastTimer = null;
  const toast = (text, undo) => {
    const el = $("#toast");
    el.innerHTML = `<span>${esc(text)}</span>${undo ? '<button type="button" data-act="undo">Geri al</button>' : ""}`;
    el.classList.add("show");
    toast.undo = undo || null;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.classList.remove("show"); toast.undo = null; }, undo ? 5000 : 2600);
  };

  // ---------- Giriş ----------

  const renderLogin = () => {
    const accounts = ui.loginRole === "coach" ? [db.coach] : db.students;
    return `
      <main class="login">
        <form class="login-card" data-form="login">
          <div class="brand"><span class="brand-mark">ÖK</span><div>Özelim Koçluk<small>Ders programı ve takip paneli</small></div></div>
          <div>
            <h1>Giriş yap</h1>
            <p class="muted small">Hesap türünü seç.</p>
          </div>
          <div class="segmented full" role="group" aria-label="Hesap türü">
            <button type="button" data-act="login-role" data-role="student" aria-pressed="${ui.loginRole === "student"}">Öğrenci</button>
            <button type="button" data-act="login-role" data-role="coach" aria-pressed="${ui.loginRole === "coach"}">Öğretmen</button>
          </div>
          <label class="field"><span>Demo hesabı</span>
            <select class="select" name="account">${accounts.map((a) => `<option value="${a.id}">${esc(a.name)}${a.goal ? ` · ${esc(a.goal)}` : ""}</option>`).join("")}</select>
          </label>
          <label class="field"><span>E-posta</span><input class="input" type="email" value="${ui.loginRole === "coach" ? "koc" : "ogrenci"}@ornek.com" readonly></label>
          <label class="field"><span>Şifre</span><input class="input" type="password" value="demo-sifre" readonly></label>
          <button class="btn btn-primary btn-block" type="submit">${ui.loginRole === "coach" ? "Öğretmen olarak gir" : "Öğrenci olarak gir"}</button>
          <p class="login-note">Taslak sürüm. Giriş gerçek değil; veriler yalnızca bu tarayıcıda tutulur.</p>
          <div class="login-foot">
            <span class="small muted">Telefonda menü düzeni</span>
            ${navToggle()}
          </div>
        </form>
      </main>`;
  };

  const navToggle = () => `
    <div class="segmented full" role="group" aria-label="Menü düzeni">
      <button type="button" data-act="nav-mode" data-mode="tabs" aria-pressed="${ui.nav === "tabs"}">Alt sekmeler</button>
      <button type="button" data-act="nav-mode" data-mode="drawer" aria-pressed="${ui.nav === "drawer"}">Sol üst menü</button>
    </div>`;

  // ---------- Kabuk ----------

  const route = () => {
    const name = location.hash.replace(/^#\/?/, "").split("/")[0];
    const items = NAV[session.role].map((n) => n.id);
    return name === "profil" || items.includes(name) ? name : items[0];
  };
  const navTitle = (r) => (r === "profil" ? "Profil" : NAV[session.role].find((n) => n.id === r).label);

  const renderShell = () => {
    const r = route();
    const user = me();
    const unread = totalUnread();
    const links = NAV[session.role].map((n) => `
      <a href="#/${n.id}" ${r === n.id ? 'aria-current="page"' : ""}>${ICONS[n.icon]}<span>${n.label}</span>${n.id === "sohbet" && unread ? `<span class="count unread">${unread}</span>` : ""}</a>`).join("");
    const tabs = NAV[session.role].map((n) => `
      <a href="#/${n.id}" ${r === n.id ? 'aria-current="page"' : ""}>${ICONS[n.icon]}<span>${n.short}</span>${n.id === "sohbet" && unread ? '<i class="dot"></i>' : ""}</a>`).join("");

    return `
      <div class="shell nav-${ui.nav}">
        <aside class="sidebar" id="sidebar" aria-label="Ana menü">
          <div class="sidebar-head">
            <div class="brand"><span class="brand-mark">ÖK</span><div>Özelim Koçluk<small>${session.role === "coach" ? "Öğretmen paneli" : "Öğrenci paneli"}</small></div></div>
            <button class="icon-btn close-btn" type="button" data-act="drawer-close" aria-label="Menüyü kapat">${ICONS.close}</button>
          </div>
          <nav class="side-nav">
            ${links}
            <hr>
            <a href="#/profil" ${r === "profil" ? 'aria-current="page"' : ""}>${ICONS.user}<span>Profil ve ayarlar</span></a>
          </nav>
          <div class="side-user">
            <span class="avatar">${initials(user.name)}</span>
            <div class="grow"><div>${esc(user.name)}</div><span class="small muted">${session.role === "coach" ? "Öğretmen" : esc(user.goal)}</span></div>
            <button class="icon-btn" type="button" data-act="logout" aria-label="Çıkış yap" title="Çıkış yap">${ICONS.logout}</button>
          </div>
        </aside>
        <div class="scrim" data-act="drawer-close"></div>
        <header class="topbar">
          <button class="icon-btn menu-btn" type="button" data-act="drawer-open" aria-label="Menüyü aç" aria-controls="sidebar">${ICONS.menu}</button>
          <div class="topbar-title">${navTitle(r)}</div>
          <button class="avatar-btn" type="button" data-act="go" data-to="profil" aria-label="Profil"><span class="avatar">${initials(user.name)}</span></button>
        </header>
        <main class="main" id="main">${renderPage(r)}</main>
        <nav class="tabbar" aria-label="Sekmeler">${tabs}</nav>
      </div>`;
  };

  const renderPage = (r) => {
    if (r === "profil") return pageProfile();
    if (session.role === "student") {
      if (r === "program") return pageProgram(session.userId, false);
      if (r === "sonuclar") return pageResults(session.userId);
      if (r === "sinavlar") return pageExams([session.userId]);
      if (r === "sohbet") return pageChat();
    }
    if (r === "ogrenciler") return pageStudents();
    if (r === "programlar") return pageProgram(ui.studentId, true);
    if (r === "sonuclar") return pageCoachResults();
    if (r === "sinavlar") return pageExams(db.students.map((s) => s.id));
    if (r === "sohbet") return pageChat();
    return "";
  };

  // ---------- Ders programı ----------

  const statusChip = (item) => {
    const log = db.logs[item.id];
    if (log) return `<span class="chip status ${STATUS[log.status].cls}">${STATUS[log.status].label}</span>`;
    return '<span class="chip status">Bekliyor</span>';
  };

  const lvBar = (c) => {
    const total = countTotal(c);
    if (!total) return "";
    const seg = (n, v) => (v ? `<i class="lv${n}" style="width:${(v / total) * 100}%"></i>` : "");
    return `<div class="lvbar" title="3: ${c[3].d + c[3].y} · 2: ${c[2].d + c[2].y} · 1: ${c[1].d + c[1].y} · 0: ${c[0]}">${seg(3, c[3].d + c[3].y)}${seg(2, c[2].d + c[2].y)}${seg(1, c[1].d + c[1].y)}${seg(0, c[0])}</div>`;
  };

  const taskCard = (item, editable) => {
    const log = db.logs[item.id];
    const meta = [KINDS[item.kind], item.target ? `${item.target} soru` : null, `${item.minutes} dk`].filter(Boolean);
    let result = "";
    if (log && log.counts) {
      const c = log.counts;
      result = `<span>· ${countCorrect(c)} D / ${countWrong(c)} Y / ${c[0]} B</span>`;
    }
    return `
      <button type="button" class="task ${log && log.status !== "skipped" ? "is-done" : ""}" style="--subj:${subjColor(item.subject)}" data-act="${editable ? "edit-item" : "open-item"}" data-id="${item.id}">
        <div class="task-top"><span class="subj">${esc(item.subject)}</span>${statusChip(item)}</div>
        <div class="task-title">${esc(item.topic)}</div>
        <div class="task-meta">${meta.map(esc).join(" · ")} ${result}</div>
        ${log && log.counts ? lvBar(log.counts) : ""}
      </button>`;
  };

  const pageProgram = (studentId, editable) => {
    const weekIso = weekStartIso(ui.weekOffset);
    const plan = planFor(studentId, weekIso);
    const visible = plan && (editable || plan.status === "published");
    const isCurrent = ui.weekOffset === 0;
    const progress = weekProgress(studentId, ui.weekOffset);
    const st = student(studentId);

    const head = `
      <div class="page-head">
        ${editable ? `
          <select class="select" style="width:auto;min-width:200px" data-change="pick-student" aria-label="Öğrenci">
            ${db.students.map((s) => `<option value="${s.id}" ${s.id === studentId ? "selected" : ""}>${esc(s.name)} · ${esc(s.goal)}</option>`).join("")}
          </select>` : `<div class="grow"><h1>Bu hafta</h1><p>${progress.total ? `${progress.done}/${progress.total} görev tamamlandı` : "Program yok"}</p></div>`}
        <div class="week-nav">
          <button class="icon-btn" type="button" data-act="week" data-d="-1" aria-label="Önceki hafta">${ICONS.left}</button>
          <span>${weekLabel(ui.weekOffset)}${isCurrent ? "" : ui.weekOffset < 0 ? " · geçmiş" : " · gelecek"}</span>
          <button class="icon-btn" type="button" data-act="week" data-d="1" aria-label="Sonraki hafta">${ICONS.right}</button>
        </div>
        ${editable ? `<div class="grow"></div>${plan ? `
          <span class="chip ${plan.status === "published" ? "chip-ok" : "chip-warn"}">${plan.status === "published" ? "Yayında" : "Taslak"}</span>
          ${plan.status === "published"
            ? '<button class="btn btn-sm" type="button" data-act="unpublish">Taslağa al</button>'
            : '<button class="btn btn-sm btn-primary" type="button" data-act="publish">Yayınla</button>'}` : ""}
          <button class="btn btn-sm" type="button" data-act="copy-week" title="Önceki haftanın görevlerini bu haftaya kopyala">${ICONS.copy}<span>Önceki haftayı kopyala</span></button>` : ""}
      </div>`;

    if (!visible) {
      return `${head}${editable
        ? `<div class="empty">${ICONS.empty}<b>Bu hafta için program yok</b><span>${esc(st.name)} için yeni bir hafta başlat ya da önceki haftayı kopyala.</span><button class="btn btn-primary" type="button" data-act="new-plan">${ICONS.plus}Boş program oluştur</button></div>`
        : `<div class="empty">${ICONS.empty}<b>Program henüz yayınlanmadı</b><span>Koçun bu haftanın programını yayınlayınca burada göreceksin.</span></div>`}`;
    }

    const banner = editable && plan.status === "draft"
      ? `<div class="banner">${ICONS.info}<span>Taslak: ${esc(st.name)} bu programı yayınlayana kadar görmez.</span></div>` : "";

    const strip = `
      <div class="day-strip" role="group" aria-label="Gün seç">
        ${DAY_SHORT.map((d, i) => {
          const items = plan.items.filter((it) => it.day === i);
          const date = addDays(parseIso(weekIso), i);
          const isToday = isCurrent && i === todayIdx();
          return `<button type="button" class="${isToday ? "today" : ""}" data-act="day" data-day="${i}" aria-pressed="${ui.day === i}">
            ${d}<b>${date.getDate()}</b>
            <span class="pips">${items.slice(0, 4).map((it) => `<i class="${db.logs[it.id] && db.logs[it.id].status !== "skipped" ? "on" : ""}"></i>`).join("")}</span>
          </button>`;
        }).join("")}
      </div>`;

    const cols = DAY_LONG.map((name, i) => {
      const items = plan.items.filter((it) => it.day === i);
      const date = addDays(parseIso(weekIso), i);
      const isToday = isCurrent && i === todayIdx();
      return `
        <section class="day-col ${ui.day === i ? "is-selected" : ""} ${isToday ? "today" : ""}" aria-label="${name}">
          <div class="day-col-head"><b>${name}</b><span class="muted">${fmtDay(date)}</span></div>
          ${items.length ? items.map((it) => taskCard(it, editable)).join("") : editable ? "" : '<div class="empty small" style="padding:20px 12px">Bu gün için görev yok.</div>'}
          ${editable ? `<button type="button" class="add-slot" data-act="add-item" data-day="${i}">${ICONS.plus}Görev ekle</button>` : ""}
        </section>`;
    }).join("");

    return `${head}${banner}${strip}<div class="week-grid">${cols}</div>`;
  };

  // ---------- Görev sayfası (öğrenci) ----------

  const stepper = (name, value, label) => `
    <span class="stepper-wrap ${name.endsWith("y") ? "second" : ""}">
      <span class="stepper">
        <button type="button" data-act="step" data-name="${name}" data-d="-1" aria-label="${label} azalt">−</button>
        <input type="number" inputmode="numeric" min="0" name="${name}" value="${value}" aria-label="${label}">
        <button type="button" data-act="step" data-name="${name}" data-d="1" aria-label="${label} artır">+</button>
      </span>
      <small>${label.split(" ")[1]}</small>
    </span>`;

  const metaInput = (c, target) => `
    <div class="meta-input" data-target="${target || 0}">
      ${LEVELS.map((lv) => (lv.n === 0
        ? `<div class="meta-line blank lv0"><span class="lv-badge">0</span><span class="lbl"><b>${lv.name}</b><span>${lv.hint}</span></span>${stepper("c0", c[0], "0 boş")}</div>`
        : `<div class="meta-line lv${lv.n}"><span class="lv-badge">${lv.n}</span><span class="lbl"><b>${lv.name}</b><span>${lv.hint}</span></span>${stepper(`c${lv.n}d`, c[lv.n].d, `${lv.n} doğru`)}${stepper(`c${lv.n}y`, c[lv.n].y, `${lv.n} yanlış`)}</div>`)).join("")}
      <div class="meta-sum" id="meta-sum"></div>
    </div>`;

  const readCounts = (form) => {
    const v = (n) => Math.max(0, parseInt(form.elements[n]?.value, 10) || 0);
    return { 3: { d: v("c3d"), y: v("c3y") }, 2: { d: v("c2d"), y: v("c2y") }, 1: { d: v("c1d"), y: v("c1y") }, 0: v("c0") };
  };

  const updateMetaSum = () => {
    const form = $("#sheet-root form");
    const box = form && form.querySelector(".meta-input");
    if (!box) return;
    const c = readCounts(form);
    const total = countTotal(c);
    const target = Number(box.dataset.target);
    const sum = $("#meta-sum");
    sum.classList.toggle("over", target > 0 && total > target);
    sum.innerHTML = `<span>Toplam <b>${total}</b>${target ? ` / ${target}` : ""} soru</span><span>${countCorrect(c)} D · ${countWrong(c)} Y · Net <b>${fmtNet(net(countCorrect(c), countWrong(c)))}</b></span>`;
  };

  const openSheet = (html) => {
    $("#sheet-root").innerHTML = `<div class="sheet-scrim" data-act="sheet-close"></div><div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    document.body.style.overflow = "hidden";
    updateMetaSum();
    const first = $("#sheet-root .sheet [autofocus]");
    if (first) first.focus();
  };
  const closeSheet = () => {
    $("#sheet-root").innerHTML = "";
    document.body.style.overflow = "";
  };

  const sheetHead = (title, sub) => `
    <span class="sheet-grab"></span>
    <div class="sheet-head"><div class="grow"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>
    <button class="icon-btn" type="button" data-act="sheet-close" aria-label="Kapat">${ICONS.close}</button></div>`;

  const openItem = (itemId) => {
    const { plan, item } = findItem(itemId);
    const log = db.logs[item.id];
    const status = log ? log.status : "done";
    const date = addDays(parseIso(plan.weekStart), item.day);
    const hasQuestions = item.kind === "soru" || item.kind === "deneme";
    const c = (log && log.counts) || emptyCounts();
    openSheet(`
      <form data-form="log" data-id="${item.id}" style="display:contents">
        ${sheetHead(esc(item.topic), `${esc(item.subject)} · ${DAY_LONG[item.day]}, ${fmtDay(date, { day: "numeric", month: "long" })}`)}
        <div class="sheet-body">
          <dl class="info-list">
            <dt>Tür</dt><dd>${KINDS[item.kind]}</dd>
            ${item.target ? `<dt>Hedef</dt><dd>${item.target} soru</dd>` : ""}
            <dt>Süre</dt><dd>${item.minutes} dk</dd>
          </dl>
          ${item.note ? `<div class="coach-note"><b>Koçun notu:</b> ${esc(item.note)}</div>` : ""}
          <div class="field"><span>Durum</span>
            <div class="segmented full" role="group" aria-label="Durum">
              ${Object.entries(STATUS).map(([k, s]) => `<button type="button" data-act="pick-status" data-status="${k}" aria-pressed="${status === k}">${s.label}</button>`).join("")}
            </div>
            <input type="hidden" name="status" value="${status}">
          </div>
          ${hasQuestions ? `
            <div class="field"><span>Metakognitif puan: her soruyu ne kadar emin işaretledin?</span>${metaInput(c, item.target)}</div>` : ""}
          <label class="field"><span>Harcanan süre (dk)</span><input class="input" type="number" inputmode="numeric" min="0" name="spent" value="${log ? log.spent : item.minutes}"></label>
          <label class="field"><span>Koçuma not (isteğe bağlı)</span><textarea class="textarea" name="note" placeholder="Zorlandığın yer, sorun…">${esc(log ? log.note : "")}</textarea></label>
        </div>
        <div class="sheet-foot">
          ${log ? '<button class="btn btn-ghost btn-danger" type="button" data-act="clear-log">Kaydı sil</button>' : ""}
          <button class="btn" type="button" data-act="sheet-close">Vazgeç</button>
          <button class="btn btn-primary" type="submit">Kaydet</button>
        </div>
      </form>`);
  };

  // ---------- Görev formu (öğretmen) ----------

  const openItemEditor = (itemId, day) => {
    const found = itemId ? findItem(itemId) : null;
    const item = found ? found.item : { day, subject: "", topic: "", kind: "soru", minutes: 60, target: 40, note: "" };
    const st = student(ui.studentId);
    const subjects = db.subjects[st.track];
    const log = found && db.logs[item.id];
    openSheet(`
      <form data-form="item" data-id="${itemId || ""}" style="display:contents">
        ${sheetHead(itemId ? "Görevi düzenle" : "Görev ekle", `${esc(st.name)} · ${weekLabel(ui.weekOffset)}`)}
        <div class="sheet-body">
          ${log ? `<div class="banner info">${ICONS.info}<span>Öğrenci işaretledi: ${STATUS[log.status].label}${log.counts ? ` · ${countCorrect(log.counts)} D / ${countWrong(log.counts)} Y / ${log.counts[0]} B` : ""}${log.note ? ` · “${esc(log.note)}”` : ""}</span></div>` : ""}
          <div class="grid-2">
            <label class="field"><span>Gün</span><select class="select" name="day">${DAY_LONG.map((d, i) => `<option value="${i}" ${i === item.day ? "selected" : ""}>${d}</option>`).join("")}</select></label>
            <label class="field"><span>Ders</span><select class="select" name="subject" required>${subjects.map((s) => `<option ${s === item.subject ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
          </div>
          <label class="field"><span>Konu</span><input class="input" name="topic" required value="${esc(item.topic)}" placeholder="Örn. Türev alma kuralları" autofocus></label>
          <label class="field"><span>Tür</span><select class="select" name="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${k === item.kind ? "selected" : ""}>${v}</option>`).join("")}</select></label>
          <div class="grid-2">
            <label class="field"><span>Hedef soru</span><input class="input" type="number" inputmode="numeric" min="0" name="target" value="${item.target || ""}" placeholder="—"></label>
            <label class="field"><span>Süre (dk)</span><input class="input" type="number" inputmode="numeric" min="5" step="5" name="minutes" value="${item.minutes}" required></label>
          </div>
          <label class="field"><span>Öğrenciye not</span><textarea class="textarea" name="note" placeholder="Kaynak, sayfa, dikkat edilecek nokta…">${esc(item.note)}</textarea></label>
        </div>
        <div class="sheet-foot">
          ${itemId ? '<button class="btn btn-ghost btn-danger" type="button" data-act="delete-item">Sil</button>' : ""}
          <button class="btn" type="button" data-act="sheet-close">Vazgeç</button>
          <button class="btn btn-primary" type="submit">${itemId ? "Kaydet" : "Ekle"}</button>
        </div>
      </form>`);
  };

  // ---------- Sonuçlar ----------

  const metaTable = (c) => {
    const rows = LEVELS.map((lv) => {
      if (lv.n === 0) {
        return `<tr class="lv0"><td><span class="lv-badge">0</span></td><td class="meta-row-label"><b>${lv.name}</b><span>${lv.hint}</span></td><td class="r">${c[0]}</td><td class="r">—</td><td class="r">—</td><td>—</td></tr>`;
      }
      const n = c[lv.n].d + c[lv.n].y;
      const acc = pct(c[lv.n].d, n);
      return `<tr class="lv${lv.n}"><td><span class="lv-badge">${lv.n}</span></td><td class="meta-row-label"><b>${lv.name}</b><span>${lv.hint}</span></td>
        <td class="r">${n}</td><td class="r">${c[lv.n].d}</td><td class="r">${c[lv.n].y}</td>
        <td><div class="acc-bar"><div class="progress"><i style="width:${acc}%"></i></div><span class="num small">%${acc}</span></div></td></tr>`;
    }).join("");
    return `<div class="table-wrap"><table class="meta-table"><thead><tr><th></th><th>Seviye</th><th class="r">Soru</th><th class="r">Doğru</th><th class="r">Yanlış</th><th>Doğruluk</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  };

  const insights = (c) => {
    const n3 = c[3].d + c[3].y;
    const n2 = c[2].d + c[2].y;
    const n1 = c[1].d + c[1].y;
    const list = [];
    if (n3) list.push([3, c[3].y
      ? `“Eminim” işaretli ${n3} sorunun <b>${c[3].y}</b> tanesi yanlış (%${pct(c[3].y, n3)}). Bunlar yanlış öğrenilmiş bilgiye işaret eder; önce bunlara dönülmeli.`
      : `“Eminim” işaretli ${n3} sorunun hepsi doğru. Öz değerlendirme isabetli.`]);
    if (n2) list.push([2, `Şüpheli kalınan ${n2} sorunun %${pct(c[2].d, n2)}'i doğru. Bu konular yarım oturmuş; tekrar listesine alınmalı.`]);
    if (n1) list.push([1, `Sallanan ${n1} sorunun ${c[1].d} tanesi tuttu. Bunlar bilinmiyor sayılmalı; doğruların %${pct(c[1].d, countCorrect(c) || 1)}'i şanstan geliyor.`]);
    if (c[0]) list.push([0, `${c[0]} soru boş bırakıldı.`]);
    return list.length ? `<div class="insights">${list.map(([n, t]) => `<div class="insight lv${n}"><span class="lv-badge">${n}</span><span>${t}</span></div>`).join("")}</div>` : "";
  };

  const resultsBody = (studentId) => {
    const st = student(studentId);
    const { acc, bySubject } = collectCounts(studentId, ui.resultsRange, ui.resultsSubject);
    const total = countTotal(acc);
    const progress = ui.resultsRange === "1w" ? [weekProgress(studentId, 0)] : [0, -1, -2, -3].map((o) => weekProgress(studentId, o));
    const done = progress.reduce((s, p) => s + p.done, 0);
    const due = progress.reduce((s, p) => s + p.due, 0);
    const n3 = acc[3].d + acc[3].y;

    const filters = `
      <div class="stack-sm" style="margin-bottom:16px">
        <div class="row row-wrap">
          <div class="segmented" role="group" aria-label="Dönem">
            ${[["1w", "Bu hafta"], ["4w", "Son 4 hafta"], ["all", "Tümü"]].map(([k, l]) => `<button type="button" data-act="results-range" data-range="${k}" aria-pressed="${ui.resultsRange === k}">${l}</button>`).join("")}
          </div>
        </div>
        <div class="filter-chips" role="group" aria-label="Ders">
          <button type="button" data-act="results-subject" data-subject="" aria-pressed="${!ui.resultsSubject}">Tüm dersler</button>
          ${db.subjects[st.track].map((s) => `<button type="button" data-act="results-subject" data-subject="${esc(s)}" aria-pressed="${ui.resultsSubject === s}">${esc(s)}</button>`).join("")}
        </div>
      </div>`;

    if (!total) {
      return `${filters}<div class="empty">${ICONS.chart}<b>Bu filtrede kayıt yok</b><span>Soru çözümü görevlerini işaretledikçe sonuçlar burada birikir.</span></div>`;
    }

    const subjectRows = Object.entries(bySubject).sort((a, b) => countTotal(b[1]) - countTotal(a[1])).map(([s, c]) => {
      const s3 = c[3].d + c[3].y;
      return `<tr><td><span class="row" style="gap:8px"><i style="width:8px;height:8px;border-radius:2px;background:${subjColor(s)}"></i>${esc(s)}</span></td>
        <td class="r">${countTotal(c)}</td><td class="r">${countCorrect(c)}</td><td class="r">${countWrong(c)}</td><td class="r">${c[0]}</td>
        <td class="r"><b>${fmtNet(net(countCorrect(c), countWrong(c)))}</b></td>
        <td class="r">${s3 ? `%${pct(c[3].d, s3)}` : "—"}</td>
        <td class="r">${c[3].y ? `<span class="chip chip-danger">${c[3].y}</span>` : "0"}</td></tr>`;
    }).join("");

    return `
      ${filters}
      <div class="kpis" style="margin-bottom:16px">
        <div class="kpi"><div class="label">Çözülen soru</div><div class="value">${total}</div><div class="hint">${countCorrect(acc)} D · ${countWrong(acc)} Y · ${acc[0]} B</div></div>
        <div class="kpi"><div class="label">Net</div><div class="value">${fmtNet(net(countCorrect(acc), countWrong(acc)))}</div><div class="hint">Doğruluk %${pct(countCorrect(acc), countCorrect(acc) + countWrong(acc))}</div></div>
        <div class="kpi"><div class="label">Görev tamamlama</div><div class="value">%${pct(done, due)}</div><div class="hint">${done}/${due} görev</div></div>
        <div class="kpi"><div class="label">Eminim ama yanlış</div><div class="value" style="color:var(--danger)">${acc[3].y}</div><div class="hint">“3” işaretli ${n3} sorudan</div></div>
      </div>
      <div class="results-layout">
        <div class="card">
          <div class="card-head"><h2 class="grow">Metakognitif dağılım</h2></div>
          ${metaTable(acc)}
          <div class="card-pad" style="border-top:1px solid var(--line)">${lvBar(acc)}<div class="legend" style="margin-top:10px">${LEVELS.map((lv) => `<span class="lv${lv.n}"><i></i>${lv.n} · ${lv.name}</span>`).join("")}</div></div>
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><h2>Değerlendirme</h2></div><div class="card-pad">${insights(acc)}</div></div>
        </div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-head"><h2>Ders bazında</h2></div>
        <div class="table-wrap"><table><thead><tr><th>Ders</th><th class="r">Soru</th><th class="r">D</th><th class="r">Y</th><th class="r">B</th><th class="r">Net</th><th class="r">“3” doğruluğu</th><th class="r">3 ama yanlış</th></tr></thead><tbody>${subjectRows}</tbody></table></div>
      </div>`;
  };

  const pageResults = (studentId) => `<div class="page-head"><div class="grow"><h1>Sonuçlarım</h1><p>Soru çözümlerinin metakognitif puanlara göre dağılımı</p></div></div>${resultsBody(studentId)}`;

  const pageCoachResults = () => {
    const picker = `
      <select class="select" style="width:auto;min-width:220px" data-change="results-student" aria-label="Öğrenci">
        <option value="all" ${ui.resultsStudent === "all" ? "selected" : ""}>Tüm öğrenciler (karşılaştırma)</option>
        ${db.students.map((s) => `<option value="${s.id}" ${ui.resultsStudent === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
      </select>`;
    if (ui.resultsStudent !== "all") {
      return `<div class="page-head">${picker}</div>${resultsBody(ui.resultsStudent)}`;
    }
    const rows = db.students.map((s) => {
      const { acc } = collectCounts(s.id, "4w", "");
      const n3 = acc[3].d + acc[3].y;
      const n1 = acc[1].d + acc[1].y;
      const p = [0, -1, -2, -3].map((o) => weekProgress(s.id, o));
      const done = p.reduce((a, x) => a + x.done, 0);
      const due = p.reduce((a, x) => a + x.due, 0);
      const acc3 = pct(acc[3].d, n3);
      return `<tr class="clickable" data-act="results-open" data-id="${s.id}">
        <td><b>${esc(s.name)}</b><div class="small muted">${esc(s.goal)}</div></td>
        <td class="r">%${pct(done, due)}</td><td class="r">${countTotal(acc)}</td>
        <td class="r">${fmtNet(net(countCorrect(acc), countWrong(acc)))}</td>
        <td class="r"><span class="chip ${acc3 < 85 ? "chip-danger" : "chip-ok"}">%${acc3}</span></td>
        <td class="r">${acc[3].y}</td>
        <td class="r">${n1 ? `%${pct(acc[1].d, n1)}` : "—"}</td>
        <td class="r">${acc[0]}</td></tr>`;
    }).join("");
    return `
      <div class="page-head">${picker}<div class="grow"></div><span class="small muted">Son 4 hafta</span></div>
      <div class="card">
        <div class="table-wrap"><table>
          <thead><tr><th>Öğrenci</th><th class="r">Tamamlama</th><th class="r">Soru</th><th class="r">Net</th><th class="r">“3” doğruluğu</th><th class="r">3 ama yanlış</th><th class="r">Sallayıp tutan</th><th class="r">Boş</th></tr></thead>
          <tbody>${rows}</tbody></table></div>
      </div>
      <p class="small muted" style="margin-top:12px">“3” doğruluğu %85'in altındaysa öğrenci kendinden fazla emin: bildiğini sandığı konular yeniden ele alınmalı.</p>`;
  };

  // ---------- Öğrenciler ----------

  const pageStudents = () => {
    const cards = db.students.map((s) => {
      const p = weekProgress(s.id, 0);
      const { acc } = collectCounts(s.id, "4w", "");
      const unread = unreadFor("c1", s.id);
      const next = planFor(s.id, weekStartIso(1));
      return `
        <button type="button" class="student-card" data-act="open-student" data-id="${s.id}">
          <div class="row"><span class="avatar">${initials(s.name)}</span><div class="grow"><b>${esc(s.name)}</b><div class="small muted">${esc(s.grade)} · ${esc(s.goal)}</div></div>${unread ? `<span class="unread">${unread}</span>` : ""}</div>
          <div class="stack-sm"><div class="row small"><span class="grow muted">Bu hafta</span><span class="num">${p.done}/${p.total} görev</span></div><div class="progress"><i style="width:${pct(p.done, p.total)}%"></i></div></div>
          <div class="student-stats">
            <div><b>${fmtNet(net(countCorrect(acc), countWrong(acc)))}</b>Net (4 hafta)</div>
            <div><b style="color:var(--danger)">${acc[3].y}</b>3 ama yanlış</div>
            <div><b>${acc[0]}</b>Boş</div>
          </div>
          <div class="row row-wrap" style="gap:6px">${next ? `<span class="chip ${next.status === "published" ? "chip-ok" : "chip-warn"}">Gelecek hafta: ${next.status === "published" ? "yayında" : "taslak"}</span>` : '<span class="chip">Gelecek hafta: yok</span>'}</div>
        </button>`;
    }).join("");
    return `<div class="page-head"><div class="grow"><h1>Öğrencilerim</h1><p>${db.students.length} öğrenci · ${weekLabel(0)}</p></div><button class="btn btn-sm" type="button" data-act="invite">${ICONS.plus}Öğrenci davet et</button></div><div class="student-grid">${cards}</div>`;
  };

  // ---------- Sınavlar ----------

  const examNet = (e) => e.results.reduce((s, r) => s + net(r.d, r.y), 0);

  const pageExams = (studentIds) => {
    const isCoach = session.role === "coach";
    const ids = isCoach && ui.examFilter !== "all" ? [ui.examFilter] : studentIds;
    const exams = db.exams.filter((e) => ids.includes(e.studentId));
    const today = iso(new Date());
    const upcoming = exams.filter((e) => !e.results && e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
    const waiting = exams.filter((e) => !e.results && e.date < today);
    const past = exams.filter((e) => e.results).sort((a, b) => b.date.localeCompare(a.date));

    const item = (e) => {
      const d = parseIso(e.date);
      const who = isCoach ? ` · ${esc(student(e.studentId).name)}` : "";
      return `
        <button type="button" class="exam-item" data-act="open-exam" data-id="${e.id}">
          <div class="exam-date"><b>${d.getDate()}</b><span>${fmtDay(d, { month: "short" })}</span></div>
          <div class="grow"><b>${esc(e.name)}</b><div class="small muted">${esc(e.kind)}${who}</div></div>
          ${e.results ? `<div class="exam-net"><b>${fmtNet(examNet(e))}</b><span>net</span></div>` : `<span class="chip ${e.date < today ? "chip-warn" : "chip-primary"}">${e.date < today ? "Sonuç bekleniyor" : "Yaklaşan"}</span>`}
        </button>`;
    };
    const section = (title, list) => (list.length ? `<div class="section-label">${title}</div><div class="exam-list">${list.map(item).join("")}</div>` : "");

    return `
      <div class="page-head">
        <div class="grow"><h1>${isCoach ? "Sınavlar" : "Sınavlarım"}</h1><p>Denemeler ve sonuçları</p></div>
        ${isCoach ? `
          <select class="select" style="width:auto" data-change="exam-filter" aria-label="Öğrenci">
            <option value="all">Tüm öğrenciler</option>
            ${db.students.map((s) => `<option value="${s.id}" ${ui.examFilter === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
          </select>
          <button class="btn btn-sm btn-primary" type="button" data-act="assign-exam">${ICONS.plus}Sınav ata</button>` : ""}
      </div>
      <div class="stack">
        ${section("Yaklaşan", upcoming)}
        ${section("Sonuç girilecek", waiting)}
        ${section("Geçmiş", past)}
        ${!exams.length ? `<div class="empty">${ICONS.exam}<b>Henüz sınav yok</b></div>` : ""}
      </div>`;
  };

  const openExam = (examId) => {
    const e = db.exams.find((x) => x.id === examId);
    const d = parseIso(e.date);
    const st = student(e.studentId);
    const sub = `${esc(e.kind)} · ${fmtDay(d, { day: "numeric", month: "long", year: "numeric" })}${session.role === "coach" ? ` · ${esc(st.name)}` : ""}`;
    const canEnter = session.role === "student" && !e.results && e.date <= iso(new Date());

    if (!e.results && !canEnter) {
      openSheet(`${sheetHead(esc(e.name), sub)}<div class="sheet-body"><div class="empty">${ICONS.exam}<b>Sonuç henüz girilmedi</b><span>${e.date > iso(new Date()) ? "Sınav günü gelince öğrenci sonuçlarını ve metakognitif puanlarını girer." : "Öğrencinin sonuç girmesi bekleniyor."}</span></div></div>`);
      return;
    }
    if (canEnter) {
      const subjects = e.kind === "TYT" ? ["Türkçe", "Sosyal", "Matematik", "Fen"] : ["Türkçe", "Matematik", "Fen Bilimleri", "İnkılap Tarihi", "İngilizce", "Din Kültürü"];
      openSheet(`
        <form data-form="exam" data-id="${e.id}" style="display:contents">
          ${sheetHead(`${esc(e.name)} · sonuç gir`, sub)}
          <div class="sheet-body">
            <div class="table-wrap card"><table><thead><tr><th>Ders</th><th class="r">D</th><th class="r">Y</th><th class="r">B</th></tr></thead><tbody>
              ${subjects.map((s, i) => `<tr><td>${esc(s)}<input type="hidden" name="s${i}" value="${esc(s)}"></td>${["d", "y", "b"].map((k) => `<td class="r"><input class="input" style="width:64px;min-height:34px;text-align:right" type="number" inputmode="numeric" min="0" name="${k}${i}" value="0"></td>`).join("")}</tr>`).join("")}
            </tbody></table></div>
            <div class="field"><span>Metakognitif puan: soruları ne kadar emin işaretledin?</span>${metaInput(emptyCounts(), 0)}</div>
          </div>
          <div class="sheet-foot"><button class="btn" type="button" data-act="sheet-close">Vazgeç</button><button class="btn btn-primary" type="submit">Kaydet</button></div>
        </form>`);
      return;
    }

    const rows = e.results.map((r) => `<tr><td>${esc(r.subject)}</td><td class="r">${r.d}</td><td class="r">${r.y}</td><td class="r">${r.b}</td><td class="r"><b>${fmtNet(net(r.d, r.y))}</b></td></tr>`).join("");
    const sum = e.results.reduce((a, r) => ({ d: a.d + r.d, y: a.y + r.y, b: a.b + r.b }), { d: 0, y: 0, b: 0 });
    openSheet(`
      ${sheetHead(esc(e.name), sub)}
      <div class="sheet-body">
        <div class="card"><div class="table-wrap"><table>
          <thead><tr><th>Ders</th><th class="r">D</th><th class="r">Y</th><th class="r">B</th><th class="r">Net</th></tr></thead>
          <tbody>${rows}<tr><td><b>Toplam</b></td><td class="r">${sum.d}</td><td class="r">${sum.y}</td><td class="r">${sum.b}</td><td class="r"><b>${fmtNet(examNet(e))}</b></td></tr></tbody>
        </table></div></div>
        ${e.counts ? `<div class="card"><div class="card-head"><h3>Metakognitif dağılım</h3></div>${metaTable(e.counts)}</div>${insights(e.counts)}` : ""}
      </div>`);
  };

  const openAssignExam = () => {
    const nextWeek = iso(addDays(new Date(), 7));
    openSheet(`
      <form data-form="assign-exam" style="display:contents">
        ${sheetHead("Sınav ata", "Seçilen öğrencilerin Sınavlarım ekranına düşer")}
        <div class="sheet-body">
          <label class="field"><span>Sınav adı</span><input class="input" name="name" required placeholder="Örn. TYT Deneme 4" autofocus></label>
          <div class="grid-2">
            <label class="field"><span>Tür</span><select class="select" name="kind"><option>TYT</option><option>AYT</option><option>LGS</option><option>Konu tarama</option></select></label>
            <label class="field"><span>Tarih</span><input class="input" type="date" name="date" value="${nextWeek}" required></label>
          </div>
          <div class="field"><span>Öğrenciler</span>
            <div class="card">${db.students.map((s) => `<label class="row" style="padding:10px 14px;border-bottom:1px solid var(--line)"><input type="checkbox" name="students" value="${s.id}" checked><span class="grow">${esc(s.name)}</span><span class="small muted">${esc(s.goal)}</span></label>`).join("")}</div>
          </div>
        </div>
        <div class="sheet-foot"><button class="btn" type="button" data-act="sheet-close">Vazgeç</button><button class="btn btn-primary" type="submit">Ata</button></div>
      </form>`);
  };

  // ---------- Sohbet ----------

  const pageChat = () => {
    const isCoach = session.role === "coach";
    const sid = isCoach ? ui.chatWith : session.userId;
    const myId = isCoach ? "c1" : session.userId;

    const threads = isCoach ? `
      <div class="card thread-panel"><div class="card-head"><h2>Konuşmalar</h2></div><div class="thread-list" style="padding:6px">
        ${db.students.map((s) => {
          const last = db.messages.filter((m) => m.studentId === s.id).slice(-1)[0];
          const unread = unreadFor("c1", s.id);
          return `<button type="button" data-act="chat-open" data-id="${s.id}" aria-pressed="${sid === s.id}"><span class="avatar">${initials(s.name)}</span><div class="grow"><div>${esc(s.name)}</div><p>${last ? esc(last.text) : "Henüz mesaj yok"}</p></div>${unread ? `<span class="unread">${unread}</span>` : ""}</button>`;
        }).join("")}
      </div></div>` : "";

    let thread = "";
    if (sid) {
      const other = isCoach ? student(sid) : db.coach;
      let lastDay = "";
      const msgs = db.messages.filter((m) => m.studentId === sid).map((m) => {
        const day = new Date(m.at).toDateString();
        const sep = day !== lastDay ? `<div class="chat-day">${fmtDay(new Date(m.at), { day: "numeric", month: "long", weekday: "long" })}</div>` : "";
        lastDay = day;
        return `${sep}<div class="msg ${m.from === myId ? "mine" : ""}">${esc(m.text)}<time>${fmtTime(m.at)}</time></div>`;
      }).join("");
      thread = `
        <section class="chat">
          <div class="chat-head">
            ${isCoach ? `<button class="icon-btn back-btn" type="button" data-act="chat-back" aria-label="Konuşmalara dön">${ICONS.left}</button>` : ""}
            <span class="avatar">${initials(other.name)}</span>
            <div class="grow"><div>${esc(other.name)}</div><span class="small muted">${isCoach ? esc(other.goal) : esc(other.title)}</span></div>
          </div>
          <div class="chat-body" id="chat-body">${msgs || '<div class="chat-day">İlk mesajı sen yaz.</div>'}</div>
          <form class="chat-form" data-form="chat" data-id="${sid}">
            <input class="input" name="text" placeholder="Mesaj yaz…" autocomplete="off" aria-label="Mesaj">
            <button class="btn btn-primary" type="submit" aria-label="Gönder">${ICONS.send}</button>
          </form>
        </section>`;
      db.reads[myId] = Date.now();
      saveDb();
    } else if (isCoach) {
      thread = `<section class="chat"><div></div><div class="empty" style="border:0;align-self:center">${ICONS.chat}<b>Bir konuşma seç</b></div><div></div></section>`;
    }

    return isCoach ? `<div class="chat-layout ${sid ? "has-thread" : ""}">${threads}${thread}</div>` : thread;
  };

  // ---------- Profil ----------

  const pageProfile = () => {
    const user = me();
    return `
      <div class="stack" style="max-width:560px">
        <div class="card card-pad row"><span class="avatar" style="width:48px;height:48px;font-size:16px">${initials(user.name)}</span><div class="grow"><h2>${esc(user.name)}</h2><p class="small muted">${session.role === "coach" ? esc(user.title) : `${esc(user.grade)} · ${esc(user.goal)}`}</p></div></div>
        <div class="card">
          <div class="card-head"><h2>Taslak ayarları</h2></div>
          <div class="card-pad stack-sm">
            <span class="small muted">Telefonda menü düzeni (bilgisayarda menü her zaman solda açık)</span>
            ${navToggle()}
          </div>
        </div>
        <div class="card profile-list">
          <div><span class="grow">Demo verisini sıfırla</span><button class="btn btn-sm" type="button" data-act="reset">${ICONS.reset}Sıfırla</button></div>
          <div><span class="grow">Çıkış yap</span><button class="btn btn-sm" type="button" data-act="logout">${ICONS.logout}Çıkış</button></div>
        </div>
      </div>`;
  };

  // ---------- Çizim ----------

  const render = () => {
    const app = $("#app");
    const scrollY = window.scrollY;
    app.innerHTML = session ? renderShell() : renderLogin();
    if (session) window.scrollTo(0, scrollY);
    const chatBody = $("#chat-body");
    if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
  };

  const setDrawer = (open) => {
    const shell = $(".shell");
    if (!shell) return;
    shell.classList.toggle("drawer-open", open);
    if (open) $("#sidebar a")?.focus();
  };

  // ---------- Eylemler ----------

  const ensurePlan = (studentId, weekIso) => {
    let plan = planFor(studentId, weekIso);
    if (!plan) {
      plan = { id: uid("p"), studentId, weekStart: weekIso, status: "draft", items: [] };
      db.plans.push(plan);
    }
    return plan;
  };

  const actions = {
    "login-role": (el) => { ui.loginRole = el.dataset.role; render(); },
    "nav-mode": (el) => { ui.nav = el.dataset.mode; localStorage.setItem(NAV_KEY, ui.nav); render(); },
    "drawer-open": () => setDrawer(true),
    "drawer-close": () => setDrawer(false),
    go: (el) => { location.hash = `#/${el.dataset.to}`; },
    logout: () => {
      session = null;
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      location.hash = "";
      render();
    },
    reset: () => {
      if (!confirm("Demo verisi ilk haline dönsün mü?")) return;
      db = freshDb();
      saveDb();
      toast("Demo verisi sıfırlandı");
      render();
    },
    week: (el) => { ui.weekOffset += Number(el.dataset.d); ui.day = ui.weekOffset === 0 ? todayIdx() : 0; render(); },
    day: (el) => { ui.day = Number(el.dataset.day); render(); },
    "open-item": (el) => openItem(el.dataset.id),
    "edit-item": (el) => openItemEditor(el.dataset.id),
    "add-item": (el) => openItemEditor(null, Number(el.dataset.day)),
    "sheet-close": closeSheet,
    "pick-status": (el) => {
      const form = el.closest("form");
      form.elements.status.value = el.dataset.status;
      form.querySelectorAll('[data-act="pick-status"]').forEach((b) => b.setAttribute("aria-pressed", b === el));
    },
    step: (el) => {
      const input = el.closest("form").elements[el.dataset.name];
      input.value = Math.max(0, (parseInt(input.value, 10) || 0) + Number(el.dataset.d));
      updateMetaSum();
    },
    "clear-log": () => {
      const id = $("#sheet-root form").dataset.id;
      const prev = db.logs[id];
      delete db.logs[id];
      saveDb();
      closeSheet();
      render();
      toast("Kayıt silindi", () => { db.logs[id] = prev; saveDb(); render(); });
    },
    "delete-item": () => {
      const id = $("#sheet-root form").dataset.id;
      const { plan, item } = findItem(id);
      const index = plan.items.indexOf(item);
      plan.items.splice(index, 1);
      saveDb();
      closeSheet();
      render();
      toast("Görev silindi", () => { plan.items.splice(index, 0, item); saveDb(); render(); });
    },
    publish: () => {
      planFor(ui.studentId, weekStartIso(ui.weekOffset)).status = "published";
      saveDb();
      render();
      toast(`${student(ui.studentId).name} artık bu programı görüyor`);
    },
    unpublish: () => {
      planFor(ui.studentId, weekStartIso(ui.weekOffset)).status = "draft";
      saveDb();
      render();
      toast("Program taslağa alındı");
    },
    "new-plan": () => { ensurePlan(ui.studentId, weekStartIso(ui.weekOffset)); saveDb(); render(); },
    "copy-week": () => {
      const prev = planFor(ui.studentId, weekStartIso(ui.weekOffset - 1));
      if (!prev || !prev.items.length) { toast("Önceki haftada görev yok"); return; }
      const plan = ensurePlan(ui.studentId, weekStartIso(ui.weekOffset));
      const before = plan.items.slice();
      plan.items.push(...prev.items.map((i) => ({ ...i, id: uid("i") })));
      saveDb();
      render();
      toast(`${prev.items.length} görev kopyalandı`, () => { plan.items = before; saveDb(); render(); });
    },
    "open-student": (el) => { ui.studentId = el.dataset.id; ui.weekOffset = 0; ui.day = todayIdx(); location.hash = "#/programlar"; },
    "results-range": (el) => { ui.resultsRange = el.dataset.range; render(); },
    "results-subject": (el) => { ui.resultsSubject = el.dataset.subject; render(); },
    "results-open": (el) => { ui.resultsStudent = el.dataset.id; ui.resultsSubject = ""; render(); },
    "open-exam": (el) => openExam(el.dataset.id),
    "assign-exam": openAssignExam,
    "chat-open": (el) => { ui.chatWith = el.dataset.id; render(); },
    "chat-back": () => { ui.chatWith = null; render(); },
    invite: () => toast("Taslakta davet yok; gerçek sürümde öğrenciye kod gönderilecek"),
    undo: () => {
      const fn = toast.undo;
      $("#toast").classList.remove("show");
      toast.undo = null;
      if (fn) fn();
    },
  };

  const changes = {
    "pick-student": (el) => { ui.studentId = el.value; render(); },
    "results-student": (el) => { ui.resultsStudent = el.value; ui.resultsSubject = ""; render(); },
    "exam-filter": (el) => { ui.examFilter = el.value; render(); },
  };

  const forms = {
    login: (form) => {
      session = { role: ui.loginRole, userId: form.elements.account.value };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      ui.weekOffset = 0;
      ui.day = todayIdx();
      location.hash = `#/${NAV[session.role][0].id}`;
      render();
    },
    log: (form) => {
      const id = form.dataset.id;
      const { item } = findItem(id);
      const prev = db.logs[id];
      const status = form.elements.status.value;
      const hasQuestions = item.kind === "soru" || item.kind === "deneme";
      const counts = hasQuestions && status !== "skipped" ? readCounts(form) : null;
      if (counts && item.target && countTotal(counts) > item.target) {
        toast(`Toplam ${countTotal(counts)} soru, hedef ${item.target}. Sayıları kontrol et.`);
        return;
      }
      db.logs[id] = {
        status,
        counts: counts && countTotal(counts) ? counts : null,
        spent: Math.max(0, parseInt(form.elements.spent.value, 10) || 0),
        note: form.elements.note.value.trim(),
        at: Date.now(),
      };
      saveDb();
      closeSheet();
      render();
      toast(`${STATUS[status].label} olarak işaretlendi`, () => {
        if (prev) db.logs[id] = prev; else delete db.logs[id];
        saveDb();
        render();
      });
    },
    item: (form) => {
      const f = form.elements;
      const target = parseInt(f.target.value, 10) || null;
      const data = {
        day: Number(f.day.value),
        subject: f.subject.value,
        topic: f.topic.value.trim(),
        kind: f.kind.value,
        minutes: Math.max(5, parseInt(f.minutes.value, 10) || 30),
        target: f.kind.value === "soru" || f.kind.value === "deneme" ? target : null,
        note: f.note.value.trim(),
      };
      if (form.dataset.id) {
        Object.assign(findItem(form.dataset.id).item, data);
      } else {
        ensurePlan(ui.studentId, weekStartIso(ui.weekOffset)).items.push({ id: uid("i"), ...data });
      }
      ui.day = data.day;
      saveDb();
      closeSheet();
      render();
      toast(form.dataset.id ? "Görev güncellendi" : "Görev eklendi");
    },
    exam: (form) => {
      const e = db.exams.find((x) => x.id === form.dataset.id);
      const f = form.elements;
      const results = [];
      for (let i = 0; f[`s${i}`]; i++) {
        results.push({ subject: f[`s${i}`].value, d: +f[`d${i}`].value || 0, y: +f[`y${i}`].value || 0, b: +f[`b${i}`].value || 0 });
      }
      const counts = readCounts(form);
      e.results = results;
      e.counts = countTotal(counts) ? counts : null;
      saveDb();
      closeSheet();
      render();
      toast("Sınav sonucu kaydedildi");
    },
    "assign-exam": (form) => {
      const f = form.elements;
      const ids = [...form.querySelectorAll('input[name="students"]:checked')].map((i) => i.value);
      if (!ids.length) { toast("En az bir öğrenci seç"); return; }
      ids.forEach((sid) => db.exams.push({ id: uid("e"), studentId: sid, name: f.name.value.trim(), kind: f.kind.value, date: f.date.value, results: null, counts: null }));
      saveDb();
      closeSheet();
      render();
      toast(`${ids.length} öğrenciye atandı`);
    },
    chat: (form) => {
      const text = form.elements.text.value.trim();
      if (!text) return;
      db.messages.push({ id: uid("m"), studentId: form.dataset.id, from: session.role === "coach" ? "c1" : session.userId, text, at: Date.now() });
      saveDb();
      render();
      $(".chat-form .input")?.focus();
    },
  };

  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-act]");
    if (!el || !actions[el.dataset.act]) return;
    if (el.tagName === "A") event.preventDefault();
    actions[el.dataset.act](el, event);
  });
  document.addEventListener("change", (event) => {
    const el = event.target.closest("[data-change]");
    if (el && changes[el.dataset.change]) changes[el.dataset.change](el);
  });
  document.addEventListener("input", (event) => {
    if (event.target.closest(".meta-input")) updateMetaSum();
  });
  document.addEventListener("submit", (event) => {
    const form = event.target.closest("[data-form]");
    if (!form || !forms[form.dataset.form]) return;
    event.preventDefault();
    forms[form.dataset.form](form);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if ($("#sheet-root").innerHTML) closeSheet();
    else setDrawer(false);
  });
  window.addEventListener("hashchange", () => { closeSheet(); render(); });

  render();
})();
