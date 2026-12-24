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
    if (data.version >= 4) return data;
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
      const examSubjects = exam === "TYT" ? ["Türkçe", "Sosyal", "Matematik", "Fen"] : ["Türkçe", "Matematik", "Fen Bilimleri", "İnkılap Tarihi", "İngilizce", "Din Kültürü"];
      const examQuestions = exam === "TYT" ? [40, 20, 40, 20] : [20, 20, 20, 10, 10, 10];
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

    return addCards({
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

  return { build, addCards, iso, mondayOf, addDays };
})();
