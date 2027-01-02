const PERKS = [
  { id: "grip", name: "Grip Spin", cost: 120, desc: "Più effetto e controllo in Ping Pong & Tennis" },
  { id: "shield", name: "Scudo", cost: 160, desc: "1 colpo extra in Dodge, Frogger & Racing" },
  { id: "x2", name: "Crediti x2", cost: 220, desc: "Doppi crediti in tutti i giochi" }
];

const GAMES = [
  { id: "pong", name: "Ping Pong 3D" },
  { id: "tennis", name: "Tennis Pro" },
  { id: "slither", name: "Slither Arena" },
  { id: "break", name: "Breakout" },
  { id: "snake", name: "Snake Neon" },
  { id: "flappy", name: "Flappy Sky" },
  { id: "space", name: "Space Blaster" },
  { id: "dodge", name: "Dodge Rush" },
  { id: "memory", name: "Memory 4x4" },
  { id: "reflex", name: "Reflex Lab" },
  { id: "asteroids", name: "Asteroids" },
  { id: "invaders", name: "Invaders" },
  { id: "golf", name: "Mini Golf" },
  { id: "archery", name: "Archery" },
  { id: "racing", name: "Turbo Drift" },
  { id: "blocks", name: "Stack Blocks" },
  { id: "mines", name: "Mines 5x5" },
  { id: "simon", name: "Simon Tone" },
  { id: "frogger", name: "Road Cross" },
  { id: "pinball", name: "Flipper Mini" }
];

function createArcadeEngine(ctx) {
  const { getWallet, saveWallet, beep, getTab, isHidden, onLoopChange } = ctx;
  const stage = document.getElementById("arcadeStage");
  const lobby = document.getElementById("arcadeLobby");
  const titleEl = document.getElementById("arcadeTitle");
  const hudEl = document.getElementById("arcadeHud");
  const bodyEl = document.getElementById("arcadeBody");
  const diffSel = document.getElementById("cpuDiff");

  let active = null, raf = null, timer = null, isInterval = false;
  let best = {};
  try { best = JSON.parse(localStorage.getItem("hub50x_best_v1") || "{}"); } catch {}

  function cpuProfile() {
    const v = diffSel?.value || "normal";
    if (v === "easy") return { speed: 2.8, gain: 0.052, noise: 72, hitRad: 74 };
    if (v === "hard") return { speed: 5.5, gain: 0.11, noise: 16, hitRad: 104 };
    return { speed: 4.1, gain: 0.082, noise: 38, hitRad: 90 };
  }

  function reward(base) {
    const w = getWallet();
    w.credits += w.perks.includes("x2") ? base * 2 : base;
    saveWallet();
  }

  function setBest(k, v) {
    if (!best[k] || v > best[k]) {
      best[k] = v;
      try { localStorage.setItem("hub50x_best_v1", JSON.stringify(best)); } catch {}
    }
  }

  function stopTimers() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    if (timer && isInterval) clearInterval(timer);
    timer = null; isInterval = false;
  }

  function stop() {
    stopTimers(); active = null;
    stage.style.display = "none"; lobby.style.display = "flex";
    bodyEl.innerHTML = ""; onLoopChange?.();
  }

  function start(g) {
    stopTimers(); active = g;
    lobby.style.display = "none"; stage.style.display = "flex";
    const meta = GAMES.find((x) => x.id === g);
    titleEl.textContent = meta ? meta.name : g.toUpperCase();
    mount(g); sync();
    stage.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function drawGameOver(x, w, h, label) {
    x.fillStyle = "rgba(2,6,23,.84)"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#f87171"; x.font = "bold 34px system-ui,sans-serif"; x.textAlign = "center";
    x.fillText(`GAME OVER · ${label}`, w / 2, h / 2 - 10);
    x.fillStyle = "#e2e8f0"; x.font = "15px system-ui,sans-serif";
    x.fillText("Clicca il canvas per rigiocare", w / 2, h / 2 + 22);
    x.textAlign = "start";
  }

  function mount(g) {
    if (g === "memory") {
      const s = ["🔥","⚡","🎯","🛡️","🚀","💎","🎮","🏆"], d = [...s, ...s].sort(() => Math.random() - 0.5);
      let open = [], done = 0;
      bodyEl.innerHTML = `<div class="mem">${d.map((x) => `<button type="button" data-s="${x}">?</button>`).join("")}</div>`;
      hudEl.textContent = `Coppie 0/8 · Record ${best.memory || 0}`;
      bodyEl.querySelectorAll("button").forEach((b) => {
        b.onclick = () => {
          if (open.length === 2 || b.classList.contains("done")) return;
          b.textContent = b.dataset.s; open.push(b);
          if (open.length === 2) {
            const [a, c] = open;
            if (a.dataset.s === c.dataset.s) { a.classList.add("done"); c.classList.add("done"); done++; open = []; setBest("memory", done); reward(25); hudEl.textContent = `Coppie ${done}/8 · Record ${best.memory || 0}`; }
            else setTimeout(() => { a.textContent = c.textContent = "?"; open = []; }, 450);
          }
        };
      });
      return;
    }

    if (g === "reflex") {
      bodyEl.innerHTML = `<div id="refBox" class="reflex">Clicca per iniziare</div>`;
      const box = document.getElementById("refBox");
      let st = "idle", t0 = 0;
      hudEl.textContent = `Record ${best.reflex || 0} ms`;
      box.onclick = () => {
        if (st !== "go") {
          st = "wait"; box.style.background = "#7f1d1d"; box.textContent = "Aspetta il verde...";
          setTimeout(() => { if (active !== "reflex") return; st = "go"; t0 = performance.now(); box.style.background = "#14532d"; box.textContent = "CLICCA!"; }, 650 + Math.random() * 1400);
        } else {
          const ms = Math.round(performance.now() - t0);
          if (!best.reflex || ms < best.reflex) { best.reflex = ms; try { localStorage.setItem("hub50x_best_v1", JSON.stringify(best)); } catch {} }
          if (ms < 280) reward(20);
          st = "done"; box.style.background = "#172554"; box.textContent = `${ms} ms — Riprova`;
          hudEl.textContent = `Ultimo ${ms} ms · Record ${best.reflex} ms`;
        }
      };
      return;
    }

    if (g === "mines") {
      const mines = new Set();
      while (mines.size < 5) mines.add(Math.floor(Math.random() * 25));
      let safe = 0, over = false;
      bodyEl.innerHTML = `<div class="mem" style="grid-template-columns:repeat(5,minmax(52px,1fr));max-width:340px">${Array.from({ length: 25 }, (_, i) => `<button type="button" data-i="${i}">?</button>`).join("")}</div>`;
      hudEl.textContent = `Sicuri 0/20 · Record ${best.mines || 0}`;
      bodyEl.querySelectorAll("button").forEach((b) => {
        b.onclick = () => {
          if (over || b.classList.contains("done")) return;
          const idx = Number(b.dataset.i);
          if (mines.has(idx)) { b.textContent = "💣"; b.style.background = "#991b1b"; over = true; hudEl.textContent = `BOOM! ${safe}/20`; }
          else { b.textContent = "✓"; b.classList.add("done"); safe++; setBest("mines", safe); reward(8); hudEl.textContent = `Sicuri ${safe}/20 · Record ${best.mines || 0}`; }
        };
      });
      return;
    }

    if (g === "simon") {
      const pads = ["#ef4444","#3b82f6","#22c55e","#f59e0b"];
      let seq = [Math.floor(Math.random() * 4)], stepIdx = 0, locked = false, sc = 0;
      bodyEl.innerHTML = `<div class="mem" style="grid-template-columns:repeat(2,minmax(90px,1fr));max-width:240px">${pads.map((col, i) => `<button type="button" data-p="${i}" style="background:${col};height:76px">${i + 1}</button>`).join("")}</div>`;
      const playSeq = () => {
        locked = true; stepIdx = 0;
        seq.forEach((p, idx) => setTimeout(() => { const el = bodyEl.querySelector(`[data-p="${p}"]`); if (!el) return; el.style.filter = "brightness(1.8)"; beep(320 + p * 120, 0.14); setTimeout(() => { el.style.filter = ""; if (idx === seq.length - 1) locked = false; }, 220); }, idx * 380));
      };
      hudEl.textContent = `Livello 1 · Record ${best.simon || 0}`;
      playSeq();
      bodyEl.querySelectorAll("button").forEach((b) => {
        b.onclick = () => {
          if (locked) return;
          const p = Number(b.dataset.p); beep(320 + p * 120, 0.1);
          if (p !== seq[stepIdx]) { sc = 0; seq = [Math.floor(Math.random() * 4)]; hudEl.textContent = `Errore! Riparte · Record ${best.simon || 0}`; playSeq(); return; }
          stepIdx++;
          if (stepIdx >= seq.length) { sc++; setBest("simon", sc); reward(15); seq.push(Math.floor(Math.random() * 4)); hudEl.textContent = `Livello ${sc + 1} · Record ${best.simon || 0}`; setTimeout(playSeq, 550); }
        };
      });
      return;
    }

    const w = g === "snake" ? 480 : 920, h = g === "snake" ? 280 : 340;
    bodyEl.innerHTML = `<canvas id="arcCanvas" width="${w}" height="${h}"></canvas>` +
      (g === "snake" ? `<div class="touchpad"><button class="btn ghost" data-sd="up" type="button">↑</button><button class="btn ghost" data-sd="left" type="button">←</button><button class="btn ghost" data-sd="down" type="button">↓</button><button class="btn ghost" data-sd="right" type="button">→</button></div>` : "");
    const c = document.getElementById("arcCanvas"), x = c.getContext("2d");

    if (g === "pong") {
      let padX = 460, cpuX = 460, prevX = 460, spin = 0, sc = [0, 0], cpuTarget = 460, cpuStamina = 1;
      let ball = { x: 460, y: -16, z: 0.45, vx: 2.5, vy: 1.2, vz: 0.013, s: 0 };
      const movePad = (e) => { const r = c.getBoundingClientRect(); prevX = padX; padX = Math.max(150, Math.min(770, (e.clientX - r.left) * (w / r.width))); spin = (padX - prevX) * 0.08; };
      c.onpointerdown = c.onpointermove = movePad;
      timer = { loop: () => {
        const prof = cpuProfile(), grip = getWallet().perks.includes("grip") ? 1.3 : 1;
        if (ball.vz < 0 && Math.random() < 0.04) {
          const eta = Math.max(1, ball.z / Math.abs(ball.vz));
          const predX = ball.x + ball.vx * eta * 0.65;
          cpuStamina = Math.max(0.55, cpuStamina - 0.002);
          cpuTarget = Math.max(220, Math.min(700, predX + (Math.random() - 0.5) * prof.noise * 2));
        } else if (ball.vz > 0) {
          cpuStamina = Math.min(1, cpuStamina + 0.006);
          cpuTarget = 460 + Math.sin(performance.now() * 0.002) * 40;
        }
        cpuX += Math.max(-prof.speed * cpuStamina, Math.min(prof.speed * cpuStamina, (cpuTarget - cpuX) * prof.gain));
        ball.vx = Math.max(-5.8, Math.min(5.8, ball.vx + ball.s * 0.025));
        ball.x += ball.vx; ball.y = Math.max(-92, Math.min(0, ball.y + ball.vy)); ball.z += ball.vz; ball.vy += 0.14;
        if (ball.y >= 0) { ball.y = 0; ball.vy = -4.0; }
        if (ball.x < 170) { ball.x = 170; ball.vx = Math.abs(ball.vx); }
        if (ball.x > 750) { ball.x = 750; ball.vx = -Math.abs(ball.vx); }
        if (ball.z <= 0.09 && ball.vz < 0) {
          if (Math.abs(ball.x - cpuX) < prof.hitRad) { ball.vz = 0.013; ball.vx = (460 - ball.x) * 0.015 + (Math.random() - 0.5) * 2.1; ball.vy = -3.7; beep(420); }
          else { sc[0]++; setBest("pong", sc[0]); reward(35); ball = { x: 460, y: -22, z: 0.5, vx: -2.3, vy: -2.0, vz: 0.013, s: 0 }; }
        }
        if (ball.z >= 0.96 && ball.vz > 0) {
          if (Math.abs(ball.x - padX) < 134) { ball.vz = -0.013; ball.s = Math.max(-2.5, Math.min(2.5, spin * grip)); ball.vx = (ball.x - padX) * 0.024 + ball.s * 0.6; ball.vy = -4.0; beep(640); }
          else { sc[1]++; ball = { x: 460, y: -22, z: 0.5, vx: 2.3, vy: -2.0, vz: -0.013, s: 0 }; }
        }
        const bg = x.createRadialGradient(460, 40, 30, 460, 180, 560);
        bg.addColorStop(0, "#1d4ed8"); bg.addColorStop(1, "#020617");
        x.fillStyle = bg; x.fillRect(0, 0, w, h);
        const tg = x.createLinearGradient(0, 65, 0, 305);
        tg.addColorStop(0, "#0c4a6e"); tg.addColorStop(1, "#0369a1");
        x.fillStyle = tg; x.beginPath(); x.moveTo(280, 65); x.lineTo(640, 65); x.lineTo(840, 305); x.lineTo(80, 305); x.closePath(); x.fill();
        x.strokeStyle = "rgba(255,255,255,.88)"; x.lineWidth = 3; x.stroke();
        x.beginPath(); x.moveTo(460, 65); x.lineTo(460, 305); x.stroke();
        x.fillStyle = "#38bdf8"; x.fillRect(cpuX - 44, 58, 88, 12);
        const t = Math.max(0, Math.min(1, ball.z)), sx = 460 + (ball.x - 460) * (0.4 + t * 0.7), sy = 65 + t * 240, r = 10 * t + 4;
        x.fillStyle = "rgba(0,0,0,.45)"; x.beginPath(); x.ellipse(sx, sy, r * 1.1, r * 0.45, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#fff"; x.beginPath(); x.arc(sx, Math.max(24, sy + ball.y * 0.5 * t), r, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#ef4444"; x.fillRect(padX - 66, 308, 132, 18);
        hudEl.textContent = `Tu ${sc[0]} - ${sc[1]} CPU · Record ${best.pong || 0}`;
      }};
    } else if (g === "tennis") {
      let py = 170, cy = 170, sc = [0, 0], sets = [0, 0], rally = 0, cpuAim = 170, b = { x: 460, y: 170, vx: 4.5, vy: 2.3 };
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); py = Math.max(46, Math.min(h - 46, (e.clientY - r.top) * (h / r.height))); };
      timer = { loop: () => {
        const prof = cpuProfile();
        if (b.vx > 0 && Math.random() < 0.05) {
          const eta = (w - 70 - b.x) / Math.max(0.5, b.vx);
          cpuAim = Math.max(46, Math.min(h - 46, b.y + b.vy * eta * 0.7 + (Math.random() - 0.5) * prof.noise));
        } else if (b.vx < 0) cpuAim = h / 2;
        cy += Math.max(-prof.speed, Math.min(prof.speed, (cpuAim - cy) * prof.gain));
        b.x += b.vx; b.y += b.vy;
        if (b.y < 30 || b.y > h - 30) b.vy *= -1;
        if (b.x < 70 && Math.abs(b.y - py) < 48) { b.vx = Math.min(7.4, Math.abs(b.vx) * 1.04); b.vy += (b.y - py) * 0.065; rally++; beep(540); }
        if (b.x > w - 70 && Math.abs(b.y - cy) < 38) { b.vx = -Math.max(4.2, Math.abs(b.vx) * 0.98); b.vy += (Math.random() - 0.5) * 1.4; rally++; beep(430); }
        if (b.x < 22) { sc[1]++; rally = 0; if (sc[1] >= 6 && sc[1] - sc[0] >= 2) { sets[1]++; sc = [0, 0]; } b = { x: 460, y: 170, vx: 4.5, vy: 2.2 }; }
        if (b.x > w - 22) { sc[0]++; setBest("tennis", sets[0] * 10 + sc[0]); reward(35); rally = 0; if (sc[0] >= 6 && sc[0] - sc[1] >= 2) { sets[0]++; sc = [0, 0]; } b = { x: 460, y: 170, vx: -4.5, vy: -2.2 }; }
        const clay = x.createLinearGradient(0, 0, 0, h);
        clay.addColorStop(0, "#c2410c"); clay.addColorStop(0.5, "#9a3412"); clay.addColorStop(1, "#7c2d12");
        x.fillStyle = clay; x.fillRect(0, 0, w, h);
        x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 3; x.strokeRect(34, 24, w - 68, h - 48);
        x.setLineDash([7, 7]); x.beginPath(); x.moveTo(w / 2, 24); x.lineTo(w / 2, h - 24); x.stroke(); x.setLineDash([]);
        x.fillStyle = "#f8fafc"; x.fillRect(46, py - 44, 13, 88); x.fillRect(w - 59, cy - 36, 13, 72);
        const br = x.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, 10);
        br.addColorStop(0, "#ecfccb"); br.addColorStop(1, "#84cc16");
        x.fillStyle = br; x.beginPath(); x.arc(b.x, b.y, 9.5, 0, Math.PI * 2); x.fill();
        hudEl.textContent = `Set ${sets[0]}-${sets[1]} · Game ${sc[0]}-${sc[1]} · Scambio ${rally}`;
      }};
    } else if (g === "slither") {
      const segs = Array.from({ length: 16 }, (_, i) => ({ x: 300 - i * 8, y: 170 }));
      const bots = [
        { segs: Array.from({ length: 12 }, (_, i) => ({ x: 700, y: 90 + i * 7 })), ang: Math.PI, alive: true, timer: 0 },
        { segs: Array.from({ length: 12 }, (_, i) => ({ x: 760, y: 240 - i * 7 })), ang: Math.PI, alive: true, timer: 0 }
      ];
      let ang = 0, sc = 0, over = false, boost = false;
      const foods = Array.from({ length: 24 }, () => ({ x: 30 + Math.random() * (w - 60), y: 30 + Math.random() * (h - 60), v: Math.random() < 0.22 ? 20 : 10 }));
      const reset = () => { over = false; sc = 0; segs.splice(0, segs.length, ...Array.from({ length: 16 }, (_, i) => ({ x: 300 - i * 8, y: 170 }))); bots.forEach((bt) => { bt.alive = true; bt.segs = Array.from({ length: 12 }, (_, i) => ({ x: 700, y: 90 + i * 7 })); }); };
      const steerTo = (e) => { const r = c.getBoundingClientRect(); const tx = (e.clientX - r.left) * (w / r.width), ty = (e.clientY - r.top) * (h / r.height); const target = Math.atan2(ty - segs[0].y, tx - segs[0].x); let diff = target - ang; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2; ang += Math.max(-0.22, Math.min(0.22, diff)); };
      c.onpointerdown = (e) => { if (over) { reset(); return; } boost = true; steerTo(e); };
      c.onpointermove = (e) => { if (e.buttons || e.pointerType === "touch") steerTo(e); };
      c.onpointerup = () => { boost = false; };
      timer = { loop: () => {
        if (!over) {
          const spd = boost && segs.length > 8 ? 4.6 : 3.1;
          const nx = segs[0].x + Math.cos(ang) * spd, ny = segs[0].y + Math.sin(ang) * spd;
          if (nx < 12 || nx > w - 12 || ny < 12 || ny > h - 12) over = true;
          segs.unshift({ x: nx, y: ny });
          if (boost && segs.length > 8 && Math.random() < 0.14) segs.pop();
          for (const f of foods) {
            if (Math.hypot(segs[0].x - f.x, segs[0].y - f.y) < 18) {
              sc += f.v; setBest("slither", sc); reward(8);
              segs.push({ ...segs[segs.length - 1] });
              f.x = 30 + Math.random() * (w - 60); f.y = 30 + Math.random() * (h - 60);
            }
          }
          bots.forEach((bt) => {
            if (!bt.alive) return;
            const bh = bt.segs[0]; bt.timer++;
            let desired = bt.ang;
            if (bh.x < 65 || bh.x > w - 65 || bh.y < 65 || bh.y > h - 65) desired = Math.atan2(h / 2 - bh.y, w / 2 - bh.x);
            else if (bt.timer % 12 === 0) {
              let nearest = foods[0], bestD = 9999;
              foods.forEach((f) => { const d = Math.hypot(f.x - bh.x, f.y - bh.y); if (d < bestD) { bestD = d; nearest = f; } });
              desired = Math.atan2(nearest.y - bh.y, nearest.x - bh.x);
            }
            let diff = desired - bt.ang; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
            bt.ang += Math.max(-0.14, Math.min(0.14, diff));
            bt.segs.unshift({ x: Math.max(16, Math.min(w - 16, bh.x + Math.cos(bt.ang) * 2.2)), y: Math.max(16, Math.min(h - 16, bh.y + Math.sin(bt.ang) * 2.2)) });
            bt.segs.pop();
            if (bt.segs.slice(1).some((p) => Math.hypot(p.x - segs[0].x, p.y - segs[0].y) < 11)) over = true;
            if (segs.slice(2).some((p) => Math.hypot(p.x - bh.x, p.y - bh.y) < 11)) {
              bt.alive = false; sc += 50; setBest("slither", sc); reward(40);
              bt.segs.forEach((p, idx) => { if (idx % 2 === 0) foods.push({ x: p.x, y: p.y, v: 15 }); });
            }
          });
        }
        x.fillStyle = "#040812"; x.fillRect(0, 0, w, h);
        x.strokeStyle = "rgba(56,189,248,.08)";
        for (let gx = 0; gx < w; gx += 40) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); }
        for (let gy = 0; gy < h; gy += 40) { x.beginPath(); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
        foods.forEach((f) => { x.fillStyle = f.v > 10 ? "#38bdf8" : "#f59e0b"; x.beginPath(); x.arc(f.x, f.y, f.v > 10 ? 7 : 5, 0, Math.PI * 2); x.fill(); });
        bots.forEach((bt) => { if (!bt.alive) return; bt.segs.forEach((p, i) => { x.fillStyle = i === 0 ? "#fca5a5" : "#dc2626"; x.beginPath(); x.arc(p.x, p.y, i === 0 ? 10 : 7.5, 0, Math.PI * 2); x.fill(); }); });
        segs.forEach((p, i) => { x.fillStyle = i === 0 ? "#86efac" : "#16a34a"; x.beginPath(); x.arc(p.x, p.y, i === 0 ? 11 : 8.5, 0, Math.PI * 2); x.fill(); });
        if (over) drawGameOver(x, w, h, `Punti ${sc}`);
        hudEl.textContent = `Punti ${sc} · Massa ${segs.length} · Record ${best.slither || 0}`;
      }};
    } else if (g === "invaders") {
      let px = 460, bullets = [], eBullets = [], dir = 1, sc = 0, over = false;
      let grid = [];
      const spawn = () => {
        grid = [];
        for (let r = 0; r < 3; r++) for (let col = 0; col < 8; col++) grid.push({ x: 140 + col * 82, y: 42 + r * 38, alive: true });
      };
      spawn();
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); px = Math.max(30, Math.min(w - 30, (e.clientX - r.left) * (w / r.width))); };
      c.onclick = () => { if (over) { over = false; sc = 0; bullets = []; eBullets = []; spawn(); } else bullets.push({ x: px, y: h - 34 }); };
      timer = { loop: () => {
        if (!over) {
          bullets.forEach((b) => { b.y -= 8; }); bullets = bullets.filter((b) => b.y > 0);
          eBullets.forEach((b) => { b.y += 4.6; if (Math.abs(b.x - px) < 22 && Math.abs(b.y - (h - 24)) < 14) over = true; });
          eBullets = eBullets.filter((b) => b.y < h);
          const alive = grid.filter((e) => e.alive);
          const spd = 1.2 + (24 - alive.length) * 0.08;
          let hitEdge = false;
          alive.forEach((e) => { e.x += dir * spd; if (e.x < 30 || e.x > w - 30) hitEdge = true; });
          if (hitEdge) { dir *= -1; alive.forEach((e) => { e.y += 14; if (e.y > h - 55) over = true; }); }
          if (alive.length && Math.random() < 0.028) { const sh = alive[Math.floor(Math.random() * alive.length)]; eBullets.push({ x: sh.x, y: sh.y + 12 }); }
          alive.forEach((e) => { for (const b of bullets) if (Math.abs(b.x - e.x) < 22 && Math.abs(b.y - e.y) < 15) { e.alive = false; b.y = -40; sc += 20; setBest("invaders", sc); reward(8); beep(620); } });
          if (!grid.some((e) => e.alive)) spawn();
        }
        x.fillStyle = "#030712"; x.fillRect(0, 0, w, h);
        x.fillStyle = "#38bdf8"; x.fillRect(px - 22, h - 26, 44, 12);
        x.fillStyle = "#facc15"; bullets.forEach((b) => x.fillRect(b.x - 2, b.y, 4, 12));
        x.fillStyle = "#f43f5e"; eBullets.forEach((b) => x.fillRect(b.x - 2, b.y, 4, 10));
        grid.forEach((e) => { if (e.alive) { x.fillStyle = "#a855f7"; x.fillRect(e.x - 16, e.y - 10, 32, 18); } });
        if (over) drawGameOver(x, w, h, `Punti ${sc}`);
        hudEl.textContent = `Punti ${sc} · Record ${best.invaders || 0}`;
      }};
    } else if (g === "frogger") {
      let fx = 460, fy = 310, sc = 0, over = false;
      const lanes = [
        { y: 245, spd: 3.4, cars: [{ x: 100 }, { x: 480 }, { x: 760 }] },
        { y: 195, spd: -4.1, cars: [{ x: 200 }, { x: 640 }] },
        { y: 145, spd: 4.8, cars: [{ x: 80 }, { x: 420 }, { x: 810 }] },
        { y: 95, spd: -3.2, cars: [{ x: 180 }, { x: 520 }] }
      ];
      c.onclick = (e) => {
        if (over) { over = false; sc = 0; fx = 460; fy = 310; return; }
        const r = c.getBoundingClientRect(), my = (e.clientY - r.top) * (h / r.height), mx = (e.clientX - r.left) * (w / r.width);
        if (Math.abs(mx - fx) > 90) fx += mx > fx ? 50 : -50;
        else fy += my < fy ? -50 : 50;
        fx = Math.max(24, Math.min(w - 24, fx)); fy = Math.max(25, Math.min(315, fy));
        if (fy <= 40) { sc += 50; setBest("frogger", sc); reward(25); fy = 310; beep(760); }
      };
      timer = { loop: () => {
        if (!over) {
          lanes.forEach((ln) => ln.cars.forEach((car) => {
            car.x += ln.spd;
            if (car.x > w + 60) car.x = -60;
            if (car.x < -60) car.x = w + 60;
            if (Math.abs(fy - ln.y) < 22 && Math.abs(fx - car.x) < 38) over = true;
          }));
        }
        x.fillStyle = "#064e3b"; x.fillRect(0, 0, w, 60); x.fillRect(0, 280, w, 60);
        x.fillStyle = "#1e293b"; x.fillRect(0, 60, w, 220);
        x.strokeStyle = "rgba(255,255,255,.35)"; x.setLineDash([12, 12]);
        [120, 170, 220].forEach((ly) => { x.beginPath(); x.moveTo(0, ly); x.lineTo(w, ly); x.stroke(); });
        x.setLineDash([]);
        lanes.forEach((ln) => ln.cars.forEach((car) => { x.fillStyle = ln.spd > 0 ? "#ef4444" : "#f59e0b"; x.fillRect(car.x - 28, ln.y - 14, 56, 28); }));
        x.fillStyle = "#22c55e"; x.beginPath(); x.arc(fx, fy, 13, 0, Math.PI * 2); x.fill();
        if (over) drawGameOver(x, w, h, `Punti ${sc}`);
        hudEl.textContent = `Punti ${sc} · Record ${best.frogger || 0}`;
      }};
    } else if (g === "pinball") {
      let b = { x: 460, y: 120, vx: 3.4, vy: -2.2 }, sc = 0, flipL = 0, flipR = 0;
      const bumpers = [{ x: 340, y: 110, r: 24 }, { x: 580, y: 110, r: 24 }, { x: 460, y: 170, r: 22 }];
      c.onpointerdown = (e) => { const r = c.getBoundingClientRect(); if ((e.clientX - r.left) < r.width / 2) flipL = 1; else flipR = 1; beep(280); };
      c.onpointerup = () => { flipL = flipR = 0; };
      timer = { loop: () => {
        b.vy += 0.14; b.x += b.vx; b.y += b.vy;
        if (b.x < 16 || b.x > w - 16) b.vx *= -0.9;
        if (b.y < 16) b.vy *= -0.9;
        bumpers.forEach((bm) => {
          const d = Math.hypot(b.x - bm.x, b.y - bm.y);
          if (d < bm.r + 10) {
            const ang = Math.atan2(b.y - bm.y, b.x - bm.x);
            b.vx = Math.cos(ang) * 7.2; b.vy = Math.sin(ang) * 7.2; sc += 25; setBest("pinball", sc); reward(8); beep(680);
          }
        });
        if (b.y > 286 && b.y < 312) {
          if (b.x > 290 && b.x < 455) { b.vy = flipL ? -9.5 : -6.2; b.vx -= 1.2; }
          if (b.x > 465 && b.x < 630) { b.vy = flipR ? -9.5 : -6.2; b.vx += 1.2; }
        }
        if (b.y > h + 20) b = { x: 460, y: 90, vx: (Math.random() - 0.5) * 6, vy: 1 };
        x.fillStyle = "#120924"; x.fillRect(0, 0, w, h);
        bumpers.forEach((bm) => { x.fillStyle = "#f59e0b"; x.beginPath(); x.arc(bm.x, bm.y, bm.r, 0, Math.PI * 2); x.fill(); });
        x.fillStyle = "#38bdf8";
        x.fillRect(295, flipL ? 286 : 298, 155, 12);
        x.fillRect(470, flipR ? 286 : 298, 155, 12);
        x.fillStyle = "#fff"; x.beginPath(); x.arc(b.x, b.y, 10, 0, Math.PI * 2); x.fill();
        hudEl.textContent = `Punti ${sc} · Record ${best.pinball || 0} (Clic SX/DX)`;
      }};
    } else if (g === "break") {
      let pad = 460, b = { x: 460, y: 240, vx: 4.4, vy: -4.4 }, sc = 0, over = false, bricks = [];
      const reset = () => { over = false; sc = 0; b = { x: 460, y: 220, vx: 4.4, vy: -4.4 }; bricks = []; for (let r = 0; r < 3; r++) for (let col = 0; col < 10; col++) bricks.push({ x: 25 + col * 87, y: 20 + r * 24, w: 78, h: 16, ok: true }); };
      reset();
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); pad = (e.clientX - r.left) * (w / r.width); };
      c.onclick = () => { if (over) reset(); };
      timer = { loop: () => {
        if (!over) { b.x += b.vx; b.y += b.vy; if (b.x < 10 || b.x > w - 10) b.vx *= -1; if (b.y < 10) b.vy *= -1; if (b.y > h - 34 && Math.abs(b.x - pad) < 64) { b.vy = -Math.abs(b.vy); b.vx = (b.x - pad) * 0.12; } if (b.y > h + 15) over = true; for (const k of bricks) if (k.ok && b.x > k.x && b.x < k.x + k.w && b.y > k.y && b.y < k.y + k.h) { k.ok = false; b.vy *= -1; sc += 10; setBest("break", sc); reward(5); break; } }
        x.fillStyle = "#060c1a"; x.fillRect(0, 0, w, h); bricks.forEach((k) => { if (k.ok) { x.fillStyle = "#38bdf8"; x.fillRect(k.x, k.y, k.w, k.h); } }); x.fillStyle = "#fff"; x.fillRect(pad - 60, h - 26, 120, 12); x.fillStyle = "#f59e0b"; x.beginPath(); x.arc(b.x, b.y, 8, 0, Math.PI * 2); x.fill();
        if (over) drawGameOver(x, w, h, `Punti ${sc}`); hudEl.textContent = `Punti ${sc} · Record ${best.break || 0}`;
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
        if (hd.x === sf.x && hd.y === sf.y) { sc += 10; setBest("snake", sc); sf = { x: Math.floor(Math.random() * 24), y: Math.floor(Math.random() * 14) }; reward(10); } else sn.pop();
        x.fillStyle = "#040812"; x.fillRect(0, 0, w, h); x.fillStyle = "#ef4444"; x.fillRect(sf.x * 20, sf.y * 20, 18, 18); sn.forEach((p) => { x.fillStyle = "#22c55e"; x.fillRect(p.x * 20, p.y * 20, 18, 18); });
        hudEl.textContent = `Punti ${sc} · Record ${best.snake || 0}`;
      }, 130);
    } else if (g === "flappy") {
      let y = 160, vy = 0, pipe = { x: 760, gap: 150 }, sc = 0, over = false;
      const reset = () => { y = 160; vy = 0; pipe = { x: 760, gap: 150 }; sc = 0; over = false; };
      c.onclick = () => { if (over) reset(); else vy = -5.7; };
      timer = { loop: () => {
        if (!over) { vy += 0.3; y += vy; pipe.x -= 3.3; if (pipe.x < -40) { pipe = { x: w, gap: 70 + Math.random() * 190 }; sc++; setBest("flappy", sc); reward(10); } if (y < 10 || y > h - 10 || (pipe.x < 130 && pipe.x > 90 && (y < pipe.gap - 46 || y > pipe.gap + 46))) over = true; }
        x.fillStyle = "#061024"; x.fillRect(0, 0, w, h); x.fillStyle = "#22c55e"; x.fillRect(pipe.x, 0, 42, pipe.gap - 46); x.fillRect(pipe.x, pipe.gap + 46, 42, h); x.fillStyle = "#f59e0b"; x.beginPath(); x.arc(110, y, 12, 0, Math.PI * 2); x.fill();
        if (over) drawGameOver(x, w, h, `Punti ${sc}`); hudEl.textContent = `Punti ${sc} · Record ${best.flappy || 0}`;
      }};
    } else if (g === "space") {
      let px = 460, bullets = [], sc = 0;
      const enemies = Array.from({ length: 6 }, (_, i) => ({ x: 90 + i * 140, y: 46, d: 2.3 }));
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); px = (e.clientX - r.left) * (w / r.width); };
      c.onclick = () => { bullets.push({ x: px, y: h - 32 }); };
      timer = { loop: () => {
        bullets.forEach((b) => { b.y -= 8; }); bullets = bullets.filter((b) => b.y > 0);
        enemies.forEach((e) => { e.x += e.d; if (e.x < 24 || e.x > w - 24) e.d *= -1; for (const b of bullets) if (Math.abs(b.x - e.x) < 24 && Math.abs(b.y - e.y) < 16) { b.y = -40; e.y = 40 + Math.random() * 65; sc += 15; setBest("space", sc); reward(10); } });
        x.fillStyle = "#040812"; x.fillRect(0, 0, w, h); x.fillStyle = "#38bdf8"; x.fillRect(px - 22, h - 26, 44, 12); x.fillStyle = "#facc15"; bullets.forEach((b) => x.fillRect(b.x - 2, b.y, 4, 12)); x.fillStyle = "#ef4444"; enemies.forEach((e) => x.fillRect(e.x - 16, e.y - 10, 32, 18));
        hudEl.textContent = `Punti ${sc} · Record ${best.space || 0}`;
      }};
    } else if (g === "dodge") {
      let py = 170, sc = 0, over = false, shield = getWallet().perks.includes("shield") ? 1 : 0;
      let obs = Array.from({ length: 6 }, (_, i) => ({ x: w + i * 165, y: 30 + Math.random() * (h - 60), v: 4.1 }));
      const reset = () => { over = false; sc = 0; shield = getWallet().perks.includes("shield") ? 1 : 0; obs = Array.from({ length: 6 }, (_, i) => ({ x: w + i * 165, y: 30 + Math.random() * (h - 60), v: 4.1 })); };
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); py = (e.clientY - r.top) * (h / r.height); };
      c.onclick = () => { if (over) reset(); };
      timer = { loop: () => {
        if (!over) obs.forEach((o) => { o.x -= o.v; if (o.x < -24) { o.x = w + 30; o.y = 30 + Math.random() * (h - 60); sc += 5; setBest("dodge", sc); reward(5); } if (Math.abs(o.x - 84) < 21 && Math.abs(o.y - py) < 19) { if (shield > 0) { shield--; o.x = w + 80; } else over = true; } });
        x.fillStyle = "#040812"; x.fillRect(0, 0, w, h); x.fillStyle = "#22c55e"; x.fillRect(70, py - 15, 28, 30); x.fillStyle = "#f43f5e"; obs.forEach((o) => x.fillRect(o.x - 15, o.y - 15, 30, 30));
        if (over) drawGameOver(x, w, h, `Punti ${sc}`); hudEl.textContent = `Punti ${sc} · Record ${best.dodge || 0}`;
      }};
    } else if (g === "asteroids") {
      let ship = { x: w / 2, y: h / 2, a: 0 }, shots = [], sc = 0;
      const rocks = Array.from({ length: 5 }, (_, i) => ({ x: 120 + i * 160, y: 80 + (i % 2) * 140, vx: (i % 2 ? 1.5 : -1.5), vy: 1.1, r: 22 }));
      c.onpointermove = (e) => { const r = c.getBoundingClientRect(); ship.a = Math.atan2((e.clientY - r.top) * (h / r.height) - ship.y, (e.clientX - r.left) * (w / r.width) - ship.x); };
      c.onclick = () => { shots.push({ x: ship.x + Math.cos(ship.a) * 18, y: ship.y + Math.sin(ship.a) * 18, vx: Math.cos(ship.a) * 7, vy: Math.sin(ship.a) * 7, t: 55 }); };
      timer = { loop: () => {
        shots.forEach((s) => { s.x += s.vx; s.y += s.vy; s.t--; }); shots = shots.filter((s) => s.t > 0);
        rocks.forEach((rk) => { rk.x = (rk.x + rk.vx + w) % w; rk.y = (rk.y + rk.vy + h) % h; for (const s of shots) if (Math.hypot(s.x - rk.x, s.y - rk.y) < rk.r) { s.t = 0; rk.x = Math.random() * w; rk.y = Math.random() * h; sc += 20; setBest("asteroids", sc); reward(10); } });
        x.fillStyle = "#030712"; x.fillRect(0, 0, w, h); x.strokeStyle = "#94a3b8"; rocks.forEach((rk) => { x.beginPath(); x.arc(rk.x, rk.y, rk.r, 0, Math.PI * 2); x.stroke(); }); x.fillStyle = "#facc15"; shots.forEach((s) => x.fillRect(s.x - 2, s.y - 2, 5, 5)); x.fillStyle = "#38bdf8"; x.beginPath(); x.arc(ship.x, ship.y, 12, 0, Math.PI * 2); x.fill();
        hudEl.textContent = `Punti ${sc} · Record ${best.asteroids || 0}`;
      }};
    } else if (g === "golf") {
      let ball = { x: 110, y: 170, vx: 0, vy: 0 }, hole = { x: 790, y: 170 }, strokes = 0, wins = 0;
      const obs = { x: 440, y: 95, w: 28, h: 150 };
      c.onclick = (e) => { const r = c.getBoundingClientRect(); const mx = (e.clientX - r.left) * (w / r.width), my = (e.clientY - r.top) * (h / r.height); ball.vx = (mx - ball.x) * 0.045; ball.vy = (my - ball.y) * 0.045; strokes++; beep(300); };
      timer = { loop: () => {
        ball.x += ball.vx; ball.y += ball.vy; ball.vx *= 0.965; ball.vy *= 0.965;
        if (ball.x < 14 || ball.x > w - 14) ball.vx *= -0.82; if (ball.y < 14 || ball.y > h - 14) ball.vy *= -0.82;
        if (ball.x > obs.x - 9 && ball.x < obs.x + obs.w + 9 && ball.y > obs.y && ball.y < obs.y + obs.h) ball.vx *= -0.85;
        if (Math.hypot(ball.x - hole.x, ball.y - hole.y) < 18) { wins++; setBest("golf", wins); reward(40); ball = { x: 110, y: 170, vx: 0, vy: 0 }; strokes = 0; }
        x.fillStyle = "#14532d"; x.fillRect(0, 0, w, h); x.fillStyle = "#78350f"; x.fillRect(obs.x, obs.y, obs.w, obs.h);
        x.fillStyle = "#052e16"; x.beginPath(); x.arc(hole.x, hole.y, 16, 0, Math.PI * 2); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(ball.x, ball.y, 9, 0, Math.PI * 2); x.fill();
        hudEl.textContent = `Buche ${wins} · Colpi ${strokes} · Record ${best.golf || 0}`;
      }};
    } else if (g === "archery") {
      let ty = 170, td = 2.2, arrows = [], sc = 0;
      c.onclick = () => { arrows.push({ x: 80, y: h - 50, vx: 11.2, vy: -3.4 }); beep(520); };
      timer = { loop: () => {
        ty += td; if (ty < 50 || ty > h - 50) td *= -1;
        arrows.forEach((a) => { a.x += a.vx; a.y += a.vy; a.vy += 0.04; if (Math.abs(a.x - 820) < 16 && Math.abs(a.y - ty) < 34) { const d = Math.abs(a.y - ty); a.x = 9999; const pts = d < 10 ? 50 : d < 22 ? 25 : 10; sc += pts; setBest("archery", sc); reward(15); beep(780); } });
        x.fillStyle = "#091526"; x.fillRect(0, 0, w, h);
        x.fillStyle = "#fff"; x.fillRect(808, ty - 34, 24, 68);
        x.fillStyle = "#ef4444"; x.fillRect(808, ty - 22, 24, 44);
        x.fillStyle = "#facc15"; x.fillRect(808, ty - 10, 24, 20);
        x.fillStyle = "#facc15"; arrows.forEach((a) => x.fillRect(a.x, a.y, 20, 4));
        hudEl.textContent = `Punti ${sc} · Record ${best.archery || 0}`;
      }};
    } else if (g === "racing") {
      let carX = 460, roadOff = 0, sc = 0, over = false, obs = [{ x: 320, y: -20 }, { x: 600, y: -180 }];
      const reset = () => { over = false; sc = 0; obs = [{ x: 320, y: -20 }, { x: 600, y: -180 }]; };
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); carX = Math.max(220, Math.min(700, (e.clientX - r.left) * (w / r.width))); };
      c.onclick = () => { if (over) reset(); };
      timer = { loop: () => {
        if (!over) { roadOff = (roadOff + 8) % 40; obs.forEach((o) => { o.y += 5.4; if (o.y > h + 20) { o.y = -30; o.x = 240 + Math.random() * 440; sc += 10; setBest("racing", sc); reward(8); } if (Math.abs(o.x - carX) < 34 && Math.abs(o.y - (h - 54)) < 30) over = true; }); }
        x.fillStyle = "#064e3b"; x.fillRect(0, 0, w, h); x.fillStyle = "#1e293b"; x.fillRect(200, 0, 520, h);
        x.strokeStyle = "rgba(255,255,255,.45)"; x.setLineDash([20, 20]); x.lineDashOffset = -roadOff;
        [373, 546].forEach((lx) => { x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx, h); x.stroke(); }); x.setLineDash([]);
        x.fillStyle = "#38bdf8"; x.fillRect(carX - 18, h - 74, 36, 48); x.fillStyle = "#ef4444"; obs.forEach((o) => x.fillRect(o.x - 18, o.y - 24, 36, 48));
        if (over) drawGameOver(x, w, h, `Punti ${sc}`); hudEl.textContent = `Punti ${sc} · Record ${best.racing || 0}`;
      }};
    } else {
      let bx = 360, bw = 180, dir = 4.2, y = 260, sc = 0, stack = [{ x: 370, y: 295, w: 180 }], falling = [];
      c.onclick = () => {
        const top = stack[stack.length - 1];
        const left = Math.max(bx, top.x), right = Math.min(bx + bw, top.x + top.w), ov = right - left;
        if (ov < 16) { sc = 0; bw = 180; y = 260; stack = [{ x: 370, y: 295, w: 180 }]; falling = []; return; }
        if (bw - ov > 4) falling.push({ x: bx < top.x ? bx : right, y, w: bw - ov, vy: 0 });
        bw = ov; stack.push({ x: left, y, w: bw }); y = Math.max(60, y - 24); sc += 10; setBest("blocks", sc); reward(10);
      };
      timer = { loop: () => {
        bx += dir; if (bx < 220 || bx + bw > 700) dir *= -1;
        falling.forEach((f) => { f.vy += 0.35; f.y += f.vy; }); falling = falling.filter((f) => f.y < h + 40);
        x.fillStyle = "#060c1a"; x.fillRect(0, 0, w, h);
        stack.forEach((s) => { x.fillStyle = "#22c55e"; x.fillRect(s.x, s.y, s.w, 20); });
        falling.forEach((f) => { x.fillStyle = "#f97316"; x.fillRect(f.x, f.y, f.w, 20); });
        x.fillStyle = "#38bdf8"; x.fillRect(bx, y, bw, 20);
        hudEl.textContent = `Torre ${sc} · Record ${best.blocks || 0}`;
      }};
    }
  }

  function sync() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    if (active && getTab() === "games" && !isHidden() && timer && typeof timer.loop === "function") {
      const tick = () => { if (!active || getTab() !== "games" || isHidden()) return; timer.loop(); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }
    onLoopChange?.();
  }

  return { start, stop, sync, activeGame: () => active, list: GAMES };
}
