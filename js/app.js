/**
 * ============================================================================
 * VERİ TÜRLERİ LABİRENT MACERASI — REACT 18 TEK SAYFALIK UYGULAMA (SPA)
 * ============================================================================
 */
(function () {
  const { useState, useEffect, useRef, useMemo, useCallback } = React;
  const html = window.htm.bind(React.createElement);

  const PRESET_ROOMS = ["9-A", "9-B", "9-C", "9-D", "9-E"];
  const PROFILE_STORAGE_KEY = "veri_labirenti_student_profile_v1";

  /**
   * Lucide Icons için güvenli React sarmalayıcısı (tüm sürümlerle uyumlu)
   */
  const ICON_ALIASES = {
    CheckCircle2: ["CircleCheck", "CheckCircle2", "CheckCircle"],
    XCircle: ["CircleX", "XCircle"],
    AlertTriangle: ["TriangleAlert", "AlertTriangle"]
  };

  function resolveLucideIcon(name) {
    const icons = window.lucide && window.lucide.icons;
    if (!icons) return null;
    const candidates = ICON_ALIASES[name] || [name];
    for (const c of candidates) {
      if (icons[c]) return icons[c];
      const camel = c.charAt(0).toLowerCase() + c.slice(1);
      if (icons[camel]) return icons[camel];
    }
    return null;
  }

  function Icon({ name, size = 18, className = "", strokeWidth = 2, fill = "none" }) {
    const iconDef = resolveLucideIcon(name);
    if (!iconDef) return null;
    const children =
      Array.isArray(iconDef) && typeof iconDef[0] === "string"
        ? iconDef[2] || []
        : Array.isArray(iconDef)
        ? iconDef
        : [];
    return React.createElement(
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill,
        stroke: "currentColor",
        strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className
      },
      children.map((node, idx) => {
        if (!Array.isArray(node)) return null;
        const [tag, attrs] = node;
        return React.createElement(tag, { ...(attrs || {}), key: idx });
      })
    );
  }

  function formatClock(seconds) {
    const s = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    const padMin = String(mins).padStart(2, "0");
    const padSec = rem < 10 ? `0${rem.toFixed(1)}` : rem.toFixed(1);
    return `${padMin}:${padSec}`;
  }

  function loadSavedProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { name: "", schoolNo: "", room: "9-A" };
  }

  function saveProfile(profile) {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch (_) {}
  }

  /**
   * İlk 3 sıra için Altın, Gümüş, Bronz madalya bileşeni
   */
  function RankBadge({ rank }) {
    if (rank === 1) {
      return html`
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]" title="1. Altın Madalya">
          <${Icon} name="Medal" size=${17} />
        </span>
      `;
    }
    if (rank === 2) {
      return html`
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-300/20 border border-slate-300/60 text-slate-200 shadow-[0_0_10px_rgba(203,213,225,0.35)]" title="2. Gümüş Madalya">
          <${Icon} name="Medal" size=${17} />
        </span>
      `;
    }
    if (rank === 3) {
      return html`
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-orange-500/20 border border-orange-400/60 text-orange-300 shadow-[0_0_10px_rgba(251,146,60,0.35)]" title="3. Bronz Madalya">
          <${Icon} name="Medal" size=${17} />
        </span>
      `;
    }
    return html`
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-800/80 border border-slate-700 text-slate-400 font-mono text-xs font-bold">
        #${rank}
      </span>
    `;
  }

  /**
   * Yeniden Kullanılabilir Canlı Liderlik Tablosu Bileşeni
   */
  function LeaderboardTable({
    entries,
    selectedRoom,
    onRoomChange,
    highlightId = null,
    compact = false
  }) {
    const [search, setSearch] = useState("");

    const availableRooms = useMemo(() => {
      const set = new Set(PRESET_ROOMS);
      entries.forEach((e) => {
        if (e.room) set.add(window.normalizeRoomCode(e.room));
      });
      return Array.from(set).sort();
    }, [entries]);

    const filtered = useMemo(() => {
      const q = search.trim().toLocaleLowerCase("tr-TR");
      return entries.filter((item) => {
        if (selectedRoom !== "ALL" && window.normalizeRoomCode(item.room) !== selectedRoom) {
          return false;
        }
        if (q) {
          const hay = `${item.name} ${item.schoolNo} ${item.room}`.toLocaleLowerCase("tr-TR");
          return hay.includes(q);
        }
        return true;
      });
    }, [entries, selectedRoom, search]);

    const visibleRows = compact ? filtered.slice(0, 10) : filtered;

    return html`
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick=${() => {
                window.soundEngine.playClick();
                onRoomChange("ALL");
              }}
              className=${`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                selectedRoom === "ALL"
                  ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/60 shadow-[0_0_12px_rgba(0,245,255,0.25)]"
                  : "bg-slate-900/70 text-slate-400 border-slate-700/80 hover:border-slate-500 hover:text-slate-200"
              }`}
            >
              Tüm Şubeler (${entries.length})
            </button>
            ${availableRooms.map((room) => {
              const count = entries.filter((e) => window.normalizeRoomCode(e.room) === room).length;
              return html`
                <button
                  key=${room}
                  type="button"
                  onClick=${() => {
                    window.soundEngine.playClick();
                    onRoomChange(room);
                  }}
                  className=${`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                    selectedRoom === room
                      ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/60 shadow-[0_0_12px_rgba(0,245,255,0.25)]"
                      : "bg-slate-900/70 text-slate-400 border-slate-700/80 hover:border-slate-500 hover:text-slate-200"
                  }`}
                >
                  ${room}${count > 0 ? ` (${count})` : ""}
                </button>
              `;
            })}
          </div>

          ${!compact &&
          html`
            <div className="relative min-w-[210px]">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <${Icon} name="Search" size=${15} />
              </span>
              <input
                type="text"
                value=${search}
                onChange=${(e) => setSearch(e.target.value)}
                placeholder="Öğrenci veya no ara..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700/80 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          `}
        </div>

        <div className="overflow-x-auto rounded-xl border border-cyan-500/20 bg-slate-950/60">
          ${visibleRows.length === 0
            ? html`
                <div className="py-12 px-4 text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-800/80 text-slate-400 mb-3">
                    <${Icon} name="Trophy" size=${24} />
                  </div>
                  <p className="text-slate-300 font-semibold">Bu şubede henüz kayıtlı skor yok.</p>
                  <p className="text-slate-500 text-xs mt-1">
                    İlk lider olmak için hemen labirente giriş yap!
                  </p>
                </div>
              `
            : html`
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/90 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/60">
                      <th className="py-3 pl-4 pr-2">Sıra</th>
                      <th className="py-3 px-2">Öğrenci</th>
                      <th className="py-3 px-2">Şube / Oda</th>
                      <th className="py-3 px-2 text-right">Puan</th>
                      <th className="py-3 px-2 text-right">Süre</th>
                      <th className="py-3 pl-2 pr-4 text-right">Doğru</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    ${visibleRows.map((item, idx) => {
                      const rank = idx + 1;
                      const isMe = highlightId && item.id === highlightId;
                      const topHighlight =
                        rank === 1
                          ? "bg-amber-500/[0.06]"
                          : rank === 2
                          ? "bg-slate-300/[0.04]"
                          : rank === 3
                          ? "bg-orange-500/[0.05]"
                          : "";
                      return html`
                        <tr
                          key=${item.id || idx}
                          className=${`transition-colors hover:bg-cyan-500/[0.06] ${topHighlight} ${
                            isMe ? "ring-1 ring-inset ring-cyan-400/70 bg-cyan-500/15" : ""
                          }`}
                        >
                          <td className="py-2.5 pl-4 pr-2">
                            <${RankBadge} rank=${rank} />
                          </td>
                          <td className="py-2.5 px-2">
                            <div className="flex items-center gap-2">
                              <div>
                                <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                                  <span>${item.name}</span>
                                  ${isMe &&
                                  html`<span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/30 text-cyan-200 border border-cyan-400/40 font-bold">SEN</span>`}
                                </div>
                                <div className="text-xs text-slate-400 font-mono">No: ${item.schoolNo}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2">
                            <span className="inline-flex px-2.5 py-0.5 rounded-md text-xs font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                              ${item.room}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono font-extrabold text-cyan-300 text-base">
                            ${item.score}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-slate-300">
                            ${Number(item.duration || 0).toFixed(1)} sn
                          </td>
                          <td className="py-2.5 pl-2 pr-4 text-right">
                            <span
                              className=${`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                                item.completed
                                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                                  : "bg-rose-500/15 text-rose-300 border border-rose-400/30"
                              }`}
                            >
                              ${item.correctCount ?? 0}/${item.totalQuestions ?? 12}
                            </span>
                          </td>
                        </tr>
                      `;
                    })}
                  </tbody>
                </table>
              `}
        </div>
        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <${Icon} name="Sparkles" size=${13} className="text-cyan-400" />
          Sıralama ölçütü: Önce En Yüksek Puan, puan eşitliğinde En Kısa Tamamlama Süresi (saniye).
        </p>
      </div>
    `;
  }

  /**
   * Öğretmen Kontrol Paneli (PIN: gg1234)
   */
  function TeacherModal({ isOpen, onClose, entries, dbMode }) {
    const [unlocked, setUnlocked] = useState(false);
    const [pinInput, setPinInput] = useState("");
    const [pinError, setPinError] = useState("");
    const [targetRoom, setTargetRoom] = useState("ALL");
    const [confirmAction, setConfirmAction] = useState(null); // "room" | "all" | null
    const [statusMsg, setStatusMsg] = useState("");

    const availableRooms = useMemo(() => {
      const set = new Set(PRESET_ROOMS);
      entries.forEach((e) => e.room && set.add(window.normalizeRoomCode(e.room)));
      return Array.from(set).sort();
    }, [entries]);

    const filteredEntries = useMemo(() => {
      if (targetRoom === "ALL") return entries;
      return entries.filter((e) => window.normalizeRoomCode(e.room) === targetRoom);
    }, [entries, targetRoom]);

    const stats = useMemo(() => {
      const count = filteredEntries.length;
      const avgScore = count
        ? Math.round(filteredEntries.reduce((s, x) => s + (x.score || 0), 0) / count)
        : 0;
      const bestScore = count ? Math.max(...filteredEntries.map((x) => x.score || 0)) : 0;
      const completedCount = filteredEntries.filter((x) => x.completed).length;
      return { count, avgScore, bestScore, completedCount };
    }, [filteredEntries]);

    if (!isOpen) return null;

    const handlePinSubmit = (e) => {
      e.preventDefault();
      const expected = String(window.TEACHER_PIN || "gg1234");
      if (pinInput.trim() === expected) {
        window.soundEngine.playCorrect();
        setUnlocked(true);
        setPinError("");
        setPinInput("");
      } else {
        window.soundEngine.playWrong();
        setPinError("Hatalı PIN kodu! Lütfen tekrar deneyin.");
      }
    };

    const handleClose = () => {
      setConfirmAction(null);
      setStatusMsg("");
      setPinError("");
      setPinInput("");
      onClose();
    };

    const handleExport = () => {
      window.soundEngine.playClick();
      window.leaderboardService.exportCSV(
        filteredEntries,
        targetRoom === "ALL" ? "TUM_SUBELER" : targetRoom
      );
      setStatusMsg(
        `${targetRoom === "ALL" ? "Tüm şubelerin" : targetRoom + " şubesinin"} sonuçları CSV (Excel) olarak indirildi.`
      );
    };

    const handleClearRoom = async () => {
      if (targetRoom === "ALL") return;
      await window.leaderboardService.clearRoom(targetRoom);
      window.soundEngine.playClick();
      setConfirmAction(null);
      setStatusMsg(`${targetRoom} şubesinin tüm kayıtları sıfırlandı.`);
    };

    const handleClearAll = async () => {
      await window.leaderboardService.clearAll();
      window.soundEngine.playClick();
      setConfirmAction(null);
      setStatusMsg("Tüm liderlik tablosu tamamen sıfırlandı.");
    };

    return html`
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <div className="relative w-full max-w-2xl rounded-2xl border border-cyan-500/35 bg-[#0F172A] shadow-[0_0_50px_rgba(0,245,255,0.18)] overflow-hidden">
          <!-- Üst Başlık -->
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/80">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                <${Icon} name=${unlocked ? "ShieldCheck" : "Lock"} size=${18} />
              </span>
              <div>
                <h2 className="font-bold text-slate-100 text-base">Öğretmen Kontrol Paneli</h2>
                <p className="text-xs text-slate-400">
                  Veritabanı Modu: ${dbMode === "firebase" ? "Firebase Canlı Bulut" : "Yerel Depolama (Yedek Mod)"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick=${handleClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Kapat"
            >
              <${Icon} name="X" size=${18} />
            </button>
          </div>

          ${!unlocked
            ? html`
                <form onSubmit=${handlePinSubmit} className="p-6 space-y-4">
                  <div className="text-center space-y-2">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300">
                      <${Icon} name="KeyRound" size=${26} />
                    </div>
                    <h3 className="text-lg font-bold text-white">Yönetici Doğrulaması</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Liderlik tablosunu yönetmek, şube bazlı sıfırlamak ve Excel (CSV) raporu almak için öğretmen PIN kodunu girin.
                    </p>
                  </div>

                  <div className="max-w-xs mx-auto space-y-3">
                    <input
                      type="password"
                      autoFocus
                      value=${pinInput}
                      onChange=${(e) => {
                        setPinInput(e.target.value);
                        setPinError("");
                      }}
                      placeholder="Öğretmen PIN kodu..."
                      className="w-full px-4 py-3 text-center font-mono tracking-widest rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/25"
                    />
                    ${pinError &&
                    html`<p className="text-xs text-rose-400 text-center font-medium">${pinError}</p>`}
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl font-bold text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 shadow-[0_0_20px_rgba(0,245,255,0.3)] transition-all"
                    >
                      Paneli Aç
                    </button>
                  </div>
                </form>
              `
            : html`
                <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
                  <!-- Şube Filtre Seçimi -->
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
                    <div className="flex items-center gap-2 text-sm text-slate-300 font-medium">
                      <${Icon} name="Filter" size=${16} className="text-cyan-400" />
                      <span>Hedef Şube / Oda:</span>
                    </div>
                    <select
                      value=${targetRoom}
                      onChange=${(e) => {
                        setTargetRoom(e.target.value);
                        setConfirmAction(null);
                      }}
                      className="px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-sm font-semibold focus:outline-none focus:border-cyan-400"
                    >
                      <option value="ALL">Tüm Şubeler (${entries.length} kayıt)</option>
                      ${availableRooms.map((rm) => {
                        const c = entries.filter((x) => window.normalizeRoomCode(x.room) === rm).length;
                        return html`<option key=${rm} value=${rm}>${rm} (${c} kayıt)</option>`;
                      })}
                    </select>
                  </div>

                  <!-- Özet İstatistikler -->
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Katılım</div>
                      <div className="text-xl font-extrabold text-white font-mono mt-0.5">${stats.count}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Ortalama Puan</div>
                      <div className="text-xl font-extrabold text-cyan-300 font-mono mt-0.5">${stats.avgScore}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                      <div className="text-[11px] text-slate-400">En Yüksek</div>
                      <div className="text-xl font-extrabold text-amber-300 font-mono mt-0.5">${stats.bestScore}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                      <div className="text-[11px] text-slate-400">Tamamlayan</div>
                      <div className="text-xl font-extrabold text-emerald-300 font-mono mt-0.5">
                        ${stats.completedCount}
                      </div>
                    </div>
                  </div>

                  <!-- İşlem Butonları -->
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick=${handleExport}
                      disabled=${filteredEntries.length === 0}
                      className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-sm bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <${Icon} name="Download" size=${16} />
                      CSV / Excel İndir
                    </button>

                    <button
                      type="button"
                      disabled=${targetRoom === "ALL" || filteredEntries.length === 0}
                      onClick=${() => setConfirmAction("room")}
                      className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-sm bg-amber-500/15 text-amber-300 border border-amber-400/40 hover:bg-amber-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <${Icon} name="Trash2" size=${16} />
                      Şubeyi Sıfırla
                    </button>

                    <button
                      type="button"
                      disabled=${entries.length === 0}
                      onClick=${() => setConfirmAction("all")}
                      className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-sm bg-rose-500/15 text-rose-300 border border-rose-400/40 hover:bg-rose-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <${Icon} name="AlertTriangle" size=${16} />
                      Tümünü Sıfırla
                    </button>
                  </div>

                  ${confirmAction &&
                  html`
                    <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-400/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-sm text-rose-200 font-medium">
                        ${confirmAction === "room"
                          ? `${targetRoom} şubesindeki ${filteredEntries.length} kayıt kalıcı olarak silinsin mi?`
                          : `TÜM şubelerdeki ${entries.length} kayıt kalıcı olarak silinsin mi?`}
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick=${() => setConfirmAction(null)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-200 hover:bg-slate-700"
                        >
                          Vazgeç
                        </button>
                        <button
                          type="button"
                          onClick=${confirmAction === "room" ? handleClearRoom : handleClearAll}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-500 text-white hover:bg-rose-400"
                        >
                          Evet, Sil
                        </button>
                      </div>
                    </div>
                  `}

                  ${statusMsg &&
                  html`
                    <div className="p-3 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-xs font-medium flex items-center gap-2">
                      <${Icon} name="CheckCircle2" size=${15} />
                      <span>${statusMsg}</span>
                    </div>
                  `}

                  <!-- Kayıt Önizleme -->
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
                    <div className="px-3.5 py-2 border-b border-slate-800 text-xs font-bold text-slate-400 flex items-center justify-between">
                      <span>Seçili Kayıtlar (${filteredEntries.length})</span>
                      <span className="font-mono text-[11px] text-slate-500">En yüksek puana göre sıralı</span>
                    </div>
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-800/70 text-xs">
                      ${filteredEntries.length === 0
                        ? html`<div className="p-6 text-center text-slate-500">Gösterilecek kayıt yok.</div>`
                        : filteredEntries.map(
                            (r, i) => html`
                              <div key=${r.id || i} className="px-3.5 py-2 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono text-slate-500 w-5">#${i + 1}</span>
                                  <span className="font-semibold text-slate-200 truncate">${r.name}</span>
                                  <span className="text-slate-500 font-mono">(${r.schoolNo})</span>
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 font-bold">
                                    ${r.room}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0 font-mono">
                                  <span className="text-cyan-300 font-bold">${r.score} p</span>
                                  <span className="text-slate-400">${Number(r.duration || 0).toFixed(1)} sn</span>
                                </div>
                              </div>
                            `
                          )}
                    </div>
                  </div>
                </div>
              `}
        </div>
      </div>
    `;
  }

  /**
   * Ana Uygulama Bileşeni
   */
  function App() {
    const saved = useMemo(() => loadSavedProfile(), []);

    const [view, setView] = useState("home"); // "home" | "game" | "result" | "leaderboard"
    const [student, setStudent] = useState({
      name: saved.name || "",
      schoolNo: saved.schoolNo || "",
      room: saved.room || "9-A"
    });
    const [formError, setFormError] = useState("");

    const [muted, setMuted] = useState(() => window.soundEngine.isMuted());
    const [entries, setEntries] = useState([]);
    const [dbMode, setDbMode] = useState("local");
    const [leaderboardRoom, setLeaderboardRoom] = useState("ALL");
    const [teacherOpen, setTeacherOpen] = useState(false);

    // Oyun durumu
    const canvasRef = useRef(null);
    const engineRef = useRef(null);
    const [hud, setHud] = useState({
      questionIndex: 0,
      totalQuestions: window.GAME_DATA.QUESTIONS_PER_GAME,
      currentQuestion: null,
      lives: 3,
      score: 0,
      streak: 0,
      correctCount: 0,
      elapsedTime: 0,
      speedBonus: 50,
      bugsStunned: false,
      activeBugs: 2
    });
    const [paused, setPaused] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const feedbackTimerRef = useRef(null);

    // Dokunmatik / akıllı tahta D-Pad görünürlüğü
    const [showDpad, setShowDpad] = useState(() => {
      return typeof window !== "undefined" && ("ontouchstart" in window || window.innerWidth < 1024);
    });

    // Oyun sonu özeti
    const [lastResult, setLastResult] = useState(null);
    const [savedRecordId, setSavedRecordId] = useState(null);

    // Liderlik tablosuna gerçek zamanlı abone ol
    useEffect(() => {
      const unsubscribe = window.leaderboardService.subscribe((list, mode) => {
        setEntries(list);
        setDbMode(mode);
      });
      return unsubscribe;
    }, []);

    const showToast = useCallback((fb) => {
      setFeedback(fb);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => {
        setFeedback(null);
      }, 3000);
    }, []);

    // Oyun ekranı açıldığında Canvas motorunu başlat
    useEffect(() => {
      if (view !== "game" || !canvasRef.current) return;

      const activeStudent = {
        ...student,
        room: window.normalizeRoomCode(student.room)
      };

      const engine = new window.MazeGameEngine(canvasRef.current, {
        onHudUpdate: (data) => {
          setHud(data);
        },
        onPauseChange: (isPaused) => {
          setPaused(isPaused);
        },
        onFeedback: (fb) => {
          showToast(fb);
        },
        onGameEnd: async (summary) => {
          setLastResult(summary);
          setLeaderboardRoom(activeStudent.room);
          try {
            const savedEntry = await window.leaderboardService.submitScore({
              name: activeStudent.name,
              schoolNo: activeStudent.schoolNo,
              room: activeStudent.room,
              score: summary.score,
              duration: summary.duration,
              correctCount: summary.correctCount,
              totalQuestions: summary.totalQuestions,
              completed: summary.completed
            });
            setSavedRecordId(savedEntry.id);
          } catch (err) {
            console.error("Skor kaydedilemedi:", err);
          }
          setView("result");
        }
      });

      engineRef.current = engine;
      setPaused(false);
      engine.start();

      return () => {
        engine.destroy();
        engineRef.current = null;
      };
    }, [view, student, showToast]);

    const handleToggleMute = () => {
      const next = window.soundEngine.toggleMute();
      setMuted(next);
    };

    const handleStartGame = (e) => {
      e.preventDefault();
      window.soundEngine.unlock();

      const cleanName = student.name.trim();
      const cleanNo = student.schoolNo.trim();
      const cleanRoom = window.normalizeRoomCode(student.room);

      if (cleanName.length < 2) {
        window.soundEngine.playWrong();
        setFormError("Lütfen geçerli bir Ad Soyad girin.");
        return;
      }
      if (!cleanNo) {
        window.soundEngine.playWrong();
        setFormError("Lütfen Okul Numaranızı girin.");
        return;
      }
      if (!cleanRoom) {
        window.soundEngine.playWrong();
        setFormError("Lütfen Şube / Oda Kodu seçin veya yazın.");
        return;
      }

      const normalized = { name: cleanName, schoolNo: cleanNo, room: cleanRoom };
      setStudent(normalized);
      saveProfile(normalized);
      setFormError("");
      setSavedRecordId(null);
      setFeedback(null);
      window.soundEngine.playClick();
      setView("game");
    };

    const handleReplay = () => {
      window.soundEngine.playClick();
      setSavedRecordId(null);
      setFeedback(null);
      setView("game");
    };

    const handleDpadPress = (dir) => (e) => {
      e.preventDefault();
      if (engineRef.current) {
        engineRef.current.setDirection(dir);
      }
    };

    const currentQ = hud.currentQuestion;
    const progressPct = Math.min(
      100,
      Math.round(((hud.questionIndex + (view === "result" ? 0 : 0)) / Math.max(1, hud.totalQuestions)) * 100)
    );

    // Sonuç ekranı için öğrencinin şube içi sıralaması
    const roomRank = useMemo(() => {
      if (!savedRecordId) return null;
      const roomList = entries.filter(
        (e) => window.normalizeRoomCode(e.room) === window.normalizeRoomCode(student.room)
      );
      const idx = roomList.findIndex((e) => e.id === savedRecordId);
      return idx >= 0 ? idx + 1 : null;
    }, [entries, savedRecordId, student.room]);

    return html`
      <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col selection:bg-cyan-500/30">
        <!-- Arka Plan Neon Işık Hareleri -->
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-cyan-500/10 blur-[120px]"></div>
          <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-fuchsia-500/10 blur-[130px]"></div>
          <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-indigo-500/10 blur-[120px]"></div>
        </div>

        <!-- ÜST GEZİNTİ ÇUBUĞU -->
        <header className="sticky top-0 z-30 border-b border-cyan-500/20 bg-[#0B0F19]/85 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick=${() => {
                window.soundEngine.playClick();
                if (view === "game" && engineRef.current) {
                  engineRef.current.stop();
                }
                setView("home");
              }}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-600 flex items-center justify-center shadow-[0_0_16px_rgba(0,245,255,0.45)] group-hover:scale-105 transition-transform">
                <${Icon} name="Gamepad2" size=${20} className="text-slate-950" />
              </div>
              <div>
                <div className="font-display font-extrabold text-sm sm:text-base tracking-wide text-white leading-tight">
                  VERİ TÜRLERİ <span className="text-cyan-400">LABİRENTİ</span>
                </div>
                <div className="text-[11px] text-slate-400 hidden sm:block">
                  9. Sınıf Bilişim Teknolojileri ve Yazılım
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <!-- Veritabanı Modu Rozeti -->
              <span
                className=${`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  dbMode === "firebase"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/40"
                    : "bg-slate-800/80 text-slate-300 border-slate-700"
                }`}
                title=${
                  dbMode === "firebase"
                    ? "Firebase Realtime Database ile canlı çok oyunculu senkronizasyon aktif"
                    : "Firebase yapılandırılmadı; otomatik yerel depolama (localStorage) yedek modu aktif"
                }
              >
                <${Icon} name=${dbMode === "firebase" ? "Cloud" : "HardDrive"} size=${13} />
                ${dbMode === "firebase" ? "Canlı Bulut" : "Yerel Mod"}
              </span>

              ${view !== "game" &&
              html`
                <nav className="flex items-center bg-slate-900/80 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick=${() => {
                      window.soundEngine.playClick();
                      setView("home");
                    }}
                    className=${`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      view === "home"
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <${Icon} name="Home" size=${14} />
                    <span className="hidden sm:inline">Giriş</span>
                  </button>
                  <button
                    type="button"
                    onClick=${() => {
                      window.soundEngine.playClick();
                      setView("leaderboard");
                    }}
                    className=${`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      view === "leaderboard"
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <${Icon} name="Trophy" size=${14} />
                    <span>Liderlik Tablosu</span>
                  </button>
                </nav>
              `}

              <!-- Sağ Üst Ses Açma / Kapatma Butonu -->
              <button
                type="button"
                onClick=${handleToggleMute}
                className=${`p-2 rounded-xl border transition-all ${
                  muted
                    ? "bg-slate-900/80 text-slate-400 border-slate-700 hover:text-white"
                    : "bg-cyan-500/15 text-cyan-300 border-cyan-400/40 shadow-[0_0_12px_rgba(0,245,255,0.2)] hover:bg-cyan-500/25"
                }`}
                title=${muted ? "Sesi Aç" : "Sesi Kapat"}
                aria-label=${muted ? "Sesi Aç" : "Sesi Kapat"}
              >
                <${Icon} name=${muted ? "VolumeX" : "Volume2"} size=${18} />
              </button>
            </div>
          </div>
        </header>

        <!-- ANA İÇERİK -->
        <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 py-5 sm:py-7">
          <!-- ==================== 1. GİRİŞ EKRANI ==================== -->
          ${view === "home" &&
          html`
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <!-- Sol Sütun: Öğrenci Giriş Formu -->
              <section className="lg:col-span-6 rounded-2xl border border-cyan-500/30 bg-slate-900/70 backdrop-blur-md p-6 shadow-[0_0_40px_rgba(0,245,255,0.08)]">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-bold mb-4">
                  <${Icon} name="Sparkles" size=${14} />
                  Siber-Neon Labirent Kovalamaca
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                  Veri Türleri <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400">Labirent Macerası</span>
                </h1>
                <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                  Hata virüslerine yakalanmadan ekranda beliren verinin doğru veri türü portalına ulaş! Hızlı cevap ver, puanları topla ve şubende zirveye çık.
                </p>

                <form onSubmit=${handleStartGame} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Ad Soyad
                    </label>
                    <input
                      type="text"
                      required
                      maxLength=${40}
                      value=${student.name}
                      onChange=${(e) => {
                        setStudent({ ...student, name: e.target.value });
                        setFormError("");
                      }}
                      placeholder="Örn: Zeynep Yılmaz"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                        Okul Numarası
                      </label>
                      <input
                        type="text"
                        required
                        maxLength=${15}
                        value=${student.schoolNo}
                        onChange=${(e) => {
                          setStudent({ ...student, schoolNo: e.target.value });
                          setFormError("");
                        }}
                        placeholder="Örn: 412"
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                        Şube / Oda Kodu
                      </label>
                      <input
                        type="text"
                        required
                        maxLength=${16}
                        value=${student.room}
                        onChange=${(e) => {
                          setStudent({ ...student, room: e.target.value });
                          setFormError("");
                        }}
                        placeholder="Örn: 9-A veya LAB1"
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700 text-cyan-300 font-mono font-bold uppercase placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
                      />
                    </div>
                  </div>

                  <!-- Hızlı Şube Seçimi -->
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-400 mr-1">Hızlı Seç:</span>
                    ${PRESET_ROOMS.map(
                      (rm) => html`
                        <button
                          key=${rm}
                          type="button"
                          onClick=${() => {
                            window.soundEngine.playClick();
                            setStudent({ ...student, room: rm });
                          }}
                          className=${`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                            window.normalizeRoomCode(student.room) === rm
                              ? "bg-cyan-500/25 text-cyan-200 border-cyan-400/70"
                              : "bg-slate-950/70 text-slate-400 border-slate-700/80 hover:text-white hover:border-slate-500"
                          }`}
                        >
                          ${rm}
                        </button>
                      `
                    )}
                  </div>

                  ${formError &&
                  html`
                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-300 text-xs font-semibold flex items-center gap-2">
                      <${Icon} name="AlertTriangle" size=${15} />
                      <span>${formError}</span>
                    </div>
                  `}

                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-xl font-display font-extrabold text-base tracking-wide text-slate-950 bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 shadow-[0_0_28px_rgba(0,245,255,0.4)] hover:shadow-[0_0_36px_rgba(0,245,255,0.6)] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <${Icon} name="Play" size=${20} fill="currentColor" />
                    LABİRENTE BAŞLA
                  </button>
                </form>

                <!-- Kontroller Mini Şeridi -->
                <div className="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-center text-[11px] text-slate-400">
                  <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="text-cyan-300 font-bold">↑↓←→ / WASD</div>
                    <div>Klavye Kontrolü</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="text-fuchsia-300 font-bold">D-Pad & Kaydır</div>
                    <div>Akıllı Tahta / Mobil</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
                    <div className="text-emerald-300 font-bold">12 Soru • 3 Can</div>
                    <div>+Hız & Seri Bonusu</div>
                  </div>
                </div>
              </section>

              <!-- Sağ Sütun: Veri Türleri Mini Rehber & Canlı İlk 3 -->
              <section className="lg:col-span-6 space-y-5">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md p-5">
                  <div className="flex items-center justify-between mb-3.5">
                    <h2 className="font-bold text-slate-100 flex items-center gap-2 text-sm sm:text-base">
                      <${Icon} name="BookOpen" size=${17} className="text-cyan-400" />
                      Labirentteki 5 Veri Türü Portalı
                    </h2>
                    <span className="text-[11px] text-slate-400">Hızlı Hatırlatma</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    ${window.GAME_DATA.DATA_TYPES.map(
                      (dt) => html`
                        <div
                          key=${dt.id}
                          className="p-3 rounded-xl bg-slate-950/75 border border-slate-800/90 hover:border-slate-700 transition-colors"
                          style=${{ borderLeftWidth: "3px", borderLeftColor: dt.color }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs sm:text-sm text-white leading-tight">${dt.name}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-snug">${dt.description}</p>
                          <div className="mt-1.5 text-[11px] text-slate-400">
                            <span className="text-slate-500">Karakterler:</span> ${dt.characters}
                          </div>
                          <div className="mt-1 text-[11px] font-mono text-slate-300">
                            Örn: <span style=${{ color: dt.color }}>${dt.example}</span>
                          </div>
                        </div>
                      `
                    )}
                  </div>

                  <!-- UNUTMA! Bilgi Kutusu -->
                  <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-200 leading-relaxed flex items-start gap-2">
                    <span className="text-base leading-none shrink-0">💡</span>
                    <div>
                      <span className="font-extrabold text-amber-300">UNUTMA! </span>
                      ${window.GAME_DATA.UNUTMA_NOTE}
                    </div>
                  </div>
                </div>

                <!-- Canlı Liderlik Önizleme Kartı -->
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-bold text-slate-100 flex items-center gap-2 text-sm sm:text-base">
                      <${Icon} name="Trophy" size=${17} className="text-amber-400" />
                      Günün Liderleri
                    </h2>
                    <button
                      type="button"
                      onClick=${() => {
                        window.soundEngine.playClick();
                        setView("leaderboard");
                      }}
                      className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                    >
                      Tümünü Gör
                      <${Icon} name="ChevronRight" size=${14} />
                    </button>
                  </div>

                  ${entries.length === 0
                    ? html`
                        <p className="text-xs text-slate-400 py-3">
                          Henüz skor kaydedilmedi. İlk sırayı kapmak için hemen başla!
                        </p>
                      `
                    : html`
                        <div className="space-y-2">
                          ${entries.slice(0, 3).map(
                            (e, idx) => html`
                              <div
                                key=${e.id || idx}
                                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/75 border border-slate-800"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <${RankBadge} rank=${idx + 1} />
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold text-slate-100 truncate">${e.name}</div>
                                    <div className="text-[11px] text-slate-400">
                                      ${e.room} • No: ${e.schoolNo}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right font-mono shrink-0">
                                  <div className="text-sm font-extrabold text-cyan-300">${e.score} p</div>
                                  <div className="text-[11px] text-slate-400">${Number(e.duration || 0).toFixed(1)} sn</div>
                                </div>
                              </div>
                            `
                          )}
                        </div>
                      `}
                </div>
              </section>
            </div>
          `}

          <!-- ==================== 2. OYUN EKRANI ==================== -->
          ${view === "game" &&
          html`
            <div className="max-w-4xl mx-auto space-y-3.5">
              <!-- Üst Soru Kartı -->
              <div className="relative rounded-2xl border-2 border-cyan-400/50 bg-gradient-to-r from-slate-900/95 via-[#0F1E3A]/95 to-slate-900/95 p-4 sm:px-6 shadow-[0_0_32px_rgba(0,245,255,0.16)] overflow-hidden">
                <!-- İlerleme Çizgisi -->
                <div className="absolute top-0 left-0 right-0 h-1 bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-400 transition-all duration-300"
                    style=${{ width: `${progressPct}%` }}
                  ></div>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-display font-extrabold text-xs sm:text-sm whitespace-nowrap">
                      Soru ${Math.min(hud.questionIndex + 1, hud.totalQuestions)}/${hud.totalQuestions}
                    </span>
                    <span className="text-xs sm:text-sm text-slate-300 font-medium">
                      Ekranda beliren veri →
                    </span>
                  </div>

                  <!-- Belirgin Değer Gösterimi -->
                  <div className="flex-1 flex justify-center">
                    <div className="px-5 py-2 rounded-xl bg-slate-950/90 border border-cyan-400/60 shadow-[inset_0_0_18px_rgba(0,245,255,0.14),0_0_16px_rgba(0,245,255,0.2)]">
                      <span
                        className=${`font-mono font-extrabold text-white tracking-wide ${
                          currentQ && currentQ.value.length > 18
                            ? "text-lg sm:text-xl"
                            : "text-xl sm:text-3xl"
                        }`}
                      >
                        ${currentQ ? currentQ.value : "..."}
                      </span>
                    </div>
                  </div>

                  <!-- Hız Bonusu / Virüs Sersemleme Durumu -->
                  <div className="flex items-center justify-end gap-2">
                    ${hud.bugsStunned
                      ? html`
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-500/20 border border-sky-300/60 text-sky-200 text-xs font-bold animate-pulse">
                            <${Icon} name="Zap" size=${14} />
                            Virüsler Yavaşladı!
                          </span>
                        `
                      : html`
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-mono font-bold">
                            <${Icon} name="Zap" size=${13} />
                            Hız +${hud.speedBonus}
                          </span>
                        `}
                  </div>
                </div>
              </div>

              <!-- Can, Puan, Süre ve Araç Çubuğu -->
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                  <!-- Can (3 Kalp) -->
                  <div className="flex items-center gap-1.5" title="Kalan Can">
                    ${[0, 1, 2].map((i) => {
                      const alive = i < hud.lives;
                      return html`
                        <span
                          key=${i}
                          className=${`transition-all duration-300 ${
                            alive
                              ? "text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.75)] scale-100"
                              : "text-slate-700 scale-90"
                          }`}
                        >
                          <${Icon}
                            name="Heart"
                            size=${20}
                            fill=${alive ? "currentColor" : "none"}
                          />
                        </span>
                      `;
                    })}
                  </div>

                  <!-- Puan & Seri -->
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-semibold">PUAN:</span>
                    <span className="font-mono font-extrabold text-lg text-cyan-300">
                      ${hud.score}
                    </span>
                    ${hud.streak >= 2 &&
                    html`
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/40">
                        🔥 ${hud.streak}x Seri
                      </span>
                    `}
                  </div>

                  <!-- Geçen Süre -->
                  <div className="flex items-center gap-1.5 text-slate-200 font-mono text-sm font-bold">
                    <${Icon} name="Timer" size=${15} className="text-cyan-400" />
                    <span>${formatClock(hud.elapsedTime)}</span>
                  </div>

                  <!-- Aktif Virüs Sayısı -->
                  <div className="hidden sm:flex items-center gap-1.5 text-xs text-rose-300/90 font-semibold">
                    <${Icon} name="Bug" size=${14} />
                    <span>${hud.activeBugs} Virüs</span>
                  </div>
                </div>

                <!-- Sağ Kontroller -->
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick=${() => {
                      window.soundEngine.playClick();
                      setShowDpad((v) => !v);
                    }}
                    className=${`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${
                      showDpad
                        ? "bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/50"
                        : "bg-slate-800/80 text-slate-300 border-slate-700 hover:text-white"
                    }`}
                    title="Dokunmatik / Akıllı Tahta Yön Tuşlarını Aç/Kapat"
                  >
                    <${Icon} name="Gamepad2" size=${14} />
                    <span className="hidden sm:inline">D-Pad</span>
                  </button>

                  <button
                    type="button"
                    onClick=${() => {
                      window.soundEngine.playClick();
                      engineRef.current && engineRef.current.togglePause();
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800/90 text-slate-200 border border-slate-700 hover:border-cyan-400/50 hover:text-cyan-200 transition-all flex items-center gap-1.5"
                  >
                    <${Icon} name=${paused ? "Play" : "Pause"} size=${14} />
                    <span>${paused ? "Devam Et" : "Duraklat"}</span>
                  </button>

                  <button
                    type="button"
                    onClick=${() => {
                      window.soundEngine.playClick();
                      engineRef.current && engineRef.current.stop();
                      setView("home");
                    }}
                    className="p-1.5 rounded-lg text-slate-400 bg-slate-800/70 border border-slate-700 hover:text-rose-300 hover:border-rose-400/40 transition-all"
                    title="Ana Ekrana Dön"
                  >
                    <${Icon} name="LogOut" size=${15} />
                  </button>
                </div>
              </div>

              <!-- 60 FPS HTML5 Canvas Labirent Sahnesi -->
              <div className="relative rounded-2xl p-1.5 bg-gradient-to-b from-cyan-500/35 via-indigo-500/20 to-cyan-500/35 shadow-[0_0_45px_rgba(0,245,255,0.16)]">
                <div className="relative rounded-xl overflow-hidden bg-[#0B0F19]">
                  <canvas
                    ref=${canvasRef}
                    className="block w-full h-auto aspect-[21/15] touch-none select-none"
                  />

                  <!-- Anlık Geri Bildirim Toast -->
                  ${feedback &&
                  html`
                    <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[92%] sm:w-auto max-w-lg z-20">
                      <div
                        className=${`px-4 py-2.5 rounded-xl backdrop-blur-md border shadow-xl flex items-start gap-2.5 ${
                          feedback.kind === "success"
                            ? "bg-emerald-950/90 border-emerald-400/60 text-emerald-100"
                            : feedback.kind === "levelup"
                            ? "bg-indigo-950/90 border-fuchsia-400/60 text-fuchsia-100"
                            : "bg-rose-950/92 border-rose-400/70 text-rose-100"
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">
                          <${Icon}
                            name=${
                              feedback.kind === "success"
                                ? "CheckCircle2"
                                : feedback.kind === "levelup"
                                ? "Sparkles"
                                : "XCircle"
                            }
                            size=${18}
                          />
                        </span>
                        <div className="text-xs sm:text-sm leading-snug">
                          <div className="font-extrabold">${feedback.title}</div>
                          <div className="opacity-90 text-xs">${feedback.detail}</div>
                        </div>
                      </div>
                    </div>
                  `}
                </div>
              </div>

              <!-- Opsiyonel Sanal Yön Tuşları (D-Pad — Akıllı Tahta & Mobil) -->
              ${showDpad &&
              html`
                <div className="flex flex-col items-center pt-1 select-none">
                  <div className="grid grid-cols-3 gap-2 w-48">
                    <div></div>
                    <button
                      type="button"
                      onPointerDown=${handleDpadPress("up")}
                      className="h-14 rounded-xl bg-slate-900/90 border border-cyan-400/45 text-cyan-300 active:bg-cyan-400 active:text-slate-950 shadow-[0_0_15px_rgba(0,245,255,0.18)] flex items-center justify-center touch-manipulation"
                      aria-label="Yukarı"
                    >
                      <${Icon} name="ArrowUp" size=${26} />
                    </button>
                    <div></div>

                    <button
                      type="button"
                      onPointerDown=${handleDpadPress("left")}
                      className="h-14 rounded-xl bg-slate-900/90 border border-cyan-400/45 text-cyan-300 active:bg-cyan-400 active:text-slate-950 shadow-[0_0_15px_rgba(0,245,255,0.18)] flex items-center justify-center touch-manipulation"
                      aria-label="Sola"
                    >
                      <${Icon} name="ArrowLeft" size=${26} />
                    </button>
                    <button
                      type="button"
                      onPointerDown=${handleDpadPress("down")}
                      className="h-14 rounded-xl bg-slate-900/90 border border-cyan-400/45 text-cyan-300 active:bg-cyan-400 active:text-slate-950 shadow-[0_0_15px_rgba(0,245,255,0.18)] flex items-center justify-center touch-manipulation"
                      aria-label="Aşağı"
                    >
                      <${Icon} name="ArrowDown" size=${26} />
                    </button>
                    <button
                      type="button"
                      onPointerDown=${handleDpadPress("right")}
                      className="h-14 rounded-xl bg-slate-900/90 border border-cyan-400/45 text-cyan-300 active:bg-cyan-400 active:text-slate-950 shadow-[0_0_15px_rgba(0,245,255,0.18)] flex items-center justify-center touch-manipulation"
                      aria-label="Sağa"
                    >
                      <${Icon} name="ArrowRight" size=${26} />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Oyuncu: <span className="text-slate-300 font-semibold">${student.name}</span> (${student.room}) • Tuşlarla veya ekranı kaydırarak yön verin
                  </p>
                </div>
              `}
            </div>
          `}

          <!-- ==================== 3. OYUN SONU EKRANI ==================== -->
          ${view === "result" &&
          lastResult &&
          html`
            <div className="max-w-4xl mx-auto space-y-6">
              <div
                className=${`rounded-2xl border p-6 sm:p-8 text-center backdrop-blur-md ${
                  lastResult.completed
                    ? "border-emerald-400/45 bg-gradient-to-b from-emerald-950/40 via-slate-900/85 to-slate-900/90 shadow-[0_0_45px_rgba(52,211,153,0.16)]"
                    : "border-rose-400/45 bg-gradient-to-b from-rose-950/40 via-slate-900/85 to-slate-900/90 shadow-[0_0_45px_rgba(244,63,94,0.16)]"
                }`}
              >
                <div
                  className=${`inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-3 border ${
                    lastResult.completed
                      ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                      : "bg-rose-500/20 border-rose-400/50 text-rose-300"
                  }`}
                >
                  <${Icon} name=${lastResult.completed ? "Trophy" : "Bug"} size=${32} />
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  ${lastResult.completed ? "TEBRİKLER! LABİRENTİ TAMAMLADIN!" : "OYUN BİTTİ — CANLAR TÜKENDİ"}
                </h1>
                <p className="text-slate-300 text-sm mt-1.5">
                  <span className="font-bold text-cyan-300">${student.name}</span> • Okul No: ${student.schoolNo} • Şube: <span className="font-bold text-indigo-300">${student.room}</span>
                </p>

                <!-- Özet Kartlar -->
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 max-w-2xl mx-auto">
                  <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                    <div className="text-xs text-slate-400">Toplam Puan</div>
                    <div className="text-2xl font-mono font-extrabold text-cyan-300 mt-1">${lastResult.score}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                    <div className="text-xs text-slate-400">Tamamlama Süresi</div>
                    <div className="text-2xl font-mono font-extrabold text-white mt-1">
                      ${lastResult.duration.toFixed(1)} <span className="text-xs text-slate-400">sn</span>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                    <div className="text-xs text-slate-400">Doğru Cevap</div>
                    <div className="text-2xl font-mono font-extrabold text-emerald-300 mt-1">
                      ${lastResult.correctCount}/${lastResult.totalQuestions}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800">
                    <div className="text-xs text-slate-400">${student.room} Sıralaman</div>
                    <div className="text-2xl font-mono font-extrabold text-amber-300 mt-1">
                      ${roomRank ? `#${roomRank}` : "-"}
                    </div>
                  </div>
                </div>

                <!-- Aksiyon Butonları -->
                <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick=${handleReplay}
                    className="px-6 py-3 rounded-xl font-display font-extrabold text-sm text-slate-950 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 shadow-[0_0_24px_rgba(0,245,255,0.35)] transition-all flex items-center gap-2"
                  >
                    <${Icon} name="RotateCcw" size=${17} />
                    TEKRAR OYNA
                  </button>
                  <button
                    type="button"
                    onClick=${() => {
                      window.soundEngine.playClick();
                      setView("leaderboard");
                    }}
                    className="px-5 py-3 rounded-xl font-bold text-sm bg-slate-800/90 text-slate-100 border border-slate-700 hover:border-cyan-400/50 transition-all flex items-center gap-2"
                  >
                    <${Icon} name="Trophy" size=${16} className="text-amber-400" />
                    Tüm Liderlik Tablosu
                  </button>
                  <button
                    type="button"
                    onClick=${() => {
                      window.soundEngine.playClick();
                      setView("home");
                    }}
                    className="px-5 py-3 rounded-xl font-bold text-sm bg-slate-900/80 text-slate-300 border border-slate-800 hover:text-white transition-all"
                  >
                    Ana Ekran
                  </button>
                </div>
              </div>

              <!-- Hata İnceleme / Öğrenme Kartı -->
              ${lastResult.mistakes && lastResult.mistakes.length > 0
                ? html`
                    <div className="rounded-2xl border border-amber-500/30 bg-slate-900/70 p-5">
                      <h2 className="font-bold text-amber-300 text-sm sm:text-base flex items-center gap-2 mb-3">
                        <${Icon} name="BookOpen" size=${17} />
                        Hızlı Tekrar — Hatalı Portal Seçimlerin (${lastResult.mistakes.length})
                      </h2>
                      <div className="space-y-2.5">
                        ${lastResult.mistakes.map(
                          (m, idx) => html`
                            <div
                              key=${idx}
                              className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 text-xs sm:text-sm"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-bold text-white px-2 py-0.5 rounded bg-slate-800">
                                  ${m.value}
                                </span>
                                <span className="text-rose-400 line-through">${m.chosen}</span>
                                <span className="text-slate-500">→</span>
                                <span className="text-emerald-300 font-bold">${m.expected}</span>
                              </div>
                              <p className="text-slate-400 text-xs mt-1">${m.explanation}</p>
                            </div>
                          `
                        )}
                      </div>
                    </div>
                  `
                : lastResult.completed &&
                  html`
                    <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-center text-sm text-emerald-200 font-semibold flex items-center justify-center gap-2">
                      <${Icon} name="Award" size=${18} />
                      Kusursuz Performans! Hiç yanlış veri türü portalına girmeden tamamladın!
                    </div>
                  `}

              <!-- Oyun Sonu Canlı Liderlik Tablosu -->
              <div className="rounded-2xl border border-cyan-500/25 bg-slate-900/70 p-5">
                <h2 className="font-bold text-white text-base mb-4 flex items-center gap-2">
                  <${Icon} name="Trophy" size=${18} className="text-amber-400" />
                  Canlı Liderlik Tablosu
                </h2>
                <${LeaderboardTable}
                  entries=${entries}
                  selectedRoom=${leaderboardRoom}
                  onRoomChange=${setLeaderboardRoom}
                  highlightId=${savedRecordId}
                  compact=${true}
                />
              </div>
            </div>
          `}

          <!-- ==================== 4. LİDERLİK TABLOSU SEKMESİ ==================== -->
          ${view === "leaderboard" &&
          html`
            <div className="rounded-2xl border border-cyan-500/25 bg-slate-900/70 backdrop-blur-md p-5 sm:p-6 shadow-[0_0_40px_rgba(0,245,255,0.08)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2.5">
                    <${Icon} name="Trophy" size=${24} className="text-amber-400" />
                    Canlı Liderlik Tablosu
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Tüm şubeleri karşılaştır veya kendi şubendeki sıralamanı anlık takip et.
                  </p>
                </div>
                <button
                  type="button"
                  onClick=${() => {
                    window.soundEngine.playClick();
                    setView("home");
                  }}
                  className="px-4 py-2 rounded-xl font-bold text-xs sm:text-sm text-slate-950 bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 shadow-[0_0_16px_rgba(0,245,255,0.3)] flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <${Icon} name="Play" size=${15} fill="currentColor" />
                  Oyuna Başla
                </button>
              </div>

              <${LeaderboardTable}
                entries=${entries}
                selectedRoom=${leaderboardRoom}
                onRoomChange=${setLeaderboardRoom}
                highlightId=${savedRecordId}
              />
            </div>
          `}
        </main>

        <!-- Alt Bilgi -->
        <footer className="relative z-10 py-3 px-4 text-center text-[11px] text-slate-500 border-t border-slate-900/80">
          9. Sınıf Bilişim Teknolojileri ve Yazılım • Veri Türleri Labirent Macerası
        </footer>

        <!-- SAĞ ALT GİZLİ ÖĞRETMEN PANELİ KİLİT BUTONU -->
        <button
          type="button"
          onClick=${() => {
            window.soundEngine.playClick();
            setTeacherOpen(true);
          }}
          className="fixed bottom-4 right-4 z-40 w-10 h-10 rounded-full bg-slate-900/85 border border-slate-700/80 text-slate-400 hover:text-cyan-300 hover:border-cyan-400/60 hover:shadow-[0_0_16px_rgba(0,245,255,0.3)] flex items-center justify-center transition-all backdrop-blur-md"
          title="Öğretmen Kontrol Paneli"
          aria-label="Öğretmen Kontrol Paneli"
        >
          <${Icon} name="Lock" size=${16} />
        </button>

        <!-- ÖĞRETMEN KONTROL PANELİ MODALI -->
        <${TeacherModal}
          isOpen=${teacherOpen}
          onClose=${() => setTeacherOpen(false)}
          entries=${entries}
          dbMode=${dbMode}
        />
      </div>
    `;
  }

  const rootEl = document.getElementById("root");
  if (rootEl) {
    if (typeof window.__LABIRENT_MOUNTED__ === "function") {
      window.__LABIRENT_MOUNTED__();
    }
    ReactDOM.createRoot(rootEl).render(React.createElement(App));
  }
})();
