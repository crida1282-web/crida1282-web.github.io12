const PERKS = [
  { id: "grip", name: "Grip Spin", cost: 120, desc: "Più controllo in Ping Pong Fury" },
  { id: "shield", name: "Scudo", cost: 160, desc: "1 colpo extra in Dodge" },
  { id: "x2", name: "Crediti x2", cost: 220, desc: "Doppi crediti nei giochi" }
];

const GAMES = ["pong","break","snake","flappy","space","dodge","tennis","slither","memory","reflex"];

function createArcadeEngine(ctx) {
  const { getWallet, saveWallet, beep, getTab, isHidden, onLoopChange } = ctx;
  const stage = document.getElementById("arcadeStage");
  const lobby = document.getElementById("arcadeLobby");
  const titleEl = document.getElementById("arcadeTitle");
  const hudEl = document.getElementById("arcadeHud");
  const bodyEl = document.getElementById("arcadeBody");

  let active = null, raf = null, timer = null, isInterval = false;
  let best = {};
  try { best = JSON.parse(localStorage.getItem("hub50x_best_v1") || "{}"); } catch {}
  function setBest(k, v) {
    if (!best[k] || v > best[k]) {
      best[k] = v;
      try { localStorage.setItem("hub50x_best_v1", JSON.stringify(best)); } catch {}
    }
  }

  function stopTimers() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    if (timer && isInterval) { clearInterval(timer); }
    timer = null;
    isInterval = false;
  }

  function stop() {
    stopTimers();
    active = null;
    stage.style.display = "none";
    lobby.style.display = "flex";
    bodyEl.innerHTML = "";
    onLoopChange?.();
  }

  function start(g) {
    stopTimers();
    active = g;
    lobby.style.display = "none";
    stage.style.display = "flex";
    titleEl.textContent = g.toUpperCase();
    mount(g);
    sync();
    stage.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function drawGameOver(x, w, h, label) {
    x.fillStyle = "rgba(2,6,23,.8)";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#f87171";
    x.font = "bold 34px system-ui,sans-serif";
    x.textAlign = "center";
    x.shadowColor = "rgba(239,68,68,.65)"; x.shadowBlur = 16;
    x.fillText(`GAME OVER · ${label}`, w / 2, h / 2 - 8);
    x.shadowBlur = 0;
    x.fillStyle = "#e2e8f0";
    x.font = "16px system-ui,sans-serif";
    x.fillText("Clicca il canvas per rigiocare", w / 2, h / 2 + 24);
    x.textAlign = "start";
  }

  function mount(g) {
    if (g === "memory") {
      const s = ["🔥","⚡","🎯","🛡️","🚀","💎","🎮","🏆"], d = [...s, ...s].sort(() => Math.random() - 0.5);
      let open = [], done = 0;
      bodyEl.innerHTML = `<div class="mem">${d.map((x) => `<button type="button" data-s="${x}" style="background:linear-gradient(145deg,#1e3a8a,#0f172a);box-shadow:0 6px 14px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.2)">?</button>`).join("")}</div>`;
      hudEl.textContent = `Coppie 0/8 · Record ${best.memory || 0}`;
      bodyEl.querySelectorAll("button").forEach((b) => {
        b.onclick = () => {
          if (open.length === 2 || b.classList.contains("done")) return;
          b.textContent = b.dataset.s; open.push(b);
          if (open.length === 2) {
            const [a, c] = open;
            if (a.dataset.s === c.dataset.s) {
              a.classList.add("done"); c.classList.add("done");
              a.style.background = c.style.background = "linear-gradient(145deg,#22c55e,#14532d)";
              done++; open = [];
              setBest("memory", done); hudEl.textContent = `Coppie ${done}/8 · Record ${best.memory || 0}`;
              if (done === 8) { getWallet().credits += 80; saveWallet(); }
            } else setTimeout(() => { a.textContent = c.textContent = "?"; open = []; }, 500);
          }
        };
      });
      return;
    }

    if (g === "reflex") {
      bodyEl.innerHTML = `<div id="refBox" class="reflex" style="background:radial-gradient(circle at 50% 20%,#2563eb,#0f172a);box-shadow:0 12px 28px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.22)">Clicca per iniziare</div>`;
      const box = document.getElementById("refBox");
      let st = "idle", t0 = 0;
      hudEl.textContent = `Record ${best.reflex || 0} ms`;
      box.onclick = () => {
        if (st !== "go") {
          st = "wait"; box.style.background = "radial-gradient(circle at 50% 20%,#dc2626,#450a0a)"; box.textContent = "Aspetta il verde...";
          setTimeout(() => { if (active !== "reflex") return; st = "go"; t0 = performance.now(); box.style.background = "radial-gradient(circle at 50% 20%,#22c55e,#052e16)"; box.textContent = "CLICCA!"; }, 700 + Math.random() * 1400);
        } else {
          const ms = Math.round(performance.now() - t0);
          if (!best.reflex || ms < best.reflex) { best.reflex = ms; try { localStorage.setItem("hub50x_best_v1", JSON.stringify(best)); } catch {} }
          if (ms < 260) { getWallet().credits += 25; saveWallet(); }
          st = "done"; box.style.background = "radial-gradient(circle at 50% 20%,#2563eb,#0f172a)"; box.textContent = `${ms} ms — Riprova`;
          hudEl.textContent = `Ultimo ${ms} ms · Record ${best.reflex} ms`;
        }
      };
      return;
    }

    const w = g === "snake" ? 480 : 920, h = g === "snake" ? 280 : 340;
    bodyEl.innerHTML = `<canvas id="arcCanvas" width="${w}" height="${h}"></canvas>` +
      (g === "snake" ? `<div class="touchpad"><button class="btn ghost" data-sd="up" type="button">↑</button><button class="btn ghost" data-sd="left" type="button">←</button><button class="btn ghost" data-sd="down" type="button">↓</button><button class="btn ghost" data-sd="right" type="button">→</button></div>` : "");
    const c = document.getElementById("arcCanvas"), x = c.getContext("2d");

    if (g === "pong") {
      let padX = 460, cpuX = 460, prevX = 460, spin = 0, sc = [0, 0], trail = [];
      let ball = { x: 460, y: -18, z: 0.45, vx: 2.6, vy: 1.4, vz: 0.015, s: 0 };
      const movePad = (e) => { const r = c.getBoundingClientRect(); prevX = padX; padX = Math.max(150, Math.min(770, (e.clientX - r.left) * (w / r.width))); spin = (padX - prevX) * 0.08; };
      c.onpointerdown = c.onpointermove = movePad;
      timer = { loop: () => {
        const wal = getWallet(), grip = wal.perks.includes("grip") ? 1.3 : 1;
        cpuX += Math.max(-5.5, Math.min(5.5, (ball.x - cpuX) * 0.11));
        ball.vx = Math.max(-6, Math.min(6, ball.vx + ball.s * 0.03));
        ball.x += ball.vx;
        ball.y = Math.max(-95, Math.min(0, ball.y + ball.vy));
        ball.z += ball.vz;
        ball.vy += 0.14;
        if (ball.y >= 0) { ball.y = 0; ball.vy = -4.2; }
        if (ball.x < 170) { ball.x = 170; ball.vx = Math.abs(ball.vx); }
        if (ball.x > 750) { ball.x = 750; ball.vx = -Math.abs(ball.vx); }
        if (ball.z <= 0.08 && ball.vz < 0) {
          if (Math.abs(ball.x - cpuX) < 125) { ball.vz = 0.015; ball.vx = (460 - ball.x) * 0.014 + (Math.random() - 0.5) * 1.4; ball.vy = -3.8; beep(420); }
          else { sc[0]++; setBest("pong", sc[0]); wal.credits += wal.perks.includes("x2") ? 80 : 40; saveWallet(); ball = { x: 460, y: -25, z: 0.5, vx: -2.4, vy: -2.2, vz: 0.015, s: 0 }; }
        }
        if (ball.z >= 0.96 && ball.vz > 0) {
          if (Math.abs(ball.x - padX) < 130) { ball.vz = -0.015; ball.s = Math.max(-2.5, Math.min(2.5, spin * grip)); ball.vx = (ball.x - padX) * 0.025 + ball.s * 0.6; ball.vy = -4.2; beep(640); }
          else { sc[1]++; ball = { x: 460, y: -25, z: 0.5, vx: 2.4, vy: -2.2, vz: -0.015, s: 0 }; }
        }
        const bg = x.createRadialGradient(460, 40, 30, 460, 180, 560);
        bg.addColorStop(0, "#1d4ed8"); bg.addColorStop(1, "#020617");
        x.fillStyle = bg; x.fillRect(0, 0, w, h);

        x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(72, 305, 776, 18);
        const tg = x.createLinearGradient(0, 65, 0, 305);
        tg.addColorStop(0, "#0c4a6e"); tg.addColorStop(0.5, "#0369a1"); tg.addColorStop(1, "#075985");
        x.fillStyle = tg; x.beginPath(); x.moveTo(280, 65); x.lineTo(640, 65); x.lineTo(840, 305); x.lineTo(80, 305); x.closePath(); x.fill();
        x.strokeStyle = "rgba(255,255,255,.88)"; x.lineWidth = 3; x.stroke();
        x.lineWidth = 2; x.beginPath(); x.moveTo(460, 65); x.lineTo(460, 305); x.stroke();
        x.fillStyle = "rgba(255,255,255,.22)"; x.fillRect(190, 166, 540, 14);
        x.strokeStyle = "rgba(255,255,255,.72)"; x.beginPath(); x.moveTo(190, 166); x.lineTo(730, 166); x.stroke();

        x.fillStyle = "#0ea5e9"; x.shadowColor = "#38bdf8"; x.shadowBlur = 12;
        x.fillRect(cpuX - 44, 58, 88, 12); x.shadowBlur = 0;

        const t = Math.max(0, Math.min(1, ball.z)), sx = 460 + (ball.x - 460) * (0.4 + t * 0.7), sy = 65 + t * 240;
        const r = 10 * t + 4, by = Math.max(24, sy + ball.y * 0.5 * t);
        trail.push({ x: sx, y: by, r });
        if (trail.length > 7) trail.shift();
        trail.forEach((p, idx) => {
          x.fillStyle = `rgba(224,242,254,${(idx + 1) * 0.04})`;
          x.beginPath(); x.arc(p.x, p.y, p.r * 0.75, 0, Math.PI * 2); x.fill();
        });
        x.fillStyle = "rgba(0,0,0,.45)"; x.beginPath(); x.ellipse(sx, sy, r * 1.1, r * 0.45, 0, 0, Math.PI * 2); x.fill();
        const bgr = x.createRadialGradient(sx - r * 0.3, by - r * 0.3, 1, sx, by, r);
        bgr.addColorStop(0, "#ffffff"); bgr.addColorStop(1, "#cbd5e1");
        x.fillStyle = bgr; x.beginPath(); x.arc(sx, by, r, 0, Math.PI * 2); x.fill();

        const pg = x.createLinearGradient(padX - 64, 306, padX + 64, 326);
        pg.addColorStop(0, "#f87171"); pg.addColorStop(0.5, "#dc2626"); pg.addColorStop(1, "#991b1b");
        x.fillStyle = pg; x.shadowColor = "rgba(239,68,68,.55)"; x.shadowBlur = 14;
        x.fillRect(padX - 64, 308, 128, 18); x.shadowBlur = 0;
        x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(padX - 60, 310, 120, 3);
        hudEl.textContent = `Tu ${sc[0]} - ${sc[1]} CPU · Record ${best.pong || 0}`;
      }};
    } else if (g === "break") {
      let pad = 460, b = { x: 460, y: 240, vx: 4.5, vy: -4.5 }, sc = 0, over = false, bricks = [], sparks = [];
      const colors = ["#ef4444", "#f59e0b", "#38bdf8"];
      const reset = () => { over = false; sc = 0; sparks = []; b = { x: 460, y: 220, vx: 4.5, vy: -4.5 }; bricks = []; for (let r = 0; r < 3; r++) for (let col = 0; col < 10; col++) bricks.push({ x: 25 + col * 87, y: 20 + r * 24, w: 78, h: 16, c: colors[r], ok: true }); };
      reset();
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); pad = (e.clientX - r.left) * (w / r.width); };
      c.onclick = () => { if (over) reset(); };
      timer = { loop: () => {
        if (!over) {
          b.x += b.vx; b.y += b.vy;
          if (b.x < 10 || b.x > w - 10) b.vx *= -1;
          if (b.y < 10) b.vy *= -1;
          if (b.y > h - 34 && Math.abs(b.x - pad) < 62) b.vy = -Math.abs(b.vy);
          if (b.y > h + 15) over = true;
          for (const k of bricks) if (k.ok && b.x > k.x && b.x < k.x + k.w && b.y > k.y && b.y < k.y + k.h) {
            k.ok = false; b.vy *= -1; sc += 10; setBest("break", sc); getWallet().credits += 5; saveWallet();
            for (let i = 0; i < 6; i++) sparks.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 16, c: k.c });
            break;
          }
        }
        const bg = x.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, "#0b1120"); bg.addColorStop(1, "#020617");
        x.fillStyle = bg; x.fillRect(0, 0, w, h);
        bricks.forEach((k) => {
          if (!k.ok) return;
          x.fillStyle = k.c; x.fillRect(k.x, k.y, k.w, k.h);
          x.fillStyle = "rgba(255,255,255,.38)"; x.fillRect(k.x, k.y, k.w, 4);
        });
        sparks.forEach((s) => { s.x += s.vx; s.y += s.vy; s.life--; x.fillStyle = s.c; x.fillRect(s.x, s.y, 4, 4); });
        sparks = sparks.filter((s) => s.life > 0);
        const pg = x.createLinearGradient(pad - 58, 0, pad + 58, 0);
        pg.addColorStop(0, "#94a3b8"); pg.addColorStop(0.5, "#f8fafc"); pg.addColorStop(1, "#94a3b8");
        x.fillStyle = pg; x.fillRect(pad - 58, h - 26, 116, 12);
        const br = x.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, 9);
        br.addColorStop(0, "#fef08a"); br.addColorStop(1, "#d97706");
        x.fillStyle = br; x.shadowColor = "#f59e0b"; x.shadowBlur = 12;
        x.beginPath(); x.arc(b.x, b.y, 8, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
        if (over) drawGameOver(x, w, h, `Punti ${sc}`);
        hudEl.textContent = `Punti ${sc} · Record ${best.break || 0}`;
      }};
    } else if (g === "snake") {
      let sn = [{ x: 6, y: 6 }], sd = { x: 1, y: 0 }, sf = { x: 15, y: 6 }, sc = 0, over = false;
      const reset = () => { sn = [{ x: 6, y: 6 }]; sd = { x: 1, y: 0 }; sc = 0; over = false; };
      c.onclick = () => { if (over) reset(); };
      bodyEl.querySelectorAll("[data-sd]").forEach((b) => { b.onclick = () => { const m = { up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] }[b.dataset.sd]; if (m && (m[0] !== -sd.x || m[1] !== -sd.y)) sd = { x: m[0], y: m[1] }; }; });
      isInterval = true;
      timer = setInterval(() => {
        if (isHidden() || getTab() !== "games" || over) return;
        const hd = { x: sn[0].x + sd.x, y: sn[0].y + sd.y };
        if (hd.x < 0 || hd.y < 0 || hd.x >= 24 || hd.y >= 14 || sn.some((p) => p.x === hd.x && p.y === hd.y)) { over = true; drawGameOver(x, w, h, `Punti ${sc}`); return; }
        sn.unshift(hd);
        if (hd.x === sf.x && hd.y === sf.y) { sc += 10; setBest("snake", sc); sf = { x: Math.floor(Math.random() * 24), y: Math.floor(Math.random() * 14) }; getWallet().credits += 10; saveWallet(); }
        else sn.pop();
        x.fillStyle = "#061018"; x.fillRect(0, 0, w, h);
        x.strokeStyle = "rgba(34,197,94,.09)";
        for (let gx = 0; gx < w; gx += 20) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); }
        for (let gy = 0; gy < h; gy += 20) { x.beginPath(); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
        const fg = x.createRadialGradient(sf.x * 20 + 7, sf.y * 20 + 7, 1, sf.x * 20 + 9, sf.y * 20 + 9, 9);
        fg.addColorStop(0, "#fca5a5"); fg.addColorStop(1, "#dc2626");
        x.fillStyle = fg; x.shadowColor = "#ef4444"; x.shadowBlur = 10;
        x.beginPath(); x.arc(sf.x * 20 + 9, sf.y * 20 + 9, 8, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
        sn.forEach((p, i) => {
          x.fillStyle = i === 0 ? "#86efac" : "#16a34a";
          x.beginPath(); x.arc(p.x * 20 + 9, p.y * 20 + 9, i === 0 ? 9.5 : 8, 0, Math.PI * 2); x.fill();
        });
        hudEl.textContent = `Punti ${sc} · Record ${best.snake || 0}`;
      }, 130);
    } else if (g === "flappy") {
      let y = 160, vy = 0, pipe = { x: 760, gap: 150 }, sc = 0, over = false;
      const reset = () => { y = 160; vy = 0; pipe = { x: 760, gap: 150 }; sc = 0; over = false; };
      c.onclick = () => { if (over) reset(); else vy = -5.8; };
      timer = { loop: () => {
        if (!over) {
          vy += 0.3; y += vy; pipe.x -= 3.4;
          if (pipe.x < -40) { pipe = { x: w, gap: 70 + Math.random() * 190 }; sc++; setBest("flappy", sc); getWallet().credits += 10; saveWallet(); }
          if (y < 10 || y > h - 10 || (pipe.x < 130 && pipe.x > 90 && (y < pipe.gap - 44 || y > pipe.gap + 44))) over = true;
        }
        const sky = x.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, "#0284c7"); sky.addColorStop(0.75, "#0f172a"); sky.addColorStop(1, "#052e16");
        x.fillStyle = sky; x.fillRect(0, 0, w, h);
        const pg = x.createLinearGradient(pipe.x, 0, pipe.x + 42, 0);
        pg.addColorStop(0, "#15803d"); pg.addColorStop(0.5, "#4ade80"); pg.addColorStop(1, "#166534");
        x.fillStyle = pg;
        x.fillRect(pipe.x, 0, 42, pipe.gap - 44); x.fillRect(pipe.x, pipe.gap + 44, 42, h);
        const br = x.createRadialGradient(106, y - 4, 2, 110, y, 13);
        br.addColorStop(0, "#fef08a"); br.addColorStop(1, "#ea580c");
        x.fillStyle = br; x.beginPath(); x.arc(110, y, 13, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#fff"; x.beginPath(); x.arc(115, y - 3, 3.5, 0, Math.PI * 2); x.fill();
        if (over) drawGameOver(x, w, h, `Punti ${sc}`);
        hudEl.textContent = `Punti ${sc} · Record ${best.flappy || 0}`;
      }};
    } else if (g === "space") {
      let px = 460, bullets = [], sc = 0;
      const enemies = Array.from({ length: 6 }, (_, i) => ({ x: 90 + i * 140, y: 45, d: 2.1 }));
      const stars = Array.from({ length: 55 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.9 + 0.5 }));
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); px = (e.clientX - r.left) * (w / r.width); };
      c.onclick = () => { bullets.push({ x: px, y: h - 32 }); };
      timer = { loop: () => {
        bullets.forEach((b) => { b.y -= 7.5; }); bullets = bullets.filter((b) => b.y > 0);
        enemies.forEach((e) => { e.x += e.d; if (e.x < 24 || e.x > w - 24) e.d *= -1; for (const b of bullets) if (Math.abs(b.x - e.x) < 22 && Math.abs(b.y - e.y) < 16) { b.y = -40; e.y = 40 + Math.random() * 55; sc += 15; setBest("space", sc); getWallet().credits += 15; saveWallet(); } });
        x.fillStyle = "#020617"; x.fillRect(0, 0, w, h);
        x.fillStyle = "rgba(255,255,255,.78)"; stars.forEach((s) => x.fillRect(s.x, s.y, s.r, s.r));
        x.fillStyle = "#38bdf8"; x.shadowColor = "#38bdf8"; x.shadowBlur = 12;
        x.beginPath(); x.moveTo(px, h - 42); x.lineTo(px - 22, h - 14); x.lineTo(px + 22, h - 14); x.closePath(); x.fill(); x.shadowBlur = 0;
        x.fillStyle = "#facc15"; bullets.forEach((b) => x.fillRect(b.x - 2, b.y, 4, 14));
        enemies.forEach((e) => {
          x.fillStyle = "#ef4444"; x.shadowColor = "#ef4444"; x.shadowBlur = 9;
          x.fillRect(e.x - 16, e.y - 10, 32, 18); x.shadowBlur = 0;
          x.fillStyle = "#fef08a"; x.fillRect(e.x - 10, e.y - 4, 6, 4); x.fillRect(e.x + 4, e.y - 4, 6, 4);
        });
        hudEl.textContent = `Punti ${sc} · Record ${best.space || 0}`;
      }};
    } else if (g === "dodge") {
      let py = 170, sc = 0, over = false, shield = getWallet().perks.includes("shield") ? 1 : 0;
      let obs = Array.from({ length: 6 }, (_, i) => ({ x: w + i * 170, y: 30 + Math.random() * (h - 60), v: 4.5 }));
      const reset = () => { over = false; sc = 0; shield = getWallet().perks.includes("shield") ? 1 : 0; obs = Array.from({ length: 6 }, (_, i) => ({ x: w + i * 170, y: 30 + Math.random() * (h - 60), v: 4.5 })); };
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); py = (e.clientY - r.top) * (h / r.height); };
      c.onclick = () => { if (over) reset(); };
      timer = { loop: () => {
        if (!over) {
          obs.forEach((o) => { o.x -= o.v; if (o.x < -24) { o.x = w + 30; o.y = 30 + Math.random() * (h - 60); sc += 5; setBest("dodge", sc); getWallet().credits += 5; saveWallet(); } if (Math.abs(o.x - 84) < 22 && Math.abs(o.y - py) < 20) { if (shield > 0) { shield--; o.x = w + 80; } else over = true; } });
        }
        x.fillStyle = "#060b16"; x.fillRect(0, 0, w, h);
        x.fillStyle = "#22c55e"; x.shadowColor = "#22c55e"; x.shadowBlur = 14;
        x.beginPath(); x.roundRect(70, py - 15, 28, 30, 6); x.fill(); x.shadowBlur = 0;
        if (shield > 0) { x.strokeStyle = "#38bdf8"; x.lineWidth = 2; x.beginPath(); x.arc(84, py, 24, 0, Math.PI * 2); x.stroke(); }
        obs.forEach((o) => {
          x.fillStyle = "#f43f5e"; x.shadowColor = "#f43f5e"; x.shadowBlur = 12;
          x.beginPath(); x.roundRect(o.x - 15, o.y - 15, 30, 30, 6); x.fill(); x.shadowBlur = 0;
        });
        if (over) drawGameOver(x, w, h, `Punti ${sc}`);
        hudEl.textContent = `Punti ${sc} · Record ${best.dodge || 0}`;
      }};
    } else if (g === "tennis") {
      let py = 170, cy = 170, sc = [0, 0], b = { x: 460, y: 170, vx: 5.2, vy: 3.1 };
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); py = Math.max(40, Math.min(h - 40, (e.clientY - r.top) * (h / r.height))); };
      timer = { loop: () => {
        cy += Math.max(-4.5, Math.min(4.5, (b.y - cy) * 0.08));
        b.x += b.vx; b.y += b.vy;
        if (b.y < 28 || b.y > h - 28) b.vy *= -1;
        if (b.x < 68 && Math.abs(b.y - py) < 42) { b.vx = Math.abs(b.vx); beep(520); }
        if (b.x > w - 68 && Math.abs(b.y - cy) < 42) { b.vx = -Math.abs(b.vx); beep(440); }
        if (b.x < 20) { sc[1]++; b = { x: 460, y: 170, vx: 5.2, vy: 3.1 }; }
        if (b.x > w - 20) { sc[0]++; setBest("tennis", sc[0]); b = { x: 460, y: 170, vx: -5.2, vy: -3.1 }; }
        const clay = x.createLinearGradient(0, 0, 0, h);
        clay.addColorStop(0, "#c2410c"); clay.addColorStop(0.5, "#9a3412"); clay.addColorStop(1, "#7c2d12");
        x.fillStyle = clay; x.fillRect(0, 0, w, h);
        x.strokeStyle = "rgba(255,255,255,.92)"; x.lineWidth = 3; x.strokeRect(34, 24, w - 68, h - 48);
        x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, 24); x.lineTo(w / 2, h - 24); x.stroke();
        x.fillStyle = "#fff"; x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 9;
        x.fillRect(46, py - 38, 12, 76); x.fillRect(w - 58, cy - 38, 12, 76); x.shadowBlur = 0;
        const br = x.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, 10);
        br.addColorStop(0, "#ecfccb"); br.addColorStop(1, "#84cc16");
        x.fillStyle = br; x.beginPath(); x.arc(b.x, b.y, 9, 0, Math.PI * 2); x.fill();
        hudEl.textContent = `Tu ${sc[0]} - ${sc[1]} CPU · Record ${best.tennis || 0}`;
      }};
    } else if (g === "slither") {
      const segs = Array.from({ length: 12 }, (_, i) => ({ x: 460 - i * 8, y: 170 }));
      let ang = 0, food = { x: 640, y: 170 }, sc = 0;
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); ang = Math.atan2((e.clientY - r.top) * (h / r.height) - segs[0].y, (e.clientX - r.left) * (w / r.width) - segs[0].x); };
      timer = { loop: () => {
        segs.unshift({ x: Math.max(12, Math.min(w - 12, segs[0].x + Math.cos(ang) * 3.6)), y: Math.max(12, Math.min(h - 12, segs[0].y + Math.sin(ang) * 3.6)) });
        if (Math.hypot(segs[0].x - food.x, segs[0].y - food.y) < 18) {
          sc += 10; setBest("slither", sc); getWallet().credits += 10; saveWallet();
          food = { x: 40 + Math.random() * (w - 80), y: 40 + Math.random() * (h - 80) };
        } else segs.pop();
        x.fillStyle = "#040812"; x.fillRect(0, 0, w, h);
        x.fillStyle = "#f59e0b"; x.shadowColor = "#f59e0b"; x.shadowBlur = 15;
        x.beginPath(); x.arc(food.x, food.y, 8, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
        segs.forEach((p, i) => {
          x.fillStyle = i === 0 ? "#86efac" : "#16a34a";
          x.shadowColor = "#22c55e"; x.shadowBlur = i === 0 ? 12 : 4;
          x.beginPath(); x.arc(p.x, p.y, i === 0 ? 11 : 8, 0, Math.PI * 2); x.fill();
        });
        x.shadowBlur = 0;
        hudEl.textContent = `Punti ${sc} · Record ${best.slither || 0}`;
      }};
    }
  }

  function sync() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    if (active && getTab() === "games" && !isHidden() && timer && typeof timer.loop === "function") {
      const tick = () => {
        if (!active || getTab() !== "games" || isHidden()) return;
        timer.loop();
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    onLoopChange?.();
  }

  return { start, stop, sync, activeGame: () => active };
}
