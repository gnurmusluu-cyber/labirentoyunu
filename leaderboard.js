/**
 * ============================================================================
 * LİDERLİK TABLOSU VE VERİTABANI KATMANI
 * ============================================================================
 * Firebase Realtime Database (canlı çok oyunculu senkronizasyon) +
 * Otomatik localStorage yedek (fallback) modu + CSV/Excel dışa aktarma.
 */
(function () {
  const LOCAL_STORAGE_KEY = "veri_labirenti_leaderboard_v1";
  const CHANNEL_NAME = "veri_labirenti_sync_channel";

  function normalizeRoom(room) {
    return String(room || "GENEL")
      .trim()
      .replace(/\s+/g, "-")
      .toLocaleUpperCase("tr-TR");
  }

  /**
   * Sıralama Kriteri:
   * 1) En Yüksek Puan (azalan)
   * 2) Puanlar eşitse En Kısa Tamamlama Süresi (saniye, artan)
   * 3) Eşitlik sürerse daha önce kaydedilen
   */
  function sortEntries(list) {
    return list.slice().sort((a, b) => {
      if ((b.score || 0) !== (a.score || 0)) {
        return (b.score || 0) - (a.score || 0);
      }
      if ((a.duration || 0) !== (b.duration || 0)) {
        return (a.duration || 0) - (b.duration || 0);
      }
      return (a.timestamp || 0) - (b.timestamp || 0);
    });
  }

  function isFirebaseConfigured() {
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg || typeof cfg !== "object") return false;
    const required = ["apiKey", "databaseURL", "projectId"];
    for (const key of required) {
      const val = String(cfg[key] || "").trim();
      if (!val || val.startsWith("BURAYA_") || val.includes("YOUR_")) {
        return false;
      }
    }
    return true;
  }

  class LeaderboardService {
    constructor() {
      this.mode = "local"; // "firebase" | "local"
      this.dbRef = null;
      this.entries = [];
      this.listeners = new Set();
      this.channel = null;
      this._initialized = false;
    }

    init() {
      if (this._initialized) {
        return { mode: this.mode };
      }
      this._initialized = true;

      // 1) Firebase yapılandırılmış ve SDK yüklüyse bulut modunu başlat
      if (isFirebaseConfigured() && window.firebase && typeof window.firebase.initializeApp === "function") {
        try {
          if (!window.firebase.apps || window.firebase.apps.length === 0) {
            window.firebase.initializeApp(window.FIREBASE_CONFIG);
          }
          const db = window.firebase.database();
          this.dbRef = db.ref("veri_labirenti_scores");
          this.mode = "firebase";

          this.dbRef.on(
            "value",
            (snapshot) => {
              const val = snapshot.val() || {};
              const list = Object.keys(val).map((key) => ({
                ...val[key],
                id: key
              }));
              this.entries = sortEntries(list);
              this._notify();
            },
            (err) => {
              console.warn("Firebase okuma hatası, yerel moda geçiliyor:", err);
              this._fallbackToLocal();
            }
          );

          return { mode: this.mode };
        } catch (err) {
          console.warn("Firebase başlatılamadı, yerel mod aktif:", err);
        }
      }

      // 2) Yedek (Fallback) Yerel Mod
      this._fallbackToLocal();
      return { mode: this.mode };
    }

    _fallbackToLocal() {
      this.mode = "local";
      this.dbRef = null;
      this.entries = sortEntries(this._readLocal());
      this._notify();

      // Sekmeler arası canlı senkronizasyon
      window.addEventListener("storage", (e) => {
        if (e.key === LOCAL_STORAGE_KEY) {
          this.entries = sortEntries(this._readLocal());
          this._notify();
        }
      });

      if (typeof BroadcastChannel !== "undefined" && !this.channel) {
        try {
          this.channel = new BroadcastChannel(CHANNEL_NAME);
          this.channel.onmessage = () => {
            this.entries = sortEntries(this._readLocal());
            this._notify();
          };
        } catch (_) {}
      }
    }

    _readLocal() {
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    }

    _writeLocal(list) {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
      } catch (err) {
        console.error("localStorage yazma hatası:", err);
      }
      if (this.channel) {
        try {
          this.channel.postMessage({ type: "update" });
        } catch (_) {}
      }
    }

    _notify() {
      const snapshot = this.entries.slice();
      this.listeners.forEach((cb) => {
        try {
          cb(snapshot, this.mode);
        } catch (err) {
          console.error("Leaderboard dinleyici hatası:", err);
        }
      });
    }

    subscribe(callback) {
      this.init();
      this.listeners.add(callback);
      callback(this.entries.slice(), this.mode);
      return () => {
        this.listeners.delete(callback);
      };
    }

    getMode() {
      this.init();
      return this.mode;
    }

    async submitScore(payload) {
      this.init();
      const record = {
        name: String(payload.name || "Adsız Öğrenci").trim(),
        schoolNo: String(payload.schoolNo || "-").trim(),
        room: normalizeRoom(payload.room),
        score: Math.max(0, Math.round(Number(payload.score) || 0)),
        duration: Number((Number(payload.duration) || 0).toFixed(1)),
        correctCount: Math.max(0, Math.round(Number(payload.correctCount) || 0)),
        totalQuestions: Math.max(1, Math.round(Number(payload.totalQuestions) || 12)),
        completed: Boolean(payload.completed),
        timestamp: Date.now()
      };

      if (this.mode === "firebase" && this.dbRef) {
        try {
          const pushed = this.dbRef.push();
          const saved = { ...record, id: pushed.key };
          await pushed.set(record);
          return saved;
        } catch (err) {
          console.warn("Firebase kayıt hatası, yerele kaydediliyor:", err);
        }
      }

      const id = `loc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const saved = { ...record, id };
      const current = this._readLocal();
      current.push(saved);
      this._writeLocal(current);
      this.entries = sortEntries(current);
      this._notify();
      return saved;
    }

    async clearRoom(roomName) {
      this.init();
      const target = normalizeRoom(roomName);

      if (this.mode === "firebase" && this.dbRef) {
        const snapshot = await this.dbRef.once("value");
        const val = snapshot.val() || {};
        const updates = {};
        Object.keys(val).forEach((key) => {
          if (normalizeRoom(val[key].room) === target) {
            updates[key] = null;
          }
        });
        if (Object.keys(updates).length > 0) {
          await this.dbRef.update(updates);
        }
        return;
      }

      const remaining = this._readLocal().filter((item) => normalizeRoom(item.room) !== target);
      this._writeLocal(remaining);
      this.entries = sortEntries(remaining);
      this._notify();
    }

    async clearAll() {
      this.init();

      if (this.mode === "firebase" && this.dbRef) {
        await this.dbRef.remove();
        return;
      }

      this._writeLocal([]);
      this.entries = [];
      this._notify();
    }

    /**
     * Excel ve Google E-Tablolar ile tam uyumlu (UTF-8 BOM) CSV dosyası indirir.
     */
    exportCSV(entries, roomLabel = "TUM_SUBELER") {
      const sorted = sortEntries(entries || []);
      const headers = [
        "Sıra",
        "Ad Soyad",
        "Okul Numarası",
        "Şube / Oda",
        "Puan",
        "Süre (sn)",
        "Doğru Sayısı",
        "Toplam Soru",
        "Durum",
        "Tarih"
      ];

      const escapeCell = (value) => {
        const str = String(value ?? "");
        if (str.includes('"') || str.includes(",") || str.includes(";") || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const rows = sorted.map((item, idx) => {
        const dateStr = item.timestamp
          ? new Date(item.timestamp).toLocaleString("tr-TR")
          : "-";
        return [
          idx + 1,
          item.name,
          item.schoolNo,
          item.room,
          item.score,
          Number(item.duration || 0).toFixed(1),
          item.correctCount ?? 0,
          item.totalQuestions ?? 12,
          item.completed ? "Tamamladı" : "Can Bitti",
          dateStr
        ]
          .map(escapeCell)
          .join(",");
      });

      const csvContent = "\uFEFF" + [headers.map(escapeCell).join(","), ...rows].join("\r\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);

      const safeRoom = String(roomLabel || "TUM_SUBELER")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .toUpperCase();
      const dateStamp = new Date().toISOString().slice(0, 10);

      const link = document.createElement("a");
      link.href = url;
      link.download = `Veri_Turleri_Labirenti_${safeRoom}_${dateStamp}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  window.leaderboardService = new LeaderboardService();
  window.normalizeRoomCode = normalizeRoom;
})();
