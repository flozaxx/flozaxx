"use strict";

(() => {
  const DB_KEY = "kp-demo-db-v1";
  const SESSION_KEY = "kp-demo-session";
  const { iso, mondayOf, addDays } = window.KP_SEED;
  const CURRICULUM = window.KP_CURRICULUM;
  const REPORT = window.KP_REPORT;
  // Yalnız gerçek sürümde (giris.html) vardır; taslak veriyi tarayıcıda tutar.
  const SERVER = window.KP_SERVER;
  const { date: parseIso, noCounts, add, right, wrong, total, flat, percent, num, net } = REPORT;

  const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICONS = {
    today: svg('<rect x="3.5" y="5" width="17" height="15" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    progress: svg('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
    reports: svg('<path d="M4 4h16v12l-4 4H4zM20 16h-4v4M8 9h8M8 13h5"/>'),
    mistakes: svg('<path d="M5 3h14v18H5zM9 8l6 6M15 8l-6 6"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    send: svg('<path d="M4 12l16-8-6 16-3-6z"/>'),
    logout: svg('<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    checks: svg('<path d="M1.5 12.5L6 17l9.5-9.5M11 15.5l1.5 1.5L22 7.5"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    exams: svg('<path d="M6 3h12v18H6zM9.5 8h5M9.5 12h5M9.5 16h3"/>'),
    chat: svg('<path d="M4 5h16v11H9l-5 4z"/>'),
    students: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 010 7M18 14c2.2.6 3.5 2.8 3.5 6"/>'),
    accounts: svg('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>'),
    topics: svg('<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    left: svg('<path d="M15 5l-7 7 7 7"/>'),
    right: svg('<path d="M9 5l7 7-7 7"/>'),
  };

  const LOGO = new URL("logo.svg", REPORT.BASE).pathname;
  const LOGO_LIGHT = new URL("logo-light.svg", REPORT.BASE).pathname;

  const LEVELS = [
    [3, "Eminim", "cevabımdan kesin eminim"],
    [2, "Şüpheliyim", "iki şık arasında kaldım"],
    [1, "Emin değilim", "işaretledim ama hiç emin değilim"],
    [0, "Boş", "boş bıraktım"],
  ];
  const BRANCHES = { lgs: "LGS", sayisal: "YKS sayısal", esit: "YKS eşit ağırlık", sozel: "YKS sözel", dil: "YKS dil" };
  const DAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const DAY_LONG = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  const examSubjects = window.KP_EXAM_SUBJECTS;
  const EXAM_KINDS = { lgs: ["LGS"], dil: ["TYT", "YDT"] };

  // Sıra renk körlüğü ölçümüne göre seçildi; bkz. docs/STIL.md.
  const SUBJECT_COLORS = {
    "Matematik": "#2a6fc4", "Geometri": "#2a6fc4", "Türkçe": "#cf5f12", "Edebiyat": "#cf5f12", "Fizik": "#0b8f86", "Fen Bilimleri": "#0b8f86",
    "Kimya": "#8257cf", "İnkılap Tarihi": "#8257cf", "Biyoloji": "#b08300", "İngilizce": "#b08300", "Tarih": "#c93f6b", "Coğrafya": "#4f8a1c",
  };
  const tone = (subject) => `--s:${SUBJECT_COLORS[subject.replace(/^(TYT|AYT|YDT) /, "")] || "#5f646d"}`;

  const NAV = {
    student: [
      ["today", "Bugün"],
      ["mistakes", "Yanlışlarım"],
      ["progress", "İlerlemem"],
      ["exams", "Sınavlar"],
      ["chat", "Sohbet"],
    ],
    coach: [
      ["students", "Öğrenciler"],
      ["reports", "Özetler"],
      ["exams", "Sınavlar"],
      ["chat", "Sohbet"],
      ["topics", "Konular"],
      ["accounts", "Hesaplar"],
    ],
  };
  // Bütün öğretmenleri ilgilendiren sayfalar yalnız yöneticide açılır.
  const MANAGER_ONLY = ["topics", "accounts"];
  // Menüde yer almayan ayrıntı sayfaları, bağlı oldukları başlıkla.
  const DETAIL = { student: "students", report: "reports", solve: "mistakes" };

  // ---------- Durum ----------

  const read = (store, key) => {
    try { return JSON.parse(store.getItem(key)); } catch { return null; }
  };
  const save = () => (SERVER ? SERVER.save() : localStorage.setItem(DB_KEY, JSON.stringify(db)));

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
    data.mistakes.forEach((m) => { m.date = move(m.date); m.due = move(m.due); if (m.learnedOn) m.learnedOn = move(m.learnedOn); m.history.forEach((h) => { h.date = move(h.date); }); });
    data.days = Object.fromEntries(Object.entries(data.days).map(([k, v]) => { const [who, when] = k.split("|"); return [`${who}|${move(when)}`, v]; }));
    Object.values(data.finished).forEach((done) => Object.keys(done).forEach((k) => { done[k] = move(done[k]); }));
    // Ay sınırları haftayla kaymaz; aylık özetler yeniden hazırlanabilir.
    data.messages.forEach((m) => { if (m.card?.date) m.card.date = move(m.card.date); });
    data.reports = data.reports.filter((r) => r.kind === "week").map((r) => ({ ...r, start: move(r.start), data: null }));
    data.createdWeek = weekIso(0);
    return data;
  };

  const openDraft = () => {
    const stored = read(localStorage, DB_KEY);
    return stored?.version >= 3 ? moveToThisWeek(window.KP_SEED.upgrade(stored)) : window.KP_SEED.build(new Date());
  };
  const nobody = () => ({ coaches: [], students: [], topics: {}, entries: [], days: {}, finished: {}, exams: [], reports: [], mistakes: [], messages: [], reads: {} });
  let db = SERVER ? nobody() : openDraft();
  // Gönderilmiş özetin sayıları dondurulur; sonradan yapılan düzeltme belgeyi değiştirmez.
  const student = (id) => db.students.find((s) => s.id === id);
  const coachOf = (s) => db.coaches.find((c) => c.id === s.coachId);
  const person = (id) => student(id) || db.coaches.find((c) => c.id === id);
  const leftStudents = () => db.left ||= [];
  const leftOne = (id) => leftStudents().find((s) => s.id === id);
  // Sunucudaki delete_left_students ile aynı gün: ay kısaysa ayın son günü.
  const goneDay = (leftOn) => {
    const [y, m, d] = leftOn.split("-").map(Number);
    return new Date(y, m + 5, Math.min(d, new Date(y, m + 6, 0).getDate())).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  };
  const freeze = (r) => { if (r.sent) r.data ||= REPORT.build(db, student(r.studentId), r.kind, r.start); return r; };
  db.reports.forEach(freeze);

  // Koçun düzenlediği dersler db.topics içinde durur, dokunulmayanlar curriculum.js'ten gelir.
  const BASE_TOPICS = Object.assign({}, ...Object.values(CURRICULUM));
  const applyTopics = () => Object.values(CURRICULUM).forEach((subjects) => Object.keys(subjects).forEach((x) => { subjects[x] = db.topics?.[x] || BASE_TOPICS[x]; }));
  const topicsOf = (subject) => db.topics?.[subject] || BASE_TOPICS[subject];
  const setTopics = (subject, list, from, to) => { db.topics = { ...db.topics, [subject]: list }; applyTopics(); SERVER?.topics(subject, list, from, to); };
  const renameTopic = (subject, from, to) => {
    [...db.entries, ...db.mistakes].filter((x) => x.subject === subject && x.topic === from).forEach((x) => { x.topic = to; });
    Object.values(db.finished).filter((done) => done[`${subject}|${from}`]).forEach((done) => {
      done[`${subject}|${to}`] = done[`${subject}|${from}`];
      delete done[`${subject}|${from}`];
    });
  };
  applyTopics();

  // Yer açmak için: öğrenilen sorunun fotoğrafı ve bir yıldan eski mesajlar silinir.
  const sweep = () => {
    const limit = (studentId) => iso(addDays(new Date(), -(student(studentId)?.photoDays ?? 7)));
    db.mistakes.filter((m) => m.learned && !m.photoGone && (m.learnedOn || m.history.at(-1).date) <= limit(m.studentId)).forEach((m) => { m.photoGone = true; m.photo = ""; });
    if (!SERVER) db.messages = db.messages.filter((m) => m.at > addDays(new Date(), -365).getTime());
  };
  sweep();
  if (!SERVER) save();

  let session = SERVER ? null : read(sessionStorage, SESSION_KEY) || read(localStorage, SESSION_KEY);
  if (session && !person(session.userId)) session = null;

  const ui = {
    topicGroup: "TYT",
    openSubject: "",
    week: 0,
    day: todayIdx(),
    range: "month",
    subject: "",
    reportKind: "week",
    newExam: null,
    mistakeSubject: "",
    photo: "",
    solve: null,
    examStudent: "",
    talkWith: null,
    allExams: false,
    fresh: "",
  };

  // ---------- Hesaplar ----------

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const int = (v) => Math.max(0, parseInt(v, 10) || 0);
  const day = (date, month = "short") => date.toLocaleDateString("tr-TR", { day: "numeric", month });
  const options = (list, selected) => list.map(([v, label]) => `<option value="${esc(v)}" ${String(v) === String(selected) ? "selected" : ""}>${esc(label)}</option>`).join("");

  const isCoach = () => session.role === "coach";
  const isManager = () => isCoach() && Boolean(person(session.userId).manager);
  const myStudents = () => db.students.filter((s) => s.coachId === session.userId);
  // Öğrenci başka öğretmene geçince eski öğretmenle yazışması yeni öğretmene görünmez.
  const talkOf = (studentId) => db.messages.filter((m) => m.studentId === studentId && m.coachId === student(studentId).coachId);
  const post = (studentId, text, more) => {
    const sent = { id: crypto.randomUUID(), studentId, coachId: student(studentId).coachId, from: session.userId, text, at: Date.now(), ...more };
    db.messages.push(sent);
    return sent;
  };
  const menu = () => NAV[session.role].filter(([id]) => isManager() || !MANAGER_ONLY.includes(id));
  const route = () => {
    const [name, ...args] = location.hash.replace(/^#\/?/, "").split("/");
    const known = menu().some(([id]) => id === name) || (isCoach() ? name === "student" || name === "report" : name === "solve" && ui.solve);
    const missing = (name === "student" || name === "report") && !myStudents().some((s) => s.id === args[0]);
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

  const readUntil = (reader, studentId) => {
    const seen = db.reads[reader] ?? 0;
    return typeof seen === "object" ? seen[studentId] ?? 0 : seen;
  };
  const unread = (studentId) => {
    const me = session.userId;
    return talkOf(studentId).filter((m) => m.from !== me && m.at > readUntil(me, studentId)).length;
  };
  const markRead = (studentId) => {
    const me = session.userId;
    if (!unread(studentId)) return;
    if (typeof db.reads[me] !== "object") {
      const before = db.reads[me] ?? 0;
      db.reads[me] = Object.fromEntries(db.students.map((s) => [s.id, before]));
    }
    // Telefonun saati geriyse de son mesaj okunmuş sayılır.
    db.reads[me][studentId] = Math.max(Date.now(), talkOf(studentId).at(-1).at);
    save();
  };

  // ---------- Giriş ve kabuk ----------

  // ---------- Hesaplar: kimse kendisi kayıt olamaz, hesabı yönetici açar ----------

  const USERNAME = "[a-z0-9._\\-]{3,30}";
  const PASSWORD = ".{8,40}";
  const toUsername = (text) => {
    const plain = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
    return text.trim().toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (c) => plain[c]).replace(/\s+/g, ".").replace(/[^a-z0-9._-]/g, "");
  };
  const isTaken = (username, exceptId) => [...db.coaches, ...db.students, ...leftStudents()].some((x) => x.username === username && x.id !== exceptId);
  const freeUsername = (name) => {
    const base = toUsername(name).slice(0, 26);
    let [pick, n] = [base, 1];
    while (isTaken(pick)) pick = base + ++n;
    return pick;
  };
  const suggestPassword = () => {
    const words = ["kalem", "defter", "roket", "kitap", "bulut", "deniz", "orman", "yildiz", "pusula", "fener", "kaptan", "gezgin", "nehir", "zirve", "kanat", "pilot"];
    const [a, b, c] = crypto.getRandomValues(new Uint32Array(3));
    return `${words[a % words.length]}-${words[(a + 1 + (b % (words.length - 1))) % words.length]}-${100 + (c % 900)}`;
  };
  const accountForm = (role, who, coachId = session.userId) => {
    const isStudent = role === "student";
    const title = who ? esc(who.name) : isStudent ? "Öğrenci ekle" : "Öğretmen ekle";
    openDialog(title, "", `
    <label class="field"><span>Ad soyad</span><input name="name" ${who ? "" : 'id="new-name"'} value="${esc(who?.name)}" required maxlength="80" autocomplete="off"></label>
    ${isStudent ? "" : `<label class="field"><span>Unvan</span><input name="title" value="${esc(who?.title)}" placeholder="Matematik öğretmeni" maxlength="60" autocomplete="off"></label>`}
    ${isStudent && !who ? `<fieldset><legend>Sınav</legend><div class="choices">
      <label><input type="radio" name="exam" value="lgs" data-change="exam-type">LGS</label>
      <label><input type="radio" name="exam" value="yks" data-change="exam-type" checked>YKS</label>
    </div></fieldset>
    <fieldset id="branch"><legend>Alan</legend><div class="choices">
      ${[["sayisal", "Sayısal"], ["esit", "Eşit ağırlık"], ["sozel", "Sözel"], ["dil", "Dil"]].map(([v, l], i) => `<label><input type="radio" name="branch" value="${v}" ${i ? "" : "checked"}>${l}</label>`).join("")}
    </div></fieldset>` : ""}
    ${isStudent && db.coaches.length > 1 ? `<label class="field"><span>Öğretmeni</span><select name="coach">${options(db.coaches.map((c) => [c.id, c.name]), who?.coachId || coachId)}</select></label>` : ""}
    <label class="field"><span>Kullanıcı adı</span><input name="username" value="${esc(who?.username)}" required pattern="${USERNAME}" title="En az 3 karakter: küçük harf, rakam, nokta. Türkçe harf olmaz." autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <label class="field"><span>${who ? "Yeni şifre" : "Şifre"}</span><input name="password" value="${who ? "" : suggestPassword()}" ${who ? 'placeholder="Boş bırakırsan değişmez"' : "required"} pattern="${PASSWORD}" title="En az 8 karakter yaz." autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    ${who ? '<button type="button" class="link suggest" data-act="suggest-password">Şifre öner</button>' : ""}
    ${who && !isStudent ? coachStudents(who) : ""}
    <p class="error" role="alert"></p>
    <div class="actions">${who && isStudent ? `<button type="button" class="link" data-act="ask-leave" data-id="${who.id}">Ayrıldı</button>` : ""}${who && who.id !== session.userId ? `<button type="button" class="link" data-act="delete-account" data-id="${who.id}">Hesabı sil</button>` : ""}<button class="btn primary">${who ? "Kaydet" : "Hesabı aç"}</button></div>`, "account", who?.id);
    $("form", sheet).dataset.role = role;
  };
  // Her öğrencinin bir öğretmeni olur; çıkarılan öğrenci bu yüzden başka öğretmene geçer, hesabı silinmez.
  const coachStudents = (coach) => {
    const mine = db.students.filter((s) => s.coachId === coach.id);
    return `<section class="own-students"><h3>Öğrencileri<button type="button" class="btn" data-act="give-student" data-coach="${coach.id}">Öğrenci ekle</button></h3>
      ${mine.map((s) => `<div><span>${esc(s.name)}<span class="sub">${BRANCHES[s.branch]}</span></span>${db.coaches.length > 1 ? `<button type="button" class="link" data-act="take-student" data-id="${s.id}" aria-label="${esc(s.name)}, çıkar">Çıkar</button>` : ""}</div>`).join("") || '<p class="muted">Henüz öğrencisi yok.</p>'}</section>`;
  };
  const movePicker = (title, sub, rows, back) => openDialog(title, sub, `${picker(rows)}<p class="error" role="alert"></p>
    <div class="actions"><button type="button" class="btn" data-act="account" data-id="${back}">Geri</button></div>`);
  const askFirst = (title, sub, yes, yesAttrs, noAttrs, look = "danger") => openDialog(title, sub, `
    <div class="actions"><button type="button" class="btn" ${noAttrs}>Vazgeç</button><button type="button" class="btn ${look}" ${yesAttrs}>${yes}</button></div>`);
  const showCredentials = (who, password) => openDialog(esc(who.name), "Bu bilgileri kendisine ilet. Şifre bir daha gösterilmez.", `
    <dl class="login-info"><div><dt>Kullanıcı adı</dt><dd>${esc(who.username)}</dd></div><div><dt>Şifre</dt><dd>${esc(password)}</dd></div></dl>
    <div class="actions"><button class="btn primary" data-act="copy-login" data-text="${esc(`Kullanıcı adı: ${who.username}\nŞifre: ${password}`)}">Kopyala</button></div>`);
  // Şifresi değişen kişinin oturumunu sunucu kapatır; pencere nasıl kapanırsa kapansın yeniden giriş istenir.
  const showOwnCredentials = (username, password) => {
    openDialog("Giriş bilgilerin değişti", "Bir yere not et, çıkınca bunlarla gireceksin.", `
      <dl class="login-info"><div><dt>Kullanıcı adı</dt><dd>${esc(username)}</dd></div><div><dt>Şifre</dt><dd>${esc(password)}</dd></div></dl>
      <div class="actions"><button class="btn primary" data-act="close">Tamam, çıkış yap</button></div>`);
    sheet.addEventListener("close", () => { if (session) actions.logout(); }, { once: true });
  };
  const accountsPage = () => {
    const rows = (people, act, value) => `<div class="rows panel accounts">${people.map((x) => `<button data-act="${act}" data-id="${x.id}">
        <span class="what"><span class="name">${esc(x.name)}</span><span class="sub">${esc(x.username)}</span></span>
        <span class="value muted">${value(x)}</span></button>`).join("") || '<p class="muted">Henüz kimse yok.</p>'}</div>`;
    const group = (title, role, people, value, after = "") => `<section><h2 class="group">${title}<button class="btn" data-act="new-account" data-role="${role}">${role === "student" ? "Öğrenci" : "Öğretmen"} ekle</button></h2>
      ${rows(people, "account", value)}${after}</section>`;
    const left = leftStudents();
    return `<div class="halves">
      ${group("Öğretmenler", "coach", db.coaches, (x) => (x.manager ? "Yönetici" : ""))}
      ${group("Öğrenciler", "student", db.students, (x) => `${BRANCHES[x.branch]}${db.coaches.length > 1 ? `<span class="sub">${esc(coachOf(x).name)}</span>` : ""}`,
        left.length ? `<h2 class="group left">Ayrılanlar</h2>${rows(left, "left-account", (x) => `Silinecek<span class="sub">${goneDay(x.leftOn)}</span>`)}` : "")}</div>`;
  };

  const SAMPLES = [["c1", "Öğretmen"], ["s1", "Ayşe, YKS"], ["s2", "Can, LGS"], ["s3", "Zeynep, YKS"]];
  const loginPage = () => `
      <main class="login">
        <form data-form="login" novalidate>
          <h1><img src="${LOGO}" width="812" height="306" alt="Özelim Sınavlara Hazırlık Koçluğu"></h1>
          <label class="field"><span>Kullanıcı adı</span><input name="username" required autocomplete="username" autocapitalize="off" spellcheck="false"></label>
          <label class="field"><span>Şifre</span><input type="password" name="password" required autocomplete="current-password"></label>
          <button class="btn primary">Gir</button>
          ${SERVER ? '<p class="error" role="alert"></p>' : `<div class="quick"><p class="sub">Taslak için örnek hesaplar</p>${SAMPLES.filter(([id]) => person(id)).map(([id, label]) => `<button type="button" class="btn" data-act="sample-login" data-id="${id}">${label}</button>`).join("")}<button type="button" class="link" data-act="reset">Örnek verileri sıfırla</button></div>`}
        </form>
      </main>`;
  const signIn = (id) => {
    session = { role: student(id) ? "student" : "coach", userId: id };
    if (!SERVER) [sessionStorage, localStorage].forEach((store) => store.setItem(SESSION_KEY, JSON.stringify(session)));
    Object.assign(ui, { week: 0, day: todayIdx(), talkWith: null, examStudent: "" });
    history.replaceState(null, "", `#/${NAV[session.role][0][0]}`);
    render();
  };

  const PAGES = { students: () => studentsPage(), student: (args) => studentPage(...args), today: () => daysPage(session.userId), mistakes: () => mistakesPage(session.userId), solve: () => solvePage(), progress: () => progressPage(session.userId), reports: () => reportsPage(), report: (args) => reportPage(...args), exams: () => examsPage(), chat: () => chatPage(), topics: () => topicsPage(), accounts: () => accountsPage() };

  const pageHead = (at, args) => {
    const user = person(session.userId);
    // Müfredat yüzdesi yalnız ilerleme sayfasında, logodaki kırmızı dairede durur.
    const curriculum = (s) => { const { pct } = REPORT.curriculum(db, s); return `<div class="pct">müfredat<span class="disc" style="--p:${pct}"><b>%${pct}</b></span></div>`; };
    if (at === "students") return { title: "Öğrenciler" };
    if (at === "student") { const s = student(args[0]); return { back: ["#/students", "Öğrenciler"], title: s.name, sub: about(s), disc: args[1] === "progress" ? curriculum(s) : "" }; }
    if (at === "report") {
      const [id, kind, start] = args;
      return { back: ["#/reports", "Özetler"], title: student(id).name, sub: `${kind === "week" ? "Haftalık özet" : "Aylık özet"}, ${REPORT.label(kind, start)}` };
    }
    if (at === "today") return { title: "Günlük giriş" };
    if (at === "mistakes") return { title: "Yanlışlarım" };
    if (at === "solve") {
      const { list, answers, title } = ui.solve;
      return { back: ["#/mistakes", "Yanlışlarım"], title, sub: `${answers.length}/${list.length} soru çözüldü` };
    }
    if (at === "progress") return { title: "İlerlemem", disc: curriculum(user) };
    if (at === "reports") return { title: "Özetler" };
    if (at === "exams") return { title: "Sınavlar" };
    if (at === "topics") return { title: "Konular" };
    if (at === "accounts") return { title: "Hesaplar" };
    if (!isCoach()) return { title: coachOf(user).name, face: coachOf(user) };
    const other = student(ui.talkWith);
    return other ? { back: ["#/chat", "Sohbet"], title: other.name, face: other } : { title: "Sohbet" };
  };

  const avatar = (who) => `<span class="avatar" aria-hidden="true">${esc(who.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toLocaleUpperCase("tr-TR"))}</span>`;

  const shell = () => {
    const { name: at, args } = route();
    const page = PAGES[at](args);
    const head = pageHead(at, args);
    const waiting = isCoach() ? myStudents().reduce((n, s) => n + unread(s.id), 0) : unread(session.userId);
    const current = (id) => (id === at || DETAIL[at] === id ? 'aria-current="page"' : "");
    const user = person(session.userId);
    const home = `<a class="logo" href="#/${NAV[session.role][0][0]}"><img src="${LOGO_LIGHT}" width="812" height="306" alt="Özelim Sınavlara Hazırlık Koçluğu, ana sayfa"></a>`;
    const talking = at === "chat" && isCoach() && ui.talkWith;
    const badge = (id) => (id === "chat" && waiting ? `<span class="badge" aria-label="${waiting} yeni mesaj">${waiting}</span>` : "");
    return `
      <div class="shell ${at === "chat" ? "is-chat" : ""}">
        <button class="shade" data-act="menu-close" aria-label="Menüyü kapat" tabindex="-1"></button>
        <nav class="side" id="side" aria-label="Menü">
          <div class="side-top">${home}<button class="icon" data-act="menu-close" aria-label="Menüyü kapat">${ICONS.close}</button></div>
          ${menu().map(([id, label]) => `<a href="#/${id}" ${current(id)}>${ICONS[id]}${label}${badge(id)}</a>`).join("")}
          <div class="last"><span class="who">${esc(user.name)}</span><button class="icon" data-act="ask-logout" aria-label="Çıkış yap" title="Çıkış yap">${ICONS.logout}</button></div>
        </nav>
        <main class="page ${talking ? "has-talk" : ""}">
          <header class="head">
            <button class="icon menu" data-act="menu-open" aria-label="Menü" aria-controls="side">${ICONS.menu}${badge("chat")}</button>
            ${head.back ? `<a class="icon back-link" href="${head.back[0]}" aria-label="${head.back[1]} sayfasına dön">${ICONS.left}</a>` : home}
            ${head.face ? avatar(head.face) : ""}<div class="title"><h1>${esc(head.title)}</h1>${head.sub ? `<p>${esc(head.sub)}</p>` : ""}</div>
            ${head.disc || ""}
          </header>
          ${page}
        </main>
      </div>`;
  };

  // ---------- Öğrenciler ----------

  const waitingToday = () => myStudents().filter((s) => !dayState(s.id, todayIso()));
  const remindedToday = () => (SERVER ? myStudents().filter((s) => talkOf(s.id).some((m) => m.from === s.coachId && m.text && iso(new Date(m.at)) === todayIso())).map((s) => s.id) : db.reminded?.[todayIso()] || []);
  const daysAgo = (n) => iso(addDays(parseIso(todayIso()), -n));
  const sureWrong = (s) => {
    const { d, y } = REPORT.gather(db, s, daysAgo(6), todayIso()).all[3];
    return y >= 10 && y / (d + y) >= 0.2 ? y : 0;
  };
  // Hocanın önce bakması gereken öğrenciler listenin başına çıkar, nedeni adının altında yazar.
  const concerns = (s) => {
    // Öğrencinin ilk girişinden önceki günler eksik sayılmaz.
    const first = db.entries.filter((e) => e.studentId === s.id).map((e) => e.date).sort()[0];
    let gap = 0;
    while (gap < 14 && daysAgo(gap + 1) > first && dayState(s.id, daysAgo(gap + 1)) === "missing") gap++;
    const y = sureWrong(s);
    return [
      gap >= 2 && `${gap} gündür giriş yok`,
      y && `son 7 günde emin olup ${y} yanlış`,
    ].filter(Boolean);
  };

  const todoRow = ({ attrs, count, month, name, sub, cta }) => `<button ${attrs}><span class="date"><b>${count}</b>${month || ""}</span><span class="what"><span class="name">${name}</span>${sub ? `<span class="sub">${sub}</span>` : ""}</span><span class="value">${cta || ""}</span></button>`;
  const firstNames = (list) => esc(list.map((s) => s.name.split(" ")[0]).join(", "));
  const examsOf = () => { const ids = myStudents().map((s) => s.id); return db.exams.filter((e) => ids.includes(e.studentId)); };
  const coachTodo = () => {
    const missing = waitingToday();
    const waiting = missing.filter((s) => !remindedToday().includes(s.id));
    const reports = reportRows("week").filter((x) => x.over && !x.sent);
    const writers = myStudents().filter((s) => unread(s.id));
    const exams = examsOf().filter((e) => !e.results && e.date <= todayIso());
    return [
      missing.length && { attrs: 'data-act="remind"', count: missing.length, name: "öğrenci bugün girmedi", sub: firstNames(missing), cta: waiting.length ? '<span class="cta">Hatırlat</span>' : '<span class="muted">hatırlatıldı</span>' },
      reports.length && { attrs: 'data-act="go" data-to="reports"', count: reports.length, name: "özet notunu bekliyor", sub: firstNames(reports.map((x) => x.s)) },
      writers.length && { attrs: `data-act="talk-to" data-id="${writers.length === 1 ? writers[0].id : ""}"`, count: writers.reduce((n, s) => n + unread(s.id), 0), name: "yeni mesaj", sub: firstNames(writers) },
      exams.length && { attrs: 'data-act="go" data-to="exams"', count: exams.length, name: "sınav sonucu girilmedi", sub: firstNames([...new Set(exams.map((e) => e.studentId))].map(student)) },
    ].filter(Boolean);
  };

  const studentsPage = () => {
    const todo = coachTodo();
    const list = myStudents().map((s) => ({ s, why: concerns(s) })).sort((a, b) => b.why.length - a.why.length);
    const branches = [...new Set(myStudents().map((s) => s.branch))];
    return `<div class="home">
    <section class="rows panel todo" aria-label="Bugün bekleyenler">${todo.map(todoRow).join("") || '<p class="muted">Bekleyen iş yok.</p>'}
      <button class="auto" data-act="auto"><span class="what">Otomatik mesaj</span><span class="value muted">${Object.keys(AUTO).some((id) => autoRule(id).on) ? "Açık" : "Kapalı"}</span></button></section>
    <section>
      <div class="tools find"><input type="search" id="find" placeholder="Öğrenci ara" aria-label="Öğrenci ara" autocomplete="off">
        <select id="find-branch" data-change="find" aria-label="Alan">${options([["", "Bütün alanlar"], ...branches.map((b) => [b, BRANCHES[b]])])}</select>
        ${isManager() ? '<a class="btn to-accounts" href="#/accounts" title="Hesaplar sayfasını açar">' + ICONS.accounts + 'Öğrenci ekle</a>' : ""}</div>
      <div class="panel"><table class="students">
      <thead><tr><th>Öğrenci</th><th>Bu hafta</th><th class="extra">Soru</th><th class="extra">Doğruluk</th><th class="extra">Emin ama yanlış</th><th>Müfredat</th></tr></thead>
      <tbody>${list.map(({ s, why }) => {
        const monday = parseIso(weekIso(0));
        const week = REPORT.gather(db, s, weekIso(0), todayIso()).all;
        const today = sumOf(entriesOf(s.id, todayIso()));
        const state = dayState(s.id, todayIso());
        const word = state === "off" ? "bugün çalışmadı" : total(today) ? `bugün ${total(today)} soru` : "bugün girmedi";
        return `<tr data-act="open-student" data-id="${s.id}" data-name="${esc(s.name)}" data-branch="${s.branch}">
          <th><a href="#/student/${s.id}/days">${esc(s.name)}</a><span class="sub">${about(s)}</span>${why.map((w) => `<span class="why">${w}</span>`).join("")}</th>
          <td><span class="week-strip" aria-hidden="true">${DAY_SHORT.map((d, i) => { const st = dayState(s.id, iso(addDays(monday, i))); return `<i class="${st}" title="${d}: ${DAY_WORD[st]}"></i>`; }).join("")}</span><span class="sub">${word}</span></td>
          <td class="extra">${total(week)}</td><td class="extra">${accuracy(week)}</td><td class="extra ${week[3].y ? "wrong" : ""}">${week[3].y}</td>
          <td><b>%${REPORT.curriculum(db, s).pct}</b></td></tr>`;
      }).join("")}</tbody>
      </table><p class="muted" id="none" ${list.length ? "hidden" : ""}>${list.length ? "Eşleşen öğrenci yok." : "Sana bağlı öğrenci yok."}</p></div>
    </section></div>`;
  };
  const filterStudents = () => {
    const lower = (v) => v.toLocaleLowerCase("tr");
    const [text, branch] = [lower($("#find").value.trim()), $("#find-branch").value];
    const rows = [...document.querySelectorAll(".students tbody tr")];
    rows.forEach((row) => { row.hidden = !lower(row.dataset.name).includes(text) || Boolean(branch && row.dataset.branch !== branch); });
    $("#none").hidden = rows.some((row) => !row.hidden);
  };

  const REMINDER = 'Bugünkü sorularını henüz girmedin. Çalışmadıysan "Çalışmadım" de, ona göre bakalım.';

  // ---------- Otomatik mesaj ----------

  const AUTO = {
    missing: { title: "O gün giriş yapmayanlara", often: "Her gün", time: "21:00", text: REMINDER, everyDays: 1, who: (s) => !dayState(s.id, todayIso()) },
    wrong: { title: "Emin olup çok yanlış yapanlara", often: "Öğrenci başına haftada en çok bir kez", time: "18:00", text: "Bu hafta emin olup yanlış yaptığın sorular çoğaldı. O konulara bir daha bak, takıldığın yeri bana yaz.", everyDays: 7, who: sureWrong },
  };
  const autoRule = (id, coach = person(session.userId)) => ({ on: false, time: AUTO[id].time, text: AUTO[id].text, ...coach.auto?.[id] });
  const skipsWritten = (coach) => coach.autoSkip ?? true;
  const wroteToday = (s) => talkOf(s.id).some((m) => m.from === s.coachId && m.text && !m.auto && iso(new Date(m.at)) === todayIso());
  const clock = () => new Date().toTimeString().slice(0, 5);
  const autoForm = () => openDialog("Otomatik mesaj", "Saati gelince sohbete düşer", `
    ${Object.entries(AUTO).map(([id, { title, often }]) => {
      const rule = autoRule(id);
      return `<fieldset class="auto-rule"><div class="choices"><label><input type="checkbox" name="${id}-on" ${rule.on ? "checked" : ""}><b>${title}</b></label></div>
        <div class="fields"><p class="sub">${often}</p>
        <label class="field"><span>Saat</span><input type="time" name="${id}-time" value="${rule.time}" required></label>
        <label class="field"><span>Mesaj</span><textarea name="${id}-text" required maxlength="500">${esc(rule.text)}</textarea></label></div></fieldset>`;
    }).join("")}
    <fieldset class="auto-rule"><div class="choices"><label><input type="checkbox" name="skip" ${skipsWritten(person(session.userId)) ? "checked" : ""}><b>O gün yazdığım öğrenciye gönderme</b></label></div></fieldset>
    <p class="error" role="alert"></p>
    <div class="actions"><button class="btn primary">Kaydet</button></div>`, "auto");

  const canRedraw = () => !sheet.open && !document.activeElement?.closest(".talk form, .send, .find");
  // Taslakta sunucu yok; saat ancak uygulama açıkken kontrol edilir.
  const runAuto = () => {
    if (!session || sheet.open) return;
    // Öğrenci ve öğretmen iki sekmede açıkken aynı mesaj iki kez gitmesin diye son kayıt okunur.
    db = read(localStorage, DB_KEY) || db;
    applyTopics();
    let sent = 0;
    db.coaches.forEach((coach) => Object.entries(AUTO).forEach(([id, { everyDays, who }]) => {
      const rule = autoRule(id, coach);
      if (!rule.on || todayIso() < rule.from || clock() < rule.time) return;
      db.autoSent ||= {};
      db.students.filter((s) => s.coachId === coach.id && who(s) && !(skipsWritten(coach) && wroteToday(s)) && !(db.autoSent[`${id}|${s.id}`] > daysAgo(everyDays))).forEach((s) => {
        post(s.id, rule.text, { from: coach.id, auto: true });
        db.autoSent[`${id}|${s.id}`] = todayIso();
        if (id === "missing") db.reminded = { [todayIso()]: [...new Set([...remindedToday(), s.id])] };
        sent++;
      });
    }));
    if (!sent) return;
    save();
    if (canRedraw()) render();
    if (isCoach()) toast(`${sent} otomatik mesaj gönderildi`);
  };

  const remindForm = (only) => {
    const missing = waitingToday().filter((s) => !only || s.id === only);
    openDialog("Hatırlat", "Mesaj sohbete düşer", `
      <fieldset><legend>Bugün girmeyenler</legend>${missing.map((s) => `<div class="choices"><label><input type="checkbox" name="students" value="${s.id}" ${only || !remindedToday().includes(s.id) ? "checked" : ""}>${esc(s.name)}${remindedToday().includes(s.id) ? '<span class="muted">hatırlatıldı</span>' : ""}</label></div>`).join("")}</fieldset>
      <label class="field"><span>Mesaj</span><textarea name="text" required maxlength="500">${REMINDER}</textarea></label>
      <p class="error" role="alert"></p>
      <div class="actions"><button class="btn primary">Gönder</button></div>`, "remind");
  };

  const studentPage = (id, view = "days") => `
    <div class="seg">
      <a href="#/student/${id}/days" ${view === "days" ? 'aria-current="page"' : ""}>Günler</a>
      <a href="#/student/${id}/progress" ${view === "progress" ? 'aria-current="page"' : ""}>İlerleme</a>
      <a href="#/student/${id}/mistakes" ${view === "mistakes" ? 'aria-current="page"' : ""}>Yanlışlar</a>
      <span class="more">${isManager() ? `<button class="link" data-act="account" data-id="${id}">Hesap</button>` : ""}<button class="link" data-act="excel" data-id="${id}" aria-label="Excel indir">Excel</button></span>
    </div>
    ${view === "progress" ? progressPage(id) : view === "mistakes" ? mistakesPage(id) : daysPage(id)}`;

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
    if (isCoach()) return `${note}${{ sent: "", off: '<p class="muted">Çalışmadı</p>', open: '<p class="muted">Henüz göndermedi</p>', missing: '<p class="muted">Giriş yok</p>', "": `<p class="muted">Henüz giriş yok</p><button class="btn" data-act="remind" data-id="${studentId}">Hatırlat</button>` }[state]}`;
    return `
      <button class="add" data-act="add-entry" data-date="${date}">+ Konu ekle</button>
      ${note}
      ${{
        open: `<button class="btn primary" data-act="send-day" data-date="${date}">Günü gönder</button>`,
        sent: `<p class="muted">Koçuna gönderildi</p>`,
        off: `<p class="muted">Çalışmadın</p>`,
      }[state] || `<button class="btn" data-act="day-off" data-date="${date}">Çalışmadım</button>`}`;
  };

  const studentTodo = (id) => {
    const due = dueOf(id).length;
    const exams = db.exams.filter((e) => e.studentId === id && !e.results && e.date <= todayIso());
    const rows = [
      ...exams.map((e) => ({ attrs: `data-act="open-exam" data-id="${e.id}"`, count: parseIso(e.date).getDate(), month: parseIso(e.date).toLocaleDateString("tr-TR", { month: "short" }), name: esc(e.name), cta: '<span class="cta">Sonucu gir</span>' })),
      ...(due ? [{ attrs: 'data-act="solve-due"', count: due, name: "yanlış soru tekrar edilecek", cta: '<span class="cta">Çöz</span>' }] : []),
    ];
    return rows.length ? `<section class="rows panel todo" aria-label="Bekleyenler">${rows.map(todoRow).join("")}</section>` : "";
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
        </section>`).join("")}</div>
      ${isCoach() || dates[ui.day] !== todayIso() ? "" : studentTodo(studentId)}`;
  };

  // ---------- Pencere ----------

  const sheet = $("#sheet");
  let typed = false;
  // Tarayıcı en son açılanı en üste koyar; pencere açılınca bildirim yeniden öne alınır.
  const raiseToast = () => {
    const box = $("#toast");
    if (!box.showPopover) return;
    if (box.matches(":popover-open")) box.hidePopover();
    box.showPopover();
  };
  const openDialog = (title, sub, body, form, id = "", subject = "") => {
    const top = `<div class="dialog-top"><div><h2>${title}</h2>${sub ? `<span class="sub">${sub}</span>` : ""}</div><button type="button" class="icon" data-act="close" aria-label="Kapat">${ICONS.close}</button></div>`;
    sheet.innerHTML = form ? `<form data-form="${form}" data-id="${id}" novalidate>${top}${body}</form>` : `<div class="body">${top}${body}</div>`;
    sheet.setAttribute("aria-label", title);
    sheet.className = subject ? "toned" : "";
    sheet.style.cssText = subject ? tone(subject) : "";
    if (!sheet.open) { sheet.showModal(); raiseToast(); }
    sheet.scrollTop = 0;
    typed = false;
    updateSum();
  };

  const countField = (name, value, label) => `<input type="number" inputmode="numeric" min="0" max="999" name="${name}" value="${value || ""}" placeholder="0" aria-label="${label}">`;
  const stepper = (name, value, label) => `<span class="stepper"><button type="button" data-act="step" data-by="-1" aria-label="${label}, azalt">−</button>${countField(name, value, label)}<button type="button" data-act="step" data-by="1" aria-label="${label}, artır">+</button></span>`;

  // Günlük giriş ve deneme aynı kutuları kullanır.
  const counters = (prefix, c, label = "") => `
    <div class="lvl"><div class="lvl-row lvl-head"><span>Doğru</span><span>Yanlış</span></div>${LEVELS.filter(([n]) => n).map(([n, name]) => `
      <div class="lvl-row"><span class="n n${n}">${n}</span><b>${name}</b>${stepper(`${prefix}${n}d`, c[n].d, `${label}${name}, doğru`)}${stepper(`${prefix}${n}y`, c[n].y, `${label}${name}, yanlış`)}</div>`).join("")}</div>`;
  const LEVEL_HELP = `<p class="sub">${LEVELS.filter(([n]) => n).map(([n, , hint]) => `${n}: ${hint}`).join(". ")}.</p>`;

  const readCounts = (form) => {
    const v = (name) => int(form.elements[name].value);
    return { 3: { d: v("c3d"), y: v("c3y") }, 2: { d: v("c2d"), y: v("c2y") }, 1: { d: v("c1d"), y: v("c1y") }, 0: Math.max(0, v("all") - ["c3d", "c3y", "c2d", "c2y", "c1d", "c1y"].reduce((n, key) => n + v(key), 0)) };
  };

  // Boş girilmez: dersin soru sayısından doğru ve yanlış çıkarılır.
  const readLessons = (form) => [...form.querySelectorAll("[data-subject]")].map((box, i) => {
    const v = (key) => int(form.elements[`l${i}c${key}`].value);
    const counts = { 3: { d: v("3d"), y: v("3y") }, 2: { d: v("2d"), y: v("2y") }, 1: { d: v("1d"), y: v("1y") }, 0: 0 };
    const marked = total(counts);
    counts[0] = Math.max(0, box.dataset.size - marked);
    return { box, subject: box.dataset.subject, size: Number(box.dataset.size), marked, counts, d: right(counts), y: wrong(counts), b: counts[0] };
  });

  const updateSum = () => {
    const sum = $("#sum");
    if (!sum) return;
    const form = sheet.querySelector("form");
    if (form.dataset.form === "exam") {
      const list = readLessons(form);
      list.forEach((r) => {
        const over = r.marked > r.size;
        const state = r.box.querySelector(".state");
        state.textContent = over ? `${r.marked} işaretli, ders ${r.size} soru` : r.marked ? `${r.d} D  ${r.y} Y  ${r.b} B` : `${r.size} soru`;
        state.classList.toggle("wrong", over);
      });
      const filled = list.filter((r) => r.marked);
      const branch = branchOf(session.userId);
      sum.innerHTML = filled.length ? `<b>${num(filled.reduce((n, r) => n + net(r.d, r.y, branch), 0))} net</b>, ${filled.length} ders girildi` : "";
      return;
    }
    const c = readCounts(form);
    const all = int(form.elements.all.value);
    const over = all && total(c) > all;
    sum.classList.toggle("wrong", Boolean(over));
    sum.innerHTML = over ? `${total(c)} işaretli, toplam ${all} soru` : total(c) ? `<b>${total(c)} soru</b>, ${right(c)} doğru, ${wrong(c)} yanlış, ${c[0]} boş` : "";
  };

  // Alanı belli olan hata o alanın altında çıkar ve imleç oraya gider.
  const showError = (text, field) => {
    document.querySelectorAll(".field-error").forEach((p) => p.remove());
    document.querySelectorAll("[aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid"));
    const box = sheet.querySelector(".error");
    if (box) box.textContent = field ? "" : text;
    if (!text) return;
    if (!field) { box.scrollIntoView({ block: "nearest" }); return; }
    const p = Object.assign(document.createElement("p"), { className: "error field-error", textContent: text });
    p.setAttribute("role", "alert");
    field.setAttribute("aria-invalid", "true");
    field.closest(".field, fieldset, .photo, .lvl").append(p);
    field.focus({ preventScroll: true });
    p.scrollIntoView({ block: "center" });
  };
  // Tarayıcının kendi uyarıları telefonun dilinde çıkıyor; onun yerine Türkçe yazılır.
  const firstProblem = (form) => {
    const field = [...form.elements].find((x) => x.willValidate && (!x.validity.valid || (x.required && !x.value.trim())));
    if (!field) return null;
    const v = field.validity;
    if (v.rangeOverflow) return [field, field.type === "date" ? "Bugünden sonraki bir tarih olamaz." : `En fazla ${field.max} yazılabilir.`];
    if (v.patternMismatch) return [field, field.title];
    if (v.rangeUnderflow || v.badInput) return [field, "Geçerli bir sayı yaz."];
    return [field, field.type === "radio" || field.type === "select-one" ? "Birini seç." : field.type === "date" ? "Tarih seç." : "Burayı doldur."];
  };

  const dayTitle = (date) => `${parseIso(date).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" })}`;
  // Koçun sonradan sildiği konu, onunla yazılmış eski girişte seçili kalır.
  const topicOptions = (s, subject, selected) => options([...new Set([...(selected ? [selected] : []), ...CURRICULUM[s.branch][subject]])].map((t) => [t, `${t}${isFinished(s.id, subject, t) ? " (bitti)" : ""}`]), selected ?? CURRICULUM[s.branch][subject].find((t) => !isFinished(s.id, subject, t)));

  const entryForm = (date, entry) => {
    const s = student(session.userId);
    const subject = entry?.subject || db.entries.filter((e) => e.studentId === s.id).at(-1)?.subject || Object.keys(CURRICULUM[s.branch])[0];
    openDialog(entry ? esc(entry.topic) : "Konu ekle", entry ? `${esc(entry.subject)}, ${dayTitle(date)}` : dayTitle(date), `
      ${entry ? "" : `<div class="pair">
        <label class="field"><span>Ders</span><select name="subject" data-change="entry-subject">${options(Object.keys(CURRICULUM[s.branch]).map((x) => [x, x]), subject)}</select></label>
        <label class="field"><span>Konu</span><select name="topic" data-change="entry-topic">${topicOptions(s, subject)}</select></label>
      </div>`}
      <label class="field total"><span>Toplam kaç soru çözdün?</span>${countField("all", entry ? total(entry.counts) : 0, "Toplam soru")}</label>
      ${counters("c", entry?.counts || noCounts())}
      <p id="sum" aria-live="polite"></p>
      ${LEVEL_HELP}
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
  const groupOf = (subject) => subject.match(/^(TYT|AYT|YDT) /)?.[1] || "";
  const shortName = (subject) => subject.replace(/^(TYT|AYT|YDT) /, "");
  const progressPage = (studentId) => {
    const s = student(studentId);
    const c = REPORT.curriculum(db, s);
    const groups = [...new Set(c.rows.map((x) => groupOf(x.subject)))];
    const from = ui.range === "all" ? "" : REPORT.startOf(ui.range, new Date());
    const r = REPORT.gather(db, s, from, "9999");
    const subjects = [...r.subjects].sort((a, b) => total(b.counts) - total(a.counts));
    const sure = r.subjects.flatMap((x) => x.topics.map((t) => ({ subject: x.subject, topic: t.topic, y: t.counts[3].y }))).filter((t) => t.y).sort((a, b) => b.y - a.y).slice(0, 6);
    return `
      <div class="halves">${groups.map((g) => {
        const rows = c.rows.filter((x) => groupOf(x.subject) === g);
        const [done, all] = [rows.reduce((n, x) => n + x.done, 0), rows.reduce((n, x) => n + x.all, 0)];
        return `<section>${g ? `<h2 class="group">${g}<span>${done}/${all} konu</span><b>%${share(done, all)}</b></h2>` : ""}
          <div class="subjects">${rows.map((x) => `<button style="${tone(x.subject)}" data-act="subject" data-id="${s.id}" data-subject="${esc(x.subject)}">
            <span class="subject">${esc(shortName(x.subject))}</span><span class="count"><b>${x.done}/${x.all}</b><span>konu</span><em>%${share(x.done, x.all)}</em></span>
            <span class="track"><i style="width:${share(x.done, x.all)}%"></i></span></button>`).join("")}</div></section>`;
      }).join("")}</div>
      ${isCoach() ? netChart(studentId) : ""}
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
      </div>
      <div class="halves scores">${groups.map((g) => {
        const rows = subjects.filter((x) => groupOf(x.subject) === g);
        const n = (x) => net(right(x.counts), wrong(x.counts), s.branch);
        const all = rows.reduce((sum, x) => add(sum, x.counts), noCounts());
        return `<section class="panel"><table>
          <thead><tr><th>${g || "Ders"}</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th></tr></thead>
          <tbody>${rows.map((x) => `<tr style="${tone(x.subject)}"><th><span class="dot"></span>${esc(shortName(x.subject))}</th><td>${right(x.counts)}</td><td>${wrong(x.counts)}</td><td>${x.counts[0]}</td><td><b>${num(n(x))}</b></td></tr>`).join("")}</tbody>
          <tfoot><tr><th>Toplam</th><td>${right(all)}</td><td>${wrong(all)}</td><td>${all[0]}</td><td><b>${num(rows.reduce((sum, x) => sum + n(x), 0))}</b></td></tr></tfoot>
        </table></section>`;
      }).join("")}      </div>` : '<p class="muted">Bu dönemde soru girişi yok.</p>'}`;
  };

  // ---------- Yanlış sorular ----------

  const TEST_SIZE = 30;
  const LEVEL_THEN = { 3: "Emindim", 2: "İki şık arasında kaldım", 1: "Emin değildim", 0: "Boş bıraktım" };
  const mistakesOf = (studentId) => db.mistakes.filter((m) => m.studentId === studentId);
  const dueOf = (studentId) => mistakesOf(studentId).filter((m) => !m.learned && m.due <= todayIso());
  const lettersOf = (studentId) => (branchOf(studentId) === "lgs" ? "ABCD" : "ABCDE").split("");
  const testsOf = (studentId) => {
    const all = mistakesOf(studentId);
    return Array.from({ length: Math.floor(all.length / TEST_SIZE) }, (_, i) => all.slice(i * TEST_SIZE, (i + 1) * TEST_SIZE).filter((m) => !m.photoGone));
  };
  const photoOf = (m) => {
    if (m.photo) return m.photo;
    const { no, text, options: opts } = m.sample;
    const lines = text.split("|").map((t, i) => `<text x="72" y="${58 + i * 38}">${esc(t)}</text>`).join("");
    const choices = opts.map((o, i) => `<text x="${40 + (i % 3) * 210}" y="${168 + Math.floor(i / 3) * 44}">${"ABCDE"[i]}) ${o}</text>`).join("");
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="680" height="250" font-family="Georgia, serif" font-size="27" fill="#222"><rect width="680" height="250" fill="#fbfaf6"/><text x="28" y="58" font-weight="bold">${no}.</text>${lines}${choices}</svg>`)}`;
  };
  const photoTag = (m, attrs) => (m.photoGone ? '<span class="gone">Fotoğraf silindi</span>' : `<img src="${esc(photoOf(m))}" ${attrs}>`);
  const dueWord = (m) => {
    if (m.learned) return "öğrenildi";
    if (m.due <= todayIso()) return "tekrar bugün";
    const n = Math.round((parseIso(m.due) - parseIso(todayIso())) / 864e5);
    return n === 1 ? "tekrar yarın" : `tekrar ${n} gün sonra`;
  };

  const mistakesPage = (studentId) => {
    const all = mistakesOf(studentId);
    const tests = testsOf(studentId);
    const due = dueOf(studentId);
    const rest = all.length % TEST_SIZE;
    const subjects = [...new Set(all.map((m) => m.subject))];
    if (!subjects.includes(ui.mistakeSubject)) ui.mistakeSubject = "";
    const shown = all.filter((m) => !ui.mistakeSubject || m.subject === ui.mistakeSubject).reverse();
    return `
      ${isCoach() ? "" : `<div class="tools"><button class="btn primary" data-act="new-mistake">Yanlış soru ekle</button>
        ${due.length ? `<button class="btn" data-act="solve-due">${due.length} soruyu tekrar çöz</button>` : ""}</div>`}
      <div class="rows panel tests">
        ${tests.map((t, i) => `<div><span class="what"><span class="name">Test ${i + 1}</span><span class="sub">${t.length ? `${t.length} soru` : "hepsi öğrenildi"}</span></span>
          ${isCoach() || !t.length ? "" : `<button class="btn" data-act="solve-test" data-test="${i}">Çöz</button>`}${t.length ? `<button class="btn" data-act="test-pdf" data-id="${studentId}" data-test="${i}">PDF indir</button>` : ""}</div>`).join("")}
        <div><span class="what"><span class="count"><b>${rest}/${TEST_SIZE}</b><span>soru birikti</span><em>Test ${tests.length + 1}</em></span><span class="track"><i style="width:${share(rest, TEST_SIZE)}%"></i></span></span></div>
      </div>
      ${all.length ? `<div class="tools list-tools"><select data-change="mistake-subject" aria-label="Ders">${options([["", `Tüm dersler (${all.length})`], ...subjects.map((s) => [s, `${s} (${all.filter((m) => m.subject === s).length})`])], ui.mistakeSubject)}</select>
        <button class="link push" data-act="list-pdf" data-id="${studentId}">Bu soruları PDF indir</button></div>
      <div class="shots">${shown.map((m) => `<button class="task" style="${tone(m.subject)}" data-act="open-mistake" data-id="${m.id}">
        <span class="cap">${esc(m.subject)}</span>${photoTag(m, 'alt="Soru fotoğrafı" loading="lazy"')}
        <span class="topic">${esc(m.topic)}</span><span class="meta"><span class="n n${m.level}">${m.level}</span>${esc(m.reason)}</span><span class="meta">${dueWord(m)}</span></button>`).join("")}</div>` : ""}
      ${isCoach() ? "" : `<label class="field photo-days"><span>Öğrendiğim sorunun fotoğrafı silinsin</span><select data-change="photo-days">${options([[7, "1 hafta sonra"], [0, "Hemen"]], student(studentId).photoDays ?? 7)}</select></label>`}`;
  };

  const mistakeForm = () => {
    const s = student(session.userId);
    const subject = db.entries.filter((e) => e.studentId === s.id).at(-1)?.subject || Object.keys(CURRICULUM[s.branch])[0];
    ui.photo = "";
    openDialog("Yanlış soru ekle", "", `
      <label class="photo"><input type="file" accept="image/*" data-change="photo"><span id="preview">${ICONS.plus}Sorunun fotoğrafı</span></label>
      <div class="pair">
        <label class="field"><span>Ders</span><select name="subject" data-change="entry-subject">${options(Object.keys(CURRICULUM[s.branch]).map((x) => [x, x]), subject)}</select></label>
        <label class="field"><span>Konu</span><select name="topic">${topicOptions(s, subject)}</select></label>
      </div>
      <fieldset class="levels-pick"><legend>Çözerken ne kadar emindin?</legend>${LEVELS.map(([n]) => `<label><input type="radio" name="level" value="${n}" required><span class="n n${n}">${n}</span>${LEVEL_THEN[n]}</label>`).join("")}</fieldset>
      <label class="field"><span>Neden yanlış yaptın?</span><select name="reason">${options(window.KP_SEED.REASONS.map((x) => [x, x]))}</select></label>
      <div class="pair">
        <label class="field"><span>Doğru cevap</span><select name="answer" required>${options([["", "Seç"], ...lettersOf(s.id).map((x) => [x, x])])}</select></label>
        <label class="field"><span>Ne zaman tekrar sorulsun?</span><select name="every">${options([[1, "1 gün sonra"], [3, "3 gün sonra"], [7, "7 gün sonra"], [14, "14 gün sonra"]], 3)}</select></label>
      </div>
      <p class="error" role="alert"></p>
      <div class="actions"><button class="btn primary">Ekle</button></div>`, "mistake");
  };

  // Taslak veriyi tarayıcıda tuttuğu için fotoğraf küçültülür.
  const shrink = async (file) => {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(img.naturalWidth * scale), height: Math.round(img.naturalHeight * scale) });
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.65);
    } finally { URL.revokeObjectURL(url); }
  };

  const openMistake = (id) => {
    const m = db.mistakes.find((x) => x.id === id);
    const tries = m.history.map((h) => `${day(parseIso(h.date), "long")}: ${h.ok ? "doğru" : "yine yanlış"}`).join(", ");
    openDialog(esc(m.topic), `${esc(m.subject)}, ${day(parseIso(m.date), "long")}`, `
      ${photoTag(m, 'class="shot" alt="Soru fotoğrafı"')}
      <p><span class="n n${m.level}">${m.level}</span> ${LEVEL_THEN[m.level]}. ${esc(m.reason)}.</p>
      <p class="muted">${tries ? `${tries}. ` : ""}${dueWord(m)[0].toLocaleUpperCase("tr-TR")}${dueWord(m).slice(1)}.</p>
      ${isCoach() ? (m.answer ? `<p>Doğru cevap: <b>${m.answer}</b></p>` : "") : `<div class="actions"><button class="link" data-act="delete-mistake" data-id="${id}">Sil</button><button class="btn primary" data-act="ask-coach" data-id="${id}">Koçuna sor</button></div>`}`, "", "", m.subject);
  };

  // İkinci çözümde doğru yapılan soru öğrenilmiş sayılır, yanlış yapılan seçilen aralıkla yeniden sorulur.
  const review = (m, ok) => {
    m.history.push({ date: todayIso(), ok });
    m.learned = ok;
    m.learnedOn = ok ? todayIso() : "";
    m.due = iso(addDays(parseIso(todayIso()), m.every));
  };
  const startSolve = (title, list) => { ui.solve = { title, list: list.map((m) => m.id), answers: [], open: "" }; if (route().name === "solve") render(); else location.hash = "#/solve"; };

  const solvePage = () => {
    const { list, answers, open } = ui.solve;
    const at = open ? answers.length - 1 : answers.length;
    const m = db.mistakes.find((x) => x.id === list[at]);
    if (!m) {
      const ok = answers.filter(Boolean).length;
      return `<section class="panel solve"><p class="hero"><b>${ok}</b> doğru<span>${answers.length - ok} yanlış</span></p>
        <p>${answers.length - ok ? "Yanlış yaptıkların seçtiğin aralıkla yeniden sorulacak." : "Hepsi doğru, bu sorular artık sorulmayacak."}</p>
        <a class="btn primary" href="#/mistakes">Yanlışlarıma dön</a></section>`;
    }
    const last = m.history.at(-1);
    return `<section class="panel solve" style="${tone(m.subject)}">
      <p><b>${at + 1}.</b> <span class="subject">${esc(m.subject)}</span> ${esc(m.topic)}</p>
      <img class="shot" src="${esc(photoOf(m))}" alt="Soru ${at + 1}">
      ${open ? `<p class="verdict ${last.ok ? "" : "wrong"}">${last.ok ? "Doğru." : "Yanlış."}${m.answer ? ` Cevap ${m.answer}.` : ""} <span class="muted">${m.learned ? "Bu soruyu öğrendin, artık sorulmayacak." : `${dueWord(m)[0].toLocaleUpperCase("tr-TR")}${dueWord(m).slice(1)}.`}</span></p>
        <button class="btn primary" data-act="next-question">${at + 1 < list.length ? "Sonraki soru" : "Bitir"}</button>`
      : m.answer ? `<div class="letters">${lettersOf(m.studentId).map((x) => `<button class="btn" data-act="answer" data-letter="${x}">${x}</button>`).join("")}</div><button class="link" data-act="answer" data-letter="">Yapamadım</button>`
      : `<p class="muted">Bu sorunun cevabı girilmemiş. Çözüp kendin işaretle.</p><div class="pair"><button class="btn" data-act="answer" data-ok="1">Doğru yaptım</button><button class="btn" data-act="answer" data-letter="">Yapamadım</button></div>`}
    </section>`;
  };

  const downloadTest = (studentId, title, list) => guarded(async () => {
    if (!list.length) { toast("Fotoğrafı duran soru yok"); return; }
    toast("PDF hazırlanıyor");
    const s = student(studentId);
    saveFile(await REPORT.testPdf({ student: s, title, questions: list.map((m) => ({ src: photoOf(m), subject: m.subject, topic: m.topic, answer: m.answer })) }), `${s.name} ${title}.pdf`);
  });

  // ---------- Özetler ----------

  const findReport = (studentId, kind, start) => db.reports.find((r) => r.studentId === studentId && r.kind === kind && r.start === start);
  const isOver = (kind, start) => REPORT.endOf(kind, start) < todayIso();

  const reportRows = (kind) => {
    const now = REPORT.startOf(kind, new Date());
    return [0, -1, -2, -3, -4].map((by) => REPORT.shift(kind, now, by)).flatMap((start) =>
      myStudents().filter((s) => db.entries.some((e) => e.studentId === s.id && e.date >= start && e.date <= REPORT.endOf(kind, start))).map((s) => ({ s, start, sent: findReport(s.id, kind, start)?.sent, over: isOver(kind, start) })));
  };
  const reportsPage = () => {
    const kind = ui.reportKind;
    const rows = reportRows(kind);
    const row = ({ s, start, sent, over }, dated) => `
      <a href="#/report/${s.id}/${kind}/${start}">
        <span class="what"><span class="name">${esc(s.name)}</span>${dated ? `<span class="sub">${REPORT.label(kind, start)}</span>` : ""}</span>
        <span class="value">${sent ? '<span class="muted">Gönderildi</span>' : over ? '<span class="cta">Notu yaz</span>' : '<span class="muted">Sürüyor</span>'}</span>
      </a>`;
    const ready = rows.filter((x) => x.over && !x.sent);
    const starts = [...new Set(rows.filter((x) => !ready.includes(x)).map((x) => x.start))];
    return `
      <div class="tools"><select data-change="report-kind" aria-label="Özet türü">${options([["week", "Haftalık"], ["month", "Aylık"]], kind)}</select></div>
      ${ready.length ? `<div class="rows panel">${ready.map((x) => row(x, true)).join("")}</div>` : ""}
      <div class="panel lessons periods">${starts.map((start) => {
        const all = rows.filter((x) => x.start === start);
        const sent = all.filter((x) => x.sent).length;
        return `<details><summary><span class="name">${REPORT.label(kind, start)}</span><span class="state">${all[0].over ? `${sent}/${all.length} gönderildi` : "sürüyor"}</span></summary><div class="rows">${all.filter((x) => !ready.includes(x)).map((x) => row(x)).join("")}</div></details>`;
      }).join("")}</div>`;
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
    const blob = await REPORT.pdf({ report: saved.data, kind, student: s, about: about(s), coach: coachOf(s), note: saved.note });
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

  // Yalnız aynı dersleri içeren denemeler karşılaştırılır.
  const lessons = (e) => e.results.map((r) => r.subject).sort().join();
  const examDiff = (e) => {
    const before = db.exams.filter((x) => x.studentId === e.studentId && x.kind === e.kind && x.results && x.date < e.date && lessons(x) === lessons(e)).sort((a, b) => b.date.localeCompare(a.date))[0];
    const diff = before ? examNet(e) - examNet(before) : 0;
    return diff ? `öncekine göre ${diff > 0 ? "+" : "−"}${num(Math.abs(diff))}` : "";
  };
  const daysLeft = (e) => {
    const days = Math.round((parseIso(e.date) - parseIso(todayIso())) / 864e5);
    return days === 1 ? "yarın" : `${days} gün sonra`;
  };

  // Tek denemeye değil gidişe bakılsın diye; yalnız aynı dersleri içeren denemeler aynı çizgide.
  const netChart = (studentId) => {
    const done = db.exams.filter((e) => e.studentId === studentId && e.results).sort((a, b) => a.date.localeCompare(b.date));
    const charts = [...new Set(done.map((e) => e.kind))].sort().reverse().map((kind) => {
      const mine = done.filter((e) => e.kind === kind);
      const list = mine.filter((e) => lessons(e) === lessons(mine.at(-1))).slice(-8);
      if (list.length < 2) return "";
      const nets = list.map(examNet);
      const [min, max] = [Math.min(...nets), Math.max(...nets)];
      const step = [5, 10, 20, 40].find((n) => (max - min) / n <= 3) || 40;
      const low = Math.floor(min / step) * step;
      const high = Math.max(low + step, Math.ceil(max / step) * step);
      const ticks = Array.from({ length: (high - low) / step + 1 }, (_, i) => low + i * step);
      const time = (e) => parseIso(e.date).getTime();
      const span = time(list.at(-1)) - time(list[0]) || 1;
      const points = list.map((e, i) => ({ e, net: nets[i], x: ((time(e) - time(list[0])) / span) * 100, y: 100 - ((nets[i] - low) / (high - low)) * 100 }));
      const size = list[0].results.reduce((n, r) => n + r.d + r.y + r.b, 0);
      return `<section class="panel chart"><h2>${kind} neti<span>${size} soruda</span></h2>
        <div class="plot">${ticks.map((t) => `<span class="tick" style="top:${100 - ((t - low) / (high - low)) * 100}%">${t}</span>`).join("")}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${points.map((p) => `${p.x},${p.y}`).join(" ")}"/></svg>
          ${points.map((p, i) => `<button class="point ${i === 0 || i === points.length - 1 ? "shown" : ""}" style="left:${p.x}%;top:${p.y}%" data-act="open-exam" data-id="${p.e.id}" aria-label="${esc(p.e.name)}, ${day(parseIso(p.e.date), "long")}, ${num(p.net)} net"><b>${num(p.net)}</b><span>${esc(p.e.name)}</span></button>`).join("")}</div>
        <p class="ends"><span>${day(parseIso(list[0].date))}</span><span>${day(parseIso(list.at(-1).date))}</span></p></section>`;
    }).join("");
    return charts && `<div class="halves charts">${charts}</div>`;
  };

  const examsPage = () => {
    const one = isCoach() ? ui.examStudent : session.userId;
    const list = db.exams
      .filter((e) => (one ? e.studentId === one : student(e.studentId)?.coachId === session.userId))
      .sort((a, b) => b.date.localeCompare(a.date));
    const when = (e) => `${day(parseIso(e.date), "long")}${e.date > todayIso() ? `, ${daysLeft(e)}` : ""}`;
    const score = (e) => (e.results ? `<b>${num(examNet(e))}</b> net` : e.date > todayIso() ? "" : '<span class="muted">girilmedi</span>');
    // Tek öğrencide her sınav bir kart; koçun genel sayfasında aynı sınav bütün öğrencileriyle tek kart.
    const single = ([e]) => `<button class="panel exam-card" data-act="open-exam" data-id="${e.id}"><span class="name">${esc(e.name)}</span><span class="sub">${when(e)}</span>
      ${e.results ? `<span class="net"><b>${num(examNet(e))}</b> net</span>${examDiff(e) ? `<span class="sub">${examDiff(e)}</span>` : ""}` : e.date <= todayIso() && !isCoach() ? '<span class="cta">Sonucu gir</span>' : ""}</button>`;
    const together = (all) => {
      const rows = all.map((e) => `<button data-act="open-exam" data-id="${e.id}"><span class="what">${esc(student(e.studentId).name)}</span><span class="value">${score(e)}</span></button>`);
      return `<section class="panel exam-card"><span class="name">${esc(all[0].name)}</span><span class="sub">${when(all[0])}</span>
        <div class="rows">${rows.slice(0, 5).join("")}</div>${rows.length > 5 ? `<details><summary>${rows.length - 5} öğrenci daha</summary><div class="rows">${rows.slice(5).join("")}</div></details>` : ""}</section>`;
    };
    const same = (e) => [e.name, e.kind, e.date].join("|");
    const exams = one ? list.map((e) => [e]) : [...new Set(list.map(same))].map((key) => list.filter((e) => same(e) === key).sort((a, b) => Boolean(a.results) - Boolean(b.results)));
    const coming = exams.filter(([e]) => e.date > todayIso()).reverse();
    const waiting = exams.filter((all) => all[0].date <= todayIso() && all.some((e) => !e.results));
    const done = exams.filter((all) => all.every((e) => e.results));
    const group = (title, items) => (items.length ? `<h2 class="group">${title}</h2><div class="exam-cards ${one ? "small" : ""}">${items.map(one ? single : together).join("")}</div>` : "");
    return `
      ${isCoach() ? `<div class="tools"><select data-change="exam-student" aria-label="Öğrenci">${options([["", "Tüm öğrenciler"], ...myStudents().map((s) => [s.id, s.name])], ui.examStudent)}</select><button class="btn primary" data-act="assign-exam">Sınav ata</button></div>` : '<div class="tools"><button class="btn primary" data-act="own-exam">Deneme ekle</button></div>'}
      ${group("Sonuç bekleyenler", waiting)}
      ${group("Yaklaşanlar", coming)}
      ${one ? netChart(one) : ""}
      ${group("Sonuçlananlar", ui.allExams ? done : done.slice(0, 6))}
      ${done.length > 6 && !ui.allExams ? `<button class="btn" data-act="all-exams">Eskileri de göster (${done.length - 6})</button>` : ""}
      ${exams.length ? "" : '<p class="muted">Sınav yok.</p>'}`;
  };

  const openExam = (id) => {
    const e = db.exams.find((x) => x.id === id) || ui.newExam;
    const when = `${day(parseIso(e.date), "long")}${isCoach() ? `, ${esc(student(e.studentId).name)}` : ""}`;
    if (e.results) {
      const line = (r) => `<span class="dot" style="${tone(r.subject)}"></span><span class="name">${esc(r.subject)}</span><span class="state">${r.d} D  ${r.y} Y  ${r.b} B</span><b>${num(net(r.d, r.y, branchOf(e.studentId)))}</b>`;
      openDialog(esc(e.name), when, `<p class="hero"><b>${num(examNet(e))}</b> net<span>${examDiff(e)}</span></p>
        <div class="lessons">${e.results.map((r) => (r.counts ? `<details name="lesson"><summary>${line(r)}</summary>${levelChart(r.counts)}</details>` : `<p class="row">${line(r)}</p>`)).join("")}</div>
        ${e.counts ? `<div><h2>Bütün dersler</h2>${levelChart(e.counts)}</div>` : ""}`);
      return;
    }
    if (isCoach() || e.date > todayIso()) {
      openDialog(esc(e.name), when, `<p>${e.date > todayIso() ? "Sonuç, sınav günü girilebilir." : "Öğrenci sonucu henüz girmedi."}</p>`);
      return;
    }
    openDialog(esc(e.name), when, `
      <div class="lessons">${Object.entries(examSubjects(e.kind, branchOf(e.studentId))).map(([s, size], i) => `
        <details name="lesson" data-subject="${esc(s)}" data-size="${size}">
          <summary><span class="dot" style="${tone(s)}"></span><span class="name">${esc(s)}</span><span class="state"></span></summary>
          ${counters(`l${i}c`, noCounts(), `${esc(s)}, `)}
        </details>`).join("")}</div>
      <p id="sum" aria-live="polite"></p>
      ${LEVEL_HELP}
      <p class="error" role="alert"></p>
      <div class="actions"><button class="btn primary">Kaydet</button></div>`, "exam", id);
    sheet.querySelector("details").open = true;
    updateSum();
  };

  const ownExamForm = () => openDialog("Deneme ekle", "", `
    <label class="field"><span>Denemenin adı</span><input name="name" required maxlength="80" autocomplete="off"></label>
    <div class="pair">
      <label class="field"><span>Tür</span><select name="kind">${options((EXAM_KINDS[branchOf(session.userId)] || ["TYT", "AYT"]).map((k) => [k, k]))}</select></label>
      <label class="field"><span>Tarih</span><input type="date" name="date" required max="${todayIso()}" value="${todayIso()}"></label>
    </div>
    <div class="actions"><button class="btn primary">Sonuçları gir</button></div>`, "own-exam");

  const examForm = (chosen = "") => openDialog("Sınav ata", "", `
    <label class="field"><span>Sınavın adı</span><input name="name" required maxlength="80"></label>
    <div class="pair">
      <label class="field"><span>Tür</span><select name="kind">${options(["TYT", "AYT", "YDT", "LGS"].map((k) => [k, k]))}</select></label>
      <label class="field"><span>Tarih</span><input type="date" name="date" required value="${iso(addDays(new Date(), 7))}"></label>
    </div>
    <fieldset><legend>Öğrenciler</legend>${myStudents().map((s) => `<div class="choices"><label><input type="checkbox" name="students" value="${s.id}" ${s.id === chosen ? "checked" : ""}>${esc(s.name)}</label></div>`).join("")}</fieldset>
    <p class="error" role="alert"></p>
    <div class="actions"><button class="btn primary">Ata</button></div>`, "assign-exam");

  // ---------- Sohbet ----------

  const postCard = (studentId, card) => post(studentId, "", { card });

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
    if (card.type === "mistake") {
      const m = db.mistakes.find((x) => x.id === card.id);
      if (!m) return wrap("Yanlış soru", "disabled", '<span class="meta">Bu soru silindi</span>');
      return wrap(esc(m.subject), `data-act="open-mistake" data-id="${m.id}"`, `${photoTag(m, 'alt="Soru fotoğrafı"')}<span class="topic">${esc(m.topic)}</span><span class="meta">${esc(m.reason)}</span>`, tone(m.subject));
    }
    const e = db.exams.find((x) => x.id === card.id);
    if (!e) return wrap("Sınav", "disabled", '<span class="meta">Bu sınav silindi</span>');
    const attrs = `data-act="open-exam" data-id="${e.id}"`;
    const title = `<span class="topic">${esc(e.name)}</span><span class="meta">${dayTitle(e.date)}</span>`;
    if (card.type === "result") {
      return wrap("Deneme sonucu", attrs, `${title}<span class="net"><b>${num(examNet(e))}</b> net<span>${examDiff(e)}</span></span>
        <span class="nets">${e.results.map((x) => `<span>${esc(x.subject)}<b>${num(net(x.d, x.y, s.branch))}</b></span>`).join("")}</span>`);
    }
    const state = e.results ? `Sonuç girildi, ${num(examNet(e))} net` : e.date > todayIso() ? daysLeft(e) : isCoach() ? "Sonuç bekleniyor" : "";
    return wrap("Sınav", attrs, `${title}${state ? `<span class="meta">${state}</span>` : '<span class="cta">Sonucu gir</span>'}`);
  };
  const CARD_NAME = { exam: "Sınav", result: "Deneme sonucu", day: "Günlük giriş", subject: "Ders ilerlemesi", mistake: "Yanlış soru" };

  const picker = (rows) => `<div class="rows">${rows.map(([attrs, name, sub, value]) => `<button type="button" ${attrs}><span class="what"><span class="name">${name}</span>${sub ? `<span class="sub">${sub}</span>` : ""}</span><span class="value">${value || ""}</span></button>`).join("")}</div>`;
  const attachMenu = () => {
    const mine = isCoach() ? ui.talkWith : session.userId;
    const pending = isCoach() ? [] : db.exams.filter((e) => e.studentId === mine && !e.results && e.date <= todayIso());
    openDialog("Sohbete ekle", "", picker([
      ...(isCoach() ? [['data-act="assign-exam"', "Sınav ata", "Öğrenciye sınav kartı gider"]] : [
        ...pending.map((e) => [`data-act="open-exam" data-id="${e.id}"`, `${esc(e.name)} sonucunu gir`, dayTitle(e.date)]),
        ['data-act="own-exam"', "Yeni deneme sonucu", "Kendi çözdüğün bir deneme"],
      ]),
      ['data-act="attach-list" data-type="mistake"', "Yanlış soru", "Defterdeki bir soruyu göster"],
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
      mistake: () => mistakesOf(id).filter((m) => !m.photoGone).reverse().slice(0, 20).map((m) => [send(m.id), esc(m.topic), esc(m.subject), `<img class="thumb" src="${esc(photoOf(m))}" alt="">`]),
      subject: () => REPORT.curriculum(db, student(id)).rows.map((x) => [send(x.subject), esc(x.subject), "", `${x.done}/${x.all} konu`]),
    }[type]();
    openDialog(CARD_NAME[type], "", rows.length ? picker(rows) : '<p class="muted">Henüz kayıt yok.</p>');
  };

  const clockOf = (at) => at.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const isToday = (at) => at.toDateString() === new Date().toDateString();
  const chatPage = () => {
    const withId = isCoach() ? ui.talkWith : session.userId;
    if (withId) markRead(withId);
    const people = isCoach() ? `<div class="people">${myStudents().map((s) => ({ s, last: talkOf(s.id).at(-1), fresh: unread(s.id) })).sort((a, b) => (b.last?.at || 0) - (a.last?.at || 0)).map(({ s, last, fresh }) => {
      const at = last && new Date(last.at);
      return `<button class="${fresh ? "new" : ""}" data-act="talk" data-id="${s.id}" aria-pressed="${s.id === withId}">${avatar(s)}
        <span class="name">${esc(s.name)}</span><time>${at ? (isToday(at) ? clockOf(at) : day(at)) : ""}</time>
        <span class="sub">${last?.card ? CARD_NAME[last.card.type] : esc(last?.text || "")}</span>${fresh ? `<span class="badge" aria-label="${fresh} yeni mesaj">${fresh}</span>` : ""}</button>`;
    }).join("") || '<p class="muted">Sana bağlı öğrenci yok.</p>'}</div>` : "";
    if (!withId) return `${people}<div class="talk none"></div>`;

    const me = session.userId;
    const seen = readUntil(isCoach() ? withId : student(withId).coachId, withId);
    let lastDay = "";
    const lines = talkOf(withId).map((m) => {
      const at = new Date(m.at);
      const label = isToday(at) ? "Bugün" : `${day(at, "long")} ${at.toLocaleDateString("tr-TR", { weekday: "long" })}`;
      const when = label === lastDay ? "" : `<p class="when"><span>${label}</span></p>`;
      lastDay = label;
      const mine = m.from === me;
      const tick = !mine ? "" : m.at <= seen ? `<span class="tick-mark read" role="img" aria-label="okundu">${ICONS.checks}</span>` : `<span class="tick-mark" role="img" aria-label="gönderildi">${ICONS.check}</span>`;
      return `${when}<div class="said ${mine ? "mine" : ""} ${m.card ? "sent-card" : ""}">${m.card ? chatCard(withId, m.card) : esc(m.text)}<time>${clockOf(at)}${m.auto && isCoach() ? ", otomatik" : ""}${tick}</time></div>`;
    }).join("");
    return `${people}
      <section class="talk" aria-label="Mesajlar">
        <div class="log">${lines}</div>
        <form data-form="message" data-id="${withId}"><div class="write"><button type="button" class="attach" data-act="attach" aria-label="Sohbete ekle">${ICONS.plus}</button><input name="text" aria-label="Mesaj" placeholder="Mesaj yaz" autocomplete="off" maxlength="2000"></div><button class="round" aria-label="Gönder">${ICONS.send}</button></form>
      </section>`;
  };

  // ---------- Konular ----------

  const topicForm = (subject, topic) => {
    const list = topicsOf(subject);
    const others = list.filter((t) => t !== topic);
    const before = topic ? list[list.indexOf(topic) - 1] : list.at(-1);
    openDialog(topic ? "Konuyu düzenle" : "Konu ekle", esc(subject), `
      <label class="field"><span>Konunun adı</span><input name="name" value="${esc(topic)}" required maxlength="120" autocomplete="off"></label>
      <label class="field"><span>Listedeki yeri</span><select name="after">${options([["", "En başta"], ...others.map((t) => [t, `${t} konusundan sonra`])], before ?? "")}</select></label>
      <p class="error" role="alert"></p>
      <div class="actions">${topic ? `<button type="button" class="link" data-act="delete-topic" data-subject="${esc(subject)}" data-topic="${esc(topic)}">Sil</button>` : ""}<button class="btn primary">Kaydet</button></div>`, "topic", "", subject);
    Object.assign($("form", sheet).dataset, { subject, topic });
  };
  const topicGroup = (subject) => (subject.startsWith("TYT ") ? "TYT" : /^(AYT|YDT) /.test(subject) ? "AYT" : "LGS");
  const topicsPage = () => `
    <div class="tools"><select data-change="topic-group" aria-label="Sınav">${options([["TYT", "TYT"], ["AYT", "AYT ve YDT"], ["LGS", "LGS"]], ui.topicGroup)}</select></div>
    <div class="panel lessons periods">${Object.keys(BASE_TOPICS).filter((x) => topicGroup(x) === ui.topicGroup).map((x) => `
      <details ${x === ui.openSubject ? "open" : ""}><summary><span class="name">${esc(x.replace(/^(TYT|AYT) /, ""))}</span><span class="state">${topicsOf(x).length} konu</span></summary>
        <div class="rows">${topicsOf(x).map((t) => `<button data-act="edit-topic" data-subject="${esc(x)}" data-topic="${esc(t)}"><span class="what">${esc(t)}</span></button>`).join("")}</div>
        <button class="btn add-topic" data-act="edit-topic" data-subject="${esc(x)}">Konu ekle</button></details>`).join("")}</div>`;

  // ---------- Çizim ----------

  const render = () => {
    if (session && isCoach()) {
      const { name, args } = route();
      ui.talkWith = name === "chat" && myStudents().some((s) => s.id === args[0]) ? args[0] : null;
    }
    $("#app").innerHTML = session ? shell() : loginPage();
    const log = $(".log");
    if (log) log.scrollTop = log.scrollHeight;
  };
  const commit = () => { save(); render(); };
  const adopt = (fresh) => {
    db = fresh;
    db.reports.forEach(freeze);
    applyTopics();
  };
  // Mesaj yazılırken sayfa baştan çizilirse klavye kapanır; yalnız mesajlar yenilenir.
  const redrawTalk = () => {
    const next = Object.assign(document.createElement("div"), { innerHTML: chatPage() });
    [".log", ".people"].forEach((part) => { if ($(part)) $(part).innerHTML = $(part, next).innerHTML; });
    $(".log").scrollTop = $(".log").scrollHeight;
  };

  let undo = null;
  let toastTimer = 0;
  const toast = (text, onUndo) => {
    const box = $("#toast");
    undo = onUndo || null;
    box.innerHTML = `<span>${esc(text)}</span>${undo ? '<button data-act="undo">Geri al</button>' : ""}`;
    box.classList.add("show");
    raiseToast();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), undo || text.length > 60 ? 6000 : 3000);
  };

  // ---------- Eylemler ----------

  const actions = {
    reopen: () => location.reload(),
    close: () => sheet.close(),
    "ask-logout": () => askFirst("Çıkış yapmak istediğine emin misin?", SERVER?.pending() ? "Son yazdıkların daha kaydedilmedi, çıkarsan kaybolur." : "", "Çıkış yap", 'data-act="logout"', 'data-act="close"'),
    logout: () => {
      if (sheet.open) sheet.close();
      session = null;
      if (SERVER) { SERVER.signOut(); adopt(nobody()); } else [sessionStorage, localStorage].forEach((store) => store.removeItem(SESSION_KEY));
      history.replaceState(null, "", location.pathname);
      render();
    },
    reset: () => askFirst("Örnek veriler geri gelsin mi?", "Yaptığın değişiklikler silinir.", "Sıfırla", 'data-act="reset-now"', 'data-act="close"'),
    "reset-now": () => {
      sheet.close();
      db = {};
      applyTopics();
      db = window.KP_SEED.build(new Date());
      db.reports.forEach(freeze);
      commit();
      toast("Örnek veriler geri geldi");
    },
    "new-account": (el) => accountForm(el.dataset.role, null, el.dataset.coach),
    "give-student": (el) => {
      if (typed) { showError("Önce yaptığın değişikliği kaydet."); return; }
      const { coach } = el.dataset;
      movePicker("Öğrenci ekle", esc(person(coach).name), [
        [`data-act="new-account" data-role="student" data-coach="${coach}"`, "Yeni öğrenci hesabı aç"],
        ...db.students.filter((s) => s.coachId !== coach).map((s) => [`data-act="move-student" data-id="${s.id}" data-coach="${coach}" data-back="${coach}"`, esc(s.name), `Şu anki öğretmeni: ${esc(coachOf(s).name)}`]),
      ], coach);
    },
    "take-student": (el) => {
      if (typed) { showError("Önce yaptığın değişikliği kaydet."); return; }
      const s = student(el.dataset.id);
      movePicker(`${esc(s.name)} hangi öğretmene geçsin?`, "Kayıtları yeni öğretmenine geçer, eski yazışma geçmez.", db.coaches.filter((c) => c.id !== s.coachId).map((c) => [`data-act="move-student" data-id="${s.id}" data-coach="${c.id}" data-back="${s.coachId}"`, esc(c.name), esc(c.title)]), s.coachId);
    },
    "move-student": (el) => {
      const { id, coach, back } = el.dataset;
      const s = student(id);
      const before = s.coachId;
      s.coachId = coach;
      if (SERVER) {
        render();
        sendBehind({ id, role: "student", name: s.name, username: s.username, grade: s.grade, branch: s.branch, coach }, `${s.name} taşınamadı`, () => {
          s.coachId = before;
          if (sheet.open && $(".own-students", sheet) && !typed) accountForm("coach", person(back));
        });
      } else commit();
      if (ui.talkWith === id) ui.talkWith = null;
      if (ui.examStudent === id) ui.examStudent = "";
      accountForm("coach", person(back));
      toast(`${s.name} artık ${person(coach).name} öğrencisi`);
    },
    "suggest-password": () => { $("[name=password]", sheet).value = suggestPassword(); typed = true; },
    "sample-login": (el) => signIn(el.dataset.id),
    account: ({ dataset: { id } }) => accountForm(student(id) ? "student" : "coach", person(id)),
    "copy-login": async (el) => { await navigator.clipboard.writeText(el.dataset.text); sheet.close(); toast("Kopyalandı"); },
    "left-account": ({ dataset: { id } }) => {
      const s = leftOne(id);
      openDialog(esc(s.name), `Koçluğu bıraktı, giriş yapamıyor. Bilgileri ${goneDay(s.leftOn)} günü silinecek.`, `
        <div class="actions"><button type="button" class="link" data-act="delete-account" data-id="${id}">Hesabı sil</button><button type="button" class="btn primary" data-act="return-student" data-id="${id}">Geri al</button></div>`);
    },
    "ask-leave": ({ dataset: { id } }) => askFirst(`${esc(student(id).name)} koçluğu bıraktı mı?`,
      `Artık giriş yapamaz ve öğretmeninin listesinden kalkar. Bilgileri ${goneDay(todayIso())} gününe kadar saklanır, sonra silinir. O güne kadar geri alabilirsin.`,
      "Evet, ayrıldı", `data-act="leave" data-id="${id}"`, `data-act="account" data-id="${id}"`, "primary"),
    leave: ({ dataset: { id } }) => {
      const s = student(id);
      const go = () => { db.students = db.students.filter((x) => x !== s); leftStudents().push(Object.assign(s, { leftOn: todayIso() })); };
      const back = () => { db.left = leftStudents().filter((x) => x !== s); delete s.leftOn; db.students.push(s); };
      go();
      closeAccount(id);
      if (SERVER) { render(); sendBehind({ action: "leave", id }, `${s.name} ayrılanlara alınamadı`, back); } else commit();
      toast(`${s.name} ayrılanlara alındı`);
    },
    "return-student": ({ dataset: { id } }) => {
      const s = leftOne(id);
      const { leftOn, coachId } = s;
      db.left = leftStudents().filter((x) => x !== s);
      delete s.leftOn;
      if (!db.coaches.some((c) => c.id === coachId)) s.coachId = session.userId;
      db.students.push(s);
      closeAccount(id);
      if (SERVER) {
        render();
        sendBehind({ action: "return", id }, `${s.name} geri alınamadı`, () => {
          db.students = db.students.filter((x) => x !== s);
          leftStudents().push(Object.assign(s, { leftOn, coachId }));
        });
      } else commit();
      toast(`${s.name} geri alındı`);
    },
    "delete-account": (el) => {
      const { id } = el.dataset;
      const left = leftOne(id);
      const { name } = left || person(id);
      const count = db.students.filter((s) => s.coachId === id).length;
      if (count) { showError(`${count} öğrencisi var. Önce onları başka öğretmene ver.`); return; }
      const what = left ? "Bütün kayıtları şimdi silinir ve geri alınamaz."
        : student(id) ? "Bütün kayıtları şimdi silinir ve geri alınamaz. Koçluğu bıraktıysa bunun yerine Ayrıldı'yı seç, bilgileri 6 ay saklanır." : "Bu işlem geri alınamaz.";
      askFirst(`${esc(name)} kalıcı olarak silinsin mi?`, what, "Hesabı sil", `data-act="delete-account-now" data-id="${id}"`, `data-act="${left ? "left-account" : "account"}" data-id="${id}"`);
    },
    "delete-account-now": (el) => {
      const { id } = el.dataset;
      const { name } = leftOne(id) || person(id);
      if (SERVER) {
        // Yalnız kişi listeden kalkar. Kayıtları burada silinseydi, hesap silinemediğinde de sunucudan silinirlerdi.
        const list = [db.students, db.coaches, leftStudents()].find((all) => all.some((p) => p.id === id));
        const at = list.findIndex((p) => p.id === id);
        const [gone] = list.splice(at, 1);
        closeAccount(id);
        render();
        toast(`${name} silindi`);
        sendBehind({ action: "delete", id }, `${name} silinemedi`, () => list.splice(at, 0, gone));
        return;
      }
      db.students = db.students.filter((s) => s.id !== id);
      db.coaches = db.coaches.filter((c) => c.id !== id);
      db.left = leftStudents().filter((s) => s.id !== id);
      db.messages = db.messages.filter((m) => m.coachId !== id);
      ["entries", "exams", "reports", "mistakes", "messages"].forEach((key) => { db[key] = db[key].filter((x) => x.studentId !== id); });
      Object.keys(db.days).filter((k) => k.startsWith(`${id}|`)).forEach((k) => { delete db.days[k]; });
      delete db.finished[id];
      closeAccount(id);
      commit();
      toast(`${name} silindi`);
    },
    "edit-topic": (el) => { ui.openSubject = el.dataset.subject; topicForm(el.dataset.subject, el.dataset.topic || ""); },
    "delete-topic": (el) => {
      const { subject, topic } = el.dataset;
      const before = topicsOf(subject);
      if (before.length === 1) { showError("Derste en az bir konu kalmalı."); return; }
      setTopics(subject, before.filter((t) => t !== topic));
      sheet.close();
      commit();
      toast("Konu silindi", () => { setTopics(subject, before); commit(); });
    },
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
    "new-mistake": mistakeForm,
    "open-mistake": (el) => openMistake(el.dataset.id),
    "delete-mistake": (el) => {
      const at = db.mistakes.findIndex((m) => m.id === el.dataset.id);
      const [gone] = db.mistakes.splice(at, 1);
      sheet.close();
      commit();
      toast("Soru silindi", () => { db.mistakes.splice(at, 0, gone); commit(); });
    },
    "ask-coach": (el) => { sheet.close(); postCard(session.userId, { type: "mistake", id: el.dataset.id }); save(); if (route().name === "chat") render(); else location.hash = "#/chat"; },
    "solve-due": () => startSolve("Tekrar", dueOf(session.userId)),
    "solve-test": (el) => startSolve(`Test ${Number(el.dataset.test) + 1}`, testsOf(session.userId)[el.dataset.test]),
    answer: (el) => {
      const m = db.mistakes.find((x) => x.id === ui.solve.list[ui.solve.answers.length]);
      const ok = el.dataset.ok === "1" || (Boolean(m.answer) && el.dataset.letter === m.answer);
      review(m, ok);
      ui.solve.answers.push(ok);
      ui.solve.open = m.id;
      commit();
    },
    "next-question": () => { ui.solve.open = ""; sweep(); save(); render(); window.scrollTo(0, 0); },
    "test-pdf": (el) => downloadTest(el.dataset.id, `Test ${Number(el.dataset.test) + 1}`, testsOf(el.dataset.id)[el.dataset.test]),
    "list-pdf": (el) => downloadTest(el.dataset.id, ui.mistakeSubject || "Yanlış sorular", mistakesOf(el.dataset.id).filter((m) => !m.photoGone && (!ui.mistakeSubject || m.subject === ui.mistakeSubject))),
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
    talk: (el) => { location.hash = `#/chat/${el.dataset.id}`; },
    go: (el) => { location.hash = `#/${el.dataset.to}`; },
    "open-student": (el) => { location.hash = `#/student/${el.dataset.id}/days`; },
    "all-exams": () => { ui.allExams = true; render(); },
    "talk-to": (el) => { location.hash = `#/chat/${el.dataset.id}`; },
    remind: (el) => remindForm(el.dataset.id),
    auto: autoForm,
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

  const sendAccount = async (account, button) => {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Kaydediliyor";
    try { return await SERVER.account(account); } catch (error) { showError(error.message); return null; } finally { button.disabled = false; button.textContent = label; }
  };
  // Hesabı kapanan kişi başka ekranlarda seçili kalmasın.
  const closeAccount = (id) => {
    if (ui.talkWith === id) ui.talkWith = null;
    if (ui.examStudent === id) ui.examStudent = "";
    sheet.close();
    if (route().name !== "accounts") history.replaceState(null, "", "#/students");
  };
  // Ekran beklemeden değişir; sunucu kabul etmezse eski haline döner.
  const sendBehind = (account, failure, revert) => SERVER.account(account).catch((error) => {
    revert();
    if (canRedraw()) render();
    toast(`${failure}. ${error.message}`);
  });

  const changes = {
    "photo-days": (el) => { person(session.userId).photoDays = Number(el.value); sweep(); commit(); toast("Kaydedildi"); },
    "topic-group": (el) => { ui.topicGroup = el.value; render(); },
    "exam-type": (el) => { $("#branch").hidden = el.value === "lgs"; },
    "entry-subject": (el) => { const f = el.form.elements; f.topic.innerHTML = topicOptions(student(session.userId), el.value); if (f.finished) f.finished.checked = false; },
    "entry-topic": (el) => { const f = el.form.elements; f.finished.checked = isFinished(session.userId, f.subject.value, el.value); },
    finish: (el) => {
      setFinished(el.dataset.id, el.dataset.subject, el.dataset.topic, el.checked);
      const { subject } = el.dataset;
      const all = CURRICULUM[branchOf(el.dataset.id)][subject];
      sheet.querySelector(".dialog-top .sub").textContent = `${all.filter((t) => isFinished(el.dataset.id, subject, t)).length}/${all.length} konu bitti`;
      commit();
    },
    "mistake-subject": (el) => { ui.mistakeSubject = el.value; render(); },
    photo: async (el) => {
      const [file] = el.files;
      if (!file) return;
      try {
        ui.photo = await shrink(file);
        $("#preview").innerHTML = `<img src="${ui.photo}" alt="Seçilen fotoğraf">`;
        showError("");
      } catch { showError("Bu dosya açılamadı. Başka bir fotoğraf seç."); }
    },
    find: filterStudents,
    "report-kind": (el) => { ui.reportKind = el.value; render(); },
    "report-note": (el) => { const d = el.form.dataset; draftOf(d.id, d.kind, d.start).note = el.value.trim(); save(); },
    range: (el) => { ui.range = el.value; render(); },
    "exam-student": (el) => { ui.examStudent = el.value; render(); },
  };

  const forms = {
    login: async (form) => {
      const f = form.elements;
      if (SERVER) {
        const button = $(".primary", form);
        button.disabled = true;
        try {
          const opened = await SERVER.signIn(toUsername(f.username.value), f.password.value);
          if (!opened) { showError("Bu hesap kapatılmış.", f.username); return; }
          adopt(opened.db);
          signIn(opened.userId);
        } catch (error) {
          showError(error.offline ? "Bağlantı kurulamadı. İnternetini kontrol et." : "Kullanıcı adı ya da şifre yanlış.", f.password);
        } finally { button.disabled = false; }
        return;
      }
      const found = [...db.coaches, ...db.students].find((x) => x.username === toUsername(f.username.value) && x.password === f.password.value);
      if (!found) { showError("Kullanıcı adı ya da şifre yanlış.", f.password); return; }
      signIn(found.id);
    },
    account: async (form) => {
      const f = form.elements;
      const { id, role } = form.dataset;
      if (isTaken(f.username.value, id)) { showError("Bu kullanıcı adı alınmış.", f.username); return; }
      const lgs = f.exam?.value === "lgs";
      let answer = null;
      if (SERVER) {
        answer = await sendAccount({
          id: id || undefined, role, name: f.name.value.trim(), username: f.username.value, title: f.title?.value.trim(), password: f.password.value || undefined,
          coach: role === "student" ? f.coach?.value || person(id)?.coachId || session.userId : null, grade: lgs ? "8. sınıf" : "", branch: lgs ? "lgs" : f.branch?.value,
        }, $(".primary", form));
        if (!answer) return;
      }
      const who = person(id) || { id: answer?.id || crypto.randomUUID() };
      Object.assign(who, { name: f.name.value.trim(), username: f.username.value });
      if (f.password.value && !SERVER) who.password = f.password.value;
      if (role === "coach") who.title = f.title.value.trim();
      else who.coachId = f.coach?.value || who.coachId || session.userId;
      if (!id) {
        if (role === "coach") db.coaches.push(who);
        else {
          db.students.push(Object.assign(who, { grade: lgs ? "8. sınıf" : "", branch: lgs ? "lgs" : f.branch.value }));
          db.finished[who.id] = {};
        }
      }
      if (ui.talkWith === id) ui.talkWith = null;
      if (ui.examStudent === id) ui.examStudent = "";
      const { password } = f;
      if (password.value && id === session.userId) { if (!SERVER) save(); showOwnCredentials(who.username, password.value); return; }
      sheet.close();
      if (SERVER) render(); else commit();
      if (password.value) showCredentials(who, password.value); else toast("Kaydedildi");
    },
    topic: (form) => {
      const { subject } = form.dataset;
      const old = form.dataset.topic;
      const name = form.elements.name.value.trim();
      const rest = topicsOf(subject).filter((t) => t !== old);
      const same = (a, b) => a.toLocaleLowerCase("tr") === b.toLocaleLowerCase("tr");
      if (rest.some((t) => same(t, name))) { showError("Bu konu listede var.", form.elements.name); return; }
      rest.splice(rest.indexOf(form.elements.after.value) + 1, 0, name);
      const renamed = old && old !== name;
      setTopics(subject, rest, ...(renamed ? [old, name] : []));
      if (renamed) renameTopic(subject, old, name);
      sheet.close();
      commit();
      toast(old ? "Konu kaydedildi" : "Konu eklendi");
    },
    entry: (form) => {
      const f = form.elements;
      const counts = readCounts(form);
      if (!total(counts)) { showError("Çözdüğün soruları gir.", f.all); return; }
      const all = int(f.all.value);
      if (all && total(counts) > all) { showError(`Toplam ${all} soru yazdın ama ${total(counts)} soru işaretledin.`, f.all); return; }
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
        else { entry = { id: crypto.randomUUID(), studentId: me, date, subject, topic, counts }; db.entries.push(entry); }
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
    mistake: (form) => {
      const f = form.elements;
      if (!ui.photo) { showError("Önce sorunun fotoğrafını ekle.", form.querySelector("[type=file]")); return; }
      const every = Number(f.every.value);
      const m = { id: crypto.randomUUID(), studentId: session.userId, date: todayIso(), subject: f.subject.value, topic: f.topic.value, level: Number(f.level.value), reason: f.reason.value, answer: f.answer.value, every, photo: ui.photo, history: [], due: iso(addDays(new Date(), every)), learned: false };
      db.mistakes.push(m);
      try { save(); } catch {
        db.mistakes.pop();
        showError("Taslağın bu cihazdaki yeri doldu. Eski sorulardan sil, sonra ekle.");
        return;
      }
      const n = mistakesOf(session.userId).length;
      sheet.close();
      render();
      toast(n % TEST_SIZE ? "Soru eklendi" : `${TEST_SIZE} soru birikti, Test ${n / TEST_SIZE} hazır`);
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
      if (from > to) { showError("Başlangıç bitişten sonra olamaz.", form.elements.from); return; }
      const s = student(form.dataset.id);
      sheet.close();
      guarded(async () => saveFile(await REPORT.excel(db, s, from, to), `${s.name} ${from} ${to}.xlsx`));
    },
    exam: (form) => {
      const list = readLessons(form);
      const over = list.find((r) => r.marked > r.size);
      if (over) { over.box.open = true; showError(`${over.subject} ${over.size} soru, sen ${over.marked} soru girdin.`, over.box.querySelector("input")); return; }
      // Hiç işaretlenmeyen ders girilmemiş sayılır; tek derslik deneme de kaydedilebilir.
      const results = list.filter((r) => r.marked).map(({ subject, d, y, b, counts }) => ({ subject, d, y, b, counts }));
      if (!results.length) { showError("En az bir dersin sonucunu gir."); return; }
      const counts = results.reduce((sum, r) => add(sum, r.counts), noCounts());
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
      ui.newExam = { id: crypto.randomUUID(), studentId: session.userId, name: f.name.value.trim(), kind: f.kind.value, date: f.date.value, results: null, counts: null };
      if (ui.newExam.name) openExam(ui.newExam.id);
    },
    "assign-exam": (form) => {
      const f = form.elements;
      const ids = [...form.querySelectorAll("[name=students]:checked")].map((i) => i.value);
      if (!ids.length) { showError("En az bir öğrenci seç.", form.querySelector("[name=students]")); return; }
      ids.forEach((studentId) => {
        const exam = { id: crypto.randomUUID(), studentId, name: f.name.value.trim(), kind: f.kind.value, date: f.date.value, results: null, counts: null };
        db.exams.push(exam);
        postCard(studentId, { type: "exam", id: exam.id });
      });
      sheet.close();
      commit();
      toast("Sınav atandı");
    },
    auto: (form) => {
      const f = form.elements;
      const past = (time) => time <= clock();
      const coach = person(session.userId);
      coach.auto = Object.fromEntries(Object.keys(AUTO).map((id) => {
        const time = f[`${id}-time`].value;
        // Saati geçmiş kural o an toplu mesaj atmasın, ertesi gün başlasın.
        return [id, { on: f[`${id}-on`].checked, time, text: f[`${id}-text`].value.trim(), from: past(time) ? daysAgo(-1) : todayIso() }];
      }));
      coach.autoSkip = f.skip.checked;
      sheet.close();
      commit();
      const on = Object.values(coach.auto).filter((r) => r.on);
      toast(on.length ? `İlk mesaj: ${on.map((r) => `${past(r.time) ? "yarın" : "bugün"} ${r.time}`).join(", ")}` : "Otomatik mesaj kapalı");
    },
    remind: (form) => {
      const ids = [...form.querySelectorAll("[name=students]:checked")].map((i) => i.value);
      if (!ids.length) { showError("En az bir öğrenci seç.", form.querySelector("[name=students]")); return; }
      const before = remindedToday();
      const sent = ids.map((studentId) => post(studentId, form.elements.text.value.trim()));
      db.reminded = { [todayIso()]: [...new Set([...before, ...ids])] };
      sheet.close();
      commit();
      toast(`${ids.length} öğrenciye gönderildi`, () => {
        db.messages = db.messages.filter((m) => !sent.includes(m));
        db.reminded = { [todayIso()]: before };
        commit();
      });
    },
    message: (form) => {
      const text = form.elements.text.value.trim();
      if (!text) return;
      post(form.dataset.id, text);
      commit();
      $(".talk input").focus();
    },
  };

  // Yazılanlar ya da bir kez gösterilen şifre, dışarı dokununca kaybolmasın; bu pencereler çarpıyla kapanır.
  const keepsOpen = () => Boolean($("form, .login-info", sheet));
  // İçeride başlayıp dışarıda biten metin seçimi de tarayıcıda dışarı tıklama sayılır.
  let pressedOutside = false;
  sheet.addEventListener("pointerdown", (event) => { pressedOutside = event.target === sheet; });
  sheet.addEventListener("input", () => { typed = true; });
  sheet.addEventListener("close", () => { typed = false; });
  // Telefonun geri tuşu ve Esc.
  sheet.addEventListener("cancel", (event) => { if (typed && $("form", sheet)) event.preventDefault(); });
  document.addEventListener("click", (event) => {
    if (event.target === sheet) { if (pressedOutside && !keepsOpen()) sheet.close(); return; }
    // Açık sayfanın adresine dokununca sayfa yenilenmez, menü elle kapanır.
    if (event.target.closest(".side a")) $(".shell").classList.remove("menu-open");
    const el = event.target.closest("[data-act]");
    if (el) actions[el.dataset.act](el);
  });
  document.addEventListener("change", (event) => {
    const el = event.target.closest("[data-change]");
    if (el) changes[el.dataset.change](el);
  });
  sheet.addEventListener("input", (event) => {
    if (event.target.matches("[aria-invalid]") || $(".lvl .field-error")) showError("");
    if (event.target.type === "number") updateSum();
  });
  document.addEventListener("input", (event) => {
    if (event.target.id === "find") filterStudents();
    // Koç kullanıcı adını elle değiştirene kadar addan türetilir.
    if (event.target.id === "new-name") event.target.form.elements.username.value = freeUsername(event.target.value);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $(".menu-open")) actions["menu-close"]();
  });
  document.addEventListener("submit", (event) => {
    event.preventDefault();
    const problem = firstProblem(event.target);
    if (problem) { showError(problem[1], problem[0]); return; }
    forms[event.target.dataset.form](event.target);
  });
  window.addEventListener("hashchange", () => {
    if (sheet.open) sheet.close();
    $("#toast").classList.remove("show");
    render();
    window.scrollTo(0, 0);
  });
  const startServer = async () => {
    let offline = false;
    SERVER.on({
      fresh: (next) => {
        adopt(next);
        if (canRedraw()) render();
        else if (!sheet.open && $(".talk form")) redrawTalk();
      },
      offline: () => { if (!offline) toast("İnternet yok. Bağlanınca kendiliğinden kaydedilecek."); offline = true; },
      saved: () => { if (offline) toast("Kaydedildi"); offline = false; },
      refused: () => toast("Son değişiklik kaydedilemedi, güncel hali yükleniyor"),
      // Yeni şifre penceresi okunmadan kapanmasın; o kapanınca zaten çıkılır.
      closed: () => { if (!sheet.open || !$(".login-info", sheet)) actions.logout(); },
    });
    $("#app").innerHTML = '<p class="opening" role="status">Açılıyor</p>';
    try {
      const opened = await SERVER.resume();
      if (opened) { adopt(opened.db); session = { role: student(opened.userId) ? "student" : "coach", userId: opened.userId }; sweep(); save(); }
      render();
    } catch (error) {
      if (!error.offline) console.error(error);
      $("#app").innerHTML = '<div class="opening"><p>Bağlantı kurulamadı. İnternetini kontrol et.</p><button class="btn primary" data-act="reopen">Yeniden dene</button></div>';
    }
  };
  if (SERVER) { startServer(); return; }

  // Öğrenci ve öğretmen iki ayrı sekmede açıkken değişiklik diğerine de düşer.
  window.addEventListener("storage", (event) => {
    if (event.key !== DB_KEY || !event.newValue || sheet.open) return;
    db = JSON.parse(event.newValue);
    applyTopics();
    if (session && !person(session.userId)) { actions.logout(); return; }
    if (canRedraw()) render();
  });

  render();
  runAuto();
  setInterval(runAuto, 20000);
})();
