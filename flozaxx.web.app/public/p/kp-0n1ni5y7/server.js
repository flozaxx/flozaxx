"use strict";

// Gerçek sürümün veri katmanı. Uygulama taslaktaki gibi bellekteki db ile çalışır;
// burada db sunucudan doldurulur, save() sonrası değişen satırlar bulunup geri yazılır.
window.KP_SERVER = (() => {
  // Security: bu anahtar herkese açıktır, veriyi veritabanındaki erişim kuralları korur.
  const api = window.supabase.createClient("https://wursbgpmjiucoadlyxbq.supabase.co", "sb_publishable_q2nZMTHZrVW3qxaPVWEszw__nnw8Wnb");
  const { iso, addDays } = window.KP_SEED;
  const RECENT_DAYS = 35;
  const PAGE = 1000;

  let me = null;
  let current = null;
  let saved = new Map();
  let lastSeen = "";
  let edits = 0;
  let writing = false;
  let retry = 0;
  let topicCalls = [];
  let hooks = {};
  let channel = null;

  const fail = (error, status) => Object.assign(new Error(error.message), { offline: !status || status >= 500 || status === 429, status });
  const run = async (query) => {
    const { data, error, status } = await query;
    if (error) throw fail(error, status);
    return data;
  };
  // Supabase bir istekte en çok 1000 satır verir.
  const all = async (make) => {
    const rows = [];
    for (;;) {
      const page = await run(make().range(rows.length, rows.length + PAGE - 1));
      rows.push(...page);
      if (page.length < PAGE) return rows;
    }
  };

  // ---------- Okuma ----------

  const links = new Map();
  const signPhotos = async (paths) => {
    const soon = Date.now() + 36e5;
    const missing = paths.filter((p) => !(links.get(p)?.until > soon));
    for (let i = 0; i < missing.length; i += 200) {
      const { data } = await api.storage.from("mistakes").createSignedUrls(missing.slice(i, i + 200), 86400);
      data?.forEach((x) => { if (x.signedUrl) links.set(x.path, { url: x.signedUrl, until: Date.now() + 864e5 }); });
    }
  };

  const level = (e, n) => ({ d: e[`s${n}_d`], y: e[`s${n}_y`] });
  const sumCounts = (results) => results.reduce((sum, { counts: c }) => {
    [3, 2, 1].forEach((n) => { sum[n].d += c[n].d; sum[n].y += c[n].y; });
    sum[0] += c[0];
    return sum;
  }, { 3: { d: 0, y: 0 }, 2: { d: 0, y: 0 }, 1: { d: 0, y: 0 }, 0: 0 });

  const load = async (since) => {
    const table = (name, columns, ...order) => () => order.reduce((q, column) => q.order(column), api.from(name).select(columns));
    const recent = (make, column) => () => (since ? make().gte(column, since) : make());
    const raw = await Promise.all([
      all(table("profiles", "*", "full_name", "id")),
      all(() => api.from("coach_students").select("coach_id,student_id").eq("active", true).order("student_id")),
      all(table("topic_lists", "*", "subject")),
      all(recent(table("entries", "*", "day", "created_at", "id"), "day")),
      all(recent(table("days", "*", "day", "student_id"), "day")),
      all(table("finished_topics", "*", "student_id", "subject", "topic")),
      all(table("exams", "id,student_id,name,kind,held_on,exam_results(results)", "held_on", "id")),
      all(table("reports", "*", "start", "student_id", "kind")),
      all(table("mistakes", "*", "created_at", "id")),
      all(table("messages", "*", "created_at", "id")),
      all(table("auto_rules", "*", "kind")),
    ]);
    const [profiles, pairs, topics, entries, days, finished, exams, reports, mistakes, messages, rules] = raw;
    await signPhotos(mistakes.map((m) => m.photo).filter(Boolean));

    const coachOf = Object.fromEntries(pairs.map((p) => [p.student_id, p.coach_id]));
    const db = {
      coaches: profiles.filter((p) => p.role === "coach").map((p) => ({ id: p.id, name: p.full_name, title: p.title, username: p.username, manager: p.manager })),
      students: profiles.filter((p) => p.role === "student" && !p.left_on).map((p) => ({ id: p.id, name: p.full_name, username: p.username, grade: p.grade, branch: p.branch, photoDays: p.photo_days, coachId: coachOf[p.id] })),
      left: profiles.filter((p) => p.left_on).map((p) => ({ id: p.id, name: p.full_name, username: p.username, grade: p.grade, branch: p.branch, photoDays: p.photo_days, coachId: p.left_coach, leftOn: p.left_on })),
      topics: Object.fromEntries(topics.map((t) => [t.subject, t.topics])),
      entries: entries.map((e) => ({ id: e.id, studentId: e.student_id, date: e.day, subject: e.subject, topic: e.topic, counts: { 3: level(e, 3), 2: level(e, 2), 1: level(e, 1), 0: e.blank } })),
      days: Object.fromEntries(days.map((d) => [`${d.student_id}|${d.day}`, { status: d.status, note: d.note }])),
      finished: {},
      exams: exams.map((e) => {
        const results = e.exam_results?.results ?? null;
        return { id: e.id, studentId: e.student_id, name: e.name, kind: e.kind, date: e.held_on, results, counts: results && sumCounts(results) };
      }),
      reports: reports.map((r) => ({ studentId: r.student_id, kind: r.kind, start: r.start, note: r.note, sent: Boolean(r.sent_at), sentAt: r.sent_at, data: r.data })),
      mistakes: mistakes.map((m) => ({ id: m.id, studentId: m.student_id, date: m.added_on, subject: m.subject, topic: m.topic, level: m.level, reason: m.reason, answer: m.answer, every: m.every, due: m.due, learned: Boolean(m.learned_on), learnedOn: m.learned_on || "", history: m.history, path: m.photo, photoGone: !m.photo, photo: m.photo ? links.get(m.photo)?.url || "data:," : "" })),
      messages: messages.map((m) => ({ id: m.id, studentId: m.student_id, coachId: m.coach_id, from: m.author_id, text: m.body, ...(m.card && { card: m.card }), auto: m.auto, at: Date.parse(m.created_at), readAt: m.read_at })),
      reads: {},
    };
    db.students.forEach((s) => { db.finished[s.id] = {}; });
    finished.forEach((f) => { (db.finished[f.student_id] ||= {})[`${f.subject}|${f.topic}`] = f.finished_on; });
    db.messages.filter((m) => m.readAt).forEach((m) => {
      const reader = m.from === m.studentId ? m.coachId : m.studentId;
      (db.reads[reader] ||= {})[m.studentId] = m.at;
    });
    [...db.coaches, ...db.students].forEach((p) => { db.reads[p.id] ||= {}; });
    const mine = db.coaches.find((c) => c.id === me);
    if (mine && rules.length) {
      mine.auto = Object.fromEntries(rules.map((r) => [r.kind, { on: r.enabled, time: r.send_at.slice(0, 5), text: r.body, from: r.starts_on }]));
      mine.autoSkip = rules[0].skip_written;
    }
    return { db, seen: JSON.stringify(raw) };
  };

  // ---------- Yazma ----------

  // Sıra önemli: sınav satırı sonucundan önce yazılır.
  const TABLES = {
    profiles: { key: ["id"], updateOnly: true },
    exams: { key: ["id"], insertOnly: true },
    exam_results: { key: ["exam_id"] },
    entries: { key: ["id"] },
    days: { key: ["student_id", "day"] },
    finished_topics: { key: ["student_id", "subject", "topic"] },
    mistakes: { key: ["id"] },
    reports: { key: ["student_id", "kind", "start"] },
    auto_rules: { key: ["coach_id", "kind"] },
    messages: { key: ["id"], insertOnly: true },
  };

  // Yalnız bu kullanıcının yazabildiği satırlar.
  const rowsOf = (db) => {
    const out = new Map();
    const put = (table, row) => out.set(`${table}|${TABLES[table].key.map((k) => row[k]).join("|")}`, { table, row, text: JSON.stringify(row) });
    const student = db.students.find((s) => s.id === me);
    db.exams.forEach((e) => {
      put("exams", { id: e.id, student_id: e.studentId, name: e.name, kind: e.kind, held_on: e.date });
      if (student && e.results) put("exam_results", { exam_id: e.id, results: e.results });
    });
    db.messages.filter((m) => m.from === me && !m.auto).forEach((m) => put("messages", { id: m.id, coach_id: m.coachId, student_id: m.studentId, body: m.text, card: m.card ?? null }));
    if (student) {
      put("profiles", { id: me, photo_days: student.photoDays });
      db.entries.forEach((e) => put("entries", { id: e.id, student_id: me, day: e.date, subject: e.subject, topic: e.topic, s3_d: e.counts[3].d, s3_y: e.counts[3].y, s2_d: e.counts[2].d, s2_y: e.counts[2].y, s1_d: e.counts[1].d, s1_y: e.counts[1].y, blank: e.counts[0] }));
      Object.entries(db.days).forEach(([key, d]) => put("days", { student_id: me, day: key.split("|")[1], status: d.status, note: d.note }));
      Object.entries(db.finished[me] || {}).forEach(([key, date]) => {
        const [subject, topic] = key.split("|");
        put("finished_topics", { student_id: me, subject, topic, finished_on: date });
      });
      db.mistakes.forEach((m) => put("mistakes", { id: m.id, student_id: me, added_on: m.date, subject: m.subject, topic: m.topic, level: m.level, reason: m.reason, answer: m.answer, photo: m.photoGone ? null : m.path || `${me}/${m.id}.jpg`, every: m.every, due: m.due, learned_on: m.learned ? m.learnedOn : null, history: m.history }));
      return out;
    }
    db.reports.forEach((r) => {
      if (r.sent) r.sentAt ||= new Date().toISOString();
      put("reports", { student_id: r.studentId, kind: r.kind, start: r.start, note: r.note, data: r.sent ? r.data : null, sent_at: r.sent ? r.sentAt : null });
    });
    const coach = db.coaches.find((c) => c.id === me);
    Object.entries(coach?.auto || {}).forEach(([kind, r]) => put("auto_rules", { coach_id: me, kind, enabled: r.on, send_at: r.time, body: r.text, starts_on: r.from, skip_written: coach.autoSkip ?? true }));
    return out;
  };

  const readsOf = (db) => db.messages.filter((m) => m.from !== me && !m.readAt && m.at <= (db.reads[me]?.[m.studentId] ?? 0));

  const uploadPhotos = async (db, keys) => {
    for (const m of db.mistakes.filter((x) => !x.path && !x.photoGone && keys.has(`mistakes|${x.id}`))) {
      const path = `${me}/${m.id}.jpg`;
      const file = await (await fetch(m.photo)).blob();
      const { error } = await api.storage.from("mistakes").upload(path, file, { contentType: "image/jpeg" });
      // Bağlantı yükleme bittikten sonra koptuysa dosya zaten oradadır.
      if (error && !/exists/i.test(error.message)) throw fail(error, Number(error.statusCode || error.status));
      m.path = path;
    }
  };

  const writeChanges = async () => {
    const db = current;
    while (topicCalls.length) {
      await run(api.rpc("save_topics", topicCalls[0]));
      topicCalls.shift();
    }
    const now = rowsOf(db);
    const gone = [...saved].filter(([key]) => !now.has(key));
    const changed = [...now].filter(([key, x]) => saved.get(key)?.text !== x.text && !(TABLES[x.table].insertOnly && saved.has(key)));

    for (const [key, { table, row }] of gone) {
      await run(TABLES[table].key.reduce((q, k) => q.eq(k, row[k]), api.from(table).delete()));
      saved.delete(key);
    }
    await uploadPhotos(db, new Set(changed.map(([key]) => key)));
    for (const [table, { key, insertOnly, updateOnly }] of Object.entries(TABLES)) {
      const group = changed.filter(([, x]) => x.table === table);
      for (let i = 0; i < group.length; i += 200) {
        const part = group.slice(i, i + 200);
        const rows = part.map(([, x]) => x.row);
        if (updateOnly) await run(api.from(table).update({ photo_days: rows[0].photo_days }).eq("id", me));
        else await run(api.from(table).upsert(rows, { onConflict: key.join(","), ignoreDuplicates: Boolean(insertOnly) }));
        part.forEach(([k, x]) => saved.set(k, x));
      }
    }
    const read = readsOf(db);
    if (read.length) {
      const at = new Date().toISOString();
      for (let i = 0; i < read.length; i += 100) await run(api.from("messages").update({ read_at: at }).in("id", read.slice(i, i + 100).map((m) => m.id)));
      read.forEach((m) => { m.readAt = at; });
    }
  };

  const push = async () => {
    if (writing || !me) return;
    writing = true;
    clearTimeout(retry);
    retry = 0;
    try {
      let done;
      do { done = edits; await writeChanges(); } while (done !== edits);
      hooks.saved?.();
    } catch (error) {
      if (error.offline) {
        hooks.offline?.();
        retry = setTimeout(push, 5000);
      } else {
        console.error(error);
        topicCalls = [];
        hooks.refused?.();
        lastSeen = "";
        edits = 0;
        setTimeout(refresh);
      }
    } finally { writing = false; }
  };
  const pending = () => writing || Boolean(retry);
  let calling = 0;
  let line = Promise.resolve();

  const mine = (db) => db.students.filter((s) => s.coachId === me).map((s) => s.id).sort().join();
  let loadedFor = "";
  const adopt = ({ db, seen }) => {
    current = db;
    loadedFor = mine(db);
    saved = rowsOf(db);
    lastSeen = seen;
    return db;
  };

  let refreshing = false;
  const refresh = async () => {
    if (refreshing || pending() || calling || !me) return;
    refreshing = true;
    const before = edits;
    const since = iso(addDays(new Date(), -RECENT_DAYS));
    try {
      let fresh = await load(since);
      // Öğretmene yeni öğrenci geçtiyse onun eski kayıtları da gerekir.
      const whole = fresh.seen !== lastSeen && mine(fresh.db) !== loadedFor;
      if (whole) fresh = await load();
      // Okurken yeni bir değişiklik yapıldıysa sunucudan gelen eski kalır, atılır.
      if (!me || edits !== before || pending() || calling || fresh.seen === lastSeen) return;
      if (![...fresh.db.coaches, ...fresh.db.students].some((p) => p.id === me)) { hooks.closed?.(); return; }
      if (!whole) fresh.db.entries.unshift(...current.entries.filter((e) => e.date < since));
      if (!whole) fresh.db.days = { ...Object.fromEntries(Object.entries(current.days).filter(([key]) => key.split("|")[1] < since)), ...fresh.db.days };
      hooks.fresh?.(adopt(fresh));
    } catch (error) {
      if (!error.offline) throw error;
    } finally { refreshing = false; }
  };

  // ---------- Oturum ----------

  const emailOf = (username) => `${username}@ozelim.invalid`;
  const open = async (userId) => {
    me = userId;
    try {
      const fresh = await load();
      const known = [...fresh.db.coaches, ...fresh.db.students].some((p) => p.id === me);
      if (!known) { await signOut(); return null; }
      let soon = 0;
      channel = api.channel("sohbet").on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => { clearTimeout(soon); soon = setTimeout(refresh, 400); }).subscribe();
      return { userId, db: adopt(fresh) };
    } catch (error) {
      me = null;
      throw error;
    }
  };
  const resume = async () => {
    const { data: { session } } = await api.auth.getSession();
    return session ? open(session.user.id) : null;
  };
  const signIn = async (username, password) => {
    const { data, error } = await api.auth.signInWithPassword({ email: emailOf(username), password });
    if (error?.code === "user_banned") return null;
    if (error) throw fail(error, error.status);
    return open(data.user.id);
  };
  const signOut = async () => {
    me = null;
    clearTimeout(retry);
    [current, saved, lastSeen, retry, topicCalls] = [null, new Map(), "", 0, []];
    if (channel) api.removeChannel(channel);
    channel = null;
    await api.auth.signOut({ scope: "local" });
  };

  // Hesap açma ve şifre değiştirme sunucuda yapılır; bkz. supabase/functions/hesap.
  const askServer = async (body) => {
    const { data, error } = await api.functions.invoke("hesap", { body });
    if (!error) return data;
    if (error.context?.status === 401 && me) hooks.closed?.();
    const answer = await error.context?.json?.().catch(() => null);
    throw new Error(answer?.error || "Bağlantı kurulamadı. Yeniden dene.");
  };
  // İstekler sırayla gider: öğrencisi taşınıp hemen silinen öğretmen gibi işler birbirine bağlıdır.
  const account = (body) => {
    calling++;
    edits++;
    const answer = line.then(() => askServer(body));
    line = answer.catch(() => {}).then(async () => {
      calling--;
      while (refreshing) await new Promise((next) => setTimeout(next, 100));
      lastSeen = "";
      // Kendi şifresini değiştirenin oturumu kapanmıştır, okuyacak bir şey kalmaz.
      if (body.id !== me || !body.password) refresh();
    });
    return answer;
  };

  // Şifresi değiştirilen ya da silinen kişinin oturumu yenilenemez; açık ekran da kapanır.
  api.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT" && me) hooks.closed?.(); });

  setInterval(() => { if (!document.hidden) refresh(); }, 180000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
  window.addEventListener("online", () => { if (retry) push(); else refresh(); });
  window.addEventListener("beforeunload", (event) => { if (pending() || calling) event.preventDefault(); });

  return {
    resume, signIn, signOut, account,
    pending: () => pending() || calling > 0,
    on: (more) => { hooks = more; },
    save: () => { edits++; push(); },
    topics: (list_subject, list, old_name = null, new_name = null) => { topicCalls.push({ list_subject, list, old_name, new_name }); },
  };
})();
