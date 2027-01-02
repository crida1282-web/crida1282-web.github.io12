const PERKS = [
  { id: "grip", name: "Grip Spin", cost: 120, desc: "Più controllo in Ping Pong & Tennis" },
  { id: "shield", name: "Scudo", cost: 160, desc: "1 colpo extra in Dodge & Racing" },
  { id: "x2", name: "Crediti x2", cost: 220, desc: "Doppi crediti" }
];

const GAMES = [
  { id: "pong", name: "Ping Pong 3D" }, { id: "tennis", name: "Tennis Pro" }, { id: "slither", name: "Slither Arena" },
  { id: "break", name: "Breakout" }, { id: "snake", name: "Snake Neon" }, { id: "flappy", name: "Flappy Sky" },
  { id: "space", name: "Space Blaster" }, { id: "dodge", name: "Dodge Rush" }, { id: "memory", name: "Memory 4x4" },
  { id: "reflex", name: "Reflex Lab" }, { id: "asteroids", name: "Asteroids" }, { id: "invaders", name: "Invaders" },
  { id: "golf", name: "Mini Golf" }, { id: "archery", name: "Archery" }, { id: "racing", name: "Turbo Drift" },
  { id: "blocks", name: "Stack Blocks" }, { id: "mines", name: "Mines 5x5" }, { id: "simon", name: "Simon Tone" },
  { id: "frogger", name: "Road Cross" }, { id: "pinball", name: "Flipper Mini" }
];

function createArcadeEngine(ctx) {
  const { getWallet, saveWallet, beep, getTab, isHidden, onLoopChange } = ctx;
  const stage = document.getElementById("arcadeStage"), lobby = document.getElementById("arcadeLobby");
  const titleEl = document.getElementById("arcadeTitle"), hudEl = document.getElementById("arcadeHud"), bodyEl = document.getElementById("arcadeBody");
  const diffSel = document.getElementById("cpuDiff");
  let active = null, raf = null, timer = null, isInterval = false;

  const cpuProfile = () => {
    const v = diffSel?.value || "normal";
    return v === "easy" ? { speed: 2.8, gain: 0.052, noise: 72, hitRad: 74 }
      : v === "hard" ? { speed: 5.5, gain: 0.11, noise: 16, hitRad: 104 }
      : { speed: 4.1, gain: 0.082, noise: 38, hitRad: 90 };
  };
  const reward = (base) => { const w = getWallet(); w.credits += w.perks.includes("x2") ? base * 2 : base; saveWallet(); };
  function stopTimers() { if (raf) { cancelAnimationFrame(raf); raf = null; } if (timer && isInterval) clearInterval(timer); timer = null; isInterval = false; }
  function stop() { stopTimers(); active = null; stage.style.display = "none"; lobby.style.display = "flex"; bodyEl.innerHTML = ""; onLoopChange?.(); }
  function start(g) { stopTimers(); active = g; lobby.style.display = "none"; stage.style.display = "flex"; titleEl.textContent = GAMES.find((x) => x.id === g)?.name || g; mount(g); sync(); }

  function mount(g) {
    if (g === "memory") {
      const s = ["🔥","⚡","🎯","🛡️","🚀","💎","🎮","🏆"], d = [...s, ...s].sort(() => Math.random() - 0.5);
      let open = [], done = 0;
      bodyEl.innerHTML = `<div class="mem">${d.map((x) => `<button type="button" data-s="${x}">?</button>`).join("")}</div>`;
      bodyEl.querySelectorAll("button").forEach((b) => { b.onclick = () => { if (open.length === 2 || b.classList.contains("done")) return; b.textContent = b.dataset.s; open.push(b); if (open.length === 2) { const [a, c] = open; if (a.dataset.s === c.dataset.s) { a.classList.add("done"); c.classList.add("done"); done++; open = []; reward(25); hudEl.textContent = `Coppie ${done}/8`; } else setTimeout(() => { a.textContent = c.textContent = "?"; open = []; }, 450); } }; });
      return;
    }
    if (g === "reflex") {
      bodyEl.innerHTML = `<div id="refBox" class="reflex">Clicca per iniziare</div>`;
      const box = document.getElementById("refBox"); let st = "idle", t0 = 0;
      box.onclick = () => { if (st !== "go") { st = "wait"; box.style.background = "#7f1d1d"; box.textContent = "Aspetta il verde..."; setTimeout(() => { if (active !== "reflex") return; st = "go"; t0 = performance.now(); box.style.background = "#14532d"; box.textContent = "CLICCA!"; }, 650 + Math.random() * 1200); } else { const ms = Math.round(performance.now() - t0); st = "done"; box.style.background = "#172554"; box.textContent = `${ms} ms — Riprova`; hudEl.textContent = `${ms} ms`; } };
      return;
    }
    if (g === "mines") {
      const mines = new Set(); while (mines.size < 5) mines.add(Math.floor(Math.random() * 25));
      let safe = 0, over = false;
      bodyEl.innerHTML = `<div class="mem" style="grid-template-columns:repeat(5,minmax(52px,1fr))">${Array.from({ length: 25 }, (_, i) => `<button type="button" data-i="${i}">?</button>`).join("")}</div>`;
      bodyEl.querySelectorAll("button").forEach((b) => { b.onclick = () => { if (over || b.classList.contains("done")) return; const i = Number(b.dataset.i); if (mines.has(i)) { b.textContent = "💣"; over = true; hudEl.textContent = `BOOM ${safe}/20`; } else { b.textContent = "✓"; b.classList.add("done"); safe++; reward(8); hudEl.textContent = `Sicuri ${safe}/20`; } }; });
      return;
    }
    if (g === "simon") {
      const pads = ["#ef4444","#3b82f6","#22c55e","#f59e0b"]; let seq = [Math.floor(Math.random() * 4)], idx = 0, locked = false, sc = 0;
      bodyEl.innerHTML = `<div class="mem" style="grid-template-columns:repeat(2,minmax(90px,1fr))">${pads.map((col, i) => `<button type="button" data-p="${i}" style="background:${col};height:76px">${i + 1}</button>`).join("")}</div>`;
      const play = () => { locked = true; idx = 0; seq.forEach((p, k) => setTimeout(() => { const el = bodyEl.querySelector(`[data-p="${p}"]`); if (!el) return; el.style.filter = "brightness(1.8)"; beep(320 + p * 120, 0.14); setTimeout(() => { el.style.filter = ""; if (k === seq.length - 1) locked = false; }, 200); }, k * 360)); };
      play();
      bodyEl.querySelectorAll("button").forEach((b) => { b.onclick = () => { if (locked) return; const p = Number(b.dataset.p); if (p !== seq[idx]) { sc = 0; seq = [Math.floor(Math.random() * 4)]; play(); return; } idx++; if (idx >= seq.length) { sc++; reward(15); seq.push(Math.floor(Math.random() * 4)); hudEl.textContent = `Lv ${sc + 1}`; setTimeout(play, 500); } }; });
      return;
    }

    const w = g === "snake" ? 480 : 920, h = g === "snake" ? 280 : 340;
    bodyEl.innerHTML = `<canvas id="arcCanvas" width="${w}" height="${h}"></canvas>` + (g === "snake" ? `<div class="touchpad"><button class="btn ghost" data-sd="up" type="button">↑</button><button class="btn ghost" data-sd="left" type="button">←</button><button class="btn ghost" data-sd="down" type="button">↓</button><button class="btn ghost" data-sd="right" type="button">→</button></div>` : "");
    const c = document.getElementById("arcCanvas"), x = c.getContext("2d");

    if (g === "pong") {
      let padX = 460, cpuX = 460, sc = [0, 0], ball = { x: 460, y: -16, z: 0.45, vx: 2.5, vy: 1.2, vz: 0.013 };
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); padX = Math.max(150, Math.min(770, (e.clientX - r.left) * (w / r.width))); };
      timer = { loop: () => {
        const p = cpuProfile();
        cpuX += Math.max(-p.speed, Math.min(p.speed, (ball.x + (Math.random() - 0.5) * p.noise * 0.2 - cpuX) * p.gain));
        ball.x += ball.vx; ball.y = Math.max(-90, Math.min(0, ball.y + ball.vy)); ball.z += ball.vz; ball.vy += 0.14;
        if (ball.y >= 0) { ball.y = 0; ball.vy = -4; }
        if (ball.z <= 0.09 && ball.vz < 0) { if (Math.abs(ball.x - cpuX) < p.hitRad) { ball.vz = 0.013; ball.vx = (460 - ball.x) * 0.015; beep(420); } else { sc[0]++; reward(35); ball = { x: 460, y: -22, z: 0.5, vx: -2.3, vy: -2, vz: 0.013 }; } }
        if (ball.z >= 0.96 && ball.vz > 0) { if (Math.abs(ball.x - padX) < 134) { ball.vz = -0.013; ball.vx = (ball.x - padX) * 0.024; beep(640); } else { sc[1]++; ball = { x: 460, y: -22, z: 0.5, vx: 2.3, vy: -2, vz: -0.013 }; } }
        x.fillStyle = "#0b1730"; x.fillRect(0, 0, w, h); x.fillStyle = "#0369a1"; x.fillRect(160, 65, 600, 240);
        x.fillStyle = "#38bdf8"; x.fillRect(cpuX - 44, 58, 88, 12);
        const t = Math.max(0, Math.min(1, ball.z));
        x.fillStyle = "#fff"; x.beginPath(); x.arc(460 + (ball.x - 460) * (0.4 + t * 0.7), 65 + t * 240, 10 * t + 4, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#ef4444"; x.fillRect(padX - 66, 308, 132, 18);
        hudEl.textContent = `Tu ${sc[0]} - ${sc[1]} CPU`;
      }};
    } else if (g === "tennis") {
      let py = 170, cy = 170, sc = [0, 0], b = { x: 460, y: 170, vx: 4.5, vy: 2.3 };
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); py = Math.max(46, Math.min(h - 46, (e.clientY - r.top) * (h / r.height))); };
      timer = { loop: () => {
        const p = cpuProfile(); cy += Math.max(-p.speed, Math.min(p.speed, (b.y - cy) * p.gain));
        b.x += b.vx; b.y += b.vy; if (b.y < 30 || b.y > h - 30) b.vy *= -1;
        if (b.x < 70 && Math.abs(b.y - py) < 48) { b.vx = Math.abs(b.vx) * 1.03; beep(540); }
        if (b.x > w - 70 && Math.abs(b.y - cy) < 38) { b.vx = -Math.abs(b.vx); beep(430); }
        if (b.x < 22) { sc[1]++; b = { x: 460, y: 170, vx: 4.5, vy: 2.2 }; }
        if (b.x > w - 22) { sc[0]++; reward(35); b = { x: 460, y: 170, vx: -4.5, vy: -2.2 }; }
        x.fillStyle = "#9a3412"; x.fillRect(0, 0, w, h); x.fillStyle = "#f8fafc"; x.fillRect(46, py - 44, 13, 88); x.fillRect(w - 59, cy - 36, 13, 72);
        x.fillStyle = "#bef264"; x.beginPath(); x.arc(b.x, b.y, 9.5, 0, Math.PI * 2); x.fill();
        hudEl.textContent = `Tu ${sc[0]} - ${sc[1]} CPU`;
      }};
    } else if (g === "snake") {
      let sn = [{ x: 6, y: 6 }], sd = { x: 1, y: 0 }, sf = { x: 15, y: 6 }, sc = 0, over = false;
      bodyEl.querySelectorAll("[data-sd]").forEach((b) => { b.onclick = () => { const m = { up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] }[b.dataset.sd]; if (m && (m[0] !== -sd.x || m[1] !== -sd.y)) sd = { x: m[0], y: m[1] }; }; });
      isInterval = true;
      timer = setInterval(() => {
        if (isHidden() || getTab() !== "games" || over) return;
        const hd = { x: sn[0].x + sd.x, y: sn[0].y + sd.y };
        if (hd.x < 0 || hd.y < 0 || hd.x >= 24 || hd.y >= 14 || sn.some((p) => p.x === hd.x && p.y === hd.y)) { over = true; hudEl.textContent = `Game Over · ${sc}`; return; }
        sn.unshift(hd);
        if (hd.x === sf.x && hd.y === sf.y) { sc += 10; sf = { x: Math.floor(Math.random() * 24), y: Math.floor(Math.random() * 14) }; reward(10); } else sn.pop();
        x.fillStyle = "#040812"; x.fillRect(0, 0, w, h); x.fillStyle = "#ef4444"; x.fillRect(sf.x * 20, sf.y * 20, 18, 18); sn.forEach((p) => { x.fillStyle = "#22c55e"; x.fillRect(p.x * 20, p.y * 20, 18, 18); });
        hudEl.textContent = `Punti ${sc}`;
      }, 130);
    } else {
      let px = 460, py = 170, vx = 4, vy = -3, sc = 0;
      c.onpointerdown = c.onpointermove = (e) => { const r = c.getBoundingClientRect(); px = (e.clientX - r.left) * (w / r.width); py = (e.clientY - r.top) * (h / r.height); };
      timer = { loop: () => {
        px += vx * 0.15; if (px < 40 || px > w - 40) vx *= -1;
        py += vy * 0.25; if (py < 30 || py > h - 30) vy *= -1;
        sc++; if (sc % 120 === 0) reward(5);
        x.fillStyle = "#060c1a"; x.fillRect(0, 0, w, h);
        x.fillStyle = "#38bdf8"; x.fillRect(px - 28, h - 28, 56, 14);
        x.fillStyle = "#f59e0b"; x.beginPath(); x.arc(px, py, 12, 0, Math.PI * 2); x.fill();
        hudEl.textContent = `${g.toUpperCase()} · ${sc}`;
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
