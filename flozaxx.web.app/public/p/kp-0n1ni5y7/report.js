"use strict";

// Haftalık ve aylık özet: hesap, PDF ve Excel. Hepsi cihazda çalışır.
window.KP_REPORT = (() => {
  const { iso, addDays, mondayOf } = window.KP_SEED;
  // Sayfa adresi sonunda "/" olmadan açılsa da dosyalar bulunsun diye betiğin yerinden çözülür.
  const BASE = new URL(".", document.currentScript.src);

  const date = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const noCounts = () => ({ 3: { d: 0, y: 0 }, 2: { d: 0, y: 0 }, 1: { d: 0, y: 0 }, 0: 0 });
  const add = (a, b) => {
    [3, 2, 1].forEach((n) => { a[n].d += b[n].d; a[n].y += b[n].y; });
    a[0] += b[0];
    return a;
  };
  const right = (c) => c[3].d + c[2].d + c[1].d;
  const wrong = (c) => c[3].y + c[2].y + c[1].y;
  const total = (c) => right(c) + wrong(c) + c[0];
  const flat = (c) => [c[3].d, c[3].y, c[2].d, c[2].y, c[1].d, c[1].y, c[0]];
  const percent = (a, b) => (b ? `%${Math.round((a / b) * 100)}` : "–");
  const num = (n) => n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
  // LGS'de üç, TYT, AYT ve YDT'de dört yanlış bir doğruyu götürür.
  const net = (d, y, branch) => d - y / (branch === "lgs" ? 3 : 4);

  const startOf = (kind, d) => iso(kind === "week" ? mondayOf(d) : new Date(d.getFullYear(), d.getMonth(), 1));
  const shift = (kind, start, by) => {
    const d = date(start);
    return iso(kind === "week" ? addDays(d, by * 7) : new Date(d.getFullYear(), d.getMonth() + by, 1));
  };
  const endOf = (kind, start) => iso(addDays(date(shift(kind, start, 1)), -1));
  const label = (kind, start) => {
    const a = date(start);
    if (kind === "month") return a.toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
    const b = addDays(a, 6);
    const text = (d) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
    return `${a.getMonth() === b.getMonth() ? a.getDate() : text(a)}–${text(b)}`;
  };

  // Müfredat yüzdesi: her konu eşit sayılır.
  const curriculum = (db, student, until = "9999") => {
    const subjects = window.KP_CURRICULUM[student.branch];
    const done = db.finished[student.id] || {};
    const rows = Object.entries(subjects).map(([subject, topics]) => ({ subject, all: topics.length, done: topics.filter((t) => done[`${subject}|${t}`] <= until).length }));
    const all = rows.reduce((n, r) => n + r.all, 0);
    const finished = rows.reduce((n, r) => n + r.done, 0);
    return { rows, all, done: finished, pct: Math.round((finished / all) * 100) };
  };

  const gather = (db, student, from, to) => {
    const out = { all: noCounts(), subjects: [] };
    const order = Object.keys(window.KP_CURRICULUM[student.branch]);
    const bySubject = {};
    db.entries.filter((e) => e.studentId === student.id && e.date >= from && e.date <= to).forEach((e) => {
      add(out.all, e.counts);
      const s = bySubject[e.subject] ||= { subject: e.subject, counts: noCounts(), topics: {} };
      add(s.counts, e.counts);
      add(s.topics[e.topic] ||= noCounts(), e.counts);
    });
    const done = db.finished[student.id] || {};
    out.subjects = Object.values(bySubject).sort((a, b) => order.indexOf(a.subject) - order.indexOf(b.subject)).map((s) => ({
      ...s, topics: Object.entries(s.topics).map(([topic, counts]) => ({ topic, counts, finished: done[`${s.subject}|${topic}`] <= to })),
    }));
    return out;
  };

  const build = (db, student, kind, start) => {
    const to = endOf(kind, start);
    const before = shift(kind, start, -1);
    const now = gather(db, student, start, to);
    const today = iso(new Date());
    const last = to < today ? to : today;
    const days = { worked: 0, off: 0, missing: 0, all: 0 };
    const worked = new Set(db.entries.filter((e) => e.studentId === student.id).map((e) => e.date));
    for (let d = date(start); iso(d) <= last; d = addDays(d, 1)) {
      const key = iso(d);
      days.all++;
      if (worked.has(key)) days.worked++;
      else if (db.days[`${student.id}|${key}`]?.status === "off") days.off++;
      else days.missing++;
    }
    const was = curriculum(db, student, iso(addDays(date(start), -1)));
    const is = curriculum(db, student, to);
    const exams = db.exams.filter((e) => e.studentId === student.id && e.results && e.date >= start && e.date <= to).sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => ({ name: e.name, date: e.date, net: e.results.reduce((n, r) => n + net(r.d, r.y, student.branch), 0) }));
    return { ...now, start, to, days, exams, before: total(gather(db, student, before, endOf(kind, before)).all), curriculum: { was: was.pct, is: is.pct, done: is.done, all: is.all, gained: is.done - was.done } };
  };

  // Özetin üst satırı; ekran ve PDF aynı metni kullanır.
  const facts = (r, kind) => {
    const n = total(r.all);
    const diff = n - r.before;
    const gone = kind === "week" ? "geçen haftadan" : "geçen aydan";
    return [
      [`${n}`, "soru", r.before && diff ? `${gone} ${Math.abs(diff)} ${diff > 0 ? "fazla" : "az"}` : `${right(r.all)} doğru, ${wrong(r.all)} yanlış`],
      [percent(right(r.all), right(r.all) + wrong(r.all)), "doğruluk", `${right(r.all)} doğru, ${wrong(r.all)} yanlış, ${r.all[0]} boş`],
      [`${r.days.worked}/${r.days.all}`, "gün çalıştı", [r.days.off && `${r.days.off} gün çalışmadı`, r.days.missing && `${r.days.missing} gün giriş yok`].filter(Boolean).join(", ") || "her gün giriş yaptı"],
      [`%${r.curriculum.is}`, "müfredat", r.curriculum.gained ? `${r.curriculum.gained} konu bitti, önce %${r.curriculum.was}` : `${r.curriculum.done}/${r.curriculum.all} konu bitti`],
    ];
  };
  const topicName = (t) => `${t.topic}${t.finished ? " (bitti)" : ""}`;
  // Tek konulu ders tek satırda yazılır.
  const heading = (s) => (s.topics.length > 1 ? s.subject : `${s.subject}: ${topicName(s.topics[0])}`);
  const LEVEL_TEXT = [[3, "cevabından emin"], [2, "iki şık arasında kaldı"], [1, "işaretledi ama emin değil"], [0, "boş bıraktı"]];

  // ---------- Dosyalar ----------

  const scripts = {};
  const load = (file) => (scripts[file] ||= new Promise((ok, fail) => {
    const el = document.createElement("script");
    el.src = new URL(`vendor/${file}`, BASE);
    el.onload = ok;
    el.onerror = () => { delete scripts[file]; fail(new Error(`${file} yüklenemedi`)); };
    document.head.append(el);
  }));
  const base64 = async (path) => {
    const res = await fetch(new URL(path, BASE));
    if (!res.ok) throw new Error(`${path} yüklenemedi`);
    const blob = await res.blob();
    return new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(",")[1]); f.readAsDataURL(blob); });
  };
  const logoPng = async () => {
    const img = new Image();
    img.src = new URL("logo.svg", BASE);
    await img.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: 1218, height: 459 });
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  };

  const NAVY = [39, 52, 106];
  const WHITE = [255, 255, 255];
  const RED = [200, 4, 14];
  const INK = [31, 33, 37];
  const MUTED = [95, 100, 109];
  const SOFT = [230, 233, 243];

  const L = 16;
  const R = 194;
  const newDoc = async () => {
    await load("jspdf.umd.min.js");
    const [regular, bold, logo] = await Promise.all([base64("font/400Regular.ttf"), base64("font/700Bold.ttf"), logoPng()]);
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4", compress: true });
    doc.addFileToVFS("r.ttf", regular); doc.addFont("r.ttf", "SG", "normal");
    doc.addFileToVFS("b.ttf", bold); doc.addFont("b.ttf", "SG", "bold");
    const text = (value, x, y, size, color = INK, style = "normal", more = {}) => {
      doc.setFont("SG", style).setFontSize(size).setTextColor(...color);
      doc.text(value, x, y, more);
    };
    const foot = () => {
      const pages = doc.getNumberOfPages();
      for (let p = 1; p <= pages; p++) {
        doc.setPage(p);
        text("Özelim Sınavlara Hazırlık Koçluğu", L, 290, 8, MUTED);
        if (pages > 1) text(`${p}/${pages}`, R, 290, 8, MUTED, "normal", { align: "right" });
      }
    };
    return { doc, text, logo, foot };
  };

  const pdf = async ({ report: r, kind, student, about, coach, note }) => {
    // Eklenti yalnızca kendisinden sonra açılan belgelere işler.
    await load("jspdf.umd.min.js");
    await load("jspdf.plugin.autotable.min.js");
    const { doc, text, logo, foot } = await newDoc();
    const room = (y, need) => { if (y + need <= 280) return y; doc.addPage(); return 20; };

    const period = label(kind, r.start);
    doc.setProperties({ title: `${student.name}, ${period}`, author: "Özelim Sınavlara Hazırlık Koçluğu" });
    doc.addImage(logo, "PNG", 105 - 22.5, 10, 45, 17.0);
    text(student.name, L, 40, 18, NAVY, "bold");
    text(about, L, 46, 10, MUTED);
    text(kind === "week" ? "Haftalık özet" : "Aylık özet", R, 40, 12, INK, "bold", { align: "right" });
    text(period, R, 46, 10, MUTED, "normal", { align: "right" });

    doc.setFillColor(...NAVY).roundedRect(L, 52, R - L, 21, 2, 2, "F");
    facts(r, kind).forEach(([value, name, sub], i) => {
      const x = L + 4 + i * 44.5;
      text(value, x, 62, 18, WHITE, "bold");
      const w = doc.getTextWidth(value);
      text(name, x + w + 1.5, 62, 9.5, WHITE);
      doc.setFontSize(7.8);
      text(doc.splitTextToSize(sub, 41), x, 68, 7.8, [204, 210, 230]);
    });
    doc.setFillColor(217, 220, 224).roundedRect(L, 77, R - L, 2.4, 1.2, 1.2, "F");
    if (r.curriculum.is) doc.setFillColor(...NAVY).roundedRect(L, 77, Math.max(2.4, ((R - L) * r.curriculum.is) / 100), 2.4, 1.2, 1.2, "F");
    text(`Müfredat: ${r.curriculum.all} konunun ${r.curriculum.done} tanesi bitti.`, L, 84, 9, MUTED);

    const cells = (c) => [...flat(c).map((v) => (v ? String(v) : "–")), String(total(c))];
    const body = r.subjects.flatMap((s) => [
      [heading(s), ...cells(s.counts)].map((content, i) => ({ content, styles: { fontStyle: "bold", fillColor: SOFT, textColor: i ? INK : NAVY } })),
      ...(s.topics.length > 1 ? s.topics.map((t) => [topicName(t), ...cells(t.counts)]) : []),
    ]);
    if (body.length) body.push(["Toplam", ...cells(r.all)].map((content) => ({ content, styles: { fontStyle: "bold", fillColor: NAVY, textColor: 255 } })));
    doc.autoTable({
      startY: 88,
      margin: { left: L, right: 210 - R, top: 18, bottom: 18 },
      theme: "plain",
      head: [
        [{ content: "Ders ve konu", rowSpan: 2, styles: { halign: "left", valign: "bottom" } }, { content: "3", colSpan: 2 }, { content: "2", colSpan: 2 }, { content: "1", colSpan: 2 }, { content: "0", colSpan: 1 }, { content: "Toplam", rowSpan: 2, styles: { valign: "bottom", halign: "right" } }],
        ["D", "Y", "D", "Y", "D", "Y", "Boş"],
      ],
      body: body.length ? body : [[{ content: "Bu dönemde soru girişi yok.", colSpan: 9 }]],
      styles: { font: "SG", fontSize: 9, textColor: INK, cellPadding: { top: 1.5, bottom: 1.5, left: 2, right: 2 }, lineColor: [217, 220, 224], lineWidth: { bottom: 0.15 }, halign: "right" },
      headStyles: { fontStyle: "bold", textColor: NAVY, halign: "right" },
      columnStyles: { 0: { halign: "left" }, 1: { cellWidth: 12 }, 2: { cellWidth: 12 }, 3: { cellWidth: 12 }, 4: { cellWidth: 12 }, 5: { cellWidth: 12 }, 6: { cellWidth: 12 }, 7: { cellWidth: 12 }, 8: { cellWidth: 17 } },
      rowPageBreak: "avoid",
      didParseCell: ({ section, row, column, cell }) => {
        if (section === "head" && row.index === 0 && column.index > 0 && column.index < 7) cell.styles.halign = "center";
        // Emin olunan yanlış, veliye anlatılacak en önemli sayı: kırmızı.
        if (section === "body" && column.index === 2 && row.index < body.length - 1 && cell.raw !== "–" && cell.raw?.content !== "–") cell.styles.textColor = RED;
      },
    });
    let y = room(doc.lastAutoTable.finalY + 6, 14);
    text(`D doğru, Y yanlış.  ${LEVEL_TEXT.map(([n, t]) => `${n}: ${t}`).join("   ")}`, L, y, 8, MUTED);
    y += 9;

    if (r.exams.length) {
      y = room(y, 8 + r.exams.length * 6);
      text("Denemeler", L, y, 11, NAVY, "bold");
      r.exams.forEach((e) => {
        y += 6;
        text(`${e.name}, ${date(e.date).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}`, L, y, 9.5);
        text(`${num(e.net)} net`, R, y, 9.5, INK, "bold", { align: "right" });
      });
      y += 10;
    }

    doc.setFont("SG", "normal").setFontSize(10.5);
    const lines = note ? doc.splitTextToSize(note, R - L - 10) : [];
    if (lines.length) {
      y = room(y, 14);
      text("Koçun notu", L, y, 11, NAVY, "bold");
      y += 7;
      lines.forEach((line) => { y = room(y, 6); text(line, L, y, 10.5); y += 5.4; });
      y = room(y + 2, 6);
      text(coach.name, L, y, 10, MUTED);
    }

    foot();
    return doc.output("blob");
  };

  const picture = async (src) => {
    const img = new Image();
    // Compat: başka adresten gelen fotoğraf yoksa tuvali kilitler, PDF çıkmaz.
    img.crossOrigin = "anonymous";
    img.src = src;
    await img.decode();
    const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(img.naturalWidth * scale), height: Math.round(img.naturalHeight * scale) });
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { src: canvas.toDataURL("image/jpeg", 0.85), ratio: canvas.height / canvas.width };
  };

  // Yanlış sorulardan test: iki sütun, her sorunun altında çözüm yeri, sonda cevap anahtarı.
  const testPdf = async ({ student, title, questions }) => {
    const { doc, text, logo, foot } = await newDoc();
    const images = await Promise.all(questions.map((q) => picture(q.src)));
    doc.setProperties({ title: `${student.name}, ${title}`, author: "Özelim Sınavlara Hazırlık Koçluğu" });
    doc.addImage(logo, "PNG", L, 10, 34, 12.8);
    text(student.name, R, 16, 13, NAVY, "bold", { align: "right" });
    text(`${title}, ${questions.length} soru`, R, 21.5, 10, MUTED, "normal", { align: "right" });
    const W = 84;
    const BOTTOM = 280;
    let top = 30;
    let y = top;
    let column = 0;
    const line = () => doc.setDrawColor(217, 220, 224).setLineWidth(0.2).line(105, top, 105, BOTTOM);
    line();
    questions.forEach((q, i) => {
      const height = Math.min(W * images[i].ratio, 150);
      const width = height / images[i].ratio;
      const need = 7 + height + 26;
      if (y + need > BOTTOM && y > top) {
        column++;
        if (column === 2) { doc.addPage(); column = 0; top = 18; line(); }
        y = top;
      }
      const x = column ? 110 : L;
      text(`${i + 1}.`, x, y + 4, 11, NAVY, "bold");
      text(`${q.subject}, ${q.topic}`, x + 8, y + 4, 8, MUTED);
      doc.addImage(images[i].src, "JPEG", x, y + 7, width, height);
      y += need;
    });
    doc.addPage();
    text("Cevap anahtarı", L, 24, 14, NAVY, "bold");
    questions.forEach((q, i) => {
      const x = L + Math.floor(i / 40) * 60;
      const at = 34 + (i % 40) * 6;
      text(`${i + 1}.`, x, at, 10, MUTED);
      text(q.answer || "girilmedi", x + 10, at, 10, q.answer ? INK : MUTED, q.answer ? "bold" : "normal");
    });
    foot();
    return doc.output("blob");
  };

  const excel = async (db, student, from, to) => {
    await load("write-excel-file.min.js");
    const head = (names) => names.map((value) => ({ value, fontWeight: "bold" }));
    // Excel tarihleri UTC okur; yerel saatle verilirse gün bir geri kayar.
    const cell = (s) => { const [y, m, d] = s.split("-").map(Number); return { value: new Date(Date.UTC(y, m - 1, d)), type: Date, format: "dd.mm.yyyy" }; };
    const entries = db.entries.filter((e) => e.studentId === student.id && e.date >= from && e.date <= to).sort((a, b) => a.date.localeCompare(b.date));
    const done = db.finished[student.id] || {};
    const rows = [
      head(["Tarih", "Ders", "Konu", "3 doğru", "3 yanlış", "2 doğru", "2 yanlış", "1 doğru", "1 yanlış", "0 boş", "Toplam", "Konunun bittiği gün"]),
      ...entries.map((e) => [cell(e.date), { value: e.subject }, { value: e.topic }, ...[...flat(e.counts), total(e.counts)].map((value) => ({ value })), done[`${e.subject}|${e.topic}`] === e.date ? cell(e.date) : null]),
    ];
    const days = [head(["Tarih", "Durum", "Soru", "Öğrencinin notu"])];
    for (let d = date(from); iso(d) <= to; d = addDays(d, 1)) {
      const key = iso(d);
      const state = db.days[`${student.id}|${key}`];
      const n = entries.filter((e) => e.date === key).reduce((sum, e) => sum + total(e.counts), 0);
      days.push([cell(key), { value: state?.status === "off" ? "Çalışmadı" : state?.status === "sent" ? "Gönderdi" : n ? "Girdi, göndermedi" : "Giriş yok" }, { value: n }, state?.note ? { value: state.note } : null]);
    }
    const widths = (list) => list.map((width) => ({ width }));
    return window.writeXlsxFile([
      { data: rows, sheet: "Girişler", columns: widths([12, 20, 34, 9, 9, 9, 9, 9, 9, 8, 9, 20]), stickyRowsCount: 1 },
      { data: days, sheet: "Günler", columns: widths([12, 20, 8, 60]), stickyRowsCount: 1 },
    ]).toBlob();
  };

  return { BASE, LEVEL_TEXT, topicName, date, noCounts, add, right, wrong, total, flat, percent, num, net, startOf, shift, endOf, label, curriculum, gather, build, facts, pdf, testPdf, excel };
})();
