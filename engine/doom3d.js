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
  let hp = 100, arm = 0, ammo = 14, rec = 0, flash = 0, atkCd = 0, bob = 0, hitMarker = 0, en = [];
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
    px = 1.5; py = 1.5; pa = 0; hp = 100; rec = 0; flash = 0; atkCd = 0; hitMarker = 0;
    setAmmoForEq();
    en = Array.from({ length: 3 + Math.floor(dlv / 2) }, (_, i) => ({
      x: 5.5 + (i % 3) * 1.6, y: i % 2 ? 2.2 : 4.4, hp: 55 + dlv * 8, maxHp: 55 + dlv * 8, alive: true, hurt: 0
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
    ammo--; rec = 22; flash = 5; beep(190, 0.08, "sawtooth");
    for (const e of en) {
      if (!e.alive) continue;
      let a = Math.atan2(e.y - py, e.x - px) - pa;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) < 0.28) {
        e.hp -= wDmg(w);
        e.hurt = 8;
        hitMarker = 7;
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
    dX.fillStyle = "rgba(2,6,23,.72)";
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
    dX.strokeStyle = "#86efac"; dX.beginPath();
    dX.moveTo(ox + px * cs, oy + py * cs);
    dX.lineTo(ox + (px + Math.cos(pa) * 1.1) * cs, oy + (py + Math.sin(pa) * 1.1) * cs);
    dX.stroke();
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
    for (let i = 0; i < 240; i++) {
      const ra = pa - Math.PI / 6 + (i / 240) * (Math.PI / 3);
      let d = 0.05, hx = px, hy = py, side = 0;
      while (d < 12) {
        d += 0.05;
        const nx = px + Math.cos(ra) * d, ny = py + Math.sin(ra) * d;
        if (wall(nx, hy)) { side = 1; hx = nx; hy = ny; break; }
        if (wall(hx, ny)) { side = 0; hx = nx; hy = ny; break; }
        hx = nx; hy = ny;
      }
      const cd = Math.max(0.1, d * Math.cos(ra - pa));
      const h = Math.min(H, H / cd);
      const sh = Math.max(0.16, 1 - d / 11) * (side ? 0.78 : 1);
      const trim = (Math.abs((h / 2 + bobY) % 46) < 3) ? 1.25 : 1;
      const r = Math.min(255, Math.floor(185 * sh * trim));
      const g = Math.min(255, Math.floor(68 * sh * trim));
      const b = Math.min(255, Math.floor(88 * sh * trim));
      dX.fillStyle = `rgb(${r},${g},${b})`;
      dX.fillRect((i / 240) * W, (H - h) / 2 + bobY, W / 240 + 1, h);
    }

    en.filter((e) => e.alive).forEach((e) => {
      let a = Math.atan2(e.y - py, e.x - px) - pa;
      while (a > Math.PI) a -= Math.PI * 2;
      while (a < -Math.PI) a += Math.PI * 2;
      if (Math.abs(a) < Math.PI / 6) {
        const d = Math.hypot(e.x - px, e.y - py);
        const sx = (0.5 + a / (Math.PI / 3)) * W;
        const sz = Math.min(240, 320 / (d + 0.3));
        const baseY = H / 2 + sz * 0.36 + bobY;
        dX.fillStyle = "rgba(0,0,0,.45)";
        dX.beginPath(); dX.ellipse(sx, baseY, sz * 0.28, sz * 0.08, 0, 0, Math.PI * 2); dX.fill();

        const bodyGrad = dX.createLinearGradient(sx - sz / 4, 0, sx + sz / 4, 0);
        if (e.hurt > 0) {
          bodyGrad.addColorStop(0, "#fef08a"); bodyGrad.addColorStop(1, "#f97316");
          e.hurt--;
        } else {
          bodyGrad.addColorStop(0, "#7f1d1d"); bodyGrad.addColorStop(0.5, "#ef4444"); bodyGrad.addColorStop(1, "#450a0a");
        }
        dX.fillStyle = bodyGrad;
        dX.beginPath(); dX.roundRect(sx - sz / 4, H / 2 - sz / 3 + bobY, sz / 2, sz * 0.7, 8); dX.fill();
        dX.fillStyle = "#fef08a";
        dX.fillRect(sx - sz * 0.12, H / 2 - sz * 0.14 + bobY, sz * 0.08, sz * 0.06);
        dX.fillRect(sx + sz * 0.04, H / 2 - sz * 0.14 + bobY, sz * 0.08, sz * 0.06);

        dX.fillStyle = "#111";
        dX.fillRect(sx - sz / 4, H / 2 - sz / 3 - 10 + bobY, sz / 2, 5);
        dX.fillStyle = "#22c55e";
        dX.fillRect(sx - sz / 4, H / 2 - sz / 3 - 10 + bobY, (sz / 2) * Math.max(0, e.hp / e.maxHp), 5);
      }
    });

    if (flash > 0) {
      const fg = dX.createRadialGradient(W / 2, H - 60, 10, W / 2, H / 2, W * 0.55);
      fg.addColorStop(0, `rgba(254,240,138,${flash * 0.12})`);
      fg.addColorStop(1, "rgba(239,68,68,0)");
      dX.fillStyle = fg; dX.fillRect(0, 0, W, H);
      flash--;
    }

    drawMinimap();
    rec = Math.max(0, rec - 2.4);
    const w = currentWeapon();
    const gunX = W / 2 + Math.cos(bob * 0.5) * 8;
    const gunY = H - 122 + rec + Math.abs(Math.sin(bob * 0.5)) * 6;
    const wg = dX.createLinearGradient(gunX - 30, gunY, gunX + 30, H);
    wg.addColorStop(0, w.color); wg.addColorStop(1, "#0f172a");
    dX.fillStyle = wg; dX.shadowColor = "rgba(0,0,0,.65)"; dX.shadowBlur = 14;
    dX.beginPath(); dX.roundRect(gunX - 24, gunY, 48, 128, 8); dX.fill(); dX.shadowBlur = 0;
    dX.fillStyle = "#1e293b"; dX.fillRect(gunX - 8, gunY - 12, 16, 22);

    dX.strokeStyle = hitMarker > 0 ? "#facc15" : "rgba(255,255,255,.78)";
    dX.lineWidth = hitMarker > 0 ? 2.5 : 1.5;
    dX.beginPath();
    dX.moveTo(W / 2 - 12, H / 2); dX.lineTo(W / 2 + 12, H / 2);
    dX.moveTo(W / 2, H / 2 - 12); dX.lineTo(W / 2, H / 2 + 12);
    dX.stroke();
    if (hitMarker > 0) hitMarker--;

    if (gameOver) {
      dX.fillStyle = "rgba(0,0,0,.74)";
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
      if (mf !== 0) bob += 0.24;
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
