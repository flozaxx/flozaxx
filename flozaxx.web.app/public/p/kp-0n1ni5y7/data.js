"use strict";

// Demo verisi tarayıcıda üretilir; tarih ilk açılışın haftasına göre kurulur.
window.KP_SEED = (() => {
  const CURRICULUM = window.KP_CURRICULUM;

  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pick = (list) => list[Math.floor(rand() * list.length)];

  const iso = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  const mondayOf = (date) => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  };
  const addDays = (date, n) => {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
  };

  // accuracy: [3, 2, 1] seviyelerinde doğru oranı; mix: [3, 2, 1, 0] dağılımı; ahead: kayıttan önce biten konu oranı; miss: giriş yapılmayan gün oranı
  const students = [
    { id: "s1", name: "Ayşe Demir", grade: "12. sınıf", branch: "sayisal", accuracy: [0.93, 0.62, 0.3], mix: [0.56, 0.24, 0.12, 0.08], ahead: 0.12, miss: 0.04 },
    { id: "s2", name: "Can Öztürk", grade: "8. sınıf", branch: "lgs", accuracy: [0.74, 0.55, 0.28], mix: [0.68, 0.18, 0.1, 0.04], ahead: 0.2, miss: 0.22 },
    { id: "s3", name: "Zeynep Kaya", grade: "12. sınıf", branch: "esit", accuracy: [0.96, 0.7, 0.35], mix: [0.42, 0.3, 0.16, 0.12], ahead: 0.05, miss: 0.08 },
  ];

  const coach = { id: "c1", name: "Murat Yılmaz", title: "Matematik öğretmeni" };

  const splitCounts = (total, student) => {
    const [m3, m2, m1] = student.mix;
    const n3 = Math.round(total * m3);
    const n2 = Math.round(total * m2);
    const n1 = Math.round(total * m1);
    const n0 = Math.max(0, total - n3 - n2 - n1);
    const level = (n, acc) => {
      const d = Math.min(n, Math.round(n * (acc + (rand() - 0.5) * 0.12)));
      return { d, y: n - d };
    };
    return { 3: level(n3, student.accuracy[0]), 2: level(n2, student.accuracy[1]), 1: level(n1, student.accuracy[2]), 0: n0 };
  };

  // Deneme dağılımı ders sonuçlarının doğru, yanlış ve boş toplamlarına eşit kalır.
  const splitExam = (results, student) => {
    const sum = (key) => results.reduce((total, r) => total + r[key], 0);
    const d = sum("d");
    const y = sum("y");
    const guessedRight = Math.round(d * 0.05);
    const unsureRight = Math.round(d * 0.2);
    const sureWrong = Math.round(y * (student.accuracy[0] < 0.8 ? 0.5 : 0.15));
    const unsureWrong = Math.round((y - sureWrong) * 0.6);
    return {
      3: { d: d - guessedRight - unsureRight, y: sureWrong },
      2: { d: unsureRight, y: unsureWrong },
      1: { d: guessedRight, y: y - sureWrong - unsureWrong },
      0: sum("b"),
    };
  };

  // Sohbetteki örnek kartlar. Eski taslağı açık kalmış tarayıcıya da veriyi silmeden eklenir.
  const addCards = (data) => {
    const first = Math.min(...data.messages.map((m) => m.at));
    const card = (id, studentId, from, value, minutes) => ({ id, studentId, from, text: "", card: value, at: first - minutes * 60000 });
    const has = (id, done) => data.exams.some((e) => e.id === id && Boolean(e.results) === done);
    if (has("e-s1-1", true)) data.messages.push(card("k1", "s1", "s1", { type: "result", id: "e-s1-1" }, 90));
    if (has("e-s1-3", false)) data.messages.push(card("k2", "s1", "c1", { type: "exam", id: "e-s1-3" }, 40));
    if (has("e-s2-1", true)) data.messages.push(card("k3", "s2", "s2", { type: "result", id: "e-s2-1" }, 80));
    data.messages.sort((a, b) => a.at - b.at);
    data.version = 4;
    return data;
  };

  // Örnek yanlış sorular. Sayılar üretilir, doğru şık hesaplanır; gerçek fotoğrafın yerini tutar.
  const sup = (n) => String(n).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  const QUESTIONS = {
    yks: [
      ["TYT Matematik", "Denklem çözme", (a, b) => [`${a + 1}x + ${b} = ${(a + 1) * (b + 2) + b}|olduğuna göre x kaçtır?`, b + 2]],
      ["TYT Matematik", "Üslü sayılar", (a, b) => [`2${sup(a)} · 2${sup(b)} = 2ⁿ|olduğuna göre n kaçtır?`, a + b]],
      ["TYT Matematik", "Oran ve orantı", (a, b) => [`x / y = 2 / 3 ve x + y = ${5 * (a + b)}|olduğuna göre x kaçtır?`, 2 * (a + b)]],
      ["AYT Matematik", "Türev", (a, b) => [`f(x) = x² + ${a}x olduğuna göre|f'(${b}) kaçtır?`, 2 * b + a]],
      ["AYT Matematik", "Logaritma", (a) => [`log₂ ${2 ** (a + 1)} ifadesinin|değeri kaçtır?`, a + 1]],
      ["TYT Fizik", "Hareket ve kuvvet", (a, b) => [`${5 * a} m/s sabit hızla giden araç|${b + 3} saniyede kaç metre yol alır?`, 5 * a * (b + 3)]],
      ["TYT Kimya", "Mol kavramı", (a) => [`${a} mol CO₂ kaç gramdır?|(C: 12, O: 16)`, 44 * a]],
    ],
    lgs: [
      ["Matematik", "Üslü ifadeler", (a, b) => [`3${sup(a)} · 3${sup(b)} = 3ⁿ|olduğuna göre n kaçtır?`, a + b]],
      ["Matematik", "Kareköklü ifadeler", (a, b) => [`√${(a + 5) ** 2} + √${b * b}|işleminin sonucu kaçtır?`, a + 5 + b]],
      ["Matematik", "Doğrusal denklemler", (a, b) => [`y = ${a}x + ${b} doğrusunda|x = 2 iken y kaçtır?`, 2 * a + b]],
      ["Fen Bilimleri", "Basınç", (a, b) => [`${10 * a * b} N ağırlığındaki cismin tabanı|${b} m² ise basıncı kaç Pa olur?`, 10 * a]],
    ],
  };
  const REASONS = ["Konu eksiği", "Dikkatsizlik", "İşlem hatası", "Soruyu yanlış anladım", "Zaman yetmedi"];

  const addMistakes = (data) => {
    seed = 11;
    const today = new Date();
    data.mistakes = [];
    [["s1", 34], ["s2", 12], ["s3", 8]].forEach(([id, count]) => {
      const student = data.students.find((s) => s.id === id);
      if (!student) return;
      const lgs = student.branch === "lgs";
      const pool = QUESTIONS[lgs ? "lgs" : "yks"];
      for (let i = 0; i < count; i++) {
        const [subject, topic, make] = pool[i % pool.length];
        const [text, result] = make(2 + ((i * 3) % 5), 2 + Math.floor(i / pool.length) + (i % 2));
        const right = Math.floor(rand() * (lgs ? 4 : 5));
        const step = result % 10 ? 1 : 10;
        const first = result - right * step > 0 ? result - right * step : result;
        const at = first === result ? 0 : right;
        const added = addDays(today, -22 + Math.floor((i * 22) / count));
        const every = pick([1, 3, 3, 7]);
        const ok = rand() < 0.5;
        const next = addDays(added, every);
        const seen = i % 3 === 0 && next < today;
        data.mistakes.push({
          id: `q-${id}-${i + 1}`, studentId: id, date: iso(added), subject, topic,
          level: pick([3, 2, 2, 1, 1, 0]), reason: pick(REASONS), answer: "ABCDE"[at], every,
          sample: { no: 3 + ((i * 7) % 28), text, options: Array.from({ length: lgs ? 4 : 5 }, (_, k) => first + k * step) },
          history: seen ? [{ date: iso(next), ok }] : [],
          // Birkaçı bugün beklesin, gerisi önümüzdeki günlere yayılsın.
          due: iso(addDays(today, i % 6 === 0 ? 0 : 1 + (i % 9))), learned: seen && ok, learnedOn: seen && ok ? iso(next) : "",
        });
      }
    });
    data.version = 5;
    return data;
  };
  const upgrade = (data) => {
    if (data.version < 4) addCards(data);
    if (data.version < 5) addMistakes(data);
    if (data.version < 6) {
      // Örnek denemelere ders ders 3-2-1-0 dağılımı eklenir; kullanıcının girdiğine dokunulmaz.
      data.exams.filter((e) => /^e-s\d-[01]$/.test(e.id) && e.results).forEach((e) => {
        const who = students.find((s) => `e-${s.id}` === e.id.slice(0, -2));
        e.results.forEach((r) => { r.counts ||= splitExam([r], who); });
        e.counts = e.results.map((r) => r.counts).reduce((a, c) => ({ 3: { d: a[3].d + c[3].d, y: a[3].y + c[3].y }, 2: { d: a[2].d + c[2].d, y: a[2].y + c[2].y }, 1: { d: a[1].d + c[1].d, y: a[1].y + c[1].y }, 0: a[0] + c[0] }));
      });
      data.version = 6;
    }
    if (data.version < 7) {
      // Net grafiği taslakta boş kalmasın diye geriye dönük örnek denemeler.
      seed = 23;
      students.filter((s) => data.exams.some((e) => e.id === `e-${s.id}-1` && e.results)).forEach((who) => {
        const last = data.exams.find((e) => e.id === `e-${who.id}-1`);
        const [y, m, d] = last.date.split("-").map(Number);
        const sizes = Object.fromEntries(last.results.map((r) => [r.subject, r.d + r.y + r.b]));
        const make = (kind, name, daysBefore, size, level) => {
          const results = Object.entries(size).map(([subject, total]) => {
            const blank = Math.round(total * (0.08 + rand() * 0.1));
            const right = Math.round((total - blank) * (level + rand() * 0.12));
            const r = { subject, d: right, y: total - blank - right, b: blank };
            return { ...r, counts: splitExam([r], who) };
          });
          data.exams.push({ id: `e-${who.id}-${name}`, studentId: who.id, name, kind, date: iso(new Date(y, m - 1, d - daysBefore)), results, counts: null });
        };
        make(last.kind, `${last.kind} Kurum Denemesi 1`, 42, sizes, 0.55);
        make(last.kind, `${last.kind} Kurum Denemesi 2`, 28, sizes, 0.62);
        if (last.kind === "TYT") [35, 21, 7].forEach((before, n) => make("AYT", `AYT Deneme ${n + 1}`, before, window.KP_EXAM_SUBJECTS("AYT", who.branch), 0.5 + n * 0.08));
      });
      data.version = 7;
    }
    if (data.version < 8) {
      Object.assign(data.coach, { username: "murat.yilmaz", password: "ornek-hesap" });
      const samples = { s1: "ayse.demir", s2: "can.ozturk", s3: "zeynep.kaya" };
      // Eskiden giriş sayfasından eklenen öğrencilere de geçici bir hesap verilir.
      data.students.forEach((s) => { s.username ||= samples[s.id] || `ogrenci.${s.id}`; s.password ||= "ornek-hesap"; });
      data.version = 8;
    }
    if (data.version < 9) {
      const { coach: first, auto, autoSkip, photoDays } = data;
      data.coaches = [{ ...first, manager: true, auto, autoSkip, photoDays }];
      ["coach", "auto", "autoSkip", "photoDays"].forEach((key) => { delete data[key]; });
      [...data.students, ...data.messages].forEach((x) => { x.coachId = first.id; });
      data.version = 9;
    }
    if (data.version < 10) {
      // Fotoğrafın ne zaman silineceğini artık öğrenci seçer.
      data.coaches.forEach((c) => { delete c.photoDays; });
      data.version = 10;
    }
    return data;
  };

  const build = (now) => {
    seed = 7;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const first = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    const entries = [];
    const days = {};
    const finished = {};
    const reports = [];
    const exams = [];

    const makeEntry = (student, date, subject, topic) =>
      entries.push({ id: `n${entries.length + 1}`, studentId: student.id, date, subject, topic, counts: splitCounts(pick([20, 25, 30, 40, 40, 50, 60]), student) });

    students.forEach((student) => {
      const curriculum = CURRICULUM[student.branch];
      const subjects = Object.keys(curriculum);
      const done = finished[student.id] = {};
      const at = {};
      const visits = {};
      subjects.forEach((s) => {
        at[s] = Math.floor(curriculum[s].length * student.ahead * (0.6 + rand()));
        curriculum[s].slice(0, at[s]).forEach((t) => { done[`${s}|${t}`] = iso(addDays(first, -10)); });
      });

      for (let date = first; date < today; date = addDays(date, 1)) {
        const key = iso(date);
        const chance = rand();
        if (chance < student.miss) continue;
        if (chance < student.miss + 0.05) { days[`${student.id}|${key}`] = { status: "off", note: "" }; continue; }
        const count = 2 + Math.floor(rand() * 2);
        const chosen = new Set();
        while (chosen.size < count) chosen.add(pick(subjects));
        chosen.forEach((s) => {
          const topics = curriculum[s];
          const topic = topics[at[s]] ?? pick(topics);
          makeEntry(student, key, s, topic);
          visits[s] = (visits[s] || 0) + 1;
          if (at[s] < topics.length && visits[s] >= 4) {
            done[`${s}|${topic}`] = key;
            at[s]++;
            visits[s] = 0;
          }
        });
        days[`${student.id}|${key}`] = { status: "sent", note: rand() < 0.12 ? pick(["Son test zor geldi.", "Süre tutarak çözdüm.", "Bu konuyu bir daha dinlemem lazım."]) : "" };
      }

      const exam = student.branch === "lgs" ? "LGS" : "TYT";
      const examSubjects = exam === "TYT" ? ["Türkçe", "Matematik", "Fizik", "Kimya", "Biyoloji", "Tarih", "Coğrafya", "Felsefe", "Din Kültürü"] : ["Türkçe", "Matematik", "Fen Bilimleri", "İnkılap Tarihi", "İngilizce", "Din Kültürü"];
      const examQuestions = exam === "TYT" ? [40, 40, 7, 7, 6, 5, 5, 5, 5] : [20, 20, 20, 10, 10, 10];
      [-23, -9].forEach((daysAgo, n) => {
        const results = examSubjects.map((subject, k) => {
          const total = examQuestions[k];
          const blank = Math.round(total * (0.05 + rand() * 0.1));
          const d = Math.round((total - blank) * (0.62 + rand() * 0.25 + n * 0.04));
          return { subject, d, y: total - blank - d, b: blank };
        });
        exams.push({ id: `e-${student.id}-${n}`, studentId: student.id, name: `${exam} Deneme ${n + 1}`, kind: exam, date: iso(addDays(now, daysAgo)), results, counts: splitExam(results, student) });
      });
      [-1, 6].forEach((after, n) => {
        exams.push({ id: `e-${student.id}-${n + 2}`, studentId: student.id, name: `${exam} Deneme ${n + 3}`, kind: exam, date: iso(addDays(now, after)), results: null, counts: null });
      });

      // Geçen haftanın özeti bilerek boş bırakılır: koç gönderme adımını taslakta deneyebilsin.
      const monday = mondayOf(now);
      [-4, -3, -2].forEach((w) => reports.push({ studentId: student.id, sent: true, kind: "week", start: iso(addDays(monday, w * 7)), note: "Bu hafta düzenli çalıştı. Emin olup yanlış yaptığı soruları birlikte inceledik." }));
      reports.push({ studentId: student.id, sent: true, kind: "month", start: iso(first), note: "Çalışma düzeni oturdu. Önümüzdeki ay deneme sayısını artıracağız." });
      if (student.id !== "s1") reports.push({ studentId: student.id, sent: true, kind: "month", start: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), note: "Geçen aya göre daha düzenli. Tekrarları aksatmamasını istiyorum." });
    });

    // Bugün: biri girmeye başlamış, biri göndermiş, biri hiç girmemiş.
    const key = iso(today);
    const topicNow = (id, s) => CURRICULUM[students.find((x) => x.id === id).branch][s].find((t) => !finished[id][`${s}|${t}`]) || CURRICULUM[students.find((x) => x.id === id).branch][s][0];
    makeEntry(students[0], key, "TYT Matematik", topicNow("s1", "TYT Matematik"));
    makeEntry(students[0], key, "AYT Biyoloji", topicNow("s1", "AYT Biyoloji"));
    makeEntry(students[2], key, "TYT Türkçe", topicNow("s3", "TYT Türkçe"));
    makeEntry(students[2], key, "AYT Edebiyat", topicNow("s3", "AYT Edebiyat"));
    days[`s3|${key}`] = { status: "sent", note: "Edebiyatta dönemleri karıştırıyorum." };

    const minutesAgo = (m) => Date.now() - m * 60000;
    const messages = [
      { id: "m1", studentId: "s1", from: "c1", text: "Merhaba Ayşe, geçen haftaki girişlerine baktım. Emin olup yanlış yaptığın sorulara birlikte bakalım.", at: minutesAgo(60 * 26) },
      { id: "m2", studentId: "s1", from: "s1", text: "Tamam hocam. Perşembe akşamı uygun musunuz?", at: minutesAgo(60 * 25) },
      { id: "m3", studentId: "s1", from: "c1", text: "Perşembe 19.00 olur. Yanlışlarını not et, getir.", at: minutesAgo(60 * 24) },
      { id: "m4", studentId: "s2", from: "s2", text: "Hocam fen denemesinde süre yetmedi.", at: minutesAgo(180) },
      { id: "m5", studentId: "s3", from: "c1", text: "Paragraf sorularında çok iyisin, böyle devam.", at: minutesAgo(60 * 50) },
    ];

    return upgrade({
      version: 3,
      createdWeek: iso(mondayOf(now)),
      coach,
      students: students.map(({ id, name, grade, branch }) => ({ id, name, grade, branch })),
      entries,
      days,
      finished,
      reports,
      exams,
      messages,
      reads: { c1: minutesAgo(60 * 4), s1: minutesAgo(60 * 23), s2: 0, s3: Date.now() },
    });
  };

  return { build, upgrade, REASONS, iso, mondayOf, addDays };
})();
