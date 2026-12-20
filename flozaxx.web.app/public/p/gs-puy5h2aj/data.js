"use strict";

// Kurum adları, ücretler ve kişiler temsilidir; hiçbir kurumla anlaşma olduğu anlamına gelmez.
const SEED = {
  universities: [
    { id: "u1", name: "Boğazkent Üniversitesi", country: "TR", city: "İstanbul", url: "https://example.edu/bogazkent", contract: "Görüşülüyor", rate: 0.2, routing: "portal" },
    { id: "u2", name: "Körfezkent Üniversitesi", country: "TR", city: "İzmir", url: "https://example.edu/korfezkent", contract: "Görüşülüyor", rate: 0.18, routing: "email" },
    { id: "u3", name: "Bilgekent Üniversitesi", country: "TR", city: "Ankara", url: "https://example.edu/bilgekent", contract: "Aday", rate: 0.15, routing: "portal" },
    { id: "u4", name: "Rheinufer University of Applied Sciences", country: "DE", city: "Köln", url: "https://example.edu/rheinufer", contract: "Aday", rate: 0.15, routing: "api" },
    { id: "u5", name: "Hafenstadt Technical University", country: "DE", city: "Hamburg", url: "https://example.edu/hafenstadt", contract: "Aday", rate: 0.12, routing: "partner" },
  ],

  programs: [
    { id: "p1", uni: "u1", name: "Bilgisayar Mühendisliği", field: "bilgisayar", degree: "BSc", lang: "EN", years: 4, fee: 6500, cur: "USD", deposit: 1000, scholarship: 25, ielts: 6.0, intakes: ["2027 Güz", "2028 Bahar"], source: "Üniversite Excel", verified: "2026-11-12" },
    { id: "p2", uni: "u1", name: "İşletme", field: "isletme", degree: "BSc", lang: "EN", years: 4, fee: 5200, cur: "USD", deposit: 1000, scholarship: 50, ielts: 5.5, intakes: ["2027 Güz"], source: "Üniversite Excel", verified: "2026-11-12" },
    { id: "p3", uni: "u1", name: "Veri Bilimi", field: "veri", degree: "MSc", lang: "EN", years: 2, fee: 7800, cur: "USD", deposit: 1500, scholarship: 0, ielts: 6.5, intakes: ["2027 Güz", "2028 Bahar"], source: "Resmi sayfa", verified: "2026-10-03" },
    { id: "p4", uni: "u2", name: "Psikoloji", field: "psikoloji", degree: "BSc", lang: "TR", years: 4, fee: 4100, cur: "USD", deposit: 500, scholarship: 25, ielts: null, intakes: ["2027 Güz"], source: "Üniversite Excel", verified: "2026-09-20" },
    { id: "p5", uni: "u2", name: "Mimarlık", field: "mimarlik", degree: "BSc", lang: "EN", years: 5, fee: 6900, cur: "USD", deposit: 1000, scholarship: 0, ielts: null, intakes: ["2027 Güz"], source: "Resmi sayfa", verified: "2025-06-14" },
    { id: "p6", uni: "u2", name: "Uluslararası Ticaret", field: "isletme", degree: "MSc", lang: "EN", years: 2, fee: 4800, cur: "USD", deposit: 800, scholarship: 50, ielts: 6.0, intakes: ["2027 Güz", "2028 Bahar"], source: "Üniversite Excel", verified: "2026-11-30" },
    { id: "p7", uni: "u3", name: "Tıp", field: "tip", degree: "MD", lang: "EN", years: 6, fee: 24000, cur: "USD", deposit: 5000, scholarship: 0, ielts: 6.5, intakes: ["2027 Güz"], source: "Resmi sayfa", verified: "2026-08-18" },
    { id: "p8", uni: "u3", name: "Makine Mühendisliği", field: "muhendislik", degree: "BSc", lang: "TR", years: 4, fee: 3600, cur: "USD", deposit: 500, scholarship: 25, ielts: null, intakes: ["2027 Güz"], source: "Üniversite Excel", verified: "2026-10-27" },
    { id: "p9", uni: "u4", name: "International Business", field: "isletme", degree: "BSc", lang: "EN", years: 3.5, fee: 9800, cur: "EUR", deposit: 2000, scholarship: 10, ielts: 6.0, intakes: ["2027 Güz", "2028 Bahar"], source: "Üniversite API", verified: "2026-12-01" },
    { id: "p10", uni: "u4", name: "Computer Science", field: "bilgisayar", degree: "BSc", lang: "EN", years: 3.5, fee: 11400, cur: "EUR", deposit: 2000, scholarship: 0, ielts: 6.5, intakes: ["2027 Güz"], source: "Üniversite API", verified: "2026-12-01" },
    { id: "p11", uni: "u4", name: "Wirtschaftsinformatik", field: "bilgisayar", degree: "BSc", lang: "DE", years: 3.5, fee: 8900, cur: "EUR", deposit: 2000, scholarship: 0, ielts: null, intakes: ["2027 Güz"], source: "Üniversite API", verified: "2026-12-01" },
    { id: "p12", uni: "u5", name: "Mechanical Engineering", field: "muhendislik", degree: "BSc", lang: "EN", years: 3, fee: 12900, cur: "EUR", deposit: 2500, scholarship: 15, ielts: 6.5, intakes: ["2027 Güz"], source: "Partner listesi", verified: "2026-11-05" },
    { id: "p13", uni: "u5", name: "Data Engineering", field: "veri", degree: "MSc", lang: "EN", years: 2, fee: 14500, cur: "EUR", deposit: 2500, scholarship: 0, ielts: 6.5, intakes: ["2027 Güz", "2028 Bahar"], source: "Partner listesi", verified: "2026-11-05" },
    { id: "p14", uni: "u5", name: "Logistics Management", field: "isletme", degree: "MSc", lang: "EN", years: 2, fee: 11200, cur: "EUR", deposit: 2500, scholarship: 20, ielts: null, intakes: ["2027 Güz"], source: "Partner listesi", verified: "2026-11-05" },
  ],

  agencies: [
    { id: "a1", name: "Atlas Eğitim Danışmanlık", city: "Bakü" },
    { id: "a2", name: "Nova Study Agency", city: "Taşkent" },
  ],

  // s1 doğrudan başvuran öğrencidir (öğrenci ekranının kendisi); diğerleri acentelere bağlı.
  students: [
    { id: "s1", name: "Elif Kaya", nationality: "Azerbaycan", email: "elif@example.com", agency: null },
    { id: "s2", name: "Rauf Məmmədov", nationality: "Azerbaycan", email: "rauf@example.com", agency: "a1" },
    { id: "s3", name: "Leyla Hüseynova", nationality: "Azerbaycan", email: "leyla@example.com", agency: "a1" },
    { id: "s4", name: "Aziz Karimov", nationality: "Özbekistan", email: "aziz@example.com", agency: "a2" },
    { id: "s5", name: "Malika Yusupova", nationality: "Özbekistan", email: "malika@example.com", agency: "a2" },
    { id: "s6", name: "Nigar Əliyeva", nationality: "Azerbaycan", email: "nigar@example.com", agency: "a1" },
  ],

  applications: [
    { id: "GS-2026-0001", student: "s2", program: "p1", intake: "2027 Güz", stage: "registered", routing: "portal", extRef: "BKU-INT-88412", crmId: "a0X5g00000Tq01", created: "2026-07-02",
      docs: { passport: "pasaport.pdf", diploma: "diploma.pdf", language: "ielts_6.5.pdf", cv: "cv.pdf" },
      history: [["created", "2026-07-02", "Acente"], ["docs", "2026-07-04", "Operasyon"], ["review", "2026-07-05", "Operasyon"], ["submitted", "2026-07-08", "Operasyon"], ["uni_review", "2026-07-10", "Üniversite"], ["accepted", "2026-08-01", "Üniversite"], ["deposit", "2026-08-09", "Operasyon"], ["visa", "2026-08-20", "Operasyon"], ["registered", "2026-09-15", "Üniversite"]] },
    { id: "GS-2026-0002", student: "s4", program: "p9", intake: "2027 Güz", stage: "comm_received", routing: "api", extRef: "RU-2027-00317", crmId: "a0X5g00000Tq02", created: "2026-06-11",
      docs: { passport: "passport.pdf", diploma: "diploma.pdf", language: "ielts.pdf", cv: "cv.pdf" },
      history: [["created", "2026-06-11", "Acente"], ["docs", "2026-06-12", "Operasyon"], ["review", "2026-06-13", "Operasyon"], ["submitted", "2026-06-13", "Operasyon"], ["uni_review", "2026-06-14", "Üniversite"], ["accepted", "2026-07-02", "Üniversite"], ["deposit", "2026-07-15", "Operasyon"], ["visa", "2026-08-02", "Operasyon"], ["registered", "2026-09-28", "Üniversite"], ["comm_eligible", "2026-10-10", "Operasyon"], ["comm_received", "2026-11-22", "Operasyon"]] },
    { id: "GS-2026-0003", student: "s3", program: "p6", intake: "2027 Güz", stage: "accepted", routing: "email", extRef: "KKU-0912", crmId: "a0X5g00000Tq03", created: "2026-10-14",
      docs: { passport: "pasaport.pdf", diploma: "lisans_diploma.pdf", language: "toefl.pdf", cv: "cv.pdf", letter: "niyet.pdf" },
      history: [["created", "2026-10-14", "Acente"], ["docs", "2026-10-15", "Operasyon"], ["review", "2026-10-16", "Operasyon"], ["submitted", "2026-10-18", "Operasyon"], ["uni_review", "2026-10-21", "Üniversite"], ["accepted", "2026-11-28", "Üniversite"]] },
    { id: "GS-2026-0004", student: "s1", program: "p10", intake: "2027 Güz", stage: "uni_review", routing: "api", extRef: "RU-2027-00502", crmId: "a0X5g00000Tq04", created: "2026-11-20",
      docs: { passport: "pasaport.pdf", diploma: "lise_diploma.pdf", language: "ielts_7.pdf", cv: "cv.pdf" },
      history: [["created", "2026-11-20", "Öğrenci"], ["docs", "2026-11-22", "Operasyon"], ["review", "2026-11-23", "Operasyon"], ["submitted", "2026-11-25", "Operasyon"], ["uni_review", "2026-11-27", "Üniversite"]] },
    { id: "GS-2026-0005", student: "s5", program: "p12", intake: "2027 Güz", stage: "review", routing: null, extRef: "", crmId: "a0X5g00000Tq05", created: "2026-12-09",
      docs: { passport: "passport.pdf", diploma: "diploma.pdf", language: "ielts.pdf", cv: "cv.pdf" },
      history: [["created", "2026-12-09", "Acente"], ["docs", "2026-12-11", "Operasyon"], ["review", "2026-12-12", "Operasyon"]] },
    { id: "GS-2026-0006", student: "s6", program: "p3", intake: "2028 Bahar", stage: "created", routing: null, extRef: "", crmId: "a0X5g00000Tq06", created: "2026-12-15",
      docs: { passport: "pasaport.pdf", diploma: "lisans_diploma.pdf" },
      history: [["created", "2026-12-15", "Acente"]] },
    { id: "GS-2026-0007", student: "s2", program: "p13", intake: "2028 Bahar", stage: "missing", routing: null, extRef: "", crmId: "a0X5g00000Tq07", created: "2026-12-03",
      docs: { passport: "pasaport.pdf", diploma: "diploma.pdf", cv: "cv.pdf" },
      history: [["created", "2026-12-03", "Acente"], ["missing", "2026-12-05", "Operasyon", "Dil belgesi ve niyet mektubu eksik."]] },
    { id: "GS-2026-0008", student: "s4", program: "p4", intake: "2027 Güz", stage: "rejected", routing: "email", extRef: "KKU-0877", crmId: "a0X5g00000Tq08", created: "2026-09-01",
      docs: { passport: "passport.pdf", diploma: "diploma.pdf", cv: "cv.pdf" },
      history: [["created", "2026-09-01", "Acente"], ["docs", "2026-09-02", "Operasyon"], ["review", "2026-09-03", "Operasyon"], ["submitted", "2026-09-05", "Operasyon"], ["uni_review", "2026-09-08", "Üniversite"], ["rejected", "2026-09-30", "Üniversite", "Türkçe yeterlik belgesi gerekli."]] },
    { id: "GS-2026-0009", student: "s3", program: "p2", intake: "2027 Güz", stage: "submitted", routing: "portal", extRef: "BKU-INT-90105", crmId: "a0X5g00000Tq09", created: "2026-12-01",
      docs: { passport: "pasaport.pdf", diploma: "diploma.pdf", language: "ielts.pdf", cv: "cv.pdf" },
      history: [["created", "2026-12-01", "Acente"], ["docs", "2026-12-02", "Operasyon"], ["review", "2026-12-04", "Operasyon"], ["submitted", "2026-12-06", "Operasyon"]] },
  ],

  priceQueue: [
    { id: "q1", program: "p5", oldFee: 6900, newFee: 7400, source: "Resmi sayfa (haftalık izleme)", detected: "2026-12-14" },
    { id: "q2", program: "p12", oldFee: 12900, newFee: 12500, source: "Partner listesi v2027.2", detected: "2026-12-17" },
  ],

  log: [
    { id: "l1", flow: "University Sync", at: "2026-12-17 03:00", ok: true, msg: "Hafenstadt: 1 ücret farkı bulundu, onaya gönderildi." },
    { id: "l2", flow: "Status Sync", at: "2026-12-16 14:22", ok: false, msg: "CRM bağlantısı zaman aşımına uğradı (GS-2026-0004).", app: "GS-2026-0004" },
    { id: "l3", flow: "New Application", at: "2026-12-15 10:41", ok: true, msg: "GS-2026-0006: doğrulama ✓, mükerrer kontrol ✓, CRM upsert ✓" },
    { id: "l4", flow: "Follow-up", at: "2026-12-15 09:00", ok: true, msg: "GS-2026-0007 için 'eksik belge' hatırlatma görevi açıldı." },
    { id: "l5", flow: "University Sync", at: "2026-12-14 03:00", ok: true, msg: "Körfezkent: 1 ücret farkı bulundu, onaya gönderildi." },
    { id: "l6", flow: "Commission", at: "2026-11-22 16:05", ok: true, msg: "GS-2026-0002 tahsilat teyidi kaydedildi." },
  ],
};

const STAGES = {
  created: { label: "Başvuru oluşturuldu", group: 0 },
  missing: { label: "Eksik belge", group: 1, warn: true },
  docs: { label: "Belgeler alındı", group: 1 },
  review: { label: "İç inceleme", group: 1 },
  submitted: { label: "Üniversiteye gönderildi", group: 2 },
  uni_review: { label: "Üniversite değerlendiriyor", group: 2 },
  accepted: { label: "Kabul", group: 3 },
  deposit: { label: "Depozito ödendi", group: 3 },
  visa: { label: "Vize süreci", group: 4 },
  registered: { label: "Kayıt tamamlandı", group: 4 },
  comm_eligible: { label: "Komisyon hak edildi", group: 5 },
  comm_received: { label: "Komisyon tahsil edildi", group: 5 },
  comm_paid: { label: "Acente ödemesi yapıldı", group: 5 },
  rejected: { label: "Reddedildi", group: -1, bad: true },
};

const STAGE_GROUPS = ["Oluşturuldu", "Belgeler ve inceleme", "Üniversitede", "Kabul ve depozito", "Vize ve kayıt", "Komisyon"];

// Sıradaki aşama; "submitted" adımı ayrıca teslim teyidi ister.
const NEXT = {
  created: "docs", missing: "docs", docs: "review", review: "submitted", submitted: "uni_review",
  uni_review: "accepted", accepted: "deposit", deposit: "visa", visa: "registered",
  registered: "comm_eligible", comm_eligible: "comm_received", comm_received: "comm_paid",
};

const ROUTING = {
  portal: "Acente portalı",
  api: "Üniversite API",
  email: "Güvenli e-posta",
  partner: "Yetkili partner",
};

const DEGREES = { BSc: "Lisans", MSc: "Yüksek lisans", MD: "Tıp (6 yıl)" };
const LANGS = { EN: "İngilizce", TR: "Türkçe", DE: "Almanca" };
const COUNTRIES = { TR: "Türkiye", DE: "Almanya" };

const DOCS = {
  passport: "Pasaport",
  diploma: "Diploma ve transkript",
  language: "Dil belgesi (IELTS / TOEFL)",
  cv: "Özgeçmiş",
  letter: "Niyet mektubu",
};

const FLOWS = [
  { name: "University Sync", trigger: "Haftalık", does: "İzinli kaynaktan al, farkı çıkar, onaya gönder." },
  { name: "New Application", trigger: "Webhook", does: "Doğrula, mükerrer kontrolü, CRM upsert." },
  { name: "Document Check", trigger: "Belge yükleme", does: "Zorunlu belge kontrolü, insan incelemesi." },
  { name: "Submission", trigger: "Operasyon onayı", does: "Üniversite yöntemine göre yönlendir." },
  { name: "Status Sync", trigger: "CRM değişikliği", does: "Öğrenci ve acente ekranını güncelle." },
  { name: "Follow-up", trigger: "Süre aşımı", does: "Operasyon görevi oluştur." },
  { name: "Commission", trigger: "Kayıt ve tahsilat teyidi", does: "Hak ediş hesabı ve onay." },
];

// Temsili kur: yalnızca AI danışmanın bütçe karşılaştırması için.
const TO_EUR = { EUR: 1, USD: 0.92, TRY: 0.026 };
