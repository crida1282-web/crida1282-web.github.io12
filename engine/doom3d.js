const WEAPONS = [
  { id: "pistol", name: "Pistola", cost: 0, dmg: 28, ammo: 14, spread: 0.035, pellets: 1, color: "#e2e8f0" },
  { id: "shotgun", name: "Doppietta", cost: 180, dmg: 22, ammo: 8, spread: 0.14, pellets: 4, color: "#f59e0b" },
  { id: "rifle", name: "Fucile", cost: 320, dmg: 34, ammo: 28, spread: 0.02, pellets: 1, color: "#38bdf8" },
  { id: "plasma", name: "Plasma", cost: 540, dmg: 52, ammo: 18, spread: 0.05, pellets: 1, color: "#a855f7" },
  { id: "rail", name: "Railgun", cost: 820, dmg: 145, ammo: 10, spread: 0.004, pellets: 1, color: "#22c55e" }
];

// 10 livelli distinti (12x7) con stanze, corridoi, pilastri e coperture
const DOOM_MAPS = [
  ["111111111111","100000000001","101100001101","100001000001","100100001001","100000000001","111111111111"],
  ["111111111111","100010000001","101010111001","100000001001","101110100001","100000000001","111111111111"],
  ["111111111111","101000100001","101011101101","100000000001","101101110101","100010000001","111111111111"],
  ["111111111111","100001001001","101101001101","100000000001","101011010001","100010001001","111111111111"],
  ["111111111111","100100010001","100101110101","100000100001","101011101001","100000000001","111111111111"],
  ["111111111111","101010001001","101010101001","100000001001","101110100101","100001000001","111111111111"],
  ["111111111111","100000110001","101100001101","100101100001","100000110101","100100000001","111111111111"],
  ["111111111111","100101000101","100101010101","100000000001","101011011001","100000100001","111111111111"],
  ["111111111111","101000101001","101011001001","100010000101","100011010101","100000000001","111111111111"],
  ["111111111111","100100100101","100101101101","100000000001","101101010001","100010001001","111111111111"]
];

function getDoomMap(n) {
  return DOOM_MAPS[Math.max(0, Math.min(DOOM_MAPS.length - 1, n))];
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

  let running = false, gameOver = false, raf = null, dlv = 0;
  let px = 1.5, py = 1.5, pa = 0;
  let hp = 100, arm = 0, ammo = 14, rec = 0, flash = 0, fireCd = 0, bob = 0, hitMarker = 0;
  let en = [], tracers = [], zBuffer = new Array(240).fill(12);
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

  function wall(x, y) {
    const m = getDoomMap(dlv), mx = x | 0, my = y | 0;
    return !m[my] || !m[my][mx] || m[my][mx] === "1";
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(dist / 0.08);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (wall(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false;
    }
    return true;
  }

  function castRay(ra) {
    let d = 0.04, side = 0;
    while (d < 12) {
      d += 0.04;
      const nx = px + Math.cos(ra) * d;
      const ny = py + Math.sin(ra) * d;
      if (wall(nx, ny)) {
        side = wall(nx - Math.cos(ra) * 0.04, ny) ? 1 : 0;
        return { dist: d, side };
      }
    }
    return { dist: 12, side: 0 };
  }

  function loadLevel(n) {
    dlv = Math.max(0, Math.min(9, n));
    lvSel.value = dlv;
    gameOver = false;
    px = 1.5; py = 1.5; pa = 0; hp = 100; rec = 0; flash = 0; fireCd = 0; hitMarker = 0; tracers = [];
    setAmmoForEq();
    const spawns = [
      [5.5, 1.5], [8.5, 3.5], [10.2, 5.5], [6.5, 5.2], [9.8, 1.6], [4.2, 3.8], [7.8, 1.5]
    ];
    const count = Math.min(spawns.length, 3 + Math.floor(dlv / 2));
    en = Array.from({ length: count }, (_, i) => {
      const [sx, sy] = spawns[i];
      const maxHp = 60 + dlv * 10;
      return {
        x: sx, y: sy, hp: maxHp, maxHp, alive: true,
        hurt: 0, cd: 35 + i * 18, strafe: i % 2 ? 1 : -1, patrolA: i * 1.4
      };
    });
    renderFrame();
  }

  function shoot() {
    if (gameOver || fireCd > 0) return;
    if (!running) { running = true; btn.textContent = "Ferma Doom 3D"; sync(); }
    if (ammo <= 0) { setAmmoForEq(); beep(140, 0.08, "triangle"); return; }
    const w = currentWeapon();
    ammo--; fireCd = w.id === "rifle" ? 7 : 14; rec = 24; flash = 5;
    beep(w.id === "rail" ? 760 : 190, 0.08, "sawtooth");

    const W = canvas.width, H = canvas.height;
    let anyHit = false;

    for (let p = 0; p < w.pellets; p++) {
      const shotAngle = pa + (Math.random() - 0.5) * w.spread;
      const wallRay = castRay(shotAngle);
      let bestEnemy = null, bestDist = wallRay.dist;

      for (const e of en) {
        if (!e.alive) continue;
        const dx = e.x - px, dy = e.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist >= bestDist) continue;
        let rel = Math.atan2(dy, dx) - shotAngle;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        const angularRadius = Math.atan2(0.34, Math.max(0.4, dist));
        if (Math.abs(rel) <= angularRadius && hasLineOfSight(px, py, e.x, e.y)) {
          bestDist = dist; bestEnemy = e;
        }
      }

      const endX = (0.5 + ((shotAngle - pa) / (Math.PI / 3))) * W;
      tracers.push({ x: endX, y: H / 2, life: 5, color: w.color });

      if (bestEnemy) {
        bestEnemy.hp -= wDmg(w);
        bestEnemy.hurt = 8;
        anyHit = true;
        if (bestEnemy.hp <= 0) {
          bestEnemy.alive = false;
          getWallet().credits += 45;
          saveWallet();
        }
      }
    }

    if (anyHit) hitMarker = 8;

    if (en.every((e) => !e.alive)) {
      getWallet().credits += 140;
      saveWallet();
      loadLevel((dlv + 1) % 10);
    } else renderFrame();
  }

  function drawMinimap() {
    const m = getDoomMap(dlv), cs = 10, ox = 14, oy = 14;
    dX.fillStyle = "rgba(2,6,23,.78)";
    dX.fillRect(ox - 2, oy - 2, m[0].length * cs + 4, m.length * cs + 4);
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[y].length; x++) {
      dX.fillStyle = m[y][x] === "1" ? "#64748b" : "#0f172a";
      dX.fillRect(ox + x * cs, oy + y * cs, cs - 1, cs - 1);
    }
    en.filter((e) => e.alive).forEach((e) => {
      dX.fillStyle = hasLineOfSight(px, py, e.x, e.y) ? "#f97316" : "#991b1b";
      dX.fillRect(ox + e.x * cs - 2, oy + e.y * cs - 2, 5, 5);
    });
    dX.fillStyle = "#22c55e";
    dX.beginPath(); dX.arc(ox + px * cs, oy + py * cs, 3.5, 0, Math.PI * 2); dX.fill();
  }

  function renderFrame() {
    const W = canvas.width, H = canvas.height;
    const ceilGrad = dX.createLinearGradient(0, 0, 0, H / 2);
    ceilGrad.addColorStop(0, "#020617"); ceilGrad.addColorStop(1, "#1e293b");
    dX.fillStyle = ceilGrad; dX.fillRect(0, 0, W, H / 2);

    const floorGrad = dX.createLinearGradient(0, H / 2, 0, H);
    floorGrad.addColorStop(0, "#1e293b"); floorGrad.addColorStop(1, "#050811");
    dX.fillStyle = floorGrad; dX.fillRect(0, H / 2, W, H / 2);

    const bobY = Math.sin(bob) * 5;
    const palette = [
      [185, 68, 88], [72, 130, 195], [160, 110, 62], [115, 78, 175], [64, 158, 122]
    ];
    const [br, bg, bb] = palette[dlv % palette.length];

    for (let i = 0; i < 240; i++) {
      const ra = pa - Math.PI / 6 + (i / 240) * (Math.PI / 3);
      const ray = castRay(ra);
      const cd = Math.max(0.08, ray.dist * Math.cos(ra - pa));
      zBuffer[i] = cd;
      const h = Math.min(H, H / cd);
      const sh = Math.max(0.14, 1 - ray.dist / 10.5) * (ray.side ? 0.74 : 1);
      dX.fillStyle = `rgb(${Math.floor(br * sh)},${Math.floor(bg * sh)},${Math.floor(bb * sh)})`;
      dX.fillRect((i / 240) * W, (H - h) / 2 + bobY, W / 240 + 1, h);
    }

    const visibleEnemies = en
      .filter((e) => e.alive)
      .map((e) => ({ e, dist: Math.hypot(e.x - px, e.y - py) }))
      .sort((a, b) => b.dist - a.dist);

    for (const { e, dist } of visibleEnemies) {
      let a = Math.atan2(e.y - py, e.x - px) - pa;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) >= Math.PI / 3 || !hasLineOfSight(px, py, e.x, e.y)) continue;

      const sx = (0.5 + a / (Math.PI / 3)) * W;
      const rayIdx = Math.max(0, Math.min(239, Math.floor((sx / W) * 240)));
      if (dist > zBuffer[rayIdx] + 0.15) continue;

      const sz = Math.min(240, 320 / (dist + 0.35));
      const baseY = H / 2 + sz * 0.36 + bobY;
      dX.fillStyle = "rgba(0,0,0,.45)";
      dX.beginPath(); dX.ellipse(sx, baseY, sz * 0.28, sz * 0.08, 0, 0, Math.PI * 2); dX.fill();

      dX.fillStyle = e.hurt > 0 ? "#fef08a" : "#dc2626";
      if (e.hurt > 0) e.hurt--;
      dX.beginPath(); dX.roundRect(sx - sz / 4, H / 2 - sz / 3 + bobY, sz / 2, sz * 0.7, 8); dX.fill();
      dX.fillStyle = "#fef08a";
      dX.fillRect(sx - sz * 0.12, H / 2 - sz * 0.14 + bobY, sz * 0.08, sz * 0.06);
      dX.fillRect(sx + sz * 0.04, H / 2 - sz * 0.14 + bobY, sz * 0.08, sz * 0.06);

      dX.fillStyle = "#111";
      dX.fillRect(sx - sz / 4, H / 2 - sz / 3 - 10 + bobY, sz / 2, 5);
      dX.fillStyle = "#22c55e";
      dX.fillRect(sx - sz / 4, H / 2 - sz / 3 - 10 + bobY, (sz / 2) * Math.max(0, e.hp / e.maxHp), 5);
    }

    tracers.forEach((tr) => {
      dX.strokeStyle = tr.color;
      dX.globalAlpha = tr.life / 5;
      dX.lineWidth = 2.5;
      dX.beginPath(); dX.moveTo(W / 2, H - 70); dX.lineTo(tr.x, tr.y); dX.stroke();
      dX.globalAlpha = 1;
      tr.life--;
    });
    tracers = tracers.filter((t) => t.life > 0);

    if (flash > 0) {
      dX.fillStyle = `rgba(254,240,138,${flash * 0.08})`;
      dX.fillRect(0, 0, W, H);
      flash--;
    }

    drawMinimap();
    rec = Math.max(0, rec - 2.4);
    const w = currentWeapon();
    const gunY = H - 122 + rec + Math.abs(Math.sin(bob * 0.5)) * 6;
    dX.fillStyle = w.color;
    dX.beginPath(); dX.roundRect(W / 2 - 24, gunY, 48, 128, 8); dX.fill();

    dX.strokeStyle = hitMarker > 0 ? "#facc15" : "rgba(255,255,255,.78)";
    dX.lineWidth = hitMarker > 0 ? 2.5 : 1.5;
    dX.beginPath();
    dX.moveTo(W / 2 - 12, H / 2); dX.lineTo(W / 2 + 12, H / 2);
    dX.moveTo(W / 2, H / 2 - 12); dX.lineTo(W / 2, H / 2 + 12);
    dX.stroke();
    if (hitMarker > 0) hitMarker--;

    if (gameOver) {
      dX.fillStyle = "rgba(0,0,0,.78)"; dX.fillRect(0, 0, W, H);
      dX.fillStyle = "#f87171"; dX.font = "bold 40px system-ui,sans-serif"; dX.textAlign = "center";
      dX.fillText("GAME OVER — Clicca Riprova", W / 2, H / 2);
      dX.textAlign = "start";
    }
    document.getElementById("doomHud").textContent =
      `Liv ${dlv + 1}/10 · ${w.name} · HP ${Math.ceil(hp)} · ARM ${Math.ceil(arm)} · Ammo ${ammo} · Nemici ${en.filter((e) => e.alive).length}`;
  }

  function step() {
    if (!running || isHidden()) { raf = null; onLoopChange?.(); return; }
    fireCd = Math.max(0, fireCd - 1);
    if (!gameOver) {
      if (K["arrowleft"]) pa -= 0.06;
      if (K["arrowright"]) pa += 0.06;
      const mf = (K["w"] || K["arrowup"] ? 1 : 0) - (K["s"] || K["arrowdown"] ? 1 : 0);
      if (mf !== 0) bob += 0.24;
      const r = 0.24;
      const nx = px + Math.cos(pa) * mf * 0.072;
      const ny = py + Math.sin(pa) * mf * 0.072;
      if (!wall(nx + Math.sign(nx - px || 1) * r, py) && !wall(nx, py)) px = nx;
      if (!wall(px, ny + Math.sign(ny - py || 1) * r) && !wall(px, ny)) py = ny;

      for (const e of en) {
        if (!e.alive) continue;
        const dx = px - e.x, dy = py - e.y, dist = Math.hypot(dx, dy);
        const los = hasLineOfSight(px, py, e.x, e.y);

        if (los && dist > 1.8 && dist < 8.5) {
          const perpX = (-dy / dist) * e.strafe;
          const perpY = (dx / dist) * e.strafe;
          const stepX = ((dx / dist) * 0.018 + perpX * 0.012);
          const stepY = ((dy / dist) * 0.018 + perpY * 0.012);
          if (!wall(e.x + stepX * 6, e.y)) e.x += stepX;
          if (!wall(e.x, e.y + stepY * 6)) e.y += stepY;
        } else if (!los) {
          e.patrolA += 0.015;
          const tx = e.x + Math.cos(e.patrolA) * 0.014;
          const ty = e.y + Math.sin(e.patrolA) * 0.014;
          if (!wall(tx + 0.2, e.y)) e.x = tx;
          if (!wall(e.x, ty + 0.2)) e.y = ty;
        }

        e.cd = Math.max(0, e.cd - 1);
        if (los && dist < 6.8 && e.cd === 0) {
          e.cd = Math.max(42, 85 - dlv * 3);
          let dmg = (dist < 1.8 ? 14 : 8) + Math.floor(dlv * 1.2);
          if (arm > 0) { const abs = Math.min(arm, Math.ceil(dmg * 0.6)); arm -= abs; dmg -= abs; }
          hp = Math.max(0, hp - dmg);
          flash = 3;
          beep(120, 0.1, "square");
          if (hp <= 0) { gameOver = true; running = false; btn.textContent = "Riprova Doom 3D"; }
        }
      }
    }
    renderFrame();
    if (running) raf = requestAnimationFrame(step);
    else { raf = null; onLoopChange?.(); }
  }

  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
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
