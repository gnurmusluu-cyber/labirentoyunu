/**
 * ============================================================================
 * 60 FPS HTML5 CANVAS 2D LABİRENT OYUN MOTORU ("Veri Türleri Labirent Macerası")
 * ============================================================================
 * Özellikler:
 * - Pac-Man tarzı input buffering & akıcı köşe dönüşü (corner assist)
 * - Yöne göre gözleri dönen, neon iz bırakan veri gezgini robot karakter
 * - Akıllı devriye/takip yapan animasyonlu Hata Virüsü (Bug) botları
 * - Doğru cevapta virüs sersemletme, konfeti/neon kıvılcım patlaması, dinamik portal karışımı
 * - Yanlış cevap veya çarpışmada ekran sarsıntısı (screen shake), kırmızı flaş, güvenli ışınlanma
 */
(function () {
  const TILE = 42;
  const COLS = 21;
  const ROWS = 15;
  const WIDTH = COLS * TILE;   // 882
  const HEIGHT = ROWS * TILE;  // 630

  // 21 x 15 tam simetrik, çıkmaz sokaksız 5 portallı siber labirent
  const MAZE_TEMPLATE = [
    "#####################", // 0
    "#000...#.222.#...111#", // 1
    "#000.#.#.222.#.#.111#", // 2
    "#....#.........#....#", // 3
    "#.####.#.###.#.####.#", // 4
    "#......#.....#......#", // 5
    "#.###.##.###.##.###.#", // 6
    "#.........S.........#", // 7
    "#.###.##.###.##.###.#", // 8
    "#......#.....#......#", // 9
    "#.####.#.###.#.####.#", // 10
    "#....#.........#....#", // 11
    "#333.#.#.###.#.#.444#", // 12
    "#333...#.....#...444#", // 13
    "#####################"  // 14
  ];

  // 5 stratejik portal odasının grid konumları (her biri 3x2 kare = 126x84 px)
  const PORTAL_SLOTS = [
    { slotId: 0, col: 1, row: 1, w: 3, h: 2 },   // Sol Üst
    { slotId: 1, col: 17, row: 1, w: 3, h: 2 },  // Sağ Üst
    { slotId: 2, col: 9, row: 1, w: 3, h: 2 },   // Üst Orta
    { slotId: 3, col: 1, row: 12, w: 3, h: 2 },  // Sol Alt
    { slotId: 4, col: 17, row: 12, w: 3, h: 2 }  // Sağ Alt
  ];

  const PLAYER_SPAWN = { col: 10, row: 7 };

  const DIRS = {
    up: { x: 0, y: -1, name: "up" },
    down: { x: 0, y: 1, name: "down" },
    left: { x: -1, y: 0, name: "left" },
    right: { x: 1, y: 0, name: "right" }
  };

  const OPPOSITE = {
    up: "down",
    down: "up",
    left: "right",
    right: "left"
  };

  function isWall(col, row) {
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return true;
    return MAZE_TEMPLATE[row][col] === "#";
  }

  function tileCenter(col, row) {
    return {
      x: (col + 0.5) * TILE,
      y: (row + 0.5) * TILE
    };
  }

  class MazeGameEngine {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.callbacks = callbacks;

      this.rafId = null;
      this.lastTime = 0;
      this.running = false;
      this.paused = false;
      this.finished = false;

      // Arka plan yıldızları / veri tozları
      this.ambientDots = Array.from({ length: 36 }, () => ({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        r: 0.8 + Math.random() * 1.6,
        alpha: 0.15 + Math.random() * 0.35,
        speed: 8 + Math.random() * 14
      }));

      this._setupCanvas();
      this._bindControls();
      this.resetGame();
    }

    _setupCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = WIDTH * dpr;
      this.canvas.height = HEIGHT * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _bindControls() {
      this._onKeyDown = (e) => {
        if (!this.running || this.finished) return;
        const key = e.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
          e.preventDefault();
        }
        if (key === "p" || key === " ") {
          this.togglePause();
          return;
        }
        if (this.paused) return;

        if (key === "arrowup" || key === "w") this.setDirection("up");
        else if (key === "arrowdown" || key === "s") this.setDirection("down");
        else if (key === "arrowleft" || key === "a") this.setDirection("left");
        else if (key === "arrowright" || key === "d") this.setDirection("right");
      };

      // Dokunmatik kaydırma (Swipe) desteği
      this._touchStart = null;
      this._onTouchStart = (e) => {
        if (!e.touches || !e.touches[0]) return;
        window.soundEngine && window.soundEngine.unlock();
        this._touchStart = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        };
      };
      this._onTouchMove = (e) => {
        if (!this._touchStart || !e.touches || !e.touches[0]) return;
        const dx = e.touches[0].clientX - this._touchStart.x;
        const dy = e.touches[0].clientY - this._touchStart.y;
        const threshold = 22;
        if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
          e.preventDefault();
          if (Math.abs(dx) > Math.abs(dy)) {
            this.setDirection(dx > 0 ? "right" : "left");
          } else {
            this.setDirection(dy > 0 ? "down" : "up");
          }
          this._touchStart = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY
          };
        }
      };
      this._onTouchEnd = () => {
        this._touchStart = null;
      };

      window.addEventListener("keydown", this._onKeyDown, { passive: false });
      this.canvas.addEventListener("touchstart", this._onTouchStart, { passive: true });
      this.canvas.addEventListener("touchmove", this._onTouchMove, { passive: false });
      this.canvas.addEventListener("touchend", this._onTouchEnd, { passive: true });
    }

    destroy() {
      this.stop();
      window.removeEventListener("keydown", this._onKeyDown);
      this.canvas.removeEventListener("touchstart", this._onTouchStart);
      this.canvas.removeEventListener("touchmove", this._onTouchMove);
      this.canvas.removeEventListener("touchend", this._onTouchEnd);
    }

    setDirection(dirName) {
      if (!DIRS[dirName] || this.paused || this.finished) return;
      window.soundEngine && window.soundEngine.unlock();
      this.player.nextDir = dirName;
      if (!this.player.dir) {
        const col = Math.floor(this.player.x / TILE);
        const row = Math.floor(this.player.y / TILE);
        const d = DIRS[dirName];
        if (!isWall(col + d.x, row + d.y)) {
          this.player.dir = dirName;
          this.player.facing = dirName;
        }
      }
    }

    togglePause() {
      if (this.finished) return this.paused;
      this.paused = !this.paused;
      if (!this.paused) {
        this.lastTime = performance.now();
      }
      if (this.callbacks.onPauseChange) {
        this.callbacks.onPauseChange(this.paused);
      }
      return this.paused;
    }

    setPaused(val) {
      if (this.finished) return;
      this.paused = Boolean(val);
      if (!this.paused) {
        this.lastTime = performance.now();
      }
      if (this.callbacks.onPauseChange) {
        this.callbacks.onPauseChange(this.paused);
      }
    }

    resetGame() {
      const { generateQuestionDeck, QUESTIONS_PER_GAME } = window.GAME_DATA;

      this.deck = generateQuestionDeck(QUESTIONS_PER_GAME);
      this.questionIndex = 0;
      this.lives = 3;
      this.score = 0;
      this.streak = 0;
      this.correctCount = 0;
      this.mistakes = []; // Öğrencinin son ekranda incelemesi için hata geçmişi
      this.elapsedTime = 0;
      this.questionElapsed = 0;
      this.finished = false;
      this.paused = false;

      // Efekt durumları
      this.particles = [];
      this.shockwaves = [];
      this.floatingTexts = [];
      this.trail = [];
      this.shakeTime = 0;
      this.shakeMagnitude = 0;
      this.redFlashAlpha = 0;
      this.cyanFlashAlpha = 0;
      this.clock = 0;

      // Oyuncu başlangıç
      this._resetPlayerPosition(1.8);

      // Portalları dağıt (oyuncunun bulunduğu konuma takılmadan)
      this.portals = [];
      this.lockedSlotId = null;
      this._assignPortals(false);

      // Düşman Virüsleri (2 başlangıç + 5. soruda 3. virüs devreye girer)
      this.enemies = [
        this._createEnemy("syntax", "Syntax Bug", 6, 3, "#FF2A5F", "#FF6B9D", 3.15, 0.65, true),
        this._createEnemy("null", "Null Virüs", 14, 11, "#C026D3", "#F0ABFC", 3.05, 0.58, true),
        this._createEnemy("overflow", "Overflow Bot", 14, 3, "#F97316", "#FDBA74", 3.35, 0.68, false)
      ];

      this._emitHud();
    }

    _createEnemy(id, label, spawnCol, spawnRow, primaryColor, accentColor, baseSpeed, chaseBias, active) {
      const pos = tileCenter(spawnCol, spawnRow);
      return {
        id,
        label,
        spawnCol,
        spawnRow,
        x: pos.x,
        y: pos.y,
        dir: "left",
        primaryColor,
        accentColor,
        baseSpeed,
        chaseBias,
        active,
        stunTimer: 0,
        legPhase: Math.random() * Math.PI * 2,
        lastDecisionTile: ""
      };
    }

    _resetPlayerPosition(invulnSeconds = 2.2) {
      const spawn = tileCenter(PLAYER_SPAWN.col, PLAYER_SPAWN.row);
      this.player = {
        x: spawn.x,
        y: spawn.y,
        dir: null,
        nextDir: null,
        facing: "right",
        speed: 4.95 * TILE,
        invulnTimer: invulnSeconds,
        blinkTimer: 0,
        mouthPhase: 0
      };
      this.trail = [];
    }

    /**
     * 5 veri türünü 5 stratejik portal odasına dinamik olarak yerleştirir.
     * Eğer oyuncu şu an bir odanın içindeyse, yeni sorunun DOĞRU cevabını
     * o odaya koymaz ve odayı oyuncu çıkana kadar geçici kilitler.
     */
    _assignPortals(avoidPlayerSlot = true) {
      const { DATA_TYPES, shuffleArray } = window.GAME_DATA;
      const currentQ = this.deck[this.questionIndex];
      const currentSlot = avoidPlayerSlot ? this._getPlayerPortalSlotId() : null;

      let shuffledTypes = shuffleArray(DATA_TYPES);

      // Doğru cevabın oyuncunun şu an içinde durduğu odaya düşmesini önle
      if (currentSlot !== null && currentQ) {
        if (shuffledTypes[currentSlot].id === currentQ.type) {
          const swapIdx = (currentSlot + 1 + Math.floor(Math.random() * 4)) % 5;
          [shuffledTypes[currentSlot], shuffledTypes[swapIdx]] = [
            shuffledTypes[swapIdx],
            shuffledTypes[currentSlot]
          ];
        }
      }

      this.portals = PORTAL_SLOTS.map((slot, idx) => ({
        ...slot,
        dataType: shuffledTypes[idx],
        pulseOffset: idx * 1.1,
        flashTimer: 0.45
      }));

      this.lockedSlotId = currentSlot;
    }

    _getPlayerPortalSlotId() {
      const px = this.player.x;
      const py = this.player.y;
      for (const slot of PORTAL_SLOTS) {
        const left = slot.col * TILE;
        const top = slot.row * TILE;
        const right = (slot.col + slot.w) * TILE;
        const bottom = (slot.row + slot.h) * TILE;
        if (px >= left && px <= right && py >= top && py <= bottom) {
          return slot.slotId;
        }
      }
      return null;
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;

        if (!this.paused && !this.finished) {
          this._update(dt);
        } else {
          // Duraklatıldığında bile hafif arka plan animasyonu için
          this.clock += dt * 0.4;
        }
        this._render();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _emitHud() {
      if (!this.callbacks.onHudUpdate) return;
      const currentQuestion = this.deck[this.questionIndex] || null;
      // Hız bonusu: 15 saniyeden hızlı çözüldükçe +50'den 0'a doğru azalan bonus
      const speedBonus = Math.max(0, Math.round(50 * (1 - Math.min(this.questionElapsed, 15) / 15)));
      const anyStunned = this.enemies.some((e) => e.active && e.stunTimer > 0);
      this.callbacks.onHudUpdate({
        questionIndex: this.questionIndex,
        totalQuestions: this.deck.length,
        currentQuestion,
        lives: this.lives,
        score: this.score,
        streak: this.streak,
        correctCount: this.correctCount,
        elapsedTime: this.elapsedTime,
        speedBonus,
        bugsStunned: anyStunned,
        activeBugs: this.enemies.filter((e) => e.active).length
      });
    }

    _update(dt) {
      this.clock += dt;
      this.elapsedTime += dt;
      this.questionElapsed += dt;

      // Arka plan veri tozları
      for (const dot of this.ambientDots) {
        dot.y -= dot.speed * dt;
        if (dot.y < -4) {
          dot.y = HEIGHT + 4;
          dot.x = Math.random() * WIDTH;
        }
      }

      // Ekran sarsıntısı & flaş sönümleme
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
      if (this.redFlashAlpha > 0) {
        this.redFlashAlpha = Math.max(0, this.redFlashAlpha - dt * 1.9);
      }
      if (this.cyanFlashAlpha > 0) {
        this.cyanFlashAlpha = Math.max(0, this.cyanFlashAlpha - dt * 2.2);
      }

      // Portal yenileme parıltısı
      for (const p of this.portals) {
        if (p.flashTimer > 0) p.flashTimer = Math.max(0, p.flashTimer - dt);
      }

      // Oyuncu güncelleme
      this._updatePlayer(dt);

      // Düşman virüsleri güncelleme
      this._updateEnemies(dt);

      // Portal giriş kontrolü
      this._checkPortals();

      // Virüs çarpışma kontrolü
      this._checkEnemyCollisions();

      // Parçacık, şok dalgası ve yüzen metinler
      this._updateEffects(dt);

      // HUD'ı akıcı güncelle (~12 FPS yeterli ama React hafif olduğu için 100ms throttle)
      if (!this._lastHudEmit || this.clock - this._lastHudEmit >= 0.09) {
        this._lastHudEmit = this.clock;
        this._emitHud();
      }
    }

    _updatePlayer(dt) {
      const p = this.player;
      if (p.invulnTimer > 0) {
        p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      }
      p.mouthPhase += dt * 10;

      const curCol = Math.floor(p.x / TILE);
      const curRow = Math.floor(p.y / TILE);
      const center = tileCenter(curCol, curRow);
      const distToCenter = Math.hypot(p.x - center.x, p.y - center.y);

      // Tamponlanmış yön dönüşü (Pac-Man akıcı köşe dönüşü)
      if (p.nextDir && p.nextDir !== p.dir) {
        const nd = DIRS[p.nextDir];
        // Zıt yöne anında dön
        if (p.dir && OPPOSITE[p.dir] === p.nextDir) {
          p.dir = p.nextDir;
          p.facing = p.nextDir;
        } else if (distToCenter <= TILE * 0.36) {
          // Kavşak merkezine yakınsa ve hedef kare açıksa eksene hizala ve dön
          if (!isWall(curCol + nd.x, curRow + nd.y)) {
            if (nd.x !== 0) p.y = center.y;
            if (nd.y !== 0) p.x = center.x;
            p.dir = p.nextDir;
            p.facing = p.nextDir;
          }
        }
      }

      // Mevcut yönde hareket
      if (p.dir) {
        const d = DIRS[p.dir];
        const step = p.speed * dt;
        const nextX = p.x + d.x * step;
        const nextY = p.y + d.y * step;

        // İleride duvar var mı kontrol et
        const aheadCol = curCol + d.x;
        const aheadRow = curRow + d.y;

        if (isWall(aheadCol, aheadRow)) {
          // Merkez hizasına kadar ilerle ve dur
          if (d.x > 0 && nextX >= center.x) {
            p.x = center.x;
            p.dir = null;
          } else if (d.x < 0 && nextX <= center.x) {
            p.x = center.x;
            p.dir = null;
          } else if (d.y > 0 && nextY >= center.y) {
            p.y = center.y;
            p.dir = null;
          } else if (d.y < 0 && nextY <= center.y) {
            p.y = center.y;
            p.dir = null;
          } else {
            p.x = nextX;
            p.y = nextY;
          }
        } else {
          p.x = nextX;
          p.y = nextY;
          // Eksen sapmasını yumuşakça merkeze çek
          if (d.x !== 0) p.y += (center.y - p.y) * Math.min(1, dt * 18);
          if (d.y !== 0) p.x += (center.x - p.x) * Math.min(1, dt * 18);

          // Hareket sesi & neon iz (trail)
          if (window.soundEngine) window.soundEngine.playMove();
          if (Math.random() < 0.65) {
            this.trail.push({
              x: p.x,
              y: p.y,
              life: 0.28,
              maxLife: 0.28,
              r: 6 + Math.random() * 4
            });
          }
        }
      }

      // Neon iz güncelle
      for (let i = this.trail.length - 1; i >= 0; i--) {
        this.trail[i].life -= dt;
        if (this.trail[i].life <= 0) this.trail.splice(i, 1);
      }
    }

    _updateEnemies(dt) {
      // İlerledikçe çok hafif tempo artışı
      const progressBoost = 1 + Math.min(this.questionIndex, 10) * 0.025;

      for (const enemy of this.enemies) {
        if (!enemy.active) continue;

        enemy.legPhase += dt * (enemy.stunTimer > 0 ? 4 : 13);
        if (enemy.stunTimer > 0) {
          enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
        }

        const speedMultiplier = enemy.stunTimer > 0 ? 0.32 : progressBoost;
        const speed = enemy.baseSpeed * TILE * speedMultiplier;

        const col = Math.floor(enemy.x / TILE);
        const row = Math.floor(enemy.y / TILE);
        const center = tileCenter(col, row);
        const distToCenter = Math.hypot(enemy.x - center.x, enemy.y - center.y);
        const tileKey = `${col},${row}`;

        // Kavşak merkezinde yeni yön seç
        if (distToCenter <= Math.max(3.5, speed * dt * 1.15) && enemy.lastDecisionTile !== tileKey) {
          enemy.x = center.x;
          enemy.y = center.y;
          enemy.lastDecisionTile = tileKey;

          const validDirs = Object.keys(DIRS).filter((dName) => {
            const d = DIRS[dName];
            return !isWall(col + d.x, row + d.y);
          });

          // Mümkünse 180 derece geri dönme
          let choices = validDirs.filter((d) => d !== OPPOSITE[enemy.dir]);
          if (choices.length === 0) choices = validDirs;

          if (choices.length > 0) {
            if (enemy.stunTimer > 0) {
              // Sersemlemişken rastgele / oyuncudan uzaklaşan hareket
              enemy.dir = choices[Math.floor(Math.random() * choices.length)];
            } else if (Math.random() < enemy.chaseBias) {
              // Oyuncuyu takip et (Null Virüs oyuncunun 2 kare önünü hedefler)
              let targetX = this.player.x;
              let targetY = this.player.y;
              if (enemy.id === "null" && this.player.facing) {
                const fd = DIRS[this.player.facing];
                targetX += fd.x * TILE * 2;
                targetY += fd.y * TILE * 2;
              }

              let bestDir = choices[0];
              let bestDist = Infinity;
              for (const dName of choices) {
                const d = DIRS[dName];
                const nx = (col + d.x + 0.5) * TILE;
                const ny = (row + d.y + 0.5) * TILE;
                const dist = Math.hypot(nx - targetX, ny - targetY);
                if (dist < bestDist) {
                  bestDist = dist;
                  bestDir = dName;
                }
              }
              enemy.dir = bestDir;
            } else {
              enemy.dir = choices[Math.floor(Math.random() * choices.length)];
            }
          }
        }

        // Hareket uygula
        const d = DIRS[enemy.dir];
        if (d) {
          const nextX = enemy.x + d.x * speed * dt;
          const nextY = enemy.y + d.y * speed * dt;
          const nextCol = col + d.x;
          const nextRow = row + d.y;

          if (isWall(nextCol, nextRow)) {
            enemy.x = center.x;
            enemy.y = center.y;
            enemy.lastDecisionTile = "";
          } else {
            enemy.x = nextX;
            enemy.y = nextY;
          }
        }
      }
    }

    _checkPortals() {
      const currentQ = this.deck[this.questionIndex];
      if (!currentQ) return;

      const px = this.player.x;
      const py = this.player.y;

      // Eğer oyuncu kilitli odadan tamamen çıktıysa kilidi aç
      if (this.lockedSlotId !== null) {
        const slot = PORTAL_SLOTS[this.lockedSlotId];
        const margin = 4;
        const stillInside =
          px >= slot.col * TILE - margin &&
          px <= (slot.col + slot.w) * TILE + margin &&
          py >= slot.row * TILE - margin &&
          py <= (slot.row + slot.h) * TILE + margin;
        if (!stillInside) {
          this.lockedSlotId = null;
        }
      }

      // Portal tetikleme alanı (kenardan 10px içeride: koridordan geçerken yanlışlıkla tetiklenmez)
      const inset = 10;
      for (const portal of this.portals) {
        if (portal.slotId === this.lockedSlotId) continue;

        const left = portal.col * TILE + inset;
        const top = portal.row * TILE + inset;
        const right = (portal.col + portal.w) * TILE - inset;
        const bottom = (portal.row + portal.h) * TILE - inset;

        if (px >= left && px <= right && py >= top && py <= bottom) {
          if (portal.dataType.id === currentQ.type) {
            this._handleCorrectPortal(portal, currentQ);
          } else {
            this._handleWrongPortal(portal, currentQ);
          }
          break;
        }
      }
    }

    _handleCorrectPortal(portal, question) {
      const speedBonus = Math.max(0, Math.round(50 * (1 - Math.min(this.questionElapsed, 15) / 15)));
      const streakBonus = Math.min(this.streak, 5) * 10;
      const gained = 100 + speedBonus + streakBonus;

      this.score += gained;
      this.correctCount += 1;
      this.streak += 1;

      const cx = (portal.col + portal.w / 2) * TILE;
      const cy = (portal.row + portal.h / 2) * TILE;

      // Parçacık (konfeti + neon kıvılcım) patlaması & şok dalgası
      this._spawnConfetti(cx, cy, portal.dataType.color, 46);
      this.shockwaves.push({
        x: cx,
        y: cy,
        r: 14,
        maxR: 155,
        color: portal.dataType.color,
        alpha: 0.95
      });
      this.floatingTexts.push({
        x: cx,
        y: cy - 12,
        text: `+${gained} PUAN!`,
        color: "#5EEAD4",
        life: 1.35,
        maxLife: 1.35
      });
      if (speedBonus >= 25) {
        this.floatingTexts.push({
          x: cx,
          y: cy + 12,
          text: `⚡ Hız Bonusu +${speedBonus}`,
          color: "#FDE047",
          life: 1.15,
          maxLife: 1.15
        });
      }
      this.cyanFlashAlpha = 0.25;

      // Düşman virüslerini sersemlet & yavaşlat!
      for (const enemy of this.enemies) {
        if (enemy.active) {
          enemy.stunTimer = 3.6;
        }
      }

      if (this.callbacks.onFeedback) {
        this.callbacks.onFeedback({
          kind: "success",
          title: `Harika! +${gained} Puan`,
          detail: `${question.value} → ${portal.dataType.fullLabel}`
        });
      }

      // Sonraki soruya geç veya oyunu kazan!
      this.questionIndex += 1;
      this.questionElapsed = 0;

      if (this.questionIndex >= this.deck.length) {
        window.soundEngine && window.soundEngine.playVictory();
        this._spawnConfetti(WIDTH / 2, HEIGHT / 2, "#38BDF8", 75);
        this._finishGame(true);
        return;
      }

      // 5. soruda 3. virüsü sahaya sür + seviye atlama sesi!
      if (this.questionIndex === 4 && this.enemies[2] && !this.enemies[2].active) {
        const bot = this.enemies[2];
        bot.active = true;
        bot.stunTimer = 2.0; // İlk 2 saniye yavaş başlar
        const sp = tileCenter(bot.spawnCol, bot.spawnRow);
        bot.x = sp.x;
        bot.y = sp.y;
        this._spawnConfetti(sp.x, sp.y, bot.primaryColor, 26);
        window.soundEngine && window.soundEngine.playLevelUp();
        if (this.callbacks.onFeedback) {
          this.callbacks.onFeedback({
            kind: "levelup",
            title: "Seviye Yükseldi! ⚡",
            detail: "Yeni Hata Virüsü (Overflow Bot) labirente katıldı!"
          });
        }
      } else {
        window.soundEngine && window.soundEngine.playCorrect();
      }

      // Odaların yerlerini dinamik olarak karıştır!
      this._assignPortals(true);
      this._emitHud();
    }

    _handleWrongPortal(portal, question) {
      if (this.player.invulnTimer > 0) return;
      window.soundEngine && window.soundEngine.playWrong();

      const correctType = window.GAME_DATA.DATA_TYPE_MAP[question.type];
      this.mistakes.push({
        value: question.value,
        chosen: portal.dataType.fullLabel,
        expected: correctType.fullLabel,
        explanation: question.explanation
      });

      this._applyDamage(
        "Yanlış Portal!",
        `${question.value} değeri ${portal.dataType.name} değil. ${question.explanation}`,
        this.player.x,
        this.player.y
      );
    }

    _checkEnemyCollisions() {
      if (this.player.invulnTimer > 0) return;
      const hitDist = TILE * 0.62;

      for (const enemy of this.enemies) {
        if (!enemy.active) continue;
        const dist = Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y);
        if (dist < hitDist) {
          window.soundEngine && window.soundEngine.playEnemyHit();
          this._applyDamage(
            `${enemy.label} Yakaladı!`,
            "Virüsten kaçarak doğru veri türü portalına ulaşmaya çalış!",
            this.player.x,
            this.player.y
          );
          break;
        }
      }
    }

    _applyDamage(title, detail, hitX, hitY) {
      this.lives = Math.max(0, this.lives - 1);
      this.streak = 0;
      this.shakeTime = 0.42;
      this.shakeMagnitude = 12;
      this.redFlashAlpha = 0.48;

      // Kırmızı hata parçacıkları
      for (let i = 0; i < 28; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 75 + Math.random() * 190;
        this.particles.push({
          x: hitX,
          y: hitY,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          size: 3 + Math.random() * 5,
          color: i % 2 === 0 ? "#FF2A5F" : "#FB7185",
          shape: "square",
          life: 0.55 + Math.random() * 0.3,
          maxLife: 0.85,
          gravity: 110
        });
      }

      this.floatingTexts.push({
        x: hitX,
        y: hitY - 10,
        text: "-1 CAN!",
        color: "#FF2A5F",
        life: 1.2,
        maxLife: 1.2
      });

      if (this.callbacks.onFeedback) {
        this.callbacks.onFeedback({ kind: "error", title, detail });
      }

      if (this.lives <= 0) {
        window.soundEngine && window.soundEngine.playGameOver();
        this._finishGame(false);
        return;
      }

      // Başlangıç noktasına güvenli ışınlanma + yakın virüsleri uzaklaştır
      this._resetPlayerPosition(2.3);
      this.lockedSlotId = null;

      const spawn = tileCenter(PLAYER_SPAWN.col, PLAYER_SPAWN.row);
      for (const enemy of this.enemies) {
        if (!enemy.active) continue;
        const distToSpawn = Math.hypot(enemy.x - spawn.x, enemy.y - spawn.y);
        if (distToSpawn < TILE * 5.2) {
          const eSpawn = tileCenter(enemy.spawnCol, enemy.spawnRow);
          enemy.x = eSpawn.x;
          enemy.y = eSpawn.y;
          enemy.lastDecisionTile = "";
        }
      }

      this._emitHud();
    }

    _finishGame(completed) {
      this.finished = true;
      this._emitHud();
      if (this.callbacks.onGameEnd) {
        this.callbacks.onGameEnd({
          completed,
          score: this.score,
          duration: Number(this.elapsedTime.toFixed(1)),
          correctCount: this.correctCount,
          totalQuestions: this.deck.length,
          livesRemaining: this.lives,
          mistakes: this.mistakes.slice()
        });
      }
    }

    _spawnConfetti(x, y, baseColor, count = 40) {
      const palette = [baseColor, "#00F5FF", "#FDE047", "#F472B6", "#34D399", "#FFFFFF"];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 90 + Math.random() * 230;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 3 + Math.random() * 5,
          color: palette[Math.floor(Math.random() * palette.length)],
          shape: i % 3 === 0 ? "circle" : "rect",
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 10,
          life: 0.7 + Math.random() * 0.55,
          maxLife: 1.25,
          gravity: 210
        });
      }
    }

    _updateEffects(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.gravity || 0) * dt;
        pt.vx *= 0.97;
        if (pt.rot !== undefined) pt.rot += (pt.vRot || 0) * dt;
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r += 340 * dt;
        sw.alpha -= 2.1 * dt;
        if (sw.alpha <= 0 || sw.r >= sw.maxR) {
          this.shockwaves.splice(i, 1);
        }
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        ft.y -= 36 * dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    // =========================================================================
    // RENDER (60 FPS SİBER-NEON GÖRSELLEŞTİRME)
    // =========================================================================
    _render() {
      const ctx = this.ctx;
      ctx.save();

      // Ekran sarsıntısı (Screen Shake)
      if (this.shakeTime > 0) {
        const factor = this.shakeTime / 0.42;
        const dx = (Math.random() - 0.5) * 2 * this.shakeMagnitude * factor;
        const dy = (Math.random() - 0.5) * 2 * this.shakeMagnitude * factor;
        ctx.translate(dx, dy);
      }

      // 1) Koyu uzay siyahı / lacivert arka plan (#0B0F19)
      ctx.fillStyle = "#0B0F19";
      ctx.fillRect(-20, -20, WIDTH + 40, HEIGHT + 40);

      // 2) İnce siber ızgara & hareketli veri tozları
      this._drawCyberBackground(ctx);

      // 3) Labirent duvarları (parlayan neon camgöbeği)
      this._drawWalls(ctx);

      // 4) Başlangıç noktası (merkez güvenli halka)
      this._drawSpawnPad(ctx);

      // 5) 5 Dinamik Veri Türü Portal Odası
      this._drawPortals(ctx);

      // 6) Oyuncu neon izi (trail)
      this._drawTrail(ctx);

      // 7) Düşman Virüsler (Bug Botları)
      this._drawEnemies(ctx);

      // 8) Oyuncu Karakteri (Veri Gezgini Robot)
      this._drawPlayer(ctx);

      // 9) Şok dalgaları, parçacıklar ve yüzen puan metinleri
      this._drawEffects(ctx);

      // 10) Pozitif / Hata ekran flaşları
      if (this.cyanFlashAlpha > 0) {
        ctx.fillStyle = `rgba(0, 245, 255, ${this.cyanFlashAlpha})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
      if (this.redFlashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 32, 82, ${this.redFlashAlpha})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      // 11) Duraklatma katmanı
      if (this.paused && !this.finished) {
        ctx.fillStyle = "rgba(11, 15, 25, 0.72)";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#00F5FF";
        ctx.font = "700 34px 'Orbitron', sans-serif";
        ctx.shadowColor = "rgba(0, 245, 255, 0.75)";
        ctx.shadowBlur = 18;
        ctx.fillText("DURAKLATILDI", WIDTH / 2, HEIGHT / 2 - 14);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#CBD5E1";
        ctx.font = "500 15px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText("Devam etmek için SPACE / P tuşuna veya Devam Et butonuna basın", WIDTH / 2, HEIGHT / 2 + 24);
      }

      ctx.restore();
    }

    _drawCyberBackground(ctx) {
      // İnce arka plan ızgarası
      ctx.strokeStyle = "rgba(30, 58, 138, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c <= COLS; c++) {
        ctx.moveTo(c * TILE, 0);
        ctx.lineTo(c * TILE, HEIGHT);
      }
      for (let r = 0; r <= ROWS; r++) {
        ctx.moveTo(0, r * TILE);
        ctx.lineTo(WIDTH, r * TILE);
      }
      ctx.stroke();

      // Yüzen veri parçacıkları
      for (const dot of this.ambientDots) {
        ctx.fillStyle = `rgba(56, 189, 248, ${dot.alpha})`;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawWalls(ctx) {
      // Önce koyu dolgu blokları
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (!isWall(c, r)) continue;
          const x = c * TILE;
          const y = r * TILE;

          ctx.fillStyle = "#0F1B33";
          ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);

          // İç mikro devre detayı
          ctx.fillStyle = "rgba(6, 182, 212, 0.08)";
          ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
        }
      }

      // Parlayan neon camgöbeği dış duvar kenarları (sadece koridora bakan yüzler!)
      ctx.save();
      ctx.strokeStyle = "#00F5FF";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(0, 245, 255, 0.72)";
      ctx.shadowBlur = 10;

      ctx.beginPath();
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (!isWall(c, r)) continue;
          const x = c * TILE;
          const y = r * TILE;
          const pad = 2;

          if (r > 0 && !isWall(c, r - 1)) {
            ctx.moveTo(x + pad, y + pad);
            ctx.lineTo(x + TILE - pad, y + pad);
          }
          if (r < ROWS - 1 && !isWall(c, r + 1)) {
            ctx.moveTo(x + pad, y + TILE - pad);
            ctx.lineTo(x + TILE - pad, y + TILE - pad);
          }
          if (c > 0 && !isWall(c - 1, r)) {
            ctx.moveTo(x + pad, y + pad);
            ctx.lineTo(x + pad, y + TILE - pad);
          }
          if (c < COLS - 1 && !isWall(c + 1, r)) {
            ctx.moveTo(x + TILE - pad, y + pad);
            ctx.lineTo(x + TILE - pad, y + TILE - pad);
          }
        }
      }
      ctx.stroke();

      // Dış çerçeve vurgusu
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, WIDTH - 4, HEIGHT - 4);
      ctx.restore();
    }

    _drawSpawnPad(ctx) {
      const sp = tileCenter(PLAYER_SPAWN.col, PLAYER_SPAWN.row);
      const pulse = 0.65 + 0.35 * Math.sin(this.clock * 3.5);
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.22 + 0.16 * pulse})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, TILE * 0.44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawPortals(ctx) {
      for (const portal of this.portals) {
        const dt = portal.dataType;
        const x = portal.col * TILE + 3;
        const y = portal.row * TILE + 3;
        const w = portal.w * TILE - 6;
        const h = portal.h * TILE - 6;
        const isLocked = portal.slotId === this.lockedSlotId;

        const pulse = 0.5 + 0.5 * Math.sin(this.clock * 4 + portal.pulseOffset);
        const radius = 12;

        ctx.save();

        // Yuvarlatılmış portal kutusu
        this._roundRect(ctx, x, y, w, h, radius);
        ctx.fillStyle = isLocked ? "rgba(30, 41, 59, 0.55)" : dt.bgTint;
        ctx.fill();

        // Yeni konum karışma parıltısı
        if (portal.flashTimer > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${portal.flashTimer * 0.45})`;
          ctx.fill();
        }

        // Neon dış çerçeve
        ctx.strokeStyle = isLocked ? "rgba(148, 163, 184, 0.5)" : dt.color;
        ctx.lineWidth = isLocked ? 1.8 : 2.2 + pulse * 1.1;
        ctx.shadowColor = isLocked ? "transparent" : dt.glow;
        ctx.shadowBlur = isLocked ? 0 : 12 + pulse * 8;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Köşe nişangâh (HUD brackets)
        const bLen = 10;
        ctx.strokeStyle = isLocked ? "#94A3B8" : "#FFFFFF";
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = isLocked ? 0.4 : 0.75;
        ctx.beginPath();
        // Sol üst
        ctx.moveTo(x + 4, y + 4 + bLen);
        ctx.lineTo(x + 4, y + 4);
        ctx.lineTo(x + 4 + bLen, y + 4);
        // Sağ üst
        ctx.moveTo(x + w - 4 - bLen, y + 4);
        ctx.lineTo(x + w - 4, y + 4);
        ctx.lineTo(x + w - 4, y + 4 + bLen);
        // Sol alt
        ctx.moveTo(x + 4, y + h - 4 - bLen);
        ctx.lineTo(x + 4, y + h - 4);
        ctx.lineTo(x + 4 + bLen, y + h - 4);
        // Sağ alt
        ctx.moveTo(x + w - 4 - bLen, y + h - 4);
        ctx.lineTo(x + w - 4, y + h - 4);
        ctx.lineTo(x + w - 4, y + h - 4 - bLen);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Portal metinleri
        const cx = x + w / 2;
        const cy = y + h / 2;
        const maxTextW = w - 12;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (isLocked) {
          ctx.fillStyle = "#CBD5E1";
          ctx.font = "700 11px 'Plus Jakarta Sans', sans-serif";
          ctx.fillText(dt.portalTop, cx, cy - 12, maxTextW);
          ctx.fillStyle = "#94A3B8";
          ctx.font = "600 10px 'JetBrains Mono', monospace";
          ctx.fillText("ÇIKIŞ YAPIN...", cx, cy + 10, maxTextW);
        } else {
          // Üst satır: Veri Türü Ana Başlık
          ctx.fillStyle = "#FFFFFF";
          ctx.shadowColor = "rgba(0,0,0,0.85)";
          ctx.shadowBlur = 4;
          const titleFontSize = dt.portalTop.length > 14 ? 10.5 : 12;
          ctx.font = `800 ${titleFontSize}px 'Plus Jakarta Sans', sans-serif`;
          ctx.fillText(dt.portalTop, cx, cy - 11, maxTextW);

          // Alt satır: Parantez içi açıklayıcı alt tür
          ctx.shadowBlur = 0;
          ctx.fillStyle = dt.color;
          const subFontSize = dt.portalBottom.length > 14 ? 10.5 : 11.5;
          ctx.font = `700 ${subFontSize}px 'Plus Jakarta Sans', sans-serif`;
          ctx.fillText(dt.portalBottom, cx, cy + 11, maxTextW);
        }

        ctx.restore();
      }
    }

    _drawTrail(ctx) {
      for (const tr of this.trail) {
        const ratio = tr.life / tr.maxLife;
        ctx.save();
        ctx.fillStyle = `rgba(0, 245, 255, ${ratio * 0.42})`;
        ctx.shadowColor = "rgba(0, 245, 255, 0.5)";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.r * ratio, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawPlayer(ctx) {
      const p = this.player;
      const r = TILE * 0.37; // ~15.5px
      const bob = Math.sin(this.clock * 7) * 1.4;

      ctx.save();
      ctx.translate(p.x, p.y + bob);

      // Dokunulmazlık kalkanı (ışınlanma sonrası)
      if (p.invulnTimer > 0) {
        const shieldPulse = 0.5 + 0.5 * Math.sin(this.clock * 18);
        ctx.strokeStyle = `rgba(0, 245, 255, ${0.45 + 0.45 * shieldPulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
        ctx.stroke();

        // Hafif yanıp sönme
        if (Math.floor(this.clock * 14) % 2 === 0) {
          ctx.globalAlpha = 0.72;
        }
      }

      // Küçük robot anteni
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -r + 2);
      ctx.lineTo(0, -r - 6);
      ctx.stroke();
      ctx.fillStyle = "#FDE047";
      ctx.shadowColor = "#FDE047";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, -r - 7, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Dış parıltı ve küre gövde
      const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, r);
      grad.addColorStop(0, "#E0F2FE");
      grad.addColorStop(0.38, "#38BDF8");
      grad.addColorStop(1, "#0284C7");

      ctx.shadowColor = "rgba(0, 245, 255, 0.85)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Parlak dış çember
      ctx.strokeStyle = "#BAE6FD";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Yöne göre kayan vizör & sevimli neon gözler
      const faceDir = DIRS[p.facing] || DIRS.right;
      const lookX = faceDir.x * 4.2;
      const lookY = faceDir.y * 3.8;

      // Koyu cam vizör
      ctx.fillStyle = "#082F49";
      this._roundRect(ctx, -10 + lookX * 0.55, -5.5 + lookY * 0.55, 20, 11, 5.5);
      ctx.fill();

      // Parlayan iki göz
      const blink = Math.sin(this.clock * 1.9) > 0.985;
      ctx.fillStyle = "#00F5FF";
      ctx.shadowColor = "#00F5FF";
      ctx.shadowBlur = 6;
      if (blink) {
        ctx.fillRect(-6 + lookX * 0.8, -0.5 + lookY * 0.8, 4.5, 1.5);
        ctx.fillRect(1.5 + lookX * 0.8, -0.5 + lookY * 0.8, 4.5, 1.5);
      } else {
        ctx.beginPath();
        ctx.arc(-4.2 + lookX * 0.8, lookY * 0.8, 2.4, 0, Math.PI * 2);
        ctx.arc(4.2 + lookX * 0.8, lookY * 0.8, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawEnemies(ctx) {
      for (const enemy of this.enemies) {
        if (!enemy.active) continue;

        const isStunned = enemy.stunTimer > 0;
        const r = TILE * 0.36;
        const jitterX = isStunned ? Math.sin(this.clock * 32) * 1.4 : 0;
        const wobbleY = Math.sin(enemy.legPhase) * 1.8;

        ctx.save();
        ctx.translate(enemy.x + jitterX, enemy.y + wobbleY);

        const bodyColor = isStunned ? "#60A5FA" : enemy.primaryColor;
        const glowColor = isStunned ? "rgba(96, 165, 250, 0.8)" : enemy.primaryColor;

        // Hareketli böcek / virüs bacakları (6 adet)
        ctx.strokeStyle = isStunned ? "#93C5FD" : enemy.accentColor;
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        for (let side of [-1, 1]) {
          for (let i = -1; i <= 1; i++) {
            const swing = Math.sin(enemy.legPhase + i * 1.2 + side) * 3;
            ctx.beginPath();
            ctx.moveTo(side * (r - 2), i * 5);
            ctx.lineTo(side * (r + 6), i * 6.5 + swing);
            ctx.stroke();
          }
        }

        // Üst diken/antenler
        ctx.beginPath();
        ctx.moveTo(-5, -r + 2);
        ctx.lineTo(-9, -r - 5);
        ctx.moveTo(5, -r + 2);
        ctx.lineTo(9, -r - 5);
        ctx.stroke();

        // Virüs gövdesi (altıgenimsi organik bug küresi)
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 14;
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // İç karanlık çekirdek halkası
        ctx.fillStyle = "rgba(11, 15, 25, 0.32)";
        ctx.beginPath();
        ctx.arc(0, 2, r * 0.68, 0, Math.PI * 2);
        ctx.fill();

        // Gözler
        const d = DIRS[enemy.dir] || DIRS.left;
        const ex = d.x * 2.5;
        const ey = d.y * 2.2;

        if (isStunned) {
          // Sersemlemiş X gözler + dönen yıldızlar
          ctx.strokeStyle = "#FEF08A";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-7, -4);
          ctx.lineTo(-2, 1);
          ctx.moveTo(-2, -4);
          ctx.lineTo(-7, 1);
          ctx.moveTo(2, -4);
          ctx.lineTo(7, 1);
          ctx.moveTo(7, -4);
          ctx.lineTo(2, 1);
          ctx.stroke();

          // Baş üstü dönen elektrik kıvılcımları
          for (let k = 0; k < 3; k++) {
            const a = this.clock * 6 + (k * Math.PI * 2) / 3;
            const sx = Math.cos(a) * 11;
            const sy = -r - 6 + Math.sin(a) * 3;
            ctx.fillStyle = "#FDE047";
            ctx.beginPath();
            ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Kızgın parlayan gözler
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(-5 + ex, -2 + ey, 3.6, 0, Math.PI * 2);
          ctx.arc(5 + ex, -2 + ey, 3.6, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#0F172A";
          ctx.beginPath();
          ctx.arc(-5 + ex * 1.4, -2 + ey * 1.4, 1.8, 0, Math.PI * 2);
          ctx.arc(5 + ex * 1.4, -2 + ey * 1.4, 1.8, 0, Math.PI * 2);
          ctx.fill();

          // Çatık kaş çizgileri
          ctx.strokeStyle = "#0F172A";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-9, -6.5);
          ctx.lineTo(-2, -4);
          ctx.moveTo(9, -6.5);
          ctx.lineTo(2, -4);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    _drawEffects(ctx) {
      // Şok dalgaları
      for (const sw of this.shockwaves) {
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Parçacıklar (Konfeti & Kıvılcım)
      for (const pt of this.particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pt.x, pt.y);
        if (pt.rot) ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 6;
        if (pt.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.shape === "rect") {
          ctx.fillRect(-pt.size * 0.7, -pt.size * 0.35, pt.size * 1.4, pt.size * 0.7);
        } else {
          ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
        }
        ctx.restore();
      }

      // Yüzen puan / durum metinleri
      for (const ft of this.floatingTexts) {
        const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "800 16px 'Orbitron', 'Plus Jakarta Sans', sans-serif";
        ctx.fillStyle = ft.color;
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 6;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  window.MazeGameEngine = MazeGameEngine;
})();
