/**
 * ============================================================================
 * 9. SINIF BİLİŞİM TEKNOLOJİLERİ VE YAZILIM — VERİ TÜRLERİ HAVUZU
 * ============================================================================
 * "Bilgisayar Veriyi Nasıl Tanır? - Veri Türleri" ders içeriğine birebir uyumlu.
 */
(function () {
  const DATA_TYPES = [
    {
      id: "tam_sayi",
      name: "Sayısal Veri (Tam Sayı)",
      portalTop: "SAYISAL VERİ",
      portalBottom: "(Tam Sayı)",
      shortName: "Tam Sayı",
      fullLabel: "Sayısal Veri (Tam Sayı)",
      color: "#38BDF8",       // Neon Gök Mavisi
      glow: "rgba(56, 189, 248, 0.55)",
      bgTint: "rgba(14, 165, 233, 0.18)",
      description: "Matematiksel hesaplama yapılan pozitif veya negatif tam sayılar.",
      characters: "0-9 arası rakamlar ve (-) işareti",
      example: "25, -120, 0, 66578"
    },
    {
      id: "reel_sayi",
      name: "Sayısal Veri (Reel/Ondalıklı)",
      portalTop: "SAYISAL VERİ",
      portalBottom: "(Reel/Ondalıklı)",
      shortName: "Reel/Ondalıklı",
      fullLabel: "Sayısal Veri (Reel/Ondalıklı)",
      color: "#FB923C",       // Neon Turuncu
      glow: "rgba(251, 146, 60, 0.55)",
      bgTint: "rgba(249, 115, 22, 0.18)",
      description: "Matematiksel hesaplama yapılan kesirli, virgüllü/noktalı sayılar.",
      characters: "0-9 arası rakamlar, (.) ve (-) işareti",
      example: "49.99, -56.23, 3.14"
    },
    {
      id: "tek_karakter",
      name: "Karakter (Tek Karakter)",
      portalTop: "KARAKTER",
      portalBottom: "(Tek Karakter)",
      shortName: "Tek Karakter",
      fullLabel: "Karakter (Tek Karakter)",
      color: "#C084FC",       // Neon Mor
      glow: "rgba(192, 132, 252, 0.55)",
      bgTint: "rgba(168, 85, 247, 0.18)",
      description: "Tek bir harf, rakam veya özel sembol. Tırnak içinde yazılır.",
      characters: "Harfler, tek rakamlar, semboller (#, %, &)",
      example: "\"A\", \"k\", \"6\", \"%\""
    },
    {
      id: "karakter_dizisi",
      name: "Karakter Dizisi (Metin)",
      portalTop: "KARAKTER DİZİSİ",
      portalBottom: "(Metin)",
      shortName: "Karakter Dizisi",
      fullLabel: "Karakter Dizisi (Metin)",
      color: "#34D399",       // Neon Yeşil
      glow: "rgba(52, 211, 153, 0.55)",
      bgTint: "rgba(16, 185, 129, 0.18)",
      description: "Birden fazla karakterin birleşimi veya hesaplama yapılmayan sayılar.",
      characters: "Tüm harf, kelime ve karakterler",
      example: "\"Bilgisayar\", \"10654876542\", \"0532-5556633\""
    },
    {
      id: "ozel_veri",
      name: "Kullanıcı-Tanımlı (Özel) Veri Tipi",
      portalTop: "KULLANICI-TANIMLI",
      portalBottom: "(Özel Veri Tipi)",
      shortName: "Özel Veri Tipi",
      fullLabel: "Kullanıcı-Tanımlı (Özel) Veri Tipi",
      color: "#F472B6",       // Neon Pembe / Mercan
      glow: "rgba(244, 114, 182, 0.55)",
      bgTint: "rgba(236, 72, 153, 0.18)",
      description: "Programcının ihtiyacına göre hem metin hem sayısal verileri birleştirerek oluşturduğu özel yapı.",
      characters: "Metin + Sayısal birleşimi",
      example: "Tarih, Saat, Adres Bilgisi, Plaka"
    }
  ];

  const DATA_TYPE_MAP = DATA_TYPES.reduce((acc, dt) => {
    acc[dt.id] = dt;
    return acc;
  }, {});

  const QUESTION_POOL = [
    // --- SAYISAL VERİ (TAM SAYI) ---
    {
      id: "tam-1",
      value: "25",
      type: "tam_sayi",
      explanation: "25, matematiksel hesaplama yapılabilen pozitif bir Sayısal Veri (Tam Sayı) örneğidir."
    },
    {
      id: "tam-2",
      value: "-120",
      type: "tam_sayi",
      explanation: "-120, (-) işareti ve rakamlardan oluşan negatif bir Sayısal Veri (Tam Sayı) örneğidir."
    },
    {
      id: "tam-3",
      value: "0",
      type: "tam_sayi",
      explanation: "0, ondalık kısmı olmayan bir Sayısal Veri (Tam Sayı) değeridir."
    },
    {
      id: "tam-4",
      value: "66578",
      type: "tam_sayi",
      explanation: "66578, yalnızca 0-9 arası rakamlardan oluşan hesaplanabilir bir Sayısal Veri (Tam Sayı) örneğidir."
    },
    {
      id: "tam-5",
      value: "-45",
      type: "tam_sayi",
      explanation: "-45, kesirsiz negatif bir Sayısal Veri (Tam Sayı) örneğidir."
    },
    {
      id: "tam-6",
      value: "1923",
      type: "tam_sayi",
      explanation: "1923, matematiksel işlem yapılabilen bir Sayısal Veri (Tam Sayı) örneğidir."
    },

    // --- SAYISAL VERİ (REEL / ONDALIKLI) ---
    {
      id: "reel-1",
      value: "49.99",
      type: "reel_sayi",
      explanation: "49.99, ondalık (.) içerdiği için Sayısal Veri (Reel/Ondalıklı) türündedir."
    },
    {
      id: "reel-2",
      value: "-56.23",
      type: "reel_sayi",
      explanation: "-56.23, negatif ve kesirli olduğu için Sayısal Veri (Reel/Ondalıklı) türündedir."
    },
    {
      id: "reel-3",
      value: "3.14",
      type: "reel_sayi",
      explanation: "3.14, kesirli hesaplama yapılabilen bir Sayısal Veri (Reel/Ondalıklı) örneğidir."
    },
    {
      id: "reel-4",
      value: "36.6",
      type: "reel_sayi",
      explanation: "36.6, ondalık basamak içerdiği için Sayısal Veri (Reel/Ondalıklı) türündedir."
    },
    {
      id: "reel-5",
      value: "-12.5",
      type: "reel_sayi",
      explanation: "-12.5, (-) ve (.) işareti içeren bir Sayısal Veri (Reel/Ondalıklı) değeridir."
    },
    {
      id: "reel-6",
      value: "0.05",
      type: "reel_sayi",
      explanation: "0.05, tam sayı değildir; kesirli bir Sayısal Veri (Reel/Ondalıklı) örneğidir."
    },

    // --- KARAKTER (TEK KARAKTER) ---
    {
      id: "kar-1",
      value: "\"A\"",
      type: "tek_karakter",
      explanation: "\"A\", tırnak içinde yazılan tek bir harf olduğu için Karakter (Tek Karakter) türündedir."
    },
    {
      id: "kar-2",
      value: "\"k\"",
      type: "tek_karakter",
      explanation: "\"k\", tırnak içinde yalnızca tek bir harf olduğundan Karakter (Tek Karakter) türündedir."
    },
    {
      id: "kar-3",
      value: "\"6\"",
      type: "tek_karakter",
      explanation: "\"6\", tırnak içinde yazılan tek bir rakam olduğu için Karakter (Tek Karakter) türündedir."
    },
    {
      id: "kar-4",
      value: "\"%\"",
      type: "tek_karakter",
      explanation: "\"%\", tırnak içinde tek bir özel sembol olduğundan Karakter (Tek Karakter) türündedir."
    },
    {
      id: "kar-5",
      value: "\"#\"",
      type: "tek_karakter",
      explanation: "\"#\", tek bir özel sembol olduğu için Karakter (Tek Karakter) türündedir."
    },
    {
      id: "kar-6",
      value: "\"&\"",
      type: "tek_karakter",
      explanation: "\"&\", tırnak içinde tek bir sembol olduğu için Karakter (Tek Karakter) türündedir."
    },

    // --- KARAKTER DİZİSİ (METİN) ---
    {
      id: "metin-1",
      value: "\"Bilgisayar\"",
      type: "karakter_dizisi",
      explanation: "\"Bilgisayar\", birden fazla karakterin birleşimi olduğu için Karakter Dizisi (Metin) türündedir."
    },
    {
      id: "metin-2",
      value: "\"10654876542\" (T.C. Kimlik No)",
      type: "karakter_dizisi",
      explanation: "T.C. Kimlik No ile matematiksel hesaplama yapılmadığı için Karakter Dizisi (Metin) kabul edilir!"
    },
    {
      id: "metin-3",
      value: "\"0532-5556633\" (Telefon No)",
      type: "karakter_dizisi",
      explanation: "Telefon numaraları ile matematiksel işlem yapılmadığı için Karakter Dizisi (Metin) türündedir!"
    },
    {
      id: "metin-4",
      value: "\"412\" (Okul Numarası)",
      type: "karakter_dizisi",
      explanation: "Okul numarası ile toplama-çıkarma gibi hesaplama yapılmadığı için Karakter Dizisi (Metin) kabul edilir!"
    },
    {
      id: "metin-5",
      value: "\"Merhaba Dünya\"",
      type: "karakter_dizisi",
      explanation: "\"Merhaba Dünya\", birden fazla harf ve boşluk içeren bir Karakter Dizisi (Metin) örneğidir."
    },
    {
      id: "metin-6",
      value: "\"Türkiye\"",
      type: "karakter_dizisi",
      explanation: "\"Türkiye\", harflerin birleşiminden oluşan bir Karakter Dizisi (Metin) değeridir."
    },

    // --- KULLANICI-TANIMLI (ÖZEL) VERİ TİPİ ---
    {
      id: "ozel-1",
      value: "Tarih: 12.08.2026",
      type: "ozel_veri",
      explanation: "Tarih bilgisi, programcının ihtiyacına göre oluşturulan Kullanıcı-Tanımlı (Özel) Veri Tipi örneğidir."
    },
    {
      id: "ozel-2",
      value: "Saat: 14:30",
      type: "ozel_veri",
      explanation: "Saat bilgisi, özel biçimli yapısıyla Kullanıcı-Tanımlı (Özel) Veri Tipi grubuna girer."
    },
    {
      id: "ozel-3",
      value: "Adres: Atatürk Mah. No:15",
      type: "ozel_veri",
      explanation: "Adres Bilgisi, metin ve sayısal verilerin birleştirildiği Kullanıcı-Tanımlı (Özel) Veri Tipi örneğidir."
    },
    {
      id: "ozel-4",
      value: "Plaka: 34 ABC 123",
      type: "ozel_veri",
      explanation: "Araç Plakası, metin ve sayısal alanların birleştiği Kullanıcı-Tanımlı (Özel) Veri Tipi örneğidir."
    },
    {
      id: "ozel-5",
      value: "Plaka: 06 ANK 06",
      type: "ozel_veri",
      explanation: "Plaka yapısı, programcının ihtiyacına göre tanımlanan Kullanıcı-Tanımlı (Özel) Veri Tipi örneğidir."
    },
    {
      id: "ozel-6",
      value: "Tarih: 29.10.1923",
      type: "ozel_veri",
      explanation: "Tarih verisi (gün-ay-yıl yapısı), Kullanıcı-Tanımlı (Özel) Veri Tipi olarak modellenir."
    }
  ];

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /**
   * 5 veri türünün tamamını dengeli kapsayan 12 soruluk oyun destesi oluşturur.
   * Her türden en az 2 soru garanti edilir, ardından havuzdan 2 ekstra soru eklenir.
   */
  function generateQuestionDeck(totalCount = 12) {
    const byType = {};
    DATA_TYPES.forEach((dt) => {
      byType[dt.id] = shuffleArray(QUESTION_POOL.filter((q) => q.type === dt.id));
    });

    const selected = [];
    const leftover = [];

    DATA_TYPES.forEach((dt) => {
      const list = byType[dt.id];
      const guaranteed = Math.min(2, list.length);
      for (let i = 0; i < guaranteed; i++) {
        selected.push(list[i]);
      }
      for (let i = guaranteed; i < list.length; i++) {
        leftover.push(list[i]);
      }
    });

    const extras = shuffleArray(leftover);
    while (selected.length < totalCount && extras.length > 0) {
      selected.push(extras.pop());
    }

    let deck = shuffleArray(selected);
    for (let i = 1; i < deck.length; i++) {
      if (deck[i].type === deck[i - 1].type) {
        const swapIdx = deck.findIndex(
          (q, idx) => idx > i && q.type !== deck[i - 1].type
        );
        if (swapIdx !== -1) {
          [deck[i], deck[swapIdx]] = [deck[swapIdx], deck[i]];
        }
      }
    }
    return deck;
  }

  window.GAME_DATA = {
    DATA_TYPES,
    DATA_TYPE_MAP,
    QUESTION_POOL,
    QUESTIONS_PER_GAME: 12,
    UNUTMA_NOTE:
      "T.C. Kimlik No, okul numarası, telefon gibi verilerle matematiksel hesaplama yapılmadığı için \"Karakter Dizisi (Metin)\" olarak kabul edilir!",
    shuffleArray,
    generateQuestionDeck
  };
})();
