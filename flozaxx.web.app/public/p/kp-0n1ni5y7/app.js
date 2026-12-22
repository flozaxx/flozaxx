"use strict";

(() => {
  const DB_KEY = "kp-demo-db-v1";
  const SESSION_KEY = "kp-demo-session";
  const NAV_KEY = "kp-demo-nav";
  const { iso, mondayOf, addDays } = window.KP_SEED;

  const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICONS = {
    program: svg('<rect x="3.5" y="5" width="17" height="15" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    results: svg('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
    exams: svg('<path d="M6 3h12v18H6zM9.5 8h5M9.5 12h5M9.5 16h3"/>'),
    chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
    students: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M18 14c2.2.6 3.5 2.8 3.5 6"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    left: svg('<path d="M15 5l-7 7 7 7"/>'),
    right: svg('<path d="M9 5l7 7-7 7"/>'),
    done: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.5"/></svg>',
    partial: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M3 8h10"/></svg>',
    skipped: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
  };

  const LEVELS = [
    [3, "Eminim", ""],
    [2, "Şüpheliyim", "iki şık arasında kaldım"],
    [1, "Salladım", ""],
    [0, "Boş", ""],
  ];
  const KINDS = { soru: "Soru çözümü", konu: "Konu çalışması", tekrar: "Tekrar", deneme: "Deneme" };
  const STATUS = { done: "Yaptım", partial: "Yarım kaldı", skipped: "Yapmadım" };
  const DAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const DAY_LONG = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  const EXAM_SUBJECTS = {
    TYT: ["Türkçe", "Sosyal", "Matematik", "Fen"],
    AYT: ["Matematik", "Fizik", "Kimya", "Biyoloji", "Edebiyat", "Tarih", "Coğrafya"],
    LGS: ["Türkçe", "Matematik", "Fen Bilimleri", "İnkılap Tarihi", "İngilizce", "Din Kültürü"],
  };

  // Sıra renk körlüğü ölçümüne göre seçildi; bkz. docs/STIL.md.
  const SUBJECT_COLORS = {
    "Matematik": "#2a6fc4", "Türkçe": "#cf5f12", "Fizik": "#0b8f86", "Fen Bilimleri": "#0b8f86", "Kimya": "#8257cf", "İnkılap Tarihi": "#8257cf",
    "Biyoloji": "#b08300", "İngilizce": "#b08300", "Tarih": "#c93f6b", "Din Kültürü": "#c93f6b", "Coğrafya": "#4f8a1c",
  };
  const tone = (subject) => `--s:${SUBJECT_COLORS[subject] || "#5f646d"}`;

  const NAV = {
    student: [
      ["program", "Ders Programım", "Program"],
      ["results", "Sonuçlarım", "Sonuçlar"],
      ["exams", "Sınavlarım", "Sınavlar"],
      ["chat", "Koçumla Sohbet", "Sohbet"],
    ],
    coach: [
      ["students", "Öğrencilerim", "Öğrenciler"],
      ["program", "Ders Programları", "Program"],
      ["results", "Sonuçlar", "Sonuçlar"],
      ["exams", "Sınavlar", "Sınavlar"],
      ["chat", "Sohbet", "Sohbet"],
    ],
  };

  // ---------- Durum ----------

  const read = (store, key) => {
    try { return JSON.parse(store.getItem(key)); } catch { return null; }
  };
  const save = () => localStorage.setItem(DB_KEY, JSON.stringify(db));

  const parseIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const todayIso = () => iso(new Date());
  const todayIdx = () => (new Date().getDay() + 6) % 7;
  const weekIso = (offset) => iso(addDays(mondayOf(new Date()), offset * 7));

  // Demo sonraki haftalarda açılınca boş görünmesin diye tarihler bugünkü haftaya taşınır.
  const moveToThisWeek = (data) => {
    const days = Math.round((parseIso(weekIso(0)) - parseIso(data.createdWeek)) / 864e5);
    if (!days) return data;
    data.plans.forEach((p) => { p.weekStart = iso(addDays(parseIso(p.weekStart), days)); });
    data.exams.forEach((e) => { e.date = iso(addDays(parseIso(e.date), days)); });
    data.createdWeek = weekIso(0);
    return data;
  };

  let db = read(localStorage, DB_KEY);
  db = db && db.version === 2 ? moveToThisWeek(db) : window.KP_SEED.build(new Date());
  save();

  let session = read(sessionStorage, SESSION_KEY) || read(localStorage, SESSION_KEY);
  if (session && session.role !== "coach" && !db.students.some((s) => s.id === session.userId)) session = null;

  const ui = {
    nav: localStorage.getItem(NAV_KEY) === "drawer" ? "drawer" : "tabs",
    loginRole: "student",
    week: 0,
    day: todayIdx(),
    studentId: db.students[0].id,
    range: "4",
    subject: "",
    examStudent: "",
    talkWith: null,
    only: "",
    fresh: "",
  };

  // ---------- Hesaplar ----------

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const int = (v) => Math.max(0, parseInt(v, 10) || 0);
  const day = (date, month = "short") => date.toLocaleDateString("tr-TR", { day: "numeric", month });
  const num = (n) => n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
  const percent = (a, b) => (b ? `%${Math.round((a / b) * 100)}` : "–");
  const options = (list, selected) => list.map(([v, label]) => `<option value="${esc(v)}" ${String(v) === String(selected) ? "selected" : ""}>${esc(label)}</option>`).join("");

  const isCoach = () => session.role === "coach";
  const student = (id) => db.students.find((s) => s.id === id);
  const viewed = () => (isCoach() ? ui.studentId : session.userId);
  const planOf = (studentId, week) => db.plans.find((p) => p.studentId === studentId && p.weekStart === week);
  const findItem = (id) => {
    const plan = db.plans.find((p) => p.items.some((i) => i.id === id));
    return { plan, item: plan.items.find((i) => i.id === id) };
  };
  const ensurePlan = (studentId, week) => {
    let plan = planOf(studentId, week);
    if (!plan) {
      plan = { id: uid("p"), studentId, weekStart: week, status: "draft", items: [] };
      db.plans.push(plan);
    }
    return plan;
  };
  const hasQuestions = (item) => item.kind === "soru" || item.kind === "deneme";
  const isDone = (item) => ["done", "partial"].includes(db.logs[item.id]?.status);

  const solved = (item) => { const c = db.logs[item.id]?.counts; return c ? total(c) : 0; };
  const share = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
  const questionSum = (items) => items.filter((i) => i.target).reduce((sum, i) => ({ done: sum.done + solved(i), all: sum.all + i.target }), { done: 0, all: 0 });

  const noCounts = () => ({ 3: { d: 0, y: 0 }, 2: { d: 0, y: 0 }, 1: { d: 0, y: 0 }, 0: 0 });
  const add = (a, b) => {
    [3, 2, 1].forEach((n) => { a[n].d += b[n].d; a[n].y += b[n].y; });
    a[0] += b[0];
    return a;
  };
  const right = (c) => c[3].d + c[2].d + c[1].d;
  const wrong = (c) => c[3].y + c[2].y + c[1].y;
  const total = (c) => right(c) + wrong(c) + c[0];
  // LGS'de üç, TYT ve AYT'de dört yanlış bir doğruyu götürür.
  const net = (d, y, track) => d - y / (track === "lgs" ? 3 : 4);
  const trackOf = (studentId) => student(studentId).track;
  const examNet = (e) => e.results.reduce((s, r) => s + net(r.d, r.y, trackOf(e.studentId)), 0);

  const gather = (studentId, weeks, subject) => {
    const since = weeks === "all" ? "" : weekIso(1 - Number(weeks));
    const out = { all: noCounts(), subjects: {}, topics: [], given: 0, done: 0 };
    const topics = {};
    db.plans.filter((p) => p.studentId === studentId && p.status === "published" && p.weekStart >= since).forEach((plan) => {
      plan.items.filter((i) => !subject || i.subject === subject).forEach((item) => {
        const log = db.logs[item.id];
        if (iso(addDays(parseIso(plan.weekStart), item.day)) <= todayIso() || log) out.given++;
        if (isDone(item)) out.done++;
        if (!log?.counts) return;
        add(out.all, log.counts);
        add(out.subjects[item.subject] ||= noCounts(), log.counts);
        if (!log.counts[3].y) return;
        const key = `${item.subject}|${item.topic}`;
        topics[key] ||= { subject: item.subject, topic: item.topic, y: 0 };
        topics[key].y += log.counts[3].y;
      });
    });
    out.topics = Object.values(topics).sort((a, b) => b.y - a.y);
    return out;
  };

  const unread = (studentId) => {
    const me = isCoach() ? "c1" : session.userId;
    return db.messages.filter((m) => m.studentId === studentId && m.from !== me && m.at > (db.reads[me]?.[studentId] ?? db.reads[me] ?? 0)).length;
  };
  const markRead = (studentId) => {
    const me = isCoach() ? "c1" : session.userId;
    if (!unread(studentId)) return;
    if (typeof db.reads[me] !== "object") {
      const before = db.reads[me] ?? 0;
      db.reads[me] = Object.fromEntries(db.students.map((s) => [s.id, before]));
    }
    db.reads[me][studentId] = Date.now();
    save();
  };

  // ---------- Giriş ve kabuk ----------

  const navChoice = () => `
    <fieldset><legend>Telefonda menü</legend><div class="choices">
      <label><input type="radio" name="nav" value="tabs" data-change="nav" ${ui.nav === "tabs" ? "checked" : ""}>Altta sekmeler</label>
      <label><input type="radio" name="nav" value="drawer" data-change="nav" ${ui.nav === "drawer" ? "checked" : ""}>Sol üstte menü</label>
    </div></fieldset>`;

  const loginPage = () => {
    const accounts = ui.loginRole === "coach" ? [db.coach] : db.students;
    return `
      <main class="login">
        <h1>Özelim <mark>Koçluk</mark></h1>
        <form data-form="login">
          <fieldset><legend>Giriş</legend><div class="choices">
            <label><input type="radio" name="role" value="student" data-change="login-role" ${ui.loginRole === "student" ? "checked" : ""}>Öğrenci</label>
            <label><input type="radio" name="role" value="coach" data-change="login-role" ${ui.loginRole === "coach" ? "checked" : ""}>Öğretmen</label>
          </div></fieldset>
          <label class="field"><span>Örnek hesap</span><select name="account">${options(accounts.map((a) => [a.id, a.name]))}</select></label>
          <button class="btn primary">Gir</button>
          ${navChoice()}
        </form>
      </main>`;
  };

  const route = () => {
    const name = location.hash.replace(/^#\/?/, "");
    return name === "profile" || NAV[session.role].some(([id]) => id === name) ? name : NAV[session.role][0][0];
  };

  const PAGES = { students: () => studentsPage(), program: () => programPage(), results: () => resultsPage(), exams: () => examsPage(), chat: () => chatPage(), profile: () => profilePage() };

  const shell = () => {
    const at = route();
    const page = PAGES[at]();
    const waiting = isCoach() ? db.students.reduce((n, s) => n + unread(s.id), 0) : unread(session.userId);
    const current = (id) => (id === at ? 'aria-current="page"' : "");
    const user = isCoach() ? db.coach : student(session.userId);
    const title = at === "profile" ? user.name : NAV[session.role].find(([id]) => id === at)[1];
    const talking = at === "chat" && isCoach() && ui.talkWith;
    return `
      <div class="shell by-${ui.nav} ${at === "chat" ? "is-chat" : ""}">
        <nav class="side" id="side" aria-label="Menü">
          <div class="side-top"><span>Özelim <mark>Koçluk</mark></span><button class="icon" data-act="menu-close" aria-label="Menüyü kapat">${ICONS.close}</button></div>
          ${NAV[session.role].map(([id, label]) => `<a href="#/${id}" ${current(id)}>${label}${id === "chat" && waiting ? `<span>${waiting} yeni</span>` : ""}</a>`).join("")}
          <a class="last" href="#/profile" ${current("profile")}>${esc(user.name)}</a>
        </nav>
        <button class="shade" data-act="menu-close" aria-label="Menüyü kapat" tabindex="-1"></button>
        <header class="bar">
          <button class="icon menu" data-act="menu-open" aria-label="Menü" aria-controls="side">${ICONS.menu}</button>
          <h1>${esc(title)}</h1>
          <a class="me" href="#/profile" ${at === "profile" ? "hidden" : ""}>${esc(user.name.split(" ")[0])}</a>
        </header>
        <main class="page ${talking ? "has-talk" : ""}">${page}</main>
        <nav class="tabs" aria-label="Sekmeler">
          ${NAV[session.role].map(([id, , short]) => `<a href="#/${id}" ${current(id)}>${ICONS[id]}<span>${short}${id === "chat" && waiting ? ` (${waiting})` : ""}</span></a>`).join("")}
        </nav>
      </div>`;
  };

  const studentSelect = () => `<select data-change="student" aria-label="Öğrenci">${options(db.students.map((s) => [s.id, s.name]), ui.studentId)}</select>`;

  // ---------- Öğrenciler ----------

  const studentsPage = () => `
    <div class="panel wide"><table>
      <thead><tr><th>Öğrenci</th><th>Bu hafta yapılan</th><th class="extra">Çözdüğü soru</th><th class="extra">Net</th><th class="extra">Eminken doğruluk</th><th>Emin ama yanlış</th></tr></thead>
      <tbody>${db.students.map((s) => {
        const month = gather(s.id, "4", "");
        const plan = planOf(s.id, weekIso(0));
        const week = plan?.status === "published" ? `<span class="week-strip" aria-hidden="true">${DAY_SHORT.map((d, i) => {
          const tasks = plan.items.filter((t) => t.day === i);
          return `<i title="${d}: ${tasks.filter(isDone).length}/${tasks.length}"><u style="height:${share(tasks.filter(isDone).length, tasks.length)}%"></u></i>`;
        }).join("")}</span>${plan.items.filter(isDone).length}/${plan.items.length}` : "yayında değil";
        const sure = month.all[3];
        return `<tr>
          <th><button class="link" data-act="open-student" data-id="${s.id}">${esc(s.name)}</button><span class="sub">${esc(s.grade)}, ${esc(s.goal)}</span></th>
          <td>${week}</td><td class="extra">${total(month.all)}</td><td class="extra">${num(net(right(month.all), wrong(month.all), s.track))}</td>
          <td class="extra">${percent(sure.d, sure.d + sure.y)}</td><td class="${sure.d + sure.y && sure.d / (sure.d + sure.y) < 0.85 ? "wrong" : ""}">${sure.y}</td></tr>`;
      }).join("")}</tbody>
    </table></div>
    <p class="sub foot">Soru sayıları son 4 haftadan.</p>
    <button class="btn" data-act="new-student">Öğrenci ekle</button>`;

  const studentForm = () => openDialog("Öğrenci ekle", "", `
    <label class="field"><span>Ad soyad</span><input name="name" required maxlength="80" autocomplete="off"></label>
    <div class="pair">
      <label class="field"><span>Sınıf</span><select name="grade">${options(["7. sınıf", "8. sınıf", "9. sınıf", "10. sınıf", "11. sınıf", "12. sınıf", "Mezun"].map((g) => [g, g]), "12. sınıf")}</select></label>
      <label class="field"><span>Hedef</span><select name="goal">${options(["LGS", "YKS sayısal", "YKS eşit ağırlık", "YKS sözel", "YKS dil"].map((g) => [g, g]), "YKS sayısal")}</select></label>
    </div>
    <div class="actions"><button class="btn primary">Ekle</button></div>`, "student");

  // ---------- Program ----------

  const taskCard = (item) => {
    const log = db.logs[item.id];
    const state = log?.status || "";
    const c = log?.counts;
    const pct = share(solved(item), item.target);
    const kind = item.target ? "" : `${item.kind === "konu" ? "Konu" : KINDS[item.kind]}, `;
    const progress = item.target
      ? `<span class="count"><b>${solved(item)}/${item.target}</b><span>soru</span><em>%${pct}</em></span><span class="track"><i style="width:${pct}%"></i></span>`
      : "";
    const word = { partial: "Yarım kaldı", skipped: "Yapılmadı", done: isCoach() && !c ? "Yapıldı" : "" }[state];
    const result = c ? `${right(c)} D  ${wrong(c)} Y  ${c[0]} B` : word;
    return `
      <article class="task ${state} ${ui.fresh === item.id ? "fresh" : ""} ${ui.only && ui.only !== item.subject ? "dim" : ""}" style="${tone(item.subject)}" data-task="${item.id}" ${isCoach() ? 'draggable="true"' : ""}>
        <button class="task-open" data-act="${isCoach() ? "edit-item" : "open-item"}" data-id="${item.id}">
          <span class="subject">${esc(item.subject)}</span>
          <span class="topic">${esc(item.topic)}</span>
          <span class="meta">${kind}${item.minutes}\u00a0dk</span>
          ${progress}
          ${result ? `<span class="result">${result}</span>` : ""}
        </button>
        ${isCoach() ? "" : `<button class="tick" data-act="tick" data-id="${item.id}" aria-label="${esc(item.topic)}: ${state ? STATUS[state] : "işaretle"}"><i>${state ? ICONS[state] : ""}</i></button>`}
      </article>`;
  };

  const subjectBar = (items) => {
    const subjects = [...new Set(items.filter((i) => i.target).map((i) => i.subject))];
    if (!subjects.length) return "";
    return `<div class="by-subject" role="group" aria-label="Derslere göre bu hafta">${subjects.map((s) => {
      const q = questionSum(items.filter((i) => i.subject === s));
      return `<button style="${tone(s)}" data-act="only" data-subject="${esc(s)}" aria-pressed="${ui.only === s}">
        <span class="subject">${esc(s)}</span><span class="count"><b>${q.done}/${q.all}</b><span>soru</span><em>%${share(q.done, q.all)}</em></span>
        <span class="track"><i style="width:${share(q.done, q.all)}%"></i></span></button>`;
    }).join("")}</div>`;
  };

  const programPage = () => {
    const week = weekIso(ui.week);
    const start = parseIso(week);
    const plan = planOf(viewed(), week);
    const items = plan && (isCoach() || plan.status === "published") ? plan.items : [];
    const hidden = !isCoach() && plan?.status !== "published";
    const isToday = (i) => ui.week === 0 && i === todayIdx();
    const end = addDays(start, 6);
    const span = start.getMonth() === end.getMonth() ? `${start.getDate()}–${day(end)}` : `${day(start)} – ${day(end)}`;

    const tools = `
      <div class="tools">
        ${isCoach() ? studentSelect() : ""}
        <div class="week">
          <button class="icon" data-act="week" data-by="-1" aria-label="Önceki hafta">${ICONS.left}</button><b>${span}</b>
          <button class="icon" data-act="week" data-by="1" aria-label="Sonraki hafta">${ICONS.right}</button>
        </div>
        ${items.length ? `<span class="muted">${plan.status === "published" ? `${items.filter(isDone).length}/${items.length} görev, ${questionSum(items).done}/${questionSum(items).all} soru` : "Taslak, öğrenci görmüyor"}</span>` : ""}
        ${isCoach() ? `
          <button class="link push" data-act="copy-week">Önceki haftayı kopyala</button>
          ${plan?.status === "published"
            ? '<button class="link" data-act="unpublish">Yayından kaldır</button>'
            : `<button class="btn primary" data-act="publish" ${items.length ? "" : "disabled"}>Yayınla</button>`}` : ""}
      </div>`;

    if (hidden) return `${tools}<p class="muted">Koçun bu haftanın programını henüz yayınlamadı.</p>`;

    return `${tools}
      ${subjectBar(items)}
      <div class="days">${DAY_SHORT.map((name, i) => `<button class="${isToday(i) ? "today" : ""}" data-act="day" data-day="${i}" aria-pressed="${ui.day === i}">${name}<b>${addDays(start, i).getDate()}</b><span class="track"><i style="width:${share(items.filter((t) => t.day === i && isDone(t)).length, items.filter((t) => t.day === i).length)}%"></i></span></button>`).join("")}</div>
      <div class="grid">${DAY_LONG.map((name, i) => {
        const tasks = items.filter((t) => t.day === i);
        return `<section class="day ${ui.day === i ? "on" : ""} ${isToday(i) ? "today" : ""}" data-day="${i}" aria-label="${name}">
          <span class="day-name">${name}<b>${addDays(start, i).getDate()}</b></span>
          ${tasks.map(taskCard).join("") || (isCoach() ? "" : '<p class="muted">Görev yok.</p>')}
          ${isCoach() ? `<button class="add" data-act="add-item" data-day="${i}">+ Görev</button>` : ""}
        </section>`;
      }).join("")}</div>`;
  };

  // ---------- Pencere ----------

  const sheet = $("#sheet");
  const openDialog = (title, sub, body, form, id = "", subject = "") => {
    const top = `<div class="dialog-top"><div><h2>${title}</h2>${sub ? `<span class="sub">${sub}</span>` : ""}</div><button type="button" class="icon" data-act="close" aria-label="Kapat">${ICONS.close}</button></div>`;
    sheet.innerHTML = form ? `<form data-form="${form}" data-id="${id}">${top}${body}</form>` : `<div class="body">${top}${body}</div>`;
    sheet.setAttribute("aria-label", title);
    sheet.className = subject ? "toned" : "";
    sheet.style.cssText = subject ? tone(subject) : "";
    sheet.showModal();
    sheet.scrollTop = 0;
    updateSum();
  };

  const countField = (name, value, label) => `<input type="number" inputmode="numeric" min="0" max="999" name="${name}" value="${value || ""}" placeholder="0" aria-label="${label}">`;

  const countsTable = (c, target) => `
    <table class="entry">
      <thead><tr><th>Cevaplarken ne kadar emindin?</th><th>Doğru</th><th>Yanlış</th></tr></thead>
      <tbody>${LEVELS.map(([n, name, hint]) => `<tr>
        <th><span class="n n${n}">${n}</span>${name}${hint ? `<span class="sub">${hint}</span>` : ""}</th>
        ${n ? `<td>${countField(`c${n}d`, c[n].d, `${name}, doğru`)}</td><td>${countField(`c${n}y`, c[n].y, `${name}, yanlış`)}</td>` : `<td colspan="2">${countField("c0", c[0], "Boş soru sayısı")}</td>`}
      </tr>`).join("")}</tbody>
    </table>
    <div id="sum" data-target="${target || ""}"><p aria-live="polite"></p>${target ? '<span class="track"><i></i></span>' : ""}</div>`;

  const readCounts = (form) => {
    const v = (name) => int(form.elements[name].value);
    return { 3: { d: v("c3d"), y: v("c3y") }, 2: { d: v("c2d"), y: v("c2y") }, 1: { d: v("c1d"), y: v("c1y") }, 0: v("c0") };
  };

  const updateSum = () => {
    const sum = $("#sum");
    if (!sum) return;
    const c = readCounts(sheet.querySelector("form"));
    const target = int(sum.dataset.target);
    const n = total(c);
    const parts = n ? `, ${right(c)} doğru, ${wrong(c)} yanlış, ${c[0]} boş` : "";
    sum.firstChild.textContent = target ? `${n}/${target} soru, %${share(n, target)}${parts}` : n ? `${n} soru${parts}` : "";
    if (!target) return;
    sum.querySelector("i").style.width = `${share(n, target)}%`;
    // Hedefin altında kalan giriş "yarım" sayılır; öğrenci elle seçtiyse seçimi korunur.
    const form = sheet.querySelector("form");
    if (n && !form.dataset.chosen) form.elements.status.value = n < target ? "partial" : "done";
  };

  const showError = (text) => {
    const box = sheet.querySelector(".error");
    box.textContent = text;
    box.scrollIntoView({ block: "nearest" });
  };

  const openItem = (id) => {
    const { plan, item } = findItem(id);
    const log = db.logs[id];
    const date = addDays(parseIso(plan.weekStart), item.day);
    const size = item.target ? `${item.target} soru` : KINDS[item.kind].toLocaleLowerCase("tr-TR");
    openDialog(esc(item.topic), `${esc(item.subject)}, ${size}, ${item.minutes} dk. ${day(date, "long")} ${DAY_LONG[item.day]}`, `
      ${item.note ? `<p class="note">${esc(item.note)}</p>` : ""}
      <div class="choices">${Object.entries(STATUS).map(([k, label]) => `<label><input type="radio" name="status" value="${k}" ${k === (log?.status || "done") ? "checked" : ""}>${label}</label>`).join("")}</div>
      <div id="work" ${log?.status === "skipped" ? "hidden" : ""}>
        ${hasQuestions(item) ? `<div>${countsTable(log?.counts || noCounts(), item.target)}</div>` : ""}
        <label class="field" style="max-width:140px"><span>Süre (dk)</span><input type="number" inputmode="numeric" min="0" max="999" name="spent" value="${log?.spent || item.minutes}"></label>
      </div>
      <label class="field"><span>Koçuna not</span><textarea name="note" maxlength="1000">${esc(log?.note)}</textarea></label>
      <p class="error" role="alert"></p>
      <div class="actions">${log ? '<button type="button" class="link" data-act="clear-log">İşareti kaldır</button>' : ""}<button class="btn primary">Kaydet</button></div>`, "log", id, item.subject);
    if (log) sheet.querySelector("form").dataset.chosen = "1";
  };

  const itemForm = (id, preset) => {
    const item = id ? findItem(id).item : { kind: "soru", minutes: 60, target: 40, topic: "", note: "", ...preset };
    const log = id && db.logs[id];
    const who = student(ui.studentId);
    openDialog(id ? "Görevi düzenle" : "Görev ekle", esc(who.name), `
      ${log?.note ? `<p class="note">${esc(log.note)}<span class="sub">${esc(who.name)}</span></p>` : ""}
      <label class="field"><span>Konu</span><input name="topic" required maxlength="120" value="${esc(item.topic)}"></label>
      <div class="pair">
        <label class="field"><span>Ders</span><select name="subject">${options(db.subjects[who.track].map((s) => [s, s]), item.subject)}</select></label>
        <label class="field"><span>Gün</span><select name="day">${options(DAY_LONG.map((d, i) => [i, d]), item.day)}</select></label>
      </div>
      <label class="field"><span>Tür</span><select name="kind">${options(Object.entries(KINDS), item.kind)}</select></label>
      <div class="pair">
        <label class="field"><span>Soru sayısı</span><input type="number" inputmode="numeric" min="0" max="999" name="target" value="${item.target || ""}"></label>
        <label class="field"><span>Süre (dk)</span><input type="number" inputmode="numeric" min="5" max="600" name="minutes" value="${item.minutes}" required></label>
      </div>
      <label class="field"><span>Öğrenciye not</span><textarea name="note" maxlength="1000">${esc(item.note)}</textarea></label>
      <div class="actions">${id ? '<button type="button" class="link" data-act="delete-item">Görevi sil</button>' : ""}<button class="btn primary">${id ? "Kaydet" : "Ekle"}</button></div>`, "item", id || "");
  };

  // ---------- Sonuçlar ----------

  const levelChart = (c) => {
    const most = Math.max(...LEVELS.map(([n]) => (n ? c[n].d + c[n].y : c[0])), 1);
    const bar = (cls, v) => (v ? `<i class="${cls}" style="width:${(v / most) * 100}%"></i>` : "");
    return `<div class="levels">
      ${LEVELS.map(([n, name]) => {
        const [d, y] = n ? [c[n].d, c[n].y] : [0, 0];
        return `<div class="level">
          <span class="n n${n}">${n}</span><span class="name">${name}</span>
          <span class="bars">${n ? bar("d", d) + bar("y", y) : bar("b", c[0])}</span>
          <span class="nums">${n ? `${d} doğru, <span class="${n === 3 && y ? "wrong" : ""}">${y} yanlış</span>` : `${c[0]} soru`}</span>
          <span class="acc">${n ? percent(d, d + y) : ""}</span>
        </div>`;
      }).join("")}
      <p class="key"><span><i class="d"></i>Doğru</span><span><i class="y"></i>Yanlış</span><span><i class="b"></i>Boş</span></p>
    </div>`;
  };

  const resultsPage = () => {
    const who = student(viewed());
    const r = gather(who.id, ui.range, ui.subject);
    const tools = `
      <div class="tools">
        ${isCoach() ? studentSelect() : ""}
        <select data-change="range" aria-label="Dönem">${options([["1", "Bu hafta"], ["4", "Son 4 hafta"], ["all", "Tüm zamanlar"]], ui.range)}</select>
        <select data-change="subject" aria-label="Ders">${options([["", "Tüm dersler"], ...db.subjects[who.track].map((s) => [s, s])], ui.subject)}</select>
      </div>`;
    if (!total(r.all)) return `${tools}<p class="muted">Bu dönemde soru girişi yok.</p>`;

    const topics = r.topics.slice(0, 6);
    const subjects = Object.entries(r.subjects).sort((a, b) => total(b[1]) - total(a[1]));
    return `${tools}
      <div class="results">
        <section class="panel">
          <p class="hero"><b>${num(net(right(r.all), wrong(r.all), who.track))}</b> net<span>${total(r.all)} soruda ${right(r.all)} doğru, ${wrong(r.all)} yanlış</span></p>
          ${levelChart(r.all)}
        </section>
        ${topics.length ? `<section class="panel"><table>
          <thead><tr><th>Emin olup yanlış yapılan konular</th><th>Yanlış</th>${isCoach() ? "<th></th>" : ""}</tr></thead>
          <tbody>${topics.map((t) => `<tr style="${tone(t.subject)}"><th>${esc(t.topic)}<span class="subject">${esc(t.subject)}</span></th><td>${t.y}</td>${isCoach() ? `<td><button class="link" data-act="plan-review" data-subject="${esc(t.subject)}" data-topic="${esc(t.topic)}">Tekrar ver</button></td>` : ""}</tr>`).join("")}</tbody>
        </table></section>` : ""}
        ${ui.subject ? "" : `<section class="panel"><table>
          <thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th></tr></thead>
          <tbody>${subjects.map(([s, c]) => `<tr style="${tone(s)}"><th><span class="dot"></span>${esc(s)}</th><td>${right(c)}</td><td>${wrong(c)}</td><td>${c[0]}</td><td><b>${num(net(right(c), wrong(c), who.track))}</b></td></tr>`).join("")}</tbody>
        </table></section>`}
      </div>`;
  };

  // ---------- Sınavlar ----------

  const examsPage = () => {
    const list = db.exams
      .filter((e) => (isCoach() ? !ui.examStudent || e.studentId === ui.examStudent : e.studentId === session.userId))
      .sort((a, b) => b.date.localeCompare(a.date));
    const value = (e) => {
      if (e.results) {
        const before = db.exams.filter((x) => x.studentId === e.studentId && x.kind === e.kind && x.results && x.date < e.date).sort((a, b) => b.date.localeCompare(a.date))[0];
        const diff = before ? examNet(e) - examNet(before) : 0;
        return `<b>${num(examNet(e))}</b> net${diff ? `<span class="sub">öncekine göre ${diff > 0 ? "+" : "−"}${num(Math.abs(diff))}</span>` : ""}`;
      }
      if (e.date > todayIso()) {
        const days = Math.round((parseIso(e.date) - parseIso(todayIso())) / 864e5);
        return `<span class="muted">${days === 1 ? "yarın" : `${days} gün sonra`}</span>`;
      }
      return isCoach() ? '<span class="muted">sonuç girilmedi</span>' : '<span class="cta">Sonucu gir</span>';
    };
    return `
      ${isCoach() ? `<div class="tools"><select data-change="exam-student" aria-label="Öğrenci">${options([["", "Tüm öğrenciler"], ...db.students.map((s) => [s.id, s.name])], ui.examStudent)}</select><button class="btn" data-act="assign-exam">Sınav ata</button></div>` : ""}
      <div class="rows panel">${list.map((e) => `
        <button data-act="open-exam" data-id="${e.id}">
          <span class="date"><b>${parseIso(e.date).getDate()}</b>${parseIso(e.date).toLocaleDateString("tr-TR", { month: "short" })}</span>
          <span class="what"><span class="name">${esc(e.name)}</span>${isCoach() ? `<span class="sub">${esc(student(e.studentId).name)}</span>` : ""}</span>
          <span class="value">${value(e)}</span>
        </button>`).join("") || '<p class="muted">Sınav yok.</p>'}</div>`;
  };

  const openExam = (id) => {
    const e = db.exams.find((x) => x.id === id);
    const when = `${day(parseIso(e.date), "long")}${isCoach() ? `, ${esc(student(e.studentId).name)}` : ""}`;
    if (e.results) {
      openDialog(esc(e.name), when, `<div><table>
        <thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th></tr></thead>
        <tbody>${e.results.map((r) => `<tr><th>${esc(r.subject)}</th><td>${r.d}</td><td>${r.y}</td><td>${r.b}</td><td>${num(net(r.d, r.y, trackOf(e.studentId)))}</td></tr>`).join("")}
        <tr><th>Toplam</th><td></td><td></td><td></td><td>${num(examNet(e))}</td></tr></tbody></table>
        ${e.counts ? levelChart(e.counts) : ""}</div>`);
      return;
    }
    if (isCoach() || e.date > todayIso()) {
      openDialog(esc(e.name), when, `<p>${e.date > todayIso() ? "Sonuç, sınav günü girilebilir." : "Öğrenci sonucu henüz girmedi."}</p>`);
      return;
    }
    const subjects = EXAM_SUBJECTS[e.kind] || db.subjects[trackOf(e.studentId)];
    openDialog(esc(e.name), when, `
      <div><table class="entry"><thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th></tr></thead>
        <tbody>${subjects.map((s, i) => `<tr data-subject="${esc(s)}"><th>${esc(s)}</th>${[["d", "doğru"], ["y", "yanlış"], ["b", "boş"]].map(([k, l]) => `<td>${countField(k + i, 0, `${esc(s)}, ${l}`)}</td>`).join("")}</tr>`).join("")}</tbody></table>
      ${countsTable(noCounts())}</div>
      <p class="error" role="alert"></p>
      <div class="actions"><button class="btn primary">Kaydet</button></div>`, "exam", id);
  };

  const examForm = () => openDialog("Sınav ata", "", `
    <label class="field"><span>Sınavın adı</span><input name="name" required maxlength="80"></label>
    <div class="pair">
      <label class="field"><span>Tür</span><select name="kind">${options(["TYT", "AYT", "LGS", "Konu tarama"].map((k) => [k, k]))}</select></label>
      <label class="field"><span>Tarih</span><input type="date" name="date" required value="${iso(addDays(new Date(), 7))}"></label>
    </div>
    <fieldset><legend>Öğrenciler</legend>${db.students.map((s) => `<div class="choices"><label><input type="checkbox" name="students" value="${s.id}">${esc(s.name)}</label></div>`).join("")}</fieldset>
    <p class="error" role="alert"></p>
    <div class="actions"><button class="btn primary">Ata</button></div>`, "assign-exam");

  // ---------- Sohbet ----------

  const chatPage = () => {
    const withId = isCoach() ? ui.talkWith : session.userId;
    const people = isCoach() ? `<div class="people">${db.students.map((s) => {
      const last = db.messages.filter((m) => m.studentId === s.id).at(-1);
      const isNew = s.id !== withId && unread(s.id);
      return `<button class="${isNew ? "new" : ""}" data-act="talk" data-id="${s.id}" aria-pressed="${s.id === withId}"><span class="name">${esc(s.name)}</span><span class="sub">${esc(last?.text || "")}</span></button>`;
    }).join("")}</div>` : "";
    if (!withId) return `${people}<div class="talk none"></div>`;

    markRead(withId);
    const me = isCoach() ? "c1" : session.userId;
    let lastDay = "";
    const lines = db.messages.filter((m) => m.studentId === withId).map((m) => {
      const at = new Date(m.at);
      const label = at.toDateString() === new Date().toDateString() ? "Bugün" : `${day(at, "long")} ${at.toLocaleDateString("tr-TR", { weekday: "long" })}`;
      const when = label === lastDay ? "" : `<p class="when">${label}</p>`;
      lastDay = label;
      return `${when}<div class="said ${m.from === me ? "mine" : ""}">${esc(m.text)}<time>${at.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</time></div>`;
    }).join("");
    return `${people}
      <section class="talk" aria-label="Mesajlar">
        ${isCoach() ? `<div class="week back"><button class="icon" data-act="talk-close" aria-label="Öğrenci listesine dön">${ICONS.left}</button>${esc(student(withId).name)}</div>` : ""}
        <div class="log">${lines}</div>
        <form data-form="message" data-id="${withId}"><input name="text" aria-label="Mesaj" placeholder="Mesaj" autocomplete="off" maxlength="2000"><button class="btn primary">Gönder</button></form>
      </section>`;
  };

  // ---------- Profil ----------

  const profilePage = () => {
    const user = isCoach() ? db.coach : student(session.userId);
    return `<div class="settings panel">
      <p class="muted">${isCoach() ? esc(user.title) : `${esc(user.grade)}, ${esc(user.goal)}`}</p>
      ${navChoice()}
      <div><button class="btn" data-act="logout">Çıkış yap</button></div>
      <button class="link" data-act="reset">Örnek verileri sıfırla</button>
    </div>`;
  };

  // ---------- Çizim ----------

  const render = () => {
    $("#app").innerHTML = session ? shell() : loginPage();
    const log = $(".log");
    if (log) log.scrollTop = log.scrollHeight;
  };
  const commit = () => { save(); render(); };

  let undo = null;
  let toastTimer = 0;
  const toast = (text, onUndo) => {
    const box = $("#toast");
    undo = onUndo || null;
    box.innerHTML = `<span>${esc(text)}</span>${undo ? '<button data-act="undo">Geri al</button>' : ""}`;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), undo ? 6000 : 3000);
  };

  const setLog = (id, log, text) => {
    const before = db.logs[id];
    const put = (value) => { if (value) db.logs[id] = value; else delete db.logs[id]; commit(); };
    ui.fresh = id;
    put(log);
    ui.fresh = "";
    toast(text, () => put(before));
  };

  // ---------- Eylemler ----------

  const actions = {
    "menu-open": () => { $(".shell").classList.add("menu-open"); $("#side a").focus(); },
    "menu-close": () => $(".shell").classList.remove("menu-open"),
    close: () => sheet.close(),
    logout: () => {
      session = null;
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      history.replaceState(null, "", location.pathname);
      render();
    },
    reset: () => {
      if (!confirm("Yaptığın değişiklikler silinsin, örnek veriler geri gelsin mi?")) return;
      db = window.KP_SEED.build(new Date());
      ui.studentId = db.students[0].id;
      ui.examStudent = "";
      ui.talkWith = null;
      if (!isCoach() && !student(session.userId)) { actions.logout(); save(); return; }
      commit();
      toast("Örnek veriler geri geldi");
    },
    "open-student": (el) => { ui.studentId = el.dataset.id; ui.week = 0; ui.day = todayIdx(); location.hash = "#/program"; },
    "new-student": studentForm,
    week: (el) => { ui.only = ""; ui.week += Number(el.dataset.by); ui.day = ui.week === 0 ? todayIdx() : 0; render(); },
    day: (el) => { ui.day = Number(el.dataset.day); render(); },
    tick: (el) => {
      const { item } = findItem(el.dataset.id);
      if (db.logs[item.id] || hasQuestions(item)) openItem(item.id);
      else setLog(item.id, { status: "done", counts: null, spent: item.minutes, note: "", at: Date.now() }, "Yapıldı");
    },
    only: (el) => { ui.only = ui.only === el.dataset.subject ? "" : el.dataset.subject; render(); },
    "open-item": (el) => openItem(el.dataset.id),
    "clear-log": () => {
      const { id } = sheet.querySelector("form").dataset;
      sheet.close();
      setLog(id, null, "İşaret kaldırıldı");
    },
    "edit-item": (el) => itemForm(el.dataset.id),
    "add-item": (el) => itemForm(null, { day: Number(el.dataset.day) }),
    "plan-review": (el) => {
      ui.week = 0;
      itemForm(null, { day: todayIdx(), subject: el.dataset.subject, topic: el.dataset.topic, kind: "tekrar", target: null, minutes: 40 });
    },
    "delete-item": () => {
      const { plan, item } = findItem(sheet.querySelector("form").dataset.id);
      const at = plan.items.indexOf(item);
      plan.items.splice(at, 1);
      sheet.close();
      commit();
      toast("Görev silindi", () => { plan.items.splice(at, 0, item); commit(); });
    },
    publish: () => {
      planOf(ui.studentId, weekIso(ui.week)).status = "published";
      commit();
      toast("Program yayınlandı");
    },
    unpublish: () => {
      const plan = planOf(ui.studentId, weekIso(ui.week));
      plan.status = "draft";
      commit();
      toast("Öğrenci bu haftayı artık görmüyor", () => { plan.status = "published"; commit(); });
    },
    "copy-week": () => {
      const from = planOf(ui.studentId, weekIso(ui.week - 1));
      if (!from?.items.length) { toast("Önceki haftada görev yok"); return; }
      const plan = ensurePlan(ui.studentId, weekIso(ui.week));
      const before = plan.items;
      plan.items = [...before, ...from.items.map((i) => ({ ...i, id: uid("i") }))];
      commit();
      toast(`${from.items.length} görev kopyalandı`, () => { plan.items = before; commit(); });
    },
    "open-exam": (el) => openExam(el.dataset.id),
    "assign-exam": examForm,
    talk: (el) => { ui.talkWith = el.dataset.id; render(); },
    "talk-close": () => { ui.talkWith = null; render(); },
    undo: () => {
      $("#toast").classList.remove("show");
      const run = undo;
      undo = null;
      run?.();
    },
  };

  const changes = {
    nav: (el) => { ui.nav = el.value; localStorage.setItem(NAV_KEY, el.value); render(); },
    "login-role": (el) => { ui.loginRole = el.value; render(); },
    student: (el) => { ui.studentId = el.value; ui.subject = ""; ui.only = ""; render(); },
    range: (el) => { ui.range = el.value; render(); },
    subject: (el) => { ui.subject = el.value; render(); },
    "exam-student": (el) => { ui.examStudent = el.value; render(); },
  };

  const forms = {
    login: (form) => {
      session = { role: ui.loginRole, userId: form.elements.account.value };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      ui.week = 0;
      ui.day = todayIdx();
      ui.subject = "";
      ui.only = "";
      history.replaceState(null, "", `#/${NAV[session.role][0][0]}`);
      render();
    },
    student: (form) => {
      const f = form.elements;
      const added = { id: uid("s"), name: f.name.value.trim(), grade: f.grade.value, goal: f.goal.value, track: f.goal.value === "LGS" ? "lgs" : "yks" };
      if (!added.name) return;
      db.students.push(added);
      ui.studentId = added.id;
      sheet.close();
      commit();
      toast(`${added.name} eklendi`);
    },
    log: (form) => {
      const f = form.elements;
      const status = f.status.value;
      const counts = f.c0 && status !== "skipped" ? readCounts(form) : null;
      if (counts && !total(counts)) { showError("Çözdüğün soruları gir ya da “Yapmadım”ı seç."); return; }
      sheet.close();
      setLog(form.dataset.id, { status, counts, spent: status === "skipped" ? 0 : int(f.spent.value), note: f.note.value.trim(), at: Date.now() }, "Kaydedildi");
    },
    item: (form) => {
      const f = form.elements;
      const values = {
        day: Number(f.day.value), subject: f.subject.value, topic: f.topic.value.trim(), kind: f.kind.value,
        minutes: int(f.minutes.value), target: ["soru", "deneme"].includes(f.kind.value) ? int(f.target.value) || null : null, note: f.note.value.trim(),
      };
      if (!values.topic) return;
      if (form.dataset.id) Object.assign(findItem(form.dataset.id).item, values);
      else ensurePlan(ui.studentId, weekIso(ui.week)).items.push({ id: uid("i"), ...values });
      ui.day = values.day;
      sheet.close();
      commit();
      toast(form.dataset.id ? "Görev kaydedildi" : `${DAY_LONG[values.day]} gününe eklendi`);
    },
    exam: (form) => {
      const v = (name) => int(form.elements[name].value);
      const results = [...form.querySelectorAll("[data-subject]")].map((row, i) => ({ subject: row.dataset.subject, d: v(`d${i}`), y: v(`y${i}`), b: v(`b${i}`) }));
      const sum = (k) => results.reduce((s, r) => s + r[k], 0);
      const counts = readCounts(form);
      if (!(sum("d") + sum("y") + sum("b"))) { showError("Ders sonuçlarını gir."); return; }
      if (right(counts) !== sum("d") || wrong(counts) !== sum("y") || counts[0] !== sum("b")) {
        showError(`Derslerin toplamı ${sum("d")} doğru, ${sum("y")} yanlış, ${sum("b")} boş. Alttaki toplam bununla aynı olmalı.`);
        return;
      }
      Object.assign(db.exams.find((e) => e.id === form.dataset.id), { results, counts });
      sheet.close();
      commit();
      toast("Sonuç kaydedildi");
    },
    "assign-exam": (form) => {
      const f = form.elements;
      const ids = [...form.querySelectorAll("[name=students]:checked")].map((i) => i.value);
      if (!ids.length) { showError("En az bir öğrenci seç."); return; }
      ids.forEach((studentId) => db.exams.push({ id: uid("e"), studentId, name: f.name.value.trim(), kind: f.kind.value, date: f.date.value, results: null, counts: null }));
      sheet.close();
      commit();
      toast("Sınav atandı");
    },
    message: (form) => {
      const text = form.elements.text.value.trim();
      if (!text) return;
      db.messages.push({ id: uid("m"), studentId: form.dataset.id, from: isCoach() ? "c1" : session.userId, text, at: Date.now() });
      commit();
      $(".talk input").focus();
    },
  };

  document.addEventListener("click", (event) => {
    if (event.target === sheet) { sheet.close(); return; }
    const el = event.target.closest("[data-act]");
    if (el) actions[el.dataset.act](el);
  });
  document.addEventListener("change", (event) => {
    const el = event.target.closest("[data-change]");
    if (el) changes[el.dataset.change](el);
    if (event.target.name === "status") event.target.form.dataset.chosen = "1";
    if (event.target.name === "status") $("#work").hidden = event.target.value === "skipped";
  });
  sheet.addEventListener("input", (event) => {
    if (event.target.type !== "number") return;
    // Sayı değişince durum yeniden sayıdan çıkarılır.
    if (/^c\d/.test(event.target.name)) delete event.target.form.dataset.chosen;
    updateSum();
  });
  // Öğretmen görevi başka güne sürükler; telefonda aynı iş görev formundaki "Gün" alanıyla yapılır.
  let dragged = "";
  const dayUnder = (event) => dragged && event.target.closest?.(".day[data-day]");
  document.addEventListener("dragstart", (event) => {
    const card = event.target.closest?.("[draggable=true]");
    if (!card) return;
    dragged = card.dataset.task;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", dragged);
    card.classList.add("dragging");
  });
  document.addEventListener("dragover", (event) => {
    const target = dayUnder(event);
    document.querySelectorAll(".day.drop").forEach((d) => d !== target && d.classList.remove("drop"));
    if (!target) return;
    event.preventDefault();
    target.classList.add("drop");
  });
  document.addEventListener("drop", (event) => {
    const target = dayUnder(event);
    if (!target) return;
    event.preventDefault();
    const { item } = findItem(dragged);
    const from = item.day;
    item.day = Number(target.dataset.day);
    if (item.day === from) return;
    commit();
    toast(`${DAY_LONG[item.day]} gününe taşındı`, () => { item.day = from; commit(); });
  });
  document.addEventListener("dragend", () => {
    dragged = "";
    document.querySelectorAll(".dragging, .drop").forEach((el) => el.classList.remove("dragging", "drop"));
  });
  document.addEventListener("submit", (event) => {
    event.preventDefault();
    forms[event.target.dataset.form](event.target);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && session) actions["menu-close"]();
  });
  window.addEventListener("hashchange", () => {
    if (sheet.open) sheet.close();
    $("#toast").classList.remove("show");
    render();
    window.scrollTo(0, 0);
  });
  // Öğrenci ve öğretmen iki ayrı sekmede açıkken değişiklik diğerine de düşer.
  window.addEventListener("storage", (event) => {
    if (event.key !== DB_KEY || !event.newValue || sheet.open) return;
    db = JSON.parse(event.newValue);
    if (!document.activeElement?.closest(".talk form")) render();
  });

  render();
})();
