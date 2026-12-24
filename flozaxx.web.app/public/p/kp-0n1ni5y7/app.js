"use strict";

(() => {
  const DB_KEY = "kp-demo-db-v1";
  const SESSION_KEY = "kp-demo-session";
  const NAV_KEY = "kp-demo-nav";
  const { iso, mondayOf, addDays } = window.KP_SEED;
  const CURRICULUM = window.KP_CURRICULUM;
  const REPORT = window.KP_REPORT;
  const { date: parseIso, noCounts, add, right, wrong, total, flat, percent, num, net } = REPORT;

  const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICONS = {
    today: svg('<rect x="3.5" y="5" width="17" height="15" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    progress: svg('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
    reports: svg('<path d="M4 4h16v12l-4 4H4zM20 16h-4v4M8 9h8M8 13h5"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    exams: svg('<path d="M6 3h12v18H6zM9.5 8h5M9.5 12h5M9.5 16h3"/>'),
    chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
    students: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M18 14c2.2.6 3.5 2.8 3.5 6"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    left: svg('<path d="M15 5l-7 7 7 7"/>'),
    right: svg('<path d="M9 5l7 7-7 7"/>'),
  };

  const LOGO = new URL("logo.svg", REPORT.BASE).pathname;

  const LEVELS = [
    [3, "Eminim", "cevabımdan kesin eminim"],
    [2, "Şüpheliyim", "iki şık arasında kaldım"],
    [1, "Emin değilim", "işaretledim ama hiç emin değilim"],
    [0, "Boş", "boş bıraktım"],
  ];
  const BRANCHES = { lgs: "LGS", sayisal: "YKS sayısal", esit: "YKS eşit ağırlık", sozel: "YKS sözel", dil: "YKS dil" };
  const DAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const DAY_LONG = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  const EXAM_SUBJECTS = {
    TYT: ["Türkçe", "Sosyal", "Matematik", "Fen"],
    AYT: ["Matematik", "Fizik", "Kimya", "Biyoloji", "Edebiyat", "Tarih", "Coğrafya"],
    YDT: ["İngilizce"],
    LGS: ["Türkçe", "Matematik", "Fen Bilimleri", "İnkılap Tarihi", "İngilizce", "Din Kültürü"],
  };

  // Sıra renk körlüğü ölçümüne göre seçildi; bkz. docs/STIL.md.
  const SUBJECT_COLORS = {
    "Matematik": "#2a6fc4", "Geometri": "#2a6fc4", "Türkçe": "#cf5f12", "Edebiyat": "#cf5f12", "Fizik": "#0b8f86", "Fen Bilimleri": "#0b8f86",
    "Kimya": "#8257cf", "İnkılap Tarihi": "#8257cf", "Biyoloji": "#b08300", "İngilizce": "#b08300", "Tarih": "#c93f6b", "Coğrafya": "#4f8a1c",
  };
  const tone = (subject) => `--s:${SUBJECT_COLORS[subject.replace(/^(TYT|AYT|YDT) /, "")] || "#5f646d"}`;

  const NAV = {
    student: [
      ["today", "Bugün"],
      ["progress", "İlerlemem"],
      ["exams", "Sınavlarım"],
      ["chat", "Sohbet"],
    ],
    coach: [
      ["students", "Öğrenciler"],
      ["reports", "Özetler"],
      ["exams", "Sınavlar"],
      ["chat", "Sohbet"],
    ],
  };
  // Menüde yer almayan ayrıntı sayfaları, bağlı oldukları başlıkla.
  const DETAIL = { student: "students", report: "reports", profile: "" };

  // ---------- Durum ----------

  const read = (store, key) => {
    try { return JSON.parse(store.getItem(key)); } catch { return null; }
  };
  const save = () => localStorage.setItem(DB_KEY, JSON.stringify(db));

  const todayIso = () => iso(new Date());
  const todayIdx = () => (new Date().getDay() + 6) % 7;
  const weekIso = (offset) => iso(addDays(mondayOf(new Date()), offset * 7));

  // Demo sonraki haftalarda açılınca boş görünmesin diye tarihler bugünkü haftaya taşınır.
  const moveToThisWeek = (data) => {
    const days = Math.round((parseIso(weekIso(0)) - parseIso(data.createdWeek)) / 864e5);
    if (!days) return data;
    const move = (s) => iso(addDays(parseIso(s), days));
    data.entries.forEach((e) => { e.date = move(e.date); });
    data.exams.forEach((e) => { e.date = move(e.date); });
    data.days = Object.fromEntries(Object.entries(data.days).map(([k, v]) => { const [who, when] = k.split("|"); return [`${who}|${move(when)}`, v]; }));
    Object.values(data.finished).forEach((done) => Object.keys(done).forEach((k) => { done[k] = move(done[k]); }));
    // Ay sınırları haftayla kaymaz; aylık özetler yeniden hazırlanabilir.
    data.messages.forEach((m) => { if (m.card?.date) m.card.date = move(m.card.date); });
    data.reports = data.reports.filter((r) => r.kind === "week").map((r) => ({ ...r, start: move(r.start), data: null }));
    data.createdWeek = weekIso(0);
    return data;
  };

  let db = read(localStorage, DB_KEY);
  db = db && db.version >= 3 ? moveToThisWeek(window.KP_SEED.addCards(db)) : window.KP_SEED.build(new Date());
  // Gönderilmiş özetin sayıları dondurulur; sonradan yapılan düzeltme belgeyi değiştirmez.
  const freeze = (r) => { if (r.sent) r.data ||= REPORT.build(db, db.students.find((s) => s.id === r.studentId), r.kind, r.start); return r; };
  db.reports.forEach(freeze);
  save();

  let session = read(sessionStorage, SESSION_KEY) || read(localStorage, SESSION_KEY);
  if (session && session.role !== "coach" && !db.students.some((s) => s.id === session.userId)) session = null;

  const ui = {
    loginRole: "student",
    week: 0,
    day: todayIdx(),
    nav: localStorage.getItem(NAV_KEY) === "drawer" ? "drawer" : "tabs",
    range: "month",
    subject: "",
    reportKind: "week",
    newExam: null,
    examStudent: "",
    talkWith: null,
    fresh: "",
  };

  // ---------- Hesaplar ----------

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const int = (v) => Math.max(0, parseInt(v, 10) || 0);
  const day = (date, month = "short") => date.toLocaleDateString("tr-TR", { day: "numeric", month });
  const options = (list, selected) => list.map(([v, label]) => `<option value="${esc(v)}" ${String(v) === String(selected) ? "selected" : ""}>${esc(label)}</option>`).join("");

  const isCoach = () => session.role === "coach";
  const student = (id) => db.students.find((s) => s.id === id);
  const route = () => {
    const [name, ...args] = location.hash.replace(/^#\/?/, "").split("/");
    const known = NAV[session.role].some(([id]) => id === name) || name === "profile" || (isCoach() && name in DETAIL);
    const missing = (name === "student" || name === "report") && !student(args[0]);
    return known && !missing ? { name, args } : { name: NAV[session.role][0][0], args: [] };
  };
  const viewed = () => (isCoach() ? route().args[0] : session.userId);
  const about = (s) => [s.grade, BRANCHES[s.branch]].filter(Boolean).join(", ");
  const entriesOf = (studentId, date) => db.entries.filter((e) => e.studentId === studentId && e.date === date);
  const dayKey = (studentId, date) => `${studentId}|${date}`;
  const share = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
  const sumOf = (entries) => entries.reduce((sum, e) => add(sum, e.counts), noCounts());
  const accuracy = (c) => percent(right(c), right(c) + wrong(c));
  const isFinished = (studentId, subject, topic) => Boolean(db.finished[studentId]?.[`${subject}|${topic}`]);
  const dayState = (studentId, date) => {
    const status = db.days[dayKey(studentId, date)]?.status;
    if (status) return status;
    if (entriesOf(studentId, date).length) return "open";
    return date < todayIso() ? "missing" : "";
  };
  const DAY_WORD = { sent: "gönderildi", off: "çalışmadı", open: "gönderilmedi", missing: "giriş yok", "": "" };
  const branchOf = (studentId) => student(studentId).branch;
  const examNet = (e) => e.results.reduce((s, r) => s + net(r.d, r.y, branchOf(e.studentId)), 0);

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

  const branchFields = () => `
    <label class="field"><span>Ad soyad</span><input name="name" required maxlength="80" autocomplete="off"></label>
    <fieldset><legend>Sınav</legend><div class="choices">
      <label><input type="radio" name="exam" value="lgs" data-change="exam-type">LGS</label>
      <label><input type="radio" name="exam" value="yks" data-change="exam-type" checked>YKS</label>
    </div></fieldset>
    <fieldset id="branch"><legend>Alan</legend><div class="choices">
      ${[["sayisal", "Sayısal"], ["esit", "Eşit ağırlık"], ["sozel", "Sözel"], ["dil", "Dil"]].map(([v, l], i) => `<label><input type="radio" name="branch" value="${v}" ${i ? "" : "checked"}>${l}</label>`).join("")}
    </div></fieldset>`;
  const addStudent = (form) => {
    const f = form.elements;
    const added = { id: uid("s"), name: f.name.value.trim(), grade: f.exam.value === "lgs" ? "8. sınıf" : "", branch: f.exam.value === "lgs" ? "lgs" : f.branch.value };
    if (!added.name) return null;
    db.students.push(added);
    db.finished[added.id] = {};
    save();
    return added;
  };

  const loginPage = () => {
    const accounts = ui.loginRole === "coach" ? [[db.coach.id, db.coach.name]] : [...db.students.map((s) => [s.id, `${s.name}, ${BRANCHES[s.branch]}`]), ["new", "Yeni öğrenci"]];
    return `
      <main class="login">
        <form data-form="login">
          <h1><img src="${LOGO}" width="812" height="306" alt="Özelim Eğitim Danışmanlığı"></h1>
          <fieldset><legend>Giriş</legend><div class="choices">
            <label><input type="radio" name="role" value="student" data-change="login-role" ${ui.loginRole === "student" ? "checked" : ""}>Öğrenci</label>
            <label><input type="radio" name="role" value="coach" data-change="login-role" ${ui.loginRole === "coach" ? "checked" : ""}>Öğretmen</label>
          </div></fieldset>
          <label class="field"><span>Örnek hesap</span><select name="account" data-change="account">${options(accounts)}</select></label>
          <div id="signup"></div>
          ${navChoice()}
          <button class="btn primary">Gir</button>
        </form>
      </main>`;
  };

  const PAGES = { students: () => studentsPage(), student: (args) => studentPage(...args), today: () => daysPage(session.userId), progress: () => progressPage(session.userId), reports: () => reportsPage(), report: (args) => reportPage(...args), exams: () => examsPage(), chat: () => chatPage(), profile: () => profilePage() };

  // Sayfa başı: başlık ve logodaki kırmızı dairenin içinde sayfanın en önemli sayısı.
  const disc = (value, label, pct, href) => {
    const body = `<span><b>${value}</b>${label}</span>`;
    return href ? `<a class="disc" style="--p:${pct}" href="${href}">${body}</a>` : `<div class="disc" style="--p:${pct}">${body}</div>`;
  };
  const curriculumDisc = (s, href) => { const c = REPORT.curriculum(db, s); return disc(`%${c.pct}`, "müfredat", c.pct, href); };
  const topicsDone = (s) => { const c = REPORT.curriculum(db, s); return `${c.all} konunun ${c.done} tanesi bitti`; };
  const pageHead = (at, args) => {
    const user = isCoach() ? db.coach : student(session.userId);
    if (at === "students") {
      const entered = db.students.filter((s) => ["sent", "open", "off"].includes(dayState(s.id, todayIso()))).length;
      return { title: "Öğrenciler", sub: day(new Date(), "long"), disc: disc(`${entered}/${db.students.length}`, "bugün girdi", share(entered, db.students.length)) };
    }
    if (at === "student") { const s = student(args[0]); return { back: ["#/students", "Öğrenciler"], title: s.name, sub: about(s), disc: curriculumDisc(s, `#/student/${s.id}/progress`) }; }
    if (at === "report") {
      const [id, kind, start] = args;
      const saved = findReport(id, kind, start);
      const pct = saved?.sent ? saved.data.curriculum.is : REPORT.build(db, student(id), kind, start).curriculum.is;
      return { back: ["#/reports", "Özetler"], title: student(id).name, sub: `${kind === "week" ? "Haftalık özet" : "Aylık özet"}, ${REPORT.label(kind, start)}`, disc: disc(`%${pct}`, "müfredat", pct) };
    }
    if (at === "today") return { title: "Günlük giriş", sub: topicsDone(user), disc: curriculumDisc(user, "#/progress") };
    if (at === "progress") return { title: "İlerlemem", sub: topicsDone(user), disc: curriculumDisc(user) };
    if (at === "reports") {
      const rows = reportRows(ui.reportKind).filter((x) => x.over);
      const ready = rows.filter((x) => !x.sent).length;
      return { title: "Özetler", sub: ready ? "Notunu yaz, gönder, PDF insin" : "Bekleyen özet yok", disc: disc(ready, "bekliyor", share(rows.length - ready, rows.length)) };
    }
    if (at === "exams" && !isCoach()) {
      const last = db.exams.filter((e) => e.studentId === user.id && e.results).sort((a, b) => b.date.localeCompare(a.date))[0];
      return { title: "Sınavlarım", sub: last ? `Son sonuç: ${last.name}` : "Henüz sonuç yok", disc: last ? disc(num(examNet(last)), "net", share(examNet(last), last.results.reduce((n, x) => n + x.d + x.y + x.b, 0))) : "" };
    }
    if (at === "exams") { const empty = db.exams.filter((e) => !e.results && e.date <= todayIso()).length; return { title: "Sınavlar", sub: "Sonucu girilmemiş sınavlar", disc: disc(empty, "bekliyor", 0) }; }
    if (at === "profile") return { title: user.name, sub: isCoach() ? user.title : about(user) };
    return { title: "Sohbet", sub: isCoach() ? "" : db.coach.name };
  };

  const shell = () => {
    const { name: at, args } = route();
    const page = PAGES[at](args);
    const head = pageHead(at, args);
    const waiting = isCoach() ? db.students.reduce((n, s) => n + unread(s.id), 0) : unread(session.userId);
    const current = (id) => (id === at || DETAIL[at] === id ? 'aria-current="page"' : "");
    const user = isCoach() ? db.coach : student(session.userId);
    const talking = at === "chat" && isCoach() && ui.talkWith;
    const badge = (id) => (id === "chat" && waiting ? `<span class="badge" aria-label="${waiting} yeni mesaj">${waiting}</span>` : "");
    return `
      <div class="shell by-${ui.nav} ${at === "chat" ? "is-chat" : ""}">
        <header class="bar">
          <button class="icon menu" data-act="menu-open" aria-label="Menü" aria-controls="side">${ICONS.menu}</button>
          <a class="logo" href="#/${NAV[session.role][0][0]}"><img src="${LOGO}" width="812" height="306" alt="Özelim Eğitim Danışmanlığı, ana sayfa"></a>
          <a class="me" href="#/profile">${esc(user.name.split(" ")[0])}</a>
        </header>
        <button class="shade" data-act="menu-close" aria-label="Menüyü kapat" tabindex="-1"></button>
        <nav class="side" id="side" aria-label="Menü">
          <button class="icon" data-act="menu-close" aria-label="Menüyü kapat">${ICONS.close}</button>
          ${NAV[session.role].map(([id, label]) => `<a href="#/${id}" ${current(id)}>${label}${badge(id)}</a>`).join("")}
          <a class="last" href="#/profile" ${current("profile")}>${esc(user.name)}</a>
        </nav>
        <main class="page ${talking ? "has-talk" : ""}">
          <div class="head">
            <div>${head.back ? `<a class="back-link" href="${head.back[0]}">${ICONS.left}${head.back[1]}</a>` : ""}<h1>${esc(head.title)}</h1>${head.sub ? `<p>${esc(head.sub)}</p>` : ""}</div>
            ${head.disc || ""}
          </div>
          ${page}
        </main>
        <nav class="tabs" aria-label="Sekmeler">
          ${NAV[session.role].map(([id, label]) => `<a href="#/${id}" ${current(id)}>${ICONS[id]}<span>${label}</span>${badge(id)}</a>`).join("")}
        </nav>
      </div>`;
  };

  // ---------- Öğrenciler ----------

  const studentsPage = () => `
    <div class="panel wide"><table>
      <thead><tr><th>Öğrenci</th><th>Bu hafta</th><th class="extra">Soru</th><th class="extra">Doğruluk</th><th class="extra">Emin ama yanlış</th><th>Müfredat</th></tr></thead>
      <tbody>${db.students.map((s) => {
        const monday = parseIso(weekIso(0));
        const week = REPORT.gather(db, s, weekIso(0), todayIso()).all;
        const today = sumOf(entriesOf(s.id, todayIso()));
        const state = dayState(s.id, todayIso());
        const word = state === "off" ? "bugün çalışmadı" : total(today) ? `bugün ${total(today)} soru` : "bugün girmedi";
        return `<tr>
          <th><a class="link" href="#/student/${s.id}/days">${esc(s.name)}</a><span class="sub">${about(s)}</span></th>
          <td><span class="week-strip" aria-hidden="true">${DAY_SHORT.map((d, i) => { const st = dayState(s.id, iso(addDays(monday, i))); return `<i class="${st}" title="${d}: ${DAY_WORD[st]}"></i>`; }).join("")}</span><span class="sub">${word}</span></td>
          <td class="extra">${total(week)}</td><td class="extra">${accuracy(week)}</td><td class="extra ${week[3].y ? "wrong" : ""}">${week[3].y}</td>
          <td><b>%${REPORT.curriculum(db, s).pct}</b></td></tr>`;
      }).join("")}</tbody>
    </table></div>
    <button class="btn foot" data-act="new-student">Öğrenci ekle</button>`;

  const studentPage = (id, view = "days") => `
    <div class="seg">
      <a href="#/student/${id}/days" ${view === "days" ? 'aria-current="page"' : ""}>Günler</a>
      <a href="#/student/${id}/progress" ${view === "progress" ? 'aria-current="page"' : ""}>İlerleme</a>
      <button class="link" data-act="excel" data-id="${id}">Excel indir</button>
    </div>
    ${view === "progress" ? progressPage(id) : daysPage(id)}`;

  // ---------- Günlük giriş ----------

  const splitBar = (c) => {
    const w = (v) => `style="width:${(v / total(c)) * 100}%"`;
    return `<span class="split"><i class="d" ${w(right(c))}></i><i class="y" ${w(wrong(c))}></i></span>`;
  };
  const entryCard = (e) => `
      <button class="task ${ui.fresh === e.id ? "fresh" : ""}" style="${tone(e.subject)}" data-act="open-entry" data-id="${e.id}">
        <span class="cap">${esc(e.subject)}</span>
        <span class="topic">${esc(e.topic)}</span>
        ${isFinished(e.studentId, e.subject, e.topic) ? '<span class="meta">Konu bitti</span>' : ""}
        <span class="count"><b>${total(e.counts)}</b><span>soru</span><em>${accuracy(e.counts)}<span> doğru</span></em></span>
        ${splitBar(e.counts)}
        <span class="result">${right(e.counts)} D  ${wrong(e.counts)} Y  ${e.counts[0]} B</span>
      </button>`;

  const dayFoot = (studentId, date) => {
    const state = dayState(studentId, date);
    const log = db.days[dayKey(studentId, date)];
    const note = log?.note ? `<p class="note">${esc(log.note)}</p>` : "";
    if (date > todayIso()) return "";
    if (isCoach()) return `${note}${{ sent: "", off: '<p class="muted">Çalışmadı</p>', open: '<p class="muted">Henüz göndermedi</p>', missing: '<p class="muted">Giriş yok</p>', "": '<p class="muted">Henüz giriş yok</p>' }[state]}`;
    return `
      <button class="add" data-act="add-entry" data-date="${date}">+ Konu ekle</button>
      ${note}
      ${{
        open: `<button class="btn primary" data-act="send-day" data-date="${date}">Günü gönder</button>`,
        sent: `<p class="muted">Koçuna gönderildi</p>`,
        off: `<p class="muted">Çalışmadın</p>`,
      }[state] || `<button class="btn" data-act="day-off" data-date="${date}">Çalışmadım</button>`}`;
  };

  const daysPage = (studentId) => {
    const start = parseIso(weekIso(ui.week));
    const dates = DAY_LONG.map((_, i) => iso(addDays(start, i)));
    const isToday = (i) => dates[i] === todayIso();
    const week = sumOf(db.entries.filter((e) => e.studentId === studentId && e.date >= dates[0] && e.date <= dates[6]));
    return `
      <div class="tools">
        <div class="week">
          <button class="icon" data-act="week" data-by="-1" aria-label="Önceki hafta">${ICONS.left}</button><b>${REPORT.label("week", dates[0])}</b>
          <button class="icon" data-act="week" data-by="1" aria-label="Sonraki hafta" ${ui.week >= 0 ? "disabled" : ""}>${ICONS.right}</button>
        </div>
        ${total(week) ? `<span class="muted">${total(week)} soru, ${accuracy(week)} doğru</span>` : ""}
      </div>
      <div class="days">${DAY_SHORT.map((name, i) => { const st = dayState(studentId, dates[i]); return `<button class="${isToday(i) ? "today" : ""} ${st}" data-act="day" data-day="${i}" aria-label="${DAY_LONG[i]} ${addDays(start, i).getDate()}${DAY_WORD[st] ? `, ${DAY_WORD[st]}` : ""}" aria-pressed="${ui.day === i}">${name}<b>${addDays(start, i).getDate()}</b><u></u></button>`; }).join("")}</div>
      <div class="grid">${DAY_LONG.map((name, i) => `
        <section class="day ${ui.day === i ? "on" : ""} ${isToday(i) ? "today" : ""}" aria-label="${name}">
          <span class="day-name">${name}<b>${addDays(start, i).getDate()}</b></span>
          ${entriesOf(studentId, dates[i]).map(entryCard).join("")}
          ${dayFoot(studentId, dates[i])}
        </section>`).join("")}</div>`;
  };

  // ---------- Pencere ----------

  const sheet = $("#sheet");
  const openDialog = (title, sub, body, form, id = "", subject = "") => {
    const top = `<div class="dialog-top"><div><h2>${title}</h2>${sub ? `<span class="sub">${sub}</span>` : ""}</div><button type="button" class="icon" data-act="close" aria-label="Kapat">${ICONS.close}</button></div>`;
    sheet.innerHTML = form ? `<form data-form="${form}" data-id="${id}">${top}${body}</form>` : `<div class="body">${top}${body}</div>`;
    sheet.setAttribute("aria-label", title);
    sheet.className = subject ? "toned" : "";
    sheet.style.cssText = subject ? tone(subject) : "";
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    updateSum();
  };

  const countField = (name, value, label) => `<input type="number" inputmode="numeric" min="0" max="999" name="${name}" value="${value || ""}" placeholder="0" aria-label="${label}">`;
  const stepper = (name, value, label, word) => `<span class="stepper"><span>${word}</span><button type="button" data-act="step" data-by="-1" aria-label="${label}, azalt">−</button>${countField(name, value, label)}<button type="button" data-act="step" data-by="1" aria-label="${label}, artır">+</button></span>`;

  const counters = (c) => `
    <div class="counters">${LEVELS.map(([n, name, hint]) => `
      <div><p><span class="n n${n}">${n}</span><b>${name}</b><span>${hint}</span></p>
        ${n ? stepper(`c${n}d`, c[n].d, `${name}, doğru`, "Doğru") + stepper(`c${n}y`, c[n].y, `${name}, yanlış`, "Yanlış") : stepper("c0", c[0], "Boş soru sayısı", "Adet")}
      </div>`).join("")}</div>
    <p id="sum" aria-live="polite"></p>`;

  const readCounts = (form) => {
    const v = (name) => int(form.elements[name].value);
    return { 3: { d: v("c3d"), y: v("c3y") }, 2: { d: v("c2d"), y: v("c2y") }, 1: { d: v("c1d"), y: v("c1y") }, 0: v("c0") };
  };

  const updateSum = () => {
    const sum = $("#sum");
    if (!sum) return;
    const c = readCounts(sheet.querySelector("form"));
    sum.innerHTML = total(c) ? `<b>${total(c)} soru</b>, ${right(c)} doğru, ${wrong(c)} yanlış, ${c[0]} boş` : "";
  };

  const showError = (text) => {
    const box = sheet.querySelector(".error");
    box.textContent = text;
    box.scrollIntoView({ block: "nearest" });
  };

  const dayTitle = (date) => `${parseIso(date).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" })}`;
  const topicOptions = (s, subject, selected) => options(CURRICULUM[s.branch][subject].map((t) => [t, `${t}${isFinished(s.id, subject, t) ? " (bitti)" : ""}`]), selected ?? CURRICULUM[s.branch][subject].find((t) => !isFinished(s.id, subject, t)));

  const entryForm = (date, entry) => {
    const s = student(session.userId);
    const subject = entry?.subject || db.entries.filter((e) => e.studentId === s.id).at(-1)?.subject || Object.keys(CURRICULUM[s.branch])[0];
    openDialog(entry ? esc(entry.topic) : "Konu ekle", entry ? `${esc(entry.subject)}, ${dayTitle(date)}` : dayTitle(date), `
      ${entry ? "" : `<div class="pair">
        <label class="field"><span>Ders</span><select name="subject" data-change="entry-subject">${options(Object.keys(CURRICULUM[s.branch]).map((x) => [x, x]), subject)}</select></label>
        <label class="field"><span>Konu</span><select name="topic" data-change="entry-topic">${topicOptions(s, subject)}</select></label>
      </div>`}
      ${counters(entry?.counts || noCounts())}
      <div class="choices"><label><input type="checkbox" name="finished" ${entry && isFinished(s.id, entry.subject, entry.topic) ? "checked" : ""}>Bu konuyu bitirdim</label></div>
      <p class="error" role="alert"></p>
      <div class="actions">${entry ? '<button type="button" class="link" data-act="delete-entry">Sil</button>' : ""}<button class="btn primary">Kaydet</button></div>`, "entry", entry?.id || "", entry?.subject);
    sheet.querySelector("form").dataset.date = date;
  };

  const openEntry = (id) => {
    const e = db.entries.find((x) => x.id === id);
    if (isCoach()) openDialog(esc(e.topic), `${esc(e.subject)}, ${dayTitle(e.date)}`, levelChart(e.counts), "", "", e.subject);
    else entryForm(e.date, e);
  };

  const sendDay = (date) => {
    const list = entriesOf(session.userId, date);
    const c = sumOf(list);
    openDialog("Günü gönder", dayTitle(date), `
      <p><b>${total(c)} soru</b>, ${right(c)} doğru, ${wrong(c)} yanlış, ${c[0]} boş. ${list.length} konu.</p>
      <label class="field"><span>Koçuna not</span><textarea name="note" maxlength="1000"></textarea></label>
      <div class="actions"><button class="btn primary">Gönder</button></div>`, "day");
    sheet.querySelector("form").dataset.date = date;
  };

  const subjectDialog = (studentId, subject) => {
    const s = student(studentId);
    const solved = REPORT.gather(db, s, "", "9999").subjects.find((x) => x.subject === subject)?.topics || [];
    const topics = CURRICULUM[s.branch][subject];
    const done = topics.filter((t) => isFinished(s.id, subject, t)).length;
    openDialog(esc(subject), `${done}/${topics.length} konu bitti`, `
      <div class="topics">${topics.map((t) => {
        const c = solved.find((x) => x.topic === t)?.counts;
        const finished = isFinished(s.id, subject, t);
        return `<label><input type="checkbox" data-change="finish" data-id="${s.id}" data-subject="${esc(subject)}" data-topic="${esc(t)}" ${finished ? "checked" : ""} ${isCoach() ? "disabled" : ""}><span>${esc(t)}</span><span class="muted">${c ? `${total(c)} soru, ${accuracy(c)} doğru` : ""}</span></label>`;
      }).join("")}</div>`, "", "", subject);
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

  const RANGES = { week: "Bu hafta", month: "Bu ay", all: "Tüm zamanlar" };
  const progressPage = (studentId) => {
    const s = student(studentId);
    const c = REPORT.curriculum(db, s);
    const from = ui.range === "all" ? "" : REPORT.startOf(ui.range, new Date());
    const r = REPORT.gather(db, s, from, "9999");
    const subjects = [...r.subjects].sort((a, b) => total(b.counts) - total(a.counts));
    const sure = r.subjects.flatMap((x) => x.topics.map((t) => ({ subject: x.subject, topic: t.topic, y: t.counts[3].y }))).filter((t) => t.y).sort((a, b) => b.y - a.y).slice(0, 6);
    return `
      <div class="subjects">${c.rows.map((x) => `<button style="${tone(x.subject)}" data-act="subject" data-id="${s.id}" data-subject="${esc(x.subject)}">
        <span class="subject">${esc(x.subject)}</span><span class="count"><b>${x.done}/${x.all}</b><span>konu</span><em>%${share(x.done, x.all)}</em></span>
        <span class="track"><i style="width:${share(x.done, x.all)}%"></i></span></button>`).join("")}</div>
      <div class="tools"><select data-change="range" aria-label="Dönem">${options(Object.entries(RANGES), ui.range)}</select></div>
      ${total(r.all) ? `<div class="results">
        <section class="panel">
          <p class="hero"><b>${total(r.all)}</b> soru<span>${right(r.all)} doğru, ${wrong(r.all)} yanlış, ${r.all[0]} boş</span></p>
          ${levelChart(r.all)}
        </section>
        ${sure.length ? `<section class="panel"><table>
          <thead><tr><th>Emin olup yanlış yapılan konular</th><th>Yanlış</th></tr></thead>
          <tbody>${sure.map((t) => `<tr style="${tone(t.subject)}"><th>${esc(t.topic)}<span class="subject">${esc(t.subject)}</span></th><td>${t.y}</td></tr>`).join("")}</tbody>
        </table></section>` : ""}
        <section class="panel"><table>
          <thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th></tr></thead>
          <tbody>${subjects.map((x) => `<tr style="${tone(x.subject)}"><th><span class="dot"></span>${esc(x.subject)}</th><td>${right(x.counts)}</td><td>${wrong(x.counts)}</td><td>${x.counts[0]}</td><td><b>${num(net(right(x.counts), wrong(x.counts), s.branch))}</b></td></tr>`).join("")}</tbody>
        </table></section>
      </div>` : '<p class="muted">Bu dönemde soru girişi yok.</p>'}`;
  };

  // ---------- Özetler ----------

  const findReport = (studentId, kind, start) => db.reports.find((r) => r.studentId === studentId && r.kind === kind && r.start === start);
  const isOver = (kind, start) => REPORT.endOf(kind, start) < todayIso();

  const reportRows = (kind) => {
    const now = REPORT.startOf(kind, new Date());
    return [0, -1, -2, -3, -4].map((by) => REPORT.shift(kind, now, by)).flatMap((start) =>
      db.students.filter((s) => db.entries.some((e) => e.studentId === s.id && e.date >= start && e.date <= REPORT.endOf(kind, start))).map((s) => ({ s, start, sent: findReport(s.id, kind, start)?.sent, over: isOver(kind, start) })));
  };
  const reportsPage = () => {
    const kind = ui.reportKind;
    const rows = reportRows(kind);
    const list = (items) => `<div class="rows panel">${items.map(({ s, start, sent, over }) => `
      <a href="#/report/${s.id}/${kind}/${start}">
        <span class="what"><span class="name">${esc(s.name)}</span><span class="sub">${REPORT.label(kind, start)}</span></span>
        <span class="value">${sent ? '<span class="muted">Gönderildi</span>' : over ? '<span class="cta">Hazır</span>' : '<span class="muted">Sürüyor</span>'}</span>
      </a>`).join("")}</div>`;
    const ready = rows.filter((x) => x.over && !x.sent);
    return `
      <div class="tools"><select data-change="report-kind" aria-label="Özet türü">${options([["week", "Haftalık"], ["month", "Aylık"]], kind)}</select></div>
      ${ready.length ? list(ready) : ""}
      ${list(rows.filter((x) => !ready.includes(x)))}`;
  };

  const reportPage = (studentId, kind, start) => {
    const s = student(studentId);
    const saved = findReport(studentId, kind, start);
    const sent = saved?.sent;
    const r = sent ? saved.data : REPORT.build(db, s, kind, start);
    const cells = (c) => flat(c).map((v, i) => `<td class="${i === 1 && v ? "wrong" : ""}">${v || "–"}</td>`).join("") + `<td><b>${total(c)}</b></td>`;
    const note = saved?.note || "";
    return `
      <div class="report">
        <section class="panel paper">
          <dl class="facts">${REPORT.facts(r, kind).map(([v, name, sub]) => `<div><dt>${name}</dt><dd><b>${v}</b><span class="sub">${sub}</span></dd></div>`).join("")}</dl>
          <table class="grid7">
            <thead><tr><th rowspan="2">Ders ve konu</th><th colspan="2">3</th><th colspan="2">2</th><th colspan="2">1</th><th>0</th><th rowspan="2">Toplam</th></tr>
              <tr><th>D</th><th>Y</th><th>D</th><th>Y</th><th>D</th><th>Y</th><th>Boş</th></tr></thead>
            ${r.subjects.map((x) => `<tbody style="${tone(x.subject)}"><tr class="total"><th><span class="subject">${esc(x.subject)}</span>${x.topics.length > 1 ? "" : esc(REPORT.topicName(x.topics[0]))}</th>${cells(x.counts)}</tr>
              ${(x.topics.length > 1 ? x.topics : []).map((t) => `<tr><th>${esc(REPORT.topicName(t))}</th>${cells(t.counts)}</tr>`).join("")}</tbody>`).join("")}
          </table>
          <p class="sub">D doğru, Y yanlış. ${REPORT.LEVEL_TEXT.map(([n, t]) => `${n}: ${t}`).join(", ")}.</p>
          ${r.exams.length ? `<table>${r.exams.map((e) => `<tr><th>${esc(e.name)}, ${day(parseIso(e.date), "long")}</th><td><b>${num(e.net)}</b> net</td></tr>`).join("")}</table>` : ""}
        </section>
        <form class="panel send" data-form="report" data-id="${studentId}" data-kind="${kind}" data-start="${start}">
          ${sent ? `
            <div><span class="sub">Koçun notu</span><p class="written">${esc(note) || "Not yazılmadı."}</p></div>
            <button type="button" class="btn primary" data-act="pdf">PDF indir</button>
            <button type="button" class="btn" data-act="share">Paylaş</button>
            <button type="button" class="link" data-act="unsend">Notu düzenle</button>` : `
            <label class="field"><span>Koçun notu</span><textarea name="note" rows="6" maxlength="2000" data-change="report-note">${esc(note)}</textarea></label>
            ${isOver(kind, start) ? '<button class="btn primary">Gönder</button>' : `<p class="muted">${kind === "week" ? "Hafta" : "Ay"} bitince gönderilebilir.</p>`}`}
        </form>
      </div>`;
  };

  const saveFile = (blob, name) => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  const reportFile = async (studentId, kind, start) => {
    const s = student(studentId);
    const saved = findReport(studentId, kind, start);
    const blob = await REPORT.pdf({ report: saved.data, kind, student: s, about: about(s), coach: db.coach, note: saved.note });
    return new File([blob], `${s.name} ${REPORT.label(kind, start)}.pdf`, { type: "application/pdf" });
  };
  const currentReport = () => route().args;
  const guarded = async (work) => {
    try { await work(); } catch (error) {
      if (error.name === "AbortError") return;
      console.error(error);
      toast("Dosya hazırlanamadı. Bağlantını kontrol edip yeniden dene.");
    }
  };

  const excelForm = (id) => openDialog("Excel indir", esc(student(id).name), `
    <div class="pair">
      <label class="field"><span>Başlangıç</span><input type="date" name="from" required max="${todayIso()}" value="${REPORT.startOf("month", new Date())}"></label>
      <label class="field"><span>Bitiş</span><input type="date" name="to" required max="${todayIso()}" value="${todayIso()}"></label>
    </div>
    <p class="error" role="alert"></p>
    <div class="actions"><button class="btn primary">İndir</button></div>`, "excel", id);

  // ---------- Sınavlar ----------

  const examDiff = (e) => {
    const before = db.exams.filter((x) => x.studentId === e.studentId && x.kind === e.kind && x.results && x.date < e.date).sort((a, b) => b.date.localeCompare(a.date))[0];
    const diff = before ? examNet(e) - examNet(before) : 0;
    return diff ? `öncekine göre ${diff > 0 ? "+" : "−"}${num(Math.abs(diff))}` : "";
  };
  const daysLeft = (e) => {
    const days = Math.round((parseIso(e.date) - parseIso(todayIso())) / 864e5);
    return days === 1 ? "yarın" : `${days} gün sonra`;
  };

  const examsPage = () => {
    const list = db.exams
      .filter((e) => (isCoach() ? !ui.examStudent || e.studentId === ui.examStudent : e.studentId === session.userId))
      .sort((a, b) => b.date.localeCompare(a.date));
    const value = (e) => {
      if (e.results) return `<b>${num(examNet(e))}</b> net${examDiff(e) ? `<span class="sub">${examDiff(e)}</span>` : ""}`;
      if (e.date > todayIso()) return `<span class="muted">${daysLeft(e)}</span>`;
      return isCoach() ? '<span class="muted">sonuç girilmedi</span>' : '<span class="cta">Sonucu gir</span>';
    };
    return `
      ${isCoach() ? `<div class="tools"><select data-change="exam-student" aria-label="Öğrenci">${options([["", "Tüm öğrenciler"], ...db.students.map((s) => [s.id, s.name])], ui.examStudent)}</select><button class="btn primary" data-act="assign-exam">Sınav ata</button></div>` : '<div class="tools"><button class="btn primary" data-act="own-exam">Deneme ekle</button></div>'}
      <div class="rows panel">${list.map((e) => `
        <button data-act="open-exam" data-id="${e.id}">
          <span class="date"><b>${parseIso(e.date).getDate()}</b>${parseIso(e.date).toLocaleDateString("tr-TR", { month: "short" })}</span>
          <span class="what"><span class="name">${esc(e.name)}</span>${isCoach() ? `<span class="sub">${esc(student(e.studentId).name)}</span>` : ""}</span>
          <span class="value">${value(e)}</span>
        </button>`).join("") || '<p class="muted">Sınav yok.</p>'}</div>`;
  };

  const openExam = (id) => {
    const e = db.exams.find((x) => x.id === id) || ui.newExam;
    const when = `${day(parseIso(e.date), "long")}${isCoach() ? `, ${esc(student(e.studentId).name)}` : ""}`;
    if (e.results) {
      openDialog(esc(e.name), when, `<div><table>
        <thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th></tr></thead>
        <tbody>${e.results.map((r) => `<tr><th>${esc(r.subject)}</th><td>${r.d}</td><td>${r.y}</td><td>${r.b}</td><td>${num(net(r.d, r.y, branchOf(e.studentId)))}</td></tr>`).join("")}
        <tr><th>Toplam</th><td></td><td></td><td></td><td>${num(examNet(e))}</td></tr></tbody></table>
        ${e.counts ? levelChart(e.counts) : ""}</div>`);
      return;
    }
    if (isCoach() || e.date > todayIso()) {
      openDialog(esc(e.name), when, `<p>${e.date > todayIso() ? "Sonuç, sınav günü girilebilir." : "Öğrenci sonucu henüz girmedi."}</p>`);
      return;
    }
    const subjects = EXAM_SUBJECTS[e.kind] || Object.keys(CURRICULUM[branchOf(e.studentId)]);
    openDialog(esc(e.name), when, `
      <div><table class="entry"><thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th></tr></thead>
        <tbody>${subjects.map((s, i) => `<tr data-subject="${esc(s)}"><th>${esc(s)}</th>${[["d", "doğru"], ["y", "yanlış"], ["b", "boş"]].map(([k, l]) => `<td>${countField(k + i, 0, `${esc(s)}, ${l}`)}</td>`).join("")}</tr>`).join("")}</tbody></table>
      ${counters(noCounts())}</div>
      <p class="error" role="alert"></p>
      <div class="actions"><button class="btn primary">Kaydet</button></div>`, "exam", id);
  };

  const ownExamForm = () => openDialog("Deneme ekle", "", `
    <label class="field"><span>Denemenin adı</span><input name="name" required maxlength="80" autocomplete="off"></label>
    <div class="pair">
      <label class="field"><span>Tür</span><select name="kind">${options((branchOf(session.userId) === "lgs" ? ["LGS"] : ["TYT", "AYT", "YDT"]).map((k) => [k, k]))}</select></label>
      <label class="field"><span>Tarih</span><input type="date" name="date" required max="${todayIso()}" value="${todayIso()}"></label>
    </div>
    <div class="actions"><button class="btn primary">Sonuçları gir</button></div>`, "own-exam");

  const examForm = (chosen = "") => openDialog("Sınav ata", "", `
    <label class="field"><span>Sınavın adı</span><input name="name" required maxlength="80"></label>
    <div class="pair">
      <label class="field"><span>Tür</span><select name="kind">${options(["TYT", "AYT", "YDT", "LGS"].map((k) => [k, k]))}</select></label>
      <label class="field"><span>Tarih</span><input type="date" name="date" required value="${iso(addDays(new Date(), 7))}"></label>
    </div>
    <fieldset><legend>Öğrenciler</legend>${db.students.map((s) => `<div class="choices"><label><input type="checkbox" name="students" value="${s.id}" ${s.id === chosen ? "checked" : ""}>${esc(s.name)}</label></div>`).join("")}</fieldset>
    <p class="error" role="alert"></p>
    <div class="actions"><button class="btn primary">Ata</button></div>`, "assign-exam");

  // ---------- Sohbet ----------

  const postCard = (studentId, card) => db.messages.push({ id: uid("m"), studentId, from: isCoach() ? "c1" : session.userId, text: "", card, at: Date.now() });

  const chatCard = (studentId, card) => {
    const s = student(studentId);
    const wrap = (cap, attrs, body, style = "--s:var(--navy)") => `<button class="task tile" style="${style}" ${attrs}><span class="cap">${cap}</span>${body}</button>`;
    if (card.type === "day") {
      const list = entriesOf(studentId, card.date);
      const c = sumOf(list);
      return wrap("Günlük giriş", `data-act="go-day" data-id="${studentId}" data-date="${card.date}"`, `<span class="topic">${dayTitle(card.date)}</span>
        ${total(c) ? `<span class="count"><b>${total(c)}</b><span>soru, ${list.length} konu</span><em>${accuracy(c)}<span> doğru</span></em></span>${splitBar(c)}` : '<span class="meta">Giriş yok</span>'}`);
    }
    if (card.type === "subject") {
      const x = REPORT.curriculum(db, s).rows.find((row) => row.subject === card.subject);
      return wrap(esc(card.subject), `data-act="subject" data-id="${studentId}" data-subject="${esc(card.subject)}"`, `<span class="count"><b>${x.done}/${x.all}</b><span>konu bitti</span><em>%${share(x.done, x.all)}</em></span><span class="track"><i style="width:${share(x.done, x.all)}%"></i></span>`, tone(card.subject));
    }
    const e = db.exams.find((x) => x.id === card.id);
    const attrs = `data-act="open-exam" data-id="${e.id}"`;
    const title = `<span class="topic">${esc(e.name)}</span><span class="meta">${dayTitle(e.date)}</span>`;
    if (card.type === "result") {
      return wrap("Deneme sonucu", attrs, `${title}<span class="net"><b>${num(examNet(e))}</b> net<span>${examDiff(e)}</span></span>
        <span class="nets">${e.results.map((x) => `<span>${esc(x.subject)}<b>${num(net(x.d, x.y, s.branch))}</b></span>`).join("")}</span>`);
    }
    const state = e.results ? `Sonuç girildi, ${num(examNet(e))} net` : e.date > todayIso() ? daysLeft(e) : isCoach() ? "Sonuç bekleniyor" : "";
    return wrap("Sınav", attrs, `${title}${state ? `<span class="meta">${state}</span>` : '<span class="cta">Sonucu gir</span>'}`);
  };
  const CARD_NAME = { exam: "Sınav", result: "Deneme sonucu", day: "Günlük giriş", subject: "Ders ilerlemesi" };

  const picker = (rows) => `<div class="rows">${rows.map(([attrs, name, sub, value]) => `<button type="button" ${attrs}><span class="what"><span class="name">${name}</span>${sub ? `<span class="sub">${sub}</span>` : ""}</span><span class="value">${value || ""}</span></button>`).join("")}</div>`;
  const attachMenu = () => {
    const mine = isCoach() ? ui.talkWith : session.userId;
    const pending = isCoach() ? [] : db.exams.filter((e) => e.studentId === mine && !e.results && e.date <= todayIso());
    openDialog("Sohbete ekle", "", picker([
      ...(isCoach() ? [['data-act="assign-exam"', "Sınav ata", "Öğrenciye sınav kartı gider"]] : [
        ...pending.map((e) => [`data-act="open-exam" data-id="${e.id}"`, `${esc(e.name)} sonucunu gir`, dayTitle(e.date)]),
        ['data-act="own-exam"', "Yeni deneme sonucu", "Kendi çözdüğün bir deneme"],
      ]),
      ['data-act="attach-list" data-type="result"', "Geçmiş deneme", "Girilmiş bir sonucu göster"],
      ['data-act="attach-list" data-type="day"', "Günlük giriş", "Bir günün sorularını göster"],
      ['data-act="attach-list" data-type="subject"', "Ders ilerlemesi", "Bir dersin biten konularını göster"],
    ]));
  };
  const attachList = (type) => {
    const id = isCoach() ? ui.talkWith : session.userId;
    const send = (ref) => `data-act="attach-send" data-type="${type}" data-ref="${esc(ref)}"`;
    const rows = {
      result: () => db.exams.filter((e) => e.studentId === id && e.results).sort((a, b) => b.date.localeCompare(a.date)).map((e) => [send(e.id), esc(e.name), dayTitle(e.date), `<b>${num(examNet(e))}</b> net`]),
      day: () => [...new Set(db.entries.filter((e) => e.studentId === id).map((e) => e.date))].sort().reverse().slice(0, 10).map((d) => [send(d), dayTitle(d), "", `${total(sumOf(entriesOf(id, d)))} soru`]),
      subject: () => REPORT.curriculum(db, student(id)).rows.map((x) => [send(x.subject), esc(x.subject), "", `${x.done}/${x.all} konu`]),
    }[type]();
    openDialog(CARD_NAME[type], "", rows.length ? picker(rows) : '<p class="muted">Henüz kayıt yok.</p>');
  };

  const chatPage = () => {
    const withId = isCoach() ? ui.talkWith : session.userId;
    const people = isCoach() ? `<div class="people">${db.students.map((s) => {
      const last = db.messages.filter((m) => m.studentId === s.id).at(-1);
      const isNew = s.id !== withId && unread(s.id);
      return `<button class="${isNew ? "new" : ""}" data-act="talk" data-id="${s.id}" aria-pressed="${s.id === withId}"><span class="name">${esc(s.name)}</span><span class="sub">${last?.card ? CARD_NAME[last.card.type] : esc(last?.text || "")}</span></button>`;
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
      const time = `<time>${at.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</time>`;
      const mine = m.from === me ? "mine" : "";
      return `${when}${m.card ? `<div class="sent-card ${mine}">${chatCard(withId, m.card)}${time}</div>` : `<div class="said ${mine}">${esc(m.text)}${time}</div>`}`;
    }).join("");
    return `${people}
      <section class="talk" aria-label="Mesajlar">
        ${isCoach() ? `<div class="week back"><button class="icon" data-act="talk-close" aria-label="Öğrenci listesine dön">${ICONS.left}</button>${esc(student(withId).name)}</div>` : ""}
        <div class="log">${lines}</div>
        <form data-form="message" data-id="${withId}"><button type="button" class="btn attach" data-act="attach" aria-label="Sohbete ekle">${ICONS.plus}</button><input name="text" aria-label="Mesaj" placeholder="Mesaj" autocomplete="off" maxlength="2000"><button class="btn primary">Gönder</button></form>
      </section>`;
  };

  // ---------- Profil ----------

  const profilePage = () => `<div class="settings panel">
      ${navChoice()}
      <div><button class="btn" data-act="logout">Çıkış yap</button></div>
      <button class="link" data-act="reset">Örnek verileri sıfırla</button>
    </div>`;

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

  // ---------- Eylemler ----------

  const actions = {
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
      db.reports.forEach(freeze);
      ui.examStudent = "";
      ui.talkWith = null;
      if (!isCoach() && !student(session.userId)) { actions.logout(); save(); return; }
      commit();
      toast("Örnek veriler geri geldi");
    },
    "new-student": () => openDialog("Öğrenci ekle", "", `${branchFields()}<div class="actions"><button class="btn primary">Ekle</button></div>`, "student"),
    "menu-open": () => { $(".shell").classList.add("menu-open"); $(".side a").focus(); },
    "menu-close": () => { $(".shell").classList.remove("menu-open"); $(".menu").focus(); },
    week: (el) => { ui.week += Number(el.dataset.by); ui.day = ui.week === 0 ? todayIdx() : 0; render(); },
    day: (el) => { ui.day = Number(el.dataset.day); render(); },
    "add-entry": (el) => entryForm(el.dataset.date),
    "open-entry": (el) => openEntry(el.dataset.id),
    step: (el) => {
      const input = el.parentElement.querySelector("input");
      input.value = Math.min(999, Math.max(0, int(input.value) + Number(el.dataset.by))) || "";
      updateSum();
    },
    "delete-entry": () => {
      const { id } = sheet.querySelector("form").dataset;
      const at = db.entries.findIndex((e) => e.id === id);
      const [gone] = db.entries.splice(at, 1);
      const key = dayKey(gone.studentId, gone.date);
      const log = db.days[key];
      if (!entriesOf(gone.studentId, gone.date).length) delete db.days[key];
      sheet.close();
      commit();
      toast("Konu silindi", () => { db.entries.splice(at, 0, gone); if (log) db.days[key] = log; commit(); });
    },
    "send-day": (el) => sendDay(el.dataset.date),
    "day-off": (el) => {
      const key = dayKey(session.userId, el.dataset.date);
      db.days[key] = { status: "off", note: "" };
      commit();
      toast("Çalışmadın olarak kaydedildi", () => { delete db.days[key]; commit(); });
    },
    subject: (el) => subjectDialog(el.dataset.id, el.dataset.subject),
    excel: (el) => excelForm(el.dataset.id),
    pdf: () => guarded(async () => { const f = await reportFile(...currentReport()); saveFile(f, f.name); }),
    share: () => guarded(async () => {
      const file = await reportFile(...currentReport());
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: file.name });
      else { saveFile(file, file.name); toast("Bu cihazda paylaşma yok, PDF indirildi"); }
    }),
    unsend: () => {
      const saved = findReport(...currentReport());
      saved.sent = false;
      saved.data = null;
      commit();
      $(".send textarea").focus();
    },
    "open-exam": (el) => openExam(el.dataset.id),
    "assign-exam": () => examForm(route().name === "chat" ? ui.talkWith : ""),
    "own-exam": ownExamForm,
    attach: attachMenu,
    "attach-list": (el) => attachList(el.dataset.type),
    "attach-send": (el) => {
      const { type, ref } = el.dataset;
      const studentId = isCoach() ? ui.talkWith : session.userId;
      sheet.close();
      postCard(studentId, type === "day" ? { type, date: ref } : type === "subject" ? { type, subject: ref } : { type, id: ref });
      commit();
    },
    "go-day": (el) => {
      const { id, date } = el.dataset;
      ui.week = Math.round((mondayOf(parseIso(date)) - mondayOf(new Date())) / 6048e5);
      ui.day = (parseIso(date).getDay() + 6) % 7;
      location.hash = isCoach() ? `#/student/${id}/days` : "#/today";
    },
    talk: (el) => { ui.talkWith = el.dataset.id; render(); },
    "talk-close": () => { ui.talkWith = null; render(); },
    undo: () => {
      $("#toast").classList.remove("show");
      const run = undo;
      undo = null;
      run?.();
    },
  };

  const setFinished = (studentId, subject, topic, finished, date = todayIso()) => {
    const key = `${subject}|${topic}`;
    const done = db.finished[studentId] ||= {};
    if (finished) done[key] ||= date;
    else delete done[key];
  };
  const draftOf = (studentId, kind, start) => {
    let draft = findReport(studentId, kind, start);
    if (!draft) { draft = { studentId, kind, start, note: "", sent: false, data: null }; db.reports.push(draft); }
    return draft;
  };

  const changes = {
    "login-role": (el) => { ui.loginRole = el.value; render(); },
    nav: (el) => { ui.nav = el.value; localStorage.setItem(NAV_KEY, el.value); if (session) render(); },
    account: (el) => { $("#signup").innerHTML = el.value === "new" ? branchFields() : ""; },
    "exam-type": (el) => { $("#branch").hidden = el.value === "lgs"; },
    "entry-subject": (el) => { const f = el.form.elements; f.topic.innerHTML = topicOptions(student(session.userId), el.value); f.finished.checked = false; },
    "entry-topic": (el) => { const f = el.form.elements; f.finished.checked = isFinished(session.userId, f.subject.value, el.value); },
    finish: (el) => {
      setFinished(el.dataset.id, el.dataset.subject, el.dataset.topic, el.checked);
      const { subject } = el.dataset;
      const all = CURRICULUM[branchOf(el.dataset.id)][subject];
      sheet.querySelector(".dialog-top .sub").textContent = `${all.filter((t) => isFinished(el.dataset.id, subject, t)).length}/${all.length} konu bitti`;
      commit();
    },
    "report-kind": (el) => { ui.reportKind = el.value; render(); },
    "report-note": (el) => { const d = el.form.dataset; draftOf(d.id, d.kind, d.start).note = el.value.trim(); save(); },
    range: (el) => { ui.range = el.value; render(); },
    "exam-student": (el) => { ui.examStudent = el.value; render(); },
  };

  const forms = {
    login: (form) => {
      const chosen = form.elements.account.value;
      const added = chosen === "new" ? addStudent(form) : null;
      if (chosen === "new" && !added) return;
      session = { role: ui.loginRole, userId: added?.id || chosen };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      ui.week = 0;
      ui.day = todayIdx();
      history.replaceState(null, "", `#/${NAV[session.role][0][0]}`);
      render();
    },
    student: (form) => {
      const added = addStudent(form);
      if (!added) return;
      sheet.close();
      commit();
      toast(`${added.name} eklendi`);
    },
    entry: (form) => {
      const f = form.elements;
      const counts = readCounts(form);
      if (!total(counts)) { showError("Çözdüğün soruları gir."); return; }
      const { id, date } = form.dataset;
      const me = session.userId;
      const key = dayKey(me, date);
      let entry = db.entries.find((e) => e.id === id);
      const before = REPORT.curriculum(db, student(me)).pct;
      if (entry) entry.counts = counts;
      else {
        const [subject, topic] = [f.subject.value, f.topic.value];
        entry = entriesOf(me, date).find((e) => e.subject === subject && e.topic === topic);
        // Aynı gün aynı konu yeniden eklenirse sayılar üstüne toplanır.
        if (entry) add(entry.counts, counts);
        else { entry = { id: uid("n"), studentId: me, date, subject, topic, counts }; db.entries.push(entry); }
        if (db.days[key]?.status === "off") delete db.days[key];
      }
      const was = isFinished(me, entry.subject, entry.topic);
      setFinished(me, entry.subject, entry.topic, f.finished.checked, date);
      sheet.close();
      ui.fresh = entry.id;
      commit();
      ui.fresh = "";
      const after = REPORT.curriculum(db, student(me)).pct;
      toast(f.finished.checked && !was ? `Konu bitti, müfredat ${after === before ? "" : `%${before} → `}%${after}` : "Kaydedildi");
    },
    day: (form) => {
      db.days[dayKey(session.userId, form.dataset.date)] = { status: "sent", note: form.elements.note.value.trim() };
      sheet.close();
      commit();
      toast("Koçuna gönderildi");
    },
    report: (form) => {
      const { id, kind, start } = form.dataset;
      const draft = draftOf(id, kind, start);
      Object.assign(draft, { note: form.elements.note.value.trim(), sent: true, data: null });
      freeze(draft);
      commit();
      window.scrollTo(0, 0);
      toast("Özet hazır, PDF iniyor");
      guarded(async () => { const f = await reportFile(id, kind, start); saveFile(f, f.name); });
    },
    excel: (form) => {
      const [from, to] = [form.elements.from.value, form.elements.to.value];
      if (from > to) { showError("Başlangıç bitişten sonra olamaz."); return; }
      const s = student(form.dataset.id);
      sheet.close();
      guarded(async () => saveFile(await REPORT.excel(db, s, from, to), `${s.name} ${from} ${to}.xlsx`));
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
      const exam = db.exams.find((e) => e.id === form.dataset.id) || { ...ui.newExam, results: null };
      if (!db.exams.includes(exam)) db.exams.push(exam);
      Object.assign(exam, { results, counts });
      postCard(exam.studentId, { type: "result", id: exam.id });
      sheet.close();
      commit();
      toast("Sonuç kaydedildi ve sohbete eklendi");
    },
    "own-exam": (form) => {
      const f = form.elements;
      // Sonuç girilmeden kapatılan deneme kaydedilmez.
      ui.newExam = { id: uid("e"), studentId: session.userId, name: f.name.value.trim(), kind: f.kind.value, date: f.date.value, results: null, counts: null };
      if (ui.newExam.name) openExam(ui.newExam.id);
    },
    "assign-exam": (form) => {
      const f = form.elements;
      const ids = [...form.querySelectorAll("[name=students]:checked")].map((i) => i.value);
      if (!ids.length) { showError("En az bir öğrenci seç."); return; }
      ids.forEach((studentId) => {
        const exam = { id: uid("e"), studentId, name: f.name.value.trim(), kind: f.kind.value, date: f.date.value, results: null, counts: null };
        db.exams.push(exam);
        postCard(studentId, { type: "exam", id: exam.id });
      });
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
  });
  sheet.addEventListener("input", (event) => {
    if (event.target.type === "number") updateSum();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $(".menu-open")) actions["menu-close"]();
  });
  document.addEventListener("submit", (event) => {
    event.preventDefault();
    forms[event.target.dataset.form](event.target);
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
    if (!document.activeElement?.closest(".talk form, .send")) render();
  });

  render();
})();
