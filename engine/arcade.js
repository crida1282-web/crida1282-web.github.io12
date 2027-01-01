if (g === "pong") {
      let padX = 460, cpuX = 460, prevX = 460, spin = 0, sc = [0, 0];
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
        x.fillStyle = "#050b18"; x.fillRect(0, 0, w, h);
        x.fillStyle = "#12356e"; x.beginPath(); x.moveTo(280, 65); x.lineTo(640, 65); x.lineTo(840, 305); x.lineTo(80, 305); x.closePath(); x.fill();
        x.fillStyle = "#38bdf8"; x.fillRect(cpuX - 44, 60, 88, 10);
        const t = Math.max(0, Math.min(1, ball.z)), sx = 460 + (ball.x - 460) * (0.4 + t * 0.7), sy = 65 + t * 240;
        x.fillStyle = "rgba(0,0,0,.45)"; x.beginPath(); x.ellipse(sx, sy, 12 * t + 4, 5 * t + 2, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#fff"; x.beginPath(); x.arc(sx, Math.max(24, sy + ball.y * 0.5 * t), 10 * t + 3, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#ef4444"; x.fillRect(padX - 64, 310, 128, 16);
        hudEl.textContent = `Tu ${sc[0]} - ${sc[1]} CPU · Record ${best.pong || 0}`;
      }};
    }
