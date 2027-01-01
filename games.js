const WEAPONS = [
  { id: "pistol", name: "Pistola", cost: 0, dmg: 28, ammo: 14, color: "#e2e8f0" },
  { id: "shotgun", name: "Doppietta", cost: 180, dmg: 64, ammo: 8, color: "#f59e0b" },
  { id: "rifle", name: "Fucile", cost: 320, dmg: 48, ammo: 28, color: "#38bdf8" },
  { id: "plasma", name: "Plasma", cost: 540, dmg: 102, ammo: 18, color: "#a855f7" },
  { id: "rail", name: "Railgun", cost: 820, dmg: 155, ammo: 10, color: "#22c55e" }
];

const PERKS = [
  { id: "grip", name: "Grip Spin", cost: 120, desc: "Più controllo in Ping Pong Fury" },
  { id: "shield", name: "Scudo", cost: 160, desc: "1 colpo extra in Dodge" },
  { id: "x2", name: "Crediti x2", cost: 220, desc: "Doppi crediti nei giochi" }
];

const GAMES = ["pong","break","snake","flappy","space","dodge","tennis","slither","memory","reflex"];

const MAPS = [
  ["111111111111","100000000001","101100001101","100000000001","100101101001","100000000001","111111111111"],
  ["111111111111","100010000001","101010111001","100000001001","101110100001","100000000001","111111111111"]
];

function getMap(n) {
  if (n < MAPS.length) return MAPS[n];
  const m = MAPS[n % 2].map((r) => r.split(""));
  for (let y = 2; y < 5; y++) for (let x = 2; x < 10; x++) if ((x + y + n) % 4 === 0) m[y][x] = "1";
  return m.map((r) => r.join(""));
}

function createGamesEngine(ctx) {
  const { getWallet, saveWallet, beep, getTab, isHidden } = ctx;
  let game = null, doomOn = false, raf = null, sInt = null;
  const K = {};
  const bestKey = "hub50x_best_v1";
  let best = {};
  try { best = JSON.parse(localStorage.getItem(bestKey) || "{}"); } catch {}
  function setBest(k, v) { if (!best[k] || v > best[k]) { best[k] = v; try { localStorage.setItem(bestKey, JSON.stringify(best)); } catch {} } }

  addEventListener("keydown", (e) => { K[e.key.toLowerCase()] = true; });
  addEventListener("keyup", (e) => { K[e.key.toLowerCase()] = false; });

  function currentWeapon() {
    const eq = getWallet().eq || "pistol";
    return WEAPONS.find((w) => w.id === eq) || WEAPONS[0];
  }
  function wDmg(w) {
    const lv = getWallet().wlv[w.id] || 1;
    return Math.round(w.dmg * (1 + (lv - 1) * 0.25));
  }
  function stopAll() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    if (sInt) { clearInterval(sInt); sInt = null; }
  }
  function syncLoop() {
    stopAll();
    const b = document.getElementById("loopBadge");
    if (isHidden()) { b.textContent = "Loop: Pausa"; b.className = "badge warn"; return; }
    if (getTab() === "doom" && doomOn) { b.textContent = "Loop: Doom"; b.className = "badge ok"; raf = requestAnimationFrame(loopDoom); return; }
    if (getTab() === "games" && game) {
      b.textContent = "Loop: " + game; b.className = "badge ok";
      const fn = { pong: loopPong, break: loopBreak, flappy: loopFlappy, space: loopSpace, dodge: loopDodge, tennis: loopTennis, slither: loopSlither }[game];
      if (fn) raf = requestAnimationFrame(fn);
      else if (game === "snake") startSnake();
      return;
    }
    b.textContent = "Loop: Stop"; b.className = "badge";
  }

  function toggleGame(g) {
    game = game === g ? null : g;
    GAMES.forEach((x) => { document.getElementById("st-" + x).style.display = game === x ? "block" : "none"; });
    if (game === "memory") initMem();
    syncLoop();
  }
  function stopGame() {
    game = null;
    GAMES.forEach((x) => { document.getElementById("st-" + x).style.display = "none"; });
    syncLoop();
  }

  // Ping Pong Fury 3D
  const pC = document.getElementById("pongCanvas"), pX = pC.getContext("2d");
  let padX = 430, prevX = 430, spin = 0, ball = { x: 430, y: 0, z: 0.5, vx: 2.3, vy: -2, vz: -0.015, s: 0 }, pSc = [0, 0];
  pC.onpointermove = (e) => {
    const r = pC.getBoundingClientRect();
    prevX = padX;
    padX = Math.max(140, Math.min(720, (e.clientX - r.left) * (pC.width / r.width)));
    spin = (padX - prevX) * 0.08;
  };
  function loopPong() {
    if (getTab() !== "games" || game !== "pong" || isHidden()) return;
    const w = getWallet(), grip = w.perks.includes("grip") ? 1.3 : 1;
    ball.vx += ball.s * 0.04; ball.x += ball.vx; ball.y += ball.vy; ball.z += ball.vz; ball.vy += 0.14;
    if (ball.y > 0) { ball.y = 0; ball.vy = -Math.abs(ball.vy) * 0.8; }
    if (ball.x < 120 || ball.x > 740) ball.vx *= -0.85;
    if (ball.z <= 0.06 && ball.vz < 0) { ball.vz = Math.abs(ball.vz); ball.vx = (430 - ball.x) * 0.012 - ball.s * 0.35; ball.vy = -4.2; beep(420); }
    if (ball.z >= 0.96 && ball.vz > 0) {
      if (Math.abs(ball.x - padX) < 110) { ball.vz = -Math.abs(ball.vz) * 1.02; ball.s = Math.max(-3, Math.min(3, spin * grip)); ball.vx = (ball.x - padX) * 0.03 + ball.s * 0.7; ball.vy = -4.6; beep(640); }
      else { pSc[1]++; ball = { x: 430, y: -30, z: 0.5, vx: 2.2, vy: -1.5, vz: -0.015, s: 0 }; }
    }
    if (ball.z < -0.06) { pSc[0]++; setBest("pong", pSc[0]); w.credits += w.perks.includes("x2") ? 80 : 40; saveWallet(); ball = { x: 430, y: -30, z: 0.5, vx: -2.2, vy: -1.5, vz: 0.015, s: 0 }; }
    pX.fillStyle = "#050b18"; pX.fillRect(0, 0, 860, 360);
    pX.fillStyle = "#12356e"; pX.beginPath(); pX.moveTo(260, 70); pX.lineTo(600, 70); pX.lineTo(780, 320); pX.lineTo(80, 320); pX.closePath(); pX.fill();
    pX.strokeStyle = "rgba(255,255,255,.35)"; pX.beginPath(); pX.moveTo(430, 70); pX.lineTo(430, 320); pX.stroke();
    pX.beginPath(); pX.moveTo(190, 175); pX.lineTo(670, 175); pX.stroke();
    const t = Math.max(0, Math.min(1, ball.z)), sx = 430 + (ball.x - 430) * (0.4 + t * 0.7), sy = 70 + t * 250;
    pX.fillStyle = "rgba(0,0,0,.45)"; pX.beginPath(); pX.ellipse(sx, sy, 12 * t + 4, 5 * t + 2, 0, 0, Math.PI * 2); pX.fill();
    pX.fillStyle = "#fff"; pX.beginPath(); pX.arc(sx, sy + ball.y * 0.6 * t, 10 * t + 3, 0, Math.PI * 2); pX.fill();
    pX.fillStyle = "#ef4444"; pX.fillRect(padX - 55, 326, 110, 16);
    document.getElementById("pongHud").textContent = `Ping Pong Fury 3D · Tu ${pSc[0]} - ${pSc[1]} CPU · Record ${best.pong || 0} · Spin ${ball.s.toFixed(1)}`;
    raf = requestAnimationFrame(loopPong);
  }

  // Breakout
  const bC = document.getElementById("breakCanvas"), bX = bC.getContext("2d");
  let bPad = 430, bB = { x: 430, y: 240, vx: 4.5, vy: -4.5 }, bBricks = [], bSc = 0;
  function resetB() { bBricks = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) bBricks.push({ x: 25 + c * 81, y: 20 + r * 24, w: 72, h: 16, ok: true }); }
  resetB();
  bC.onpointermove = (e) => { const r = bC.getBoundingClientRect(); bPad = (e.clientX - r.left) * (bC.width / r.width); };
  function loopBreak() {
    if (getTab() !== "games" || game !== "break" || isHidden()) return;
    bB.x += bB.vx; bB.y += bB.vy;
    if (bB.x < 10 || bB.x > 850) bB.vx *= -1;
    if (bB.y < 10) bB.vy *= -1;
    if (bB.y > 270 && Math.abs(bB.x - bPad) < 60) bB.vy = -Math.abs(bB.vy);
    if (bB.y > 310) { bSc = 0; bB = { x: 430, y: 220, vx: 4.5, vy: -4.5 }; resetB(); }
    for (const k of bBricks) if (k.ok && bB.x > k.x && bB.x < k.x + k.w && bB.y > k.y && bB.y < k.y + k.h) { k.ok = false; bB.vy *= -1; bSc += 10; setBest("break", bSc); getWallet().credits += 5; saveWallet(); break; }
    bX.fillStyle = "#040812"; bX.fillRect(0, 0, 860, 300);
    bBricks.forEach((k) => { if (k.ok) { bX.fillStyle = "#38bdf8"; bX.fillRect(k.x, k.y, k.w, k.h); } });
    bX.fillStyle = "#fff"; bX.fillRect(bPad - 55, 276, 110, 10);
    bX.fillStyle = "#f59e0b"; bX.beginPath(); bX.arc(bB.x, bB.y, 8, 0, Math.PI * 2); bX.fill();
    document.getElementById("breakHud").textContent = `Breakout · Punti ${bSc} · Record ${best.break || 0}`;
    raf = requestAnimationFrame(loopBreak);
  }

  // Snake
  const sC = document.getElementById("snakeCanvas"), sX = sC.getContext("2d");
  let sn = [{ x: 6, y: 6 }], sd = { x: 1, y: 0 }, sf = { x: 14, y: 6 }, snSc = 0;
  function startSnake() {
    clearInterval(sInt);
    sInt = setInterval(() => {
      if (getTab() !== "games" || game !== "snake" || isHidden()) return;
      const h = { x: sn[0].x + sd.x, y: sn[0].y + sd.y };
      if (h.x < 0 || h.y < 0 || h.x >= 24 || h.y >= 14 || sn.some((p) => p.x === h.x && p.y === h.y)) { sn = [{ x: 6, y: 6 }]; snSc = 0; return; }
      sn.unshift(h);
      if (h.x === sf.x && h.y === sf.y) { snSc += 10; setBest("snake", snSc); sf = { x: Math.floor(Math.random() * 24), y: Math.floor(Math.random() * 14) }; getWallet().credits += 10; saveWallet(); }
      else sn.pop();
      sX.fillStyle = "#040812"; sX.fillRect(0, 0, 480, 280);
      sX.fillStyle = "#ef4444"; sX.fillRect(sf.x * 20, sf.y * 20, 18, 18);
      sn.forEach((p) => { sX.fillStyle = "#22c55e"; sX.fillRect(p.x * 20, p.y * 20, 18, 18); });
      document.getElementById("snakeHud").textContent = `Snake · Punti ${snSc} · Record ${best.snake || 0}`;
    }, 130);
  }
  document.querySelectorAll("[data-sd]").forEach((b) => { b.onclick = () => { const m = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] }[b.dataset.sd]; if (m && (m[0] !== -sd.x || m[1] !== -sd.y)) sd = { x: m[0], y: m[1] }; }; });

  // Flappy
  const fC = document.getElementById("flappyCanvas"), fX = fC.getContext("2d");
  let fy = 130, fvy = 0, fp = { x: 700, g: 110 }, fSc = 0;
  fC.onclick = () => { fvy = -5.5; };
  function loopFlappy() {
    if (getTab() !== "games" || game !== "flappy" || isHidden()) return;
    fvy += 0.3; fy += fvy; fp.x -= 3.2;
    if (fp.x < -40) { fp = { x: 860, g: 60 + Math.random() * 130 }; fSc++; setBest("flappy", fSc); getWallet().credits += 10; saveWallet(); }
    if (fy < 10 || fy > 250 || (fp.x < 130 && fp.x > 90 && (fy < fp.g - 40 || fy > fp.g + 40))) { fy = 130; fvy = 0; fp.x = 700; fSc = 0; }
    fX.fillStyle = "#061024"; fX.fillRect(0, 0, 860, 260);
    fX.fillStyle = "#22c55e"; fX.fillRect(fp.x, 0, 40, fp.g - 40); fX.fillRect(fp.x, fp.g + 40, 40, 260);
    fX.fillStyle = "#f59e0b"; fX.beginPath(); fX.arc(110, fy, 11, 0, Math.PI * 2); fX.fill();
    document.getElementById("flappyHud").textContent = `Flappy Orb · Punti ${fSc} · Record ${best.flappy || 0}`;
    raf = requestAnimationFrame(loopFlappy);
  }

  // Space
  const spC = document.getElementById("spaceCanvas"), spX = spC.getContext("2d");
  let spx = 430, spB = [], spE = Array.from({ length: 6 }, (_, i) => ({ x: 80 + i * 130, y: 40, d: 2 })), spSc = 0;
  spC.onpointermove = (e) => { const r = spC.getBoundingClientRect(); spx = (e.clientX - r.left) * (spC.width / r.width); };
  spC.onclick = () => { spB.push({ x: spx, y: 270 }); };
  function loopSpace() {
    if (getTab() !== "games" || game !== "space" || isHidden()) return;
    spB.forEach((b) => { b.y -= 7; }); spB = spB.filter((b) => b.y > 0);
    spE.forEach((e) => { e.x += e.d; if (e.x < 20 || e.x > 840) e.d *= -1; for (const b of spB) if (Math.abs(b.x - e.x) < 20 && Math.abs(b.y - e.y) < 14) { b.y = -40; e.y = 35 + Math.random() * 50; spSc += 15; setBest("space", spSc); getWallet().credits += 15; saveWallet(); } });
    spX.fillStyle = "#040812"; spX.fillRect(0, 0, 860, 300);
    spX.fillStyle = "#38bdf8"; spX.fillRect(spx - 18, 274, 36, 12);
    spX.fillStyle = "#facc15"; spB.forEach((b) => spX.fillRect(b.x - 2, b.y, 4, 10));
    spX.fillStyle = "#ef4444"; spE.forEach((e) => spX.fillRect(e.x - 15, e.y - 10, 30, 18));
    document.getElementById("spaceHud").textContent = `Space Shooter · Punti ${spSc} · Record ${best.space || 0}`;
    raf = requestAnimationFrame(loopSpace);
  }

  // Dodge
  const dgC = document.getElementById("dodgeCanvas"), dgX = dgC.getContext("2d");
  let dgy = 150, dgO = Array.from({ length: 5 }, (_, i) => ({ x: 860 + i * 170, y: 30 + Math.random() * 240, v: 4.2 })), dgSc = 0;
  dgC.onpointermove = (e) => { const r = dgC.getBoundingClientRect(); dgy = (e.clientY - r.top) * (dgC.height / r.height); };
  function loopDodge() {
    if (getTab() !== "games" || game !== "dodge" || isHidden()) return;
    dgO.forEach((o) => { o.x -= o.v; if (o.x < -20) { o.x = 880; o.y = 30 + Math.random() * 240; dgSc += 5; setBest("dodge", dgSc); getWallet().credits += 5; saveWallet(); } if (Math.abs(o.x - 80) < 20 && Math.abs(o.y - dgy) < 18) { o.x = 920; dgSc = 0; } });
    dgX.fillStyle = "#040812"; dgX.fillRect(0, 0, 860, 300);
    dgX.fillStyle = "#22c55e"; dgX.fillRect(66, dgy - 14, 28, 28);
    dgX.fillStyle = "#f43f5e"; dgO.forEach((o) => dgX.fillRect(o.x - 14, o.y - 14, 28, 28));
    document.getElementById("dodgeHud").textContent = `Cyber Dodge · Punti ${dgSc} · Record ${best.dodge || 0}`;
    raf = requestAnimationFrame(loopDodge);
  }

  // Tennis & Slither
  const tC = document.getElementById("tennisCanvas"), tX = tC.getContext("2d");
  let tb = { x: 430, y: 150, vx: 4.5, vy: 2.6 };
  function loopTennis() {
    if (getTab() !== "games" || game !== "tennis" || isHidden()) return;
    tb.x += tb.vx; tb.y += tb.vy; if (tb.x < 30 || tb.x > 830) tb.vx *= -1; if (tb.y < 20 || tb.y > 280) tb.vy *= -1;
    tX.fillStyle = "#9a3412"; tX.fillRect(0, 0, 860, 300); tX.strokeStyle = "#fff"; tX.strokeRect(30, 20, 800, 260);
    tX.fillStyle = "#bef264"; tX.beginPath(); tX.arc(tb.x, tb.y, 9, 0, Math.PI * 2); tX.fill();
    raf = requestAnimationFrame(loopTennis);
  }

  const slC = document.getElementById("slitherCanvas"), slX = slC.getContext("2d");
  let slP = Array.from({ length: 14 }, (_, i) => ({ x: 430 - i * 8, y: 150 })), slA = 0;
  slC.onpointermove = (e) => { const r = slC.getBoundingClientRect(); slA = Math.atan2((e.clientY - r.top) * (slC.height / r.height) - slP[0].y, (e.clientX - r.left) * (slC.width / r.width) - slP[0].x); };
  function loopSlither() {
    if (getTab() !== "games" || game !== "slither" || isHidden()) return;
    slP.unshift({ x: Math.max(12, Math.min(848, slP[0].x + Math.cos(slA) * 3.2)), y: Math.max(12, Math.min(288, slP[0].y + Math.sin(slA) * 3.2)) });
    slP.pop();
    slX.fillStyle = "#040812"; slX.fillRect(0, 0, 860, 300);
    slP.forEach((p, i) => { slX.fillStyle = i === 0 ? "#4ade80" : "#16a34a"; slX.beginPath(); slX.arc(p.x, p.y, i === 0 ? 10 : 8, 0, Math.PI * 2); slX.fill(); });
    raf = requestAnimationFrame(loopSlither);
  }

  function initMem() {
    const s = ["🔥","⚡","🎯","🛡️","🚀","💎","🎮","🏆"], d = [...s, ...s].sort(() => Math.random() - 0.5);
    let open = [], done = 0;
    const g = document.getElementById("memGrid");
    g.innerHTML = d.map((x) => `<button type="button" data-s="${x}">?</button>`).join("");
    g.querySelectorAll("button").forEach((b) => {
      b.onclick = () => {
        if (open.length === 2 || b.classList.contains("done")) return;
        b.textContent = b.dataset.s; open.push(b);
        if (open.length === 2) {
          const [a, c] = open;
          if (a.dataset.s === c.dataset.s) { a.classList.add("done"); c.classList.add("done"); done++; open = []; if (done === 8) { getWallet().credits += 80; saveWallet(); } }
          else setTimeout(() => { a.textContent = c.textContent = "?"; open = []; }, 500);
        }
      };
    });
  }
  const rBox = document.getElementById("refBox");
  let rSt = "idle", rT = 0;
  rBox.onclick = () => {
    if (rSt !== "go") { rSt = "wait"; rBox.style.background = "#7f1d1d"; rBox.textContent = "Aspetta il verde..."; setTimeout(() => { rSt = "go"; rT = performance.now(); rBox.style.background = "#14532d"; rBox.textContent = "CLICCA!"; }, 700 + Math.random() * 1400); }
    else { const ms = Math.round(performance.now() - rT); if (ms < 260) { getWallet().credits += 25; saveWallet(); } rSt = "done"; rBox.style.background = "#172554"; rBox.textContent = `${ms} ms — Riprova`; }
  };

  // Doom 3D con texture procedurali e minimappa
  const dC = document.getElementById("doomCanvas"), dX = dC.getContext("2d");
  const doomLvSel = document.getElementById("doomLv");
  for (let i = 1; i <= 10; i++) { const o = document.createElement("option"); o.value = i - 1; o.textContent = `Liv ${i}`; doomLvSel.appendChild(o); }
  let dlv = 0, px = 1.5, py = 1.5, pa = 0, hp = 100, arm = 0, ammo = 14, rec = 0, en = [];
  function setAmmoForEq() { ammo = currentWeapon().ammo; }
  function loadDoom(n) {
    dlv = Math.max(0, Math.min(9, n)); doomLvSel.value = dlv;
    px = 1.5; py = 1.5; pa = 0; hp = 100; setAmmoForEq(); rec = 0;
    en = Array.from({ length: 3 + Math.floor(dlv / 2) }, (_, i) => ({ x: 4.5 + i * 1.2, y: i % 2 ? 2.5 : 4.5, hp: 60 + dlv * 10, maxHp: 60 + dlv * 10, alive: true }));
  }
  function wall(x, y) { const m = getMap(dlv), mx = x | 0, my = y | 0; return !m[my] || !m[my][mx] || m[my][mx] === "1"; }
  function shoot() {
    if (!doomOn || ammo <= 0) return;
    const w = currentWeapon(); ammo--; rec = 14; beep(190, 0.07, "sawtooth");
    for (const e of en) {
      if (!e.alive) continue;
      let a = Math.atan2(e.y - py, e.x - px) - pa;
      while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) < 0.16) { e.hp -= wDmg(w); if (e.hp <= 0) { e.alive = false; getWallet().credits += 40; saveWallet(); } break; }
    }
    if (en.every((e) => !e.alive)) { getWallet().credits += 120; saveWallet(); loadDoom((dlv + 1) % 10); }
  }
  document.getElementById("doomBtn").onclick = () => { doomOn = !doomOn; document.getElementById("doomBtn").textContent = doomOn ? "Ferma Doom 3D" : "Avvia Doom 3D"; syncLoop(); };
  document.getElementById("doomReload").onclick = setAmmoForEq;
  document.getElementById("doomMed").onclick = () => { const w = getWallet(); if (w.credits < 40) return alert("Servono 40 cr"); w.credits -= 40; hp = Math.min(100, hp + 45); saveWallet(); };
  document.getElementById("doomArm").onclick = () => { const w = getWallet(); if (w.credits < 60) return alert("Servono 60 cr"); w.credits -= 60; arm = Math.min(100, arm + 50); saveWallet(); };
  doomLvSel.onchange = () => loadDoom(Number(doomLvSel.value));
  document.getElementById("dFire").onclick = dC.onclick = shoot;
  const hold = (id, k) => { const el = document.getElementById(id); el.onpointerdown = () => { K[k] = true; }; el.onpointerup = el.onpointerleave = () => { K[k] = false; }; };
  hold("dLeft", "arrowleft"); hold("dRight", "arrowright"); hold("dFwd", "w"); hold("dBack", "s");
  addEventListener("keydown", (e) => {
    if (getTab() === "doom" && doomOn && e.code === "Space") { e.preventDefault(); shoot(); }
    if (e.key.toLowerCase() === "r") setAmmoForEq();
  });
  function drawMinimap() {
    const m = getMap(dlv), cs = 8, ox = 12, oy = 12;
    dX.fillStyle = "rgba(0,0,0,.55)"; dX.fillRect(ox - 2, oy - 2, m[0].length * cs + 4, m.length * cs + 4);
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[y].length; x++) {
      dX.fillStyle = m[y][x] === "1" ? "#64748b" : "#0f172a";
      dX.fillRect(ox + x * cs, oy + y * cs, cs - 1, cs - 1);
    }
    en.filter((e) => e.alive).forEach((e) => { dX.fillStyle = "#ef4444"; dX.fillRect(ox + e.x * cs - 2, oy + e.y * cs - 2, 4, 4); });
    dX.fillStyle = "#22c55e"; dX.beginPath(); dX.arc(ox + px * cs, oy + py * cs, 3, 0, Math.PI * 2); dX.fill();
  }
  function loopDoom() {
    if (getTab() !== "doom" || !doomOn || isHidden()) return;
    if (K["arrowleft"]) pa -= 0.05; if (K["arrowright"]) pa += 0.05;
    const mf = (K["w"] || K["arrowup"] ? 1 : 0) - (K["s"] || K["arrowdown"] ? 1 : 0);
    const nx = px + Math.cos(pa) * mf * 0.06, ny = py + Math.sin(pa) * mf * 0.06;
    if (!wall(nx, py)) px = nx; if (!wall(px, ny)) py = ny;
    dX.fillStyle = "#070d1a"; dX.fillRect(0, 0, 900, 220); dX.fillStyle = "#18202c"; dX.fillRect(0, 220, 900, 220);
    for (let i = 0; i < 220; i++) {
      const ra = pa - Math.PI / 6 + (i / 220) * (Math.PI / 3);
      let d = 0.05, hx = px, hy = py;
      while (d < 12) { d += 0.05; hx = px + Math.cos(ra) * d; hy = py + Math.sin(ra) * d; if (wall(hx, hy)) break; }
      const cd = Math.max(0.1, d * Math.cos(ra - pa)), h = Math.min(440, 440 / cd), sh = Math.max(0.2, 1 - d / 11);
      const tex = (((hx + hy) * 4) | 0) % 2 ? 1 : 0.85;
      dX.fillStyle = `rgb(${Math.floor(200 * sh * tex)},${Math.floor(75 * sh * tex)},${Math.floor(95 * sh * tex)})`;
      dX.fillRect((i / 220) * 900, (440 - h) / 2, 900 / 220 + 1, h);
    }
    en.filter((e) => e.alive).forEach((e) => {
      let a = Math.atan2(e.y - py, e.x - px) - pa;
      while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) < Math.PI / 6) {
        const d = Math.hypot(e.x - px, e.y - py), sx = (0.5 + a / (Math.PI / 3)) * 900, sz = Math.min(220, 300 / (d + 0.3));
        dX.fillStyle = "#ef4444"; dX.fillRect(sx - sz / 4, 220 - sz / 3, sz / 2, sz * 0.7);
        dX.fillStyle = "#111"; dX.fillRect(sx - sz / 4, 220 - sz / 3 - 8, sz / 2, 5);
        dX.fillStyle = "#22c55e"; dX.fillRect(sx - sz / 4, 220 - sz / 3 - 8, (sz / 2) * Math.max(0, e.hp / e.maxHp), 5);
      }
    });
    drawMinimap();
    rec = Math.max(0, rec - 1.5); const w = currentWeapon();
    dX.fillStyle = w.color; dX.fillRect(430, 335 + rec, 40, 105);
    dX.strokeStyle = "rgba(255,255,255,.7)"; dX.beginPath(); dX.moveTo(442, 220); dX.lineTo(458, 220); dX.moveTo(450, 212); dX.lineTo(450, 228); dX.stroke();
    document.getElementById("doomHud").textContent = `Liv ${dlv + 1}/10 · ${w.name} · HP ${Math.ceil(hp)} · ARM ${Math.ceil(arm)} · Ammo ${ammo} · Nemici ${en.filter((e) => e.alive).length}`;
    raf = requestAnimationFrame(loopDoom);
  }

  return { syncLoop, toggleGame, stopGame, loadDoom, setAmmoForEq };
}
