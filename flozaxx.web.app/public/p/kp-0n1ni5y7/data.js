"use strict";

// Demo verisi tarayıcıda üretilir; tarih ilk açılışın haftasına göre kurulur.
window.KP_SEED = (() => {
  const SUBJECTS = {
    yks: ["Matematik", "Türkçe", "Fizik", "Kimya", "Biyoloji", "Tarih", "Coğrafya"],
    lgs: ["Matematik", "Türkçe", "Fen Bilimleri", "İnkılap Tarihi", "İngilizce", "Din Kültürü"],
  };

  const TOPICS = {
    "Matematik": ["Fonksiyonlar", "Türev", "Logaritma", "Olasılık", "Diziler", "Üslü sayılar", "Problemler"],
    "Türkçe": ["Paragrafta anlam", "Cümle türleri", "Yazım kuralları", "Sözcükte anlam"],
    "Fizik": ["Elektrik akımı", "Newton'un hareket yasaları", "Dalgalar", "Optik"],
    "Kimya": ["Mol kavramı", "Kimyasal tepkimeler", "Asit ve bazlar"],
    "Biyoloji": ["Hücre bölünmeleri", "Kalıtım", "Ekosistem"],
    "Tarih": ["Osmanlı kuruluş dönemi", "Kurtuluş Savaşı", "İlk Türk devletleri"],
    "Coğrafya": ["İklim tipleri", "Nüfus", "Harita bilgisi"],
    "Fen Bilimleri": ["Mevsimler ve iklim", "DNA ve genetik kod", "Basınç", "Madde ve endüstri"],
    "İnkılap Tarihi": ["Milli uyanış", "Atatürkçülük"],
    "İngilizce": ["Friendship", "Teen life", "Cooking"],
    "Din Kültürü": ["Kader inancı", "Zekât ve sadaka"],
  };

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

  // accuracy: [3, 2, 1] seviyelerinde doğru oranı; mix: [3, 2, 1, 0] dağılımı
  const students = [
    { id: "s1", name: "Ayşe Demir", grade: "12. sınıf", goal: "YKS sayısal", track: "yks", accuracy: [0.93, 0.62, 0.3], mix: [0.56, 0.24, 0.12, 0.08] },
    { id: "s2", name: "Can Öztürk", grade: "8. sınıf", goal: "LGS", track: "lgs", accuracy: [0.74, 0.55, 0.28], mix: [0.68, 0.18, 0.1, 0.04] },
    { id: "s3", name: "Zeynep Kaya", grade: "11. sınıf", goal: "YKS eşit ağırlık", track: "yks", accuracy: [0.96, 0.7, 0.35], mix: [0.42, 0.3, 0.16, 0.12] },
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

  const build = (now) => {
    seed = 7;
    const thisMonday = mondayOf(now);
    const todayIndex = (now.getDay() + 6) % 7;
    const plans = [];
    const logs = {};
    const exams = [];
    let itemNo = 0;

    const makeItem = (student, day) => {
      const subject = pick(SUBJECTS[student.track]);
      const kind = pick(["soru", "soru", "soru", "konu", "tekrar"]);
      const target = kind === "soru" ? pick([20, 30, 40, 50]) : null;
      return {
        id: `i${++itemNo}`,
        day,
        subject,
        topic: pick(TOPICS[subject]),
        kind,
        minutes: kind === "soru" ? target + pick([10, 20]) : pick([40, 50, 60]),
        target,
        note: rand() < 0.25 ? pick(["Önce konu özetine bak.", "Süre tutarak çöz.", "Yanlışlarını deftere yaz.", "Kitaptaki 3. testten devam."]) : "",
      };
    };

    const logItem = (item, student, completed) => {
      const status = completed ? (rand() < 0.85 ? "done" : "partial") : "skipped";
      if (status === "skipped") {
        logs[item.id] = { status, spent: 0, note: "", at: Date.now() };
        return;
      }
      const solved = item.target ? (status === "done" ? item.target : Math.round(item.target * 0.6)) : 0;
      logs[item.id] = {
        status,
        counts: item.target ? splitCounts(solved, student) : null,
        spent: status === "done" ? item.minutes : Math.round(item.minutes * 0.6),
        note: rand() < 0.2 ? pick(["Türev sorularında zorlandım.", "Son 5 soruya vakit yetmedi.", "Bu konu iyi oturdu."]) : "",
        at: Date.now(),
      };
    };

    students.forEach((student) => {
      for (let offset = -2; offset <= 1; offset++) {
        const weekStart = addDays(thisMonday, offset * 7);
        const items = [];
        for (let day = 0; day < 7; day++) {
          const count = day === 6 ? 1 : 2 + Math.floor(rand() * 2);
          for (let k = 0; k < count; k++) items.push(makeItem(student, day));
        }
        const published = offset <= 0;
        plans.push({ id: `p-${student.id}-${iso(weekStart)}`, studentId: student.id, weekStart: iso(weekStart), status: published ? "published" : "draft", items });

        if (offset < 0) items.forEach((item) => logItem(item, student, rand() < 0.88));
        if (offset === 0) items.filter((item) => item.day < todayIndex).forEach((item) => logItem(item, student, rand() < 0.9));
      }

      const examSubjects = student.track === "yks" ? ["Türkçe", "Sosyal", "Matematik", "Fen"] : ["Türkçe", "Matematik", "Fen Bilimleri", "İnkılap Tarihi", "İngilizce", "Din Kültürü"];
      const examQuestions = student.track === "yks" ? [40, 20, 40, 20] : [20, 20, 20, 10, 10, 10];
      const kind = student.track === "yks" ? "TYT" : "LGS";
      [-20, -6].forEach((daysAgo, n) => {
        const results = examSubjects.map((subject, k) => {
          const total = examQuestions[k];
          const blank = Math.round(total * (0.05 + rand() * 0.1));
          const d = Math.round((total - blank) * (0.62 + rand() * 0.25 + n * 0.04));
          return { subject, d, y: total - blank - d, b: blank };
        });
        exams.push({
          id: `e-${student.id}-${n}`,
          studentId: student.id,
          name: `${kind} Deneme ${n + 1}`,
          kind,
          date: iso(addDays(now, daysAgo)),
          results,
          counts: splitExam(results, student),
        });
      });
      [-1, 6].forEach((days, n) => {
        exams.push({ id: `e-${student.id}-${n + 2}`, studentId: student.id, name: `${kind} Deneme ${n + 3}`, kind, date: iso(addDays(now, days)), results: null, counts: null });
      });
    });

    const minutesAgo = (m) => Date.now() - m * 60000;
    const messages = [
      { id: "m1", studentId: "s1", from: "c1", text: "Merhaba Ayşe, bu haftanın programını yayınladım. Emin olup yanlış yaptığın sorulara birlikte bakalım.", at: minutesAgo(60 * 26) },
      { id: "m2", studentId: "s1", from: "s1", text: "Tamam hocam. Perşembe akşamı uygun musunuz?", at: minutesAgo(60 * 25) },
      { id: "m3", studentId: "s1", from: "c1", text: "Perşembe 19.00 olur. Yanlışlarını not et, getir.", at: minutesAgo(60 * 24) },
      { id: "m4", studentId: "s2", from: "s2", text: "Hocam fen denemesinde süre yetmedi.", at: minutesAgo(180) },
      { id: "m5", studentId: "s3", from: "c1", text: "Paragraf sorularında çok iyisin, böyle devam.", at: minutesAgo(60 * 50) },
    ];

    return {
      version: 2,
      createdWeek: iso(thisMonday),
      coach,
      students: students.map(({ id, name, grade, goal, track }) => ({ id, name, grade, goal, track })),
      subjects: SUBJECTS,
      plans,
      logs,
      exams,
      messages,
      reads: { c1: minutesAgo(60 * 4), s1: minutesAgo(60 * 23), s2: 0, s3: Date.now() },
    };
  };

  return { build, iso, mondayOf, addDays };
})();
