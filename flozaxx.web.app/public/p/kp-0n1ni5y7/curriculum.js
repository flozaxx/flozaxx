"use strict";

// Taslak konu listesi. Müfredat yüzdesinde her konu eşit sayılır; gerçek sürümden önce koç onaylayacak.
window.KP_CURRICULUM = (() => {
  const LGS = {
    "Matematik": "Çarpanlar ve katlar|Üslü ifadeler|Kareköklü ifadeler|Veri analizi|Basit olayların olma olasılığı|Cebirsel ifadeler ve özdeşlikler|Doğrusal denklemler|Eşitsizlikler|Üçgenler|Eşlik ve benzerlik|Dönüşüm geometrisi|Geometrik cisimler",
    "Türkçe": "Sözcükte anlam|Cümlede anlam|Paragrafta anlam|Fiilimsiler|Cümlenin ögeleri|Fiilde çatı|Cümle türleri|Yazım kuralları|Noktalama işaretleri|Anlatım bozuklukları|Metin türleri ve söz sanatları|Sözel mantık",
    "Fen Bilimleri": "Mevsimler ve iklim|DNA ve genetik kod|Basınç|Periyodik sistem|Kimyasal tepkimeler|Asitler ve bazlar|Isı ve öz ısı|Basit makineler|Enerji dönüşümleri ve çevre bilimi|Elektrik yükleri ve elektrik enerjisi",
    "İnkılap Tarihi": "Bir kahraman doğuyor|Milli uyanış|Genelgeler ve kongreler|Ya istiklal ya ölüm|Atatürkçülük ve çağdaşlaşan Türkiye|Demokratikleşme çabaları|Atatürk dönemi dış politika|Atatürk'ün ölümü ve sonrası",
    "İngilizce": "Friendship|Teen Life|In the Kitchen|On the Phone|The Internet|Adventures|Tourism|Chores|Science|Natural Forces",
    "Din Kültürü": "Kader inancı|Ayetel Kürsi|Zekât ve sadaka|Din ve hayat|Hz. Muhammed'in örnekliği|Kur'an-ı Kerim ve özellikleri",
  };

  const TYT = {
    "TYT Türkçe": "Sözcükte anlam|Cümlede anlam|Paragraf|Ses bilgisi|Yazım kuralları|Noktalama işaretleri|Sözcükte yapı|Sözcük türleri|İsim ve sıfat tamlamaları|Fiiller ve ek fiil|Fiilimsiler|Cümlenin ögeleri|Cümle ögelerinde vurgu|Cümle ögelerinde ara söz|Fiilde çatı|Cümle türleri|Anlatım bozuklukları",
    "TYT Matematik": "Temel kavramlar|Sayı basamakları|Bölme ve bölünebilme|EBOB ve EKOK|Rasyonel sayılar|Basit eşitsizlikler|Mutlak değer|Üslü sayılar|Köklü sayılar|Çarpanlara ayırma|Oran ve orantı|Denklem çözme|Problemler|Mantık|Kümeler|Fonksiyonlar|Polinomlar|Permütasyon ve kombinasyon|Olasılık|Veri ve istatistik",
    "TYT Geometri": "Doğruda ve üçgende açılar|Özel üçgenler|Açıortay ve kenarortay|Üçgende alan ve benzerlik|Çokgenler ve dörtgenler|Özel dörtgenler|Çember ve daire|Katı cisimler|Analitik geometri",
    "TYT Fizik": "Fizik bilimine giriş|Madde ve özellikleri|Hareket ve kuvvet|İş, güç ve enerji|Isı, sıcaklık ve genleşme|Basınç|Kaldırma kuvveti|Elektrostatik|Elektrik akımı ve manyetizma|Dalgalar|Optik",
    "TYT Kimya": "Kimya bilimi|Atom ve periyodik sistem|Kimyasal türler arası etkileşimler|Maddenin halleri|Kimyanın temel kanunları|Mol kavramı|Kimyasal hesaplamalar|Karışımlar|Asitler, bazlar ve tuzlar|Kimya her yerde",
    "TYT Biyoloji": "Canlıların ortak özellikleri|Canlıların temel bileşenleri|Hücre|Canlıların sınıflandırılması|Mitoz ve mayoz|Kalıtım|Ekosistem ekolojisi|Güncel çevre sorunları",
    "TYT Tarih": "Tarih ve zaman|İlk ve Orta Çağlarda Türk dünyası|İslam medeniyetinin doğuşu|Türklerin İslamiyeti kabulü|Beylikten devlete Osmanlı|Dünya gücü Osmanlı|Değişim çağında Osmanlı|Uluslararası ilişkilerde denge|XX. yüzyıl başlarında Osmanlı|Milli Mücadele|Atatürkçülük ve Türk inkılabı",
    "TYT Coğrafya": "Doğa ve insan|Dünya'nın şekli ve hareketleri|Harita bilgisi|İklim bilgisi|İç ve dış kuvvetler|Su, toprak ve bitkiler|Nüfus ve göç|Yerleşme|Ekonomik faaliyetler|Bölgeler ve ulaşım|Doğal afetler ve çevre",
    "TYT Felsefe": "Felsefeyi tanıma|Bilgi felsefesi|Varlık felsefesi|Ahlak felsefesi|Sanat felsefesi|Din felsefesi|Siyaset felsefesi|Bilim felsefesi",
    "TYT Din Kültürü": "Bilgi ve inanç|Din ve İslam|İslam ve ibadet|Gençlik ve değerler|Hz. Muhammed'in hayatı|İslam düşüncesinde yorumlar",
  };

  const AYT = {
    "AYT Matematik": "Fonksiyonlarda uygulamalar|Polinomlar|İkinci dereceden denklemler|Parabol|Eşitsizlikler|Trigonometri|Logaritma|Diziler|Limit ve süreklilik|Türev|İntegral|Permütasyon|Kombinasyon|Binom|Olasılık|Doğrunun ve çemberin analitiği",
    "AYT Fizik": "Vektörler|Kuvvet, tork ve denge|Kütle merkezi|Newton'un hareket yasaları|Atışlar|İş ve enerji|İtme ve momentum|Elektrik alan ve potansiyel|Manyetizma ve indüksiyon|Çembersel hareket|Basit harmonik hareket|Dalga mekaniği|Atom fiziği ve radyoaktivite|Modern fizik",
    "AYT Kimya": "Modern atom teorisi|Gazlar|Sıvı çözeltiler ve çözünürlük|Tepkimelerde enerji|Tepkimelerde hız|Tepkimelerde denge|Asit baz dengesi|Çözünürlük dengesi|Kimya ve elektrik|Karbon kimyasına giriş|Organik bileşikler|Enerji kaynakları",
    "AYT Biyoloji": "Sinir sistemi|Endokrin sistem|Duyu organları|Destek ve hareket sistemi|Sindirim sistemi|Dolaşım ve bağışıklık|Solunum sistemi|Üriner sistem|Üreme ve gelişim|Komünite ve popülasyon|Genden proteine|Enerji dönüşümleri|Bitki biyolojisi|Canlılar ve çevre",
    "AYT Edebiyat": "Anlam bilgisi|Şiir bilgisi|Söz sanatları|Edebiyat akımları|İslamiyet öncesi Türk edebiyatı|Halk edebiyatı|Divan edebiyatı|Tanzimat edebiyatı|Servetifünun ve Fecriati|Milli edebiyat|Cumhuriyet dönemi şiiri|Cumhuriyet dönemi roman ve hikâyesi|Tiyatro ve öğretici metinler",
    "AYT Tarih": "İlk Türk devletleri|Türk-İslam devletleri|Osmanlı siyasi tarihi|Osmanlı kültür ve medeniyeti|Değişim çağında Avrupa ve Osmanlı|Milli Mücadele|Atatürk dönemi iç ve dış politika|İki savaş arası dönem ve II. Dünya Savaşı|Soğuk Savaş|Yumuşama dönemi ve sonrası|Küreselleşen dünya",
    "AYT Coğrafya": "Ekosistem ve biyoçeşitlilik|Nüfus politikaları|Şehirler ve fonksiyonları|Türkiye'de ekonomi|Türkiye'nin işlevsel bölgeleri|Hizmet sektörü ve ulaşım|Küresel ticaret ve turizm|Jeopolitik konum|Ülkeler arası etkileşim|Çevre ve toplum",
  };

  const SOZEL = {
    "AYT Felsefe Grubu": "Felsefe tarihi|Psikoloji bilimi|Bilişsel süreçler|Ruh sağlığı|Sosyolojiye giriş|Toplumsal yapı|Toplumsal değişme|Klasik mantık|Mantık ve dil|Sembolik mantık",
    "AYT Din Kültürü": "Dünya ve ahiret|Kur'an'a göre Hz. Muhammed|Kur'an'da bazı kavramlar|İnançla ilgili meseleler|Yahudilik ve Hristiyanlık|İslam ve bilim|Anadolu'da İslam|Tasavvufi yorumlar|Güncel dini meseleler",
  };

  const DIL = {
    "YDT İngilizce": "Vocabulary|Tenses|Modals|Passive ve causative|Noun clauses|Relative clauses|If clauses|Conjunctions|Gerund ve infinitive|Cloze test|Cümle tamamlama|Çeviri|Paragraf|Diyalog tamamlama|Yakın anlamlı cümle|Anlam bütünlüğünü bozan cümle",
  };

  const only = (from, names) => Object.fromEntries(names.map((n) => [n, from[n]]));
  const PROGRAMS = {
    lgs: LGS,
    sayisal: { ...TYT, ...only(AYT, ["AYT Matematik", "AYT Fizik", "AYT Kimya", "AYT Biyoloji"]) },
    esit: { ...TYT, ...only(AYT, ["AYT Matematik", "AYT Edebiyat", "AYT Tarih", "AYT Coğrafya"]) },
    sozel: { ...TYT, ...only(AYT, ["AYT Edebiyat", "AYT Tarih", "AYT Coğrafya"]), ...SOZEL },
    dil: { ...TYT, ...DIL },
  };
  return Object.fromEntries(Object.entries(PROGRAMS).map(([id, subjects]) =>
    [id, Object.fromEntries(Object.entries(subjects).map(([s, topics]) => [s, topics.split("|")]))]));
})();

// Sınavların resmî soru sayıları; boş sayısı bunlardan hesaplanır.
window.KP_EXAM_SUBJECTS = (kind, branch) => {
  const ayt = {
    sayisal: { Matematik: 40, Fizik: 14, Kimya: 13, Biyoloji: 13 },
    esit: { Matematik: 40, Edebiyat: 24, Tarih: 10, "Coğrafya": 6 },
    sozel: { Edebiyat: 24, Tarih: 21, "Coğrafya": 17, Felsefe: 12, "Din Kültürü": 6 },
  };
  return {
    TYT: { "Türkçe": 40, Matematik: 40, Fizik: 7, Kimya: 7, Biyoloji: 6, Tarih: 5, "Coğrafya": 5, Felsefe: 5, "Din Kültürü": 5 },
    AYT: ayt[branch] || ayt.sayisal,
    YDT: { "İngilizce": 80 },
    LGS: { "Türkçe": 20, Matematik: 20, "Fen Bilimleri": 20, "İnkılap Tarihi": 10, "İngilizce": 10, "Din Kültürü": 10 },
  }[kind];
};
