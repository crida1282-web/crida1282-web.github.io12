const WEAPONS = [
  { id: "pistol", name: "Pistola", cost: 0, dmg: 30, ammo: 14, color: "#e2e8f0" },
  { id: "shotgun", name: "Doppietta", cost: 180, dmg: 66, ammo: 8, color: "#f59e0b" },
  { id: "rifle", name: "Fucile", cost: 320, dmg: 50, ammo: 28, color: "#38bdf8" },
  { id: "plasma", name: "Plasma", cost: 540, dmg: 105, ammo: 18, color: "#a855f7" },
  { id: "rail", name: "Railgun", cost: 820, dmg: 160, ammo: 10, color: "#22c55e" }
];

const DOOM_MAPS = [
  ["111111111111","100000000001","101100001101","100000000001","100101101001","100000000001","111111111111"],
  ["111111111111","100010000001","101010111001","100000001001","101110100001","100000000001","111111111111"]
];

function getDoomMap(n) {
  if (n < DOOM_MAPS.length) return DOOM_MAPS[n];
  const m = DOOM_MAPS[n % 2].map((r) => r.split(""));
  for (let y = 2; y < 5; y++) for (let x = 2; x < 10; x++) if ((x + y + n) % 4 === 0) m[y][x] = "1";
  return m.map((r) => r.join(""));
}

function createDoomEngine(ctx) {
  const { getWallet, saveWallet, beep, getTab, isHidden, onLoopChange } = ctx;
  const canvas = document.getElementById("doomCanvas");
  const dX = canvas.getContext("2d");
  const btn = document.getElementById("doomBtn");
  const lvSel = document.getElementById("doomLv");
  for (let i = 1; i <= 10; i++) {
    const o = document.createElement("option");
    o.value = i - 1;
    o.textContent = `Liv ${i}`;
    lvSel.appendChild(o);
  }

  let running = false, gameOver = false, raf = null, dlv = 0, px = 1.5, py = 1.5, pa = 0;
  let hp = 100, arm = 0, ammo = 14, rec = 0, flash = 0, atkCd = 0, en = [];
  const K = {};

  function currentWeapon() {
    const eq = getWallet().eq || "pistol";
    return WEAPONS.find((w) => w.id === eq) || WEAPONS[0];
  }
  function wDmg(w) {
    const lv = getWallet().wlv[w.id] || 1;
    return Math.round(w.dmg * (1 + (lv - 1) * 0.25));
  }
  function setAmmoForEq() { ammo = currentWeapon().ammo; renderFrame(); }

  function loadLevel(n) {
    dlv = Math.max(0, Math.min(9, n));
    lvSel.value = dlv;
    gameOver = false;
    px = 1.5; py = 1.5; pa = 0; hp = 100; rec = 0; flash = 0; atkCd = 0;
    setAmmoForEq();
    en = Array.from({ length: 3 + Math.floor(dlv / 2) }, (_, i) => ({
      x: 5.5 + (i % 3) * 1.6, y: i % 2 ? 2.2 : 4.4, hp: 55 + dlv * 8, maxHp: 55 + dlv * 8, alive: true
    }));
    renderFrame();
  }

  function wall(x, y) {
    const m = getDoomMap(dlv), mx = x | 0, my = y | 0;
    return !m[my] || !m[my][mx] || m[my][mx] === "1";
  }

  function shoot() {
    if (gameOver) return;
    if (!running) { running = true; btn.textContent = "Ferma Doom 3D"; sync(); }
    if (ammo <= 0) { setAmmoForEq(); return; }
    const w = currentWeapon();
    ammo--; rec = 18; flash = 4; beep(190, 0.07, "sawtooth");
    for (const e of en) {
      if (!e.alive) continue;
      let a = Math.atan2(e.y - py, e.x - px) - pa;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) < 0.28) {
        e.hp -= wDmg(w);
        if (e.hp <= 0) { e.alive = false; getWallet().credits += 40; saveWallet(); }
        break;
      }
    }
    if (en.every((e) => !e.alive)) {
      getWallet().credits += 120; saveWallet();
      loadLevel((dlv + 1) % 10);
    } else renderFrame();
  }

  function drawMinimap() {
    const m = getDoomMap(dlv), cs = 10, ox = 14, oy = 14;
    dX.fillStyle = "rgba(0,0,0,.6)";
    dX.fillRect(ox - 2, oy - 2, m[0].length * cs + 4, m.length * cs + 4);
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[y].length; x++) {
      dX.fillStyle = m[y][x] === "1" ? "#64748b" : "#0f172a";
      dX.fillRect(ox + x * cs, oy + y * cs, cs - 1, cs - 1);
    }
    en.filter((e) => e.alive).forEach((e) => {
      dX.fillStyle = "#ef4444";
      dX.fillRect(ox + e.x * cs - 2, oy + e.y * cs - 2, 5, 5);
    });
    dX.fillStyle = "#22c55e";
    dX.beginPath(); dX.arc(ox + px * cs, oy + py * cs, 3.5, 0, Math.PI * 2); dX.fill();
  }

  function renderFrame() {
    const W = canvas.width, H = canvas.height;
    dX.fillStyle = "#070d1a"; dX.fillRect(0, 0, W, H / 2);
    dX.fillStyle = "#18202c"; dX.fillRect(0, H / 2, W, H / 2);
    for (let i = 0; i < 240; i++) {
      const ra = pa - Math.PI / 6 + (i / 240) * (Math.PI / 3);
      let d = 0.05, hx = px, hy = py;
      while (d < 12) { d += 0.05; hx = px + Math.cos(ra) * d; hy = py + Math.sin(ra) * d; if (wall(hx, hy)) break; }
      const cd = Math.max(0.1, d * Math.cos(ra - pa));
      const h = Math.min(H, H / cd);
      const sh = Math.max(0.2, 1 - d / 11);
      const tex = (((hx + hy) * 4) | 0) % 2 ? 1 : 0.85;
      dX.fillStyle = `rgb(${Math.floor(200 * sh * tex)},${Math.floor(75 * sh * tex)},${Math.floor(95 * sh * tex)})`;
      dX.fillRect((i / 240) * W, (H - h) / 2, W / 240 + 1, h);
    }
    en.filter((e) => e.alive).forEach((e) => {
      let a = Math.atan2(e.y - py, e.x - px) - pa;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) < Math.PI / 6) {
        const d = Math.hypot(e.x - px, e.y - py);
        const sx = (0.5 + a / (Math.PI / 3)) * W;
        const sz = Math.min(240, 320 / (d + 0.3));
        dX.fillStyle = "#ef4444";
        dX.fillRect(sx - sz / 4, H / 2 - sz / 3, sz / 2, sz * 0.7);
        dX.fillStyle = "#111";
        dX.fillRect(sx - sz / 4, H / 2 - sz / 3 - 9, sz / 2, 5);
        dX.fillStyle = "#22c55e";
        dX.fillRect(sx - sz / 4, H / 2 - sz / 3 - 9, (sz / 2) * Math.max(0, e.hp / e.maxHp), 5);
      }
    });
    if (flash > 0) {
      dX.fillStyle = `rgba(251,191,36,${flash * 0.08})`;
      dX.fillRect(0, 0, W, H);
      flash--;
    }
    drawMinimap();
    rec = Math.max(0, rec - 2);
    const w = currentWeapon();
    dX.fillStyle = w.color;
    dX.fillRect(W / 2 - 22, H - 115 + rec, 44, 115);
    dX.strokeStyle = "rgba(255,255,255,.75)";
    dX.beginPath();
    dX.moveTo(W / 2 - 10, H / 2); dX.lineTo(W / 2 + 10, H / 2);
    dX.moveTo(W / 2, H / 2 - 10); dX.lineTo(W / 2, H / 2 + 10);
    dX.stroke();

    if (gameOver) {
      dX.fillStyle = "rgba(0,0,0,.72)";
      dX.fillRect(0, 0, W, H);
      dX.fillStyle = "#f87171";
      dX.font = "bold 40px system-ui,sans-serif";
      dX.textAlign = "center";
      dX.fillText("GAME OVER — Clicca Riprova", W / 2, H / 2);
      dX.textAlign = "start";
    }
    document.getElementById("doomHud").textContent =
      `Liv ${dlv + 1}/10 · ${w.name} · HP ${Math.ceil(hp)} · ARM ${Math.ceil(arm)} · Ammo ${ammo} · Nemici ${en.filter((e) => e.alive).length}`;
  }

  function step() {
    if (!running || isHidden()) { raf = null; onLoopChange?.(); return; }
    if (!gameOver) {
      if (K["arrowleft"]) pa -= 0.06;
      if (K["arrowright"]) pa += 0.06;
      const mf = (K["w"] || K["arrowup"] ? 1 : 0) - (K["s"] || K["arrowdown"] ? 1 : 0);
      const nx = px + Math.cos(pa) * mf * 0.075, ny = py + Math.sin(pa) * mf * 0.075;
      if (!wall(nx, py)) px = nx;
      if (!wall(px, ny)) py = ny;

      atkCd = Math.max(0, atkCd - 1);
      for (const e of en) {
        if (!e.alive) continue;
        const dist = Math.hypot(e.x - px, e.y - py);
        if (dist > 1.2 && dist < 8) {
          const ex = e.x + ((px - e.x) / dist) * 0.02;
          const ey = e.y + ((py - e.y) / dist) * 0.02;
          if (!wall(ex, e.y)) e.x = ex;
          if (!wall(e.x, ey)) e.y = ey;
        }
        if (dist < 1.35 && atkCd === 0) {
          atkCd = 45;
          let dmg = 14 + dlv * 2;
          if (arm > 0) { const abs = Math.min(arm, Math.ceil(dmg * 0.6)); arm -= abs; dmg -= abs; }
          hp = Math.max(0, hp - dmg);
          beep(120, 0.1, "square");
          if (hp <= 0) { gameOver = true; running = false; btn.textContent = "Riprova Doom 3D"; }
        }
      }
    }
    renderFrame();
    if (running) raf = requestAnimationFrame(step);
    else { raf = null; onLoopChange?.(); }
  }

  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }
  function sync() {
    stop();
    if (running && getTab() === "doom" && !isHidden()) raf = requestAnimationFrame(step);
    onLoopChange?.();
  }

  btn.onclick = () => {
    if (gameOver) { loadLevel(dlv); running = true; }
    else running = !running;
    btn.textContent = running ? "Ferma Doom 3D" : "Avvia Doom 3D";
    sync();
  };
  document.getElementById("doomReload").onclick = setAmmoForEq;
  document.getElementById("doomMed").onclick = () => {
    const w = getWallet(); if (w.credits < 40) return alert("Servono 40 cr");
    w.credits -= 40; hp = Math.min(100, hp + 45); saveWallet(); renderFrame();
  };
  document.getElementById("doomArm").onclick = () => {
    const w = getWallet(); if (w.credits < 60) return alert("Servono 60 cr");
    w.credits -= 60; arm = Math.min(100, arm + 50); saveWallet(); renderFrame();
  };
  lvSel.onchange = () => loadLevel(Number(lvSel.value));
  document.getElementById("dFire").onclick = canvas.onclick = shoot;

  const hold = (id, k) => {
    const el = document.getElementById(id);
    const down = (e) => { e.preventDefault(); K[k] = true; };
    const up = () => { K[k] = false; };
    el.onpointerdown = down;
    el.onpointerup = el.onpointerleave = el.onpointercancel = up;
  };
  hold("dLeft", "arrowleft"); hold("dRight", "arrowright"); hold("dFwd", "w"); hold("dBack", "s");

  addEventListener("keydown", (e) => {
    K[e.key.toLowerCase()] = true;
    if (getTab() === "doom" && running && e.code === "Space") { e.preventDefault(); shoot(); }
    if (e.key.toLowerCase() === "r") setAmmoForEq();
  });
  addEventListener("keyup", (e) => { K[e.key.toLowerCase()] = false; });

  return { loadLevel, setAmmoForEq, sync, stop, isRunning: () => running };
}
