/* The launcher's startup animation, which the page opens with and leaves up.
   Made from launcher/renderer/js/intro.js; the shapes are zero-art.js. */
"use strict";

(() => {
  const overlay = document.querySelector("#zero");
  if (!overlay) return;
  const canvas = overlay.querySelector("canvas");
  const ctx = canvas.getContext("2d");

  // ------------------------------------------------------------- shapes

  const NAVY = "#071a5e";
  const NIGHT = "#050b22";
  const BLUES = ["#0a45d6", "#0f74ff", "#1ba3ff", "#5ccfff", "#a9ecff"].map(rgb);
  const DIM = rgb("#1746c4");
  const WHITE = [255, 255, 255];
  const LEAN = 0.13;

  function rgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }

  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const part = (t, from, length) => clamp((t - from) / length);
  const outCubic = (u) => 1 - Math.pow(1 - u, 3);
  const outQuint = (u) => 1 - Math.pow(1 - u, 5);
  const inOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  /** The same number every time for the same square. */
  function noise(x, y, salt) {
    let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(salt, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /** Letter units to the page: wider at the top, leaning right, like the logo's 0. */
  function at(x, y, taper = 0.02) {
    const t = y / 315;
    return [x * (1 - taper * t) - y * LEAN, y];
  }

  /** "M x y L x y C ..." in letter units, as a path that leans. */
  function letter(text, taper) {
    let n = 0;
    let x = 0;
    return new Path2D(text.replace(/-?\d+(\.\d+)?/g, (v) => {
      if (n++ % 2 === 0) {
        x = Number(v);
        return "";
      }
      return at(x, Number(v), taper).map((p) => p.toFixed(1)).join(" ");
    }));
  }

  /** A heavy round-shouldered ring, the same construction as the logo. */
  function ring(hw, hh, cx, cy) {
    const k = 0.42;
    return `M ${-hw + cx} ${-hh} L ${hw - cx} ${-hh} C ${hw - cx * k} ${-hh} ${hw} ${-hh + cy * k} ${hw} ${-hh + cy} L ${hw} ${hh - cy} C ${hw} ${hh - cy * k} ${hw - cx * k} ${hh} ${hw - cx} ${hh} L ${-hw + cx} ${hh} C ${-hw + cx * k} ${hh} ${-hw} ${hh - cy * k} ${-hw} ${hh - cy} L ${-hw} ${-hh + cy} C ${-hw} ${-hh + cy * k} ${-hw + cx * k} ${-hh} ${-hw + cx} ${-hh} Z`;
  }

  const Z = window.ZeroArt;
  const zeroOuter = Z.outer;
  const zeroSlot = Z.slot;

  // Half the width, and the outline, 624 tall like the 0.
  const LETTERS = {
    Z: [172, "M -172 -312 L 172 -312 L 172 -196 L -8 180 L 172 180 L 172 312 L -172 312 L -172 196 L 8 -180 L -172 -180 Z"],
    E: [148, "M -148 -312 L 148 -312 L 148 -184 L -12 -184 L -12 -64 L 116 -64 L 116 58 L -12 58 L -12 184 L 148 184 L 148 312 L -148 312 Z"],
    R: [184, "M -180 -312 L 44 -312 C 130 -312 180 -262 180 -176 L 180 -62 C 180 0 154 44 110 64 L 192 312 L 46 312 L -24 86 L -46 86 L -46 312 L -180 312 Z M -46 -190 L -46 -32 L 6 -32 C 36 -32 50 -46 50 -76 L 50 -146 C 50 -176 36 -190 6 -190 Z"],
    P: [180, "M -180 -312 L 44 -312 C 130 -312 180 -262 180 -176 L 180 -32 C 180 54 130 104 44 104 L -46 104 L -46 312 L -180 312 Z M -46 -190 L -46 -18 L 6 -18 C 36 -18 50 -32 50 -62 L 50 -146 C 50 -176 36 -190 6 -190 Z"],
    O: [190, `${ring(190, 312, 140, 160)} ${ring(58, 176, 48, 72)}`],
    J: [150, "M 16 -312 L 150 -312 L 150 152 C 150 254 96 312 0 312 C -96 312 -150 254 -150 152 L -150 92 L -20 92 L -20 146 C -20 174 -14 186 -2 186 C 10 186 16 174 16 146 Z"],
    C: [186, "M 186 -62 L 186 -152 C 186 -250 128 -312 34 -312 L -34 -312 C -128 -312 -186 -250 -186 -152 L -186 152 C -186 250 -128 312 -34 312 L 34 312 C 128 312 186 250 186 152 L 186 62 L 54 62 L 54 132 C 54 166 36 184 0 184 C -36 184 -54 166 -54 132 L -54 -132 C -54 -166 -36 -184 0 -184 C 36 -184 54 -166 54 -132 L 54 -62 Z"],
    T: [164, "M -164 -312 L 164 -312 L 164 -182 L 67 -182 L 67 312 L -67 312 L -67 -182 L -164 -182 Z"],
  };
  for (const key of Object.keys(LETTERS)) LETTERS[key] = { half: LETTERS[key][0], path: letter(LETTERS[key][1]) };

  // Where everything stands once the name is spelled out, measured from the 0.
  const PLACES = (() => {
    const gap = 46;
    const zer = [];
    let right = -206 - gap - 18;
    for (const key of ["R", "E", "Z"]) {
      const half = LETTERS[key].half;
      zer.push({ key, x: right - half });
      right -= half * 2 + gap;
    }
    const left = right + gap;

    // PROJECT sits on top, spread from the Z's left edge to the R's right edge.
    const scale = 0.34;
    const word = "PROJECT".split("");
    const letters = word.reduce((sum, key) => sum + LETTERS[key].half * 2, 0);
    const space = ((-206 - gap - 18 - left) / scale - letters) / (word.length - 1);
    const y = -312 - 74 - 312 * scale;
    let x = left;
    const project = word.map((key) => {
      const half = LETTERS[key].half * scale;
      const place = { key, x: x + half, y, scale };
      x += half * 2 + space * scale;
      return place;
    });
    // The whole line leans, so what stands higher starts further right.
    for (const place of project) place.x -= place.y * LEAN;

    const top = y - 312 * scale;
    return { zer, project, box: { left, right: 250, top, bottom: 330 } };
  })();

  // ------------------------------------------------------------ squares

  const PITCH = 32;
  const whites = [];
  const blues = [];

  (() => {
    // Which squares of the grid the 0 covers, and how far the rest are from it.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const inside = (x, y) => ctx.isPointInPath(zeroOuter, x, y);
    for (let gy = -17; gy <= 17; gy++) {
      for (let gx = -17; gx <= 17; gx++) {
        const x = gx * PITCH;
        const y = gy * PITCH;
        if (inside(x, y) && !ctx.isPointInPath(zeroSlot, x, y)) whites.push({ x, y, gx, gy });
      }
    }

    // The trail behind the 0, from zero-art.js. Each square streaks in from
    // far off to the left, the ones nearest the 0 first.
    for (const sq of Z.trail) {
      blues.push({
        ...sq,
        out: sq.fade,
        colour: Z.tone(sq.fade),
        late: noise(sq.k, sq.row + 20, 5),
        from: 1500 + sq.k * 140 + noise(sq.k, sq.row + 20, 6) * 500,
        drift: (noise(sq.k, sq.row + 20, 7) - 0.5) * 260,
        turn: noise(sq.k, sq.row + 20, 8),
      });
    }

    for (const square of whites) {
      const way = Math.atan2(square.y, square.x) + (noise(square.gx, square.gy, 7) - 0.5) * 1.6;
      const distance = 1000 + noise(square.gx, square.gy, 8) * 700;
      square.fromX = Math.cos(way) * distance;
      square.fromY = Math.sin(way) * distance;
      square.late = noise(square.gx, square.gy, 9);
      square.turn = (noise(square.gx, square.gy, 10) - 0.5) * 5;
    }
    // Front of the trail first, the tail last, a little ragged.
    for (const square of blues) square.wait = square.fade * 0.42 + square.late * 0.12;
  })();

  // ----------------------------------------------------------- timeline

  const T = {
    white: 0.1, // squares start to arrive
    whole: 0.95, // they slam together into the 0
    gust: 1.25, // the trail streaks in from the left
    light: 2.45, // the lights come on, front to back
    move: 3.05, // the camera pulls back
    project: 3.5,
    zer: 3.85,
    out: 5.4,
    end: 5.9,
  };

  // ------------------------------------------------------------ drawing

  function square(x, y, size, turn) {
    if (!turn) {
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
      return;
    }
    const c = (Math.cos(turn) * size) / 2;
    const s = (Math.sin(turn) * size) / 2;
    ctx.beginPath();
    ctx.moveTo(x - c + s, y - s - c);
    ctx.lineTo(x + c + s, y + s - c);
    ctx.lineTo(x + c - s, y + s + c);
    ctx.lineTo(x - c - s, y - s + c);
    ctx.fill();
  }

  /** Where a trail square is when its flight is `e` of the way done: in from the left, easing hard. */
  function flight(b, e) {
    const left = 1 - e;
    return [b.x - left * b.from, b.y + left * left * b.drift];
  }

  function drawLetter(key, x, y, scale, alpha, lit = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const face = ctx.createLinearGradient(0, -312, 0, 312);
    face.addColorStop(0, "#ffffff");
    face.addColorStop(1, "#cfe0ff");
    ctx.shadowColor = `rgba(40, 130, 255, ${0.5 * lit})`;
    ctx.shadowBlur = 50 * Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
    ctx.fillStyle = face;
    ctx.fill(LETTERS[key].path, "evenodd");
    ctx.restore();
  }

  function draw(t) {
    const ratio = window.devicePixelRatio || 1;
    const w = overlay.clientWidth;
    const h = overlay.clientHeight;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, 0, w, h);

    // The camera: on the 0 alone, then back far enough to read the name.
    const box = PLACES.box;
    const near = Math.min(w, h) / 1220;
    const wide = Math.min((w * 0.8) / (box.right - box.left), (h * 0.58) / (box.bottom - box.top));
    const aside = inOut(part(t, T.move, 0.9));
    // A hard push in as the 0 lands, settling back.
    const slam = part(t, T.whole, 0.5);
    const punch = 1 + 0.06 * Math.sin(Math.min(1, slam * 1.6) * Math.PI) * (1 - slam);
    const breath = 1 + 0.02 * outCubic(part(t, T.whole, 4));
    const scale = (near + (wide - near) * aside) * breath * punch;
    // The thud: a few pixels of shake that die away in a quarter second.
    const shakeLeft = 1 - part(t, T.whole, 0.28);
    const shake = shakeLeft > 0 && shakeLeft < 1 ? 9 * shakeLeft * shakeLeft : 0;
    const x = w / 2 - ((box.left + box.right) / 2) * wide * aside + Math.sin(t * 90) * shake;
    const y = h / 2 - ((box.top + box.bottom) / 2) * wide * aside + Math.cos(t * 77) * shake;

    // Everything lit throws light on the room behind it.
    const lit = outCubic(part(t, T.light, 0.6));
    const flash = part(t, T.light, 0.12) * (1 - outCubic(part(t, T.light + 0.12, 0.7)));
    const thud = (1 - outCubic(part(t, T.whole, 0.6))) * (t >= T.whole ? 1 : 0);
    if (lit > 0 || thud > 0) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 900 * scale);
      glow.addColorStop(0, `rgba(27, 120, 255, ${0.26 * lit + 0.32 * flash + 0.22 * thud})`);
      glow.addColorStop(0.45, `rgba(15, 80, 230, ${0.12 * lit + 0.12 * flash + 0.08 * thud})`);
      glow.addColorStop(1, "rgba(5, 11, 34, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // The shockwave as the 0 lands: a ring of light, and a second fainter one.
    for (const [delay, strength] of [[0, 1], [0.08, 0.45]]) {
      const u = part(t, T.whole + delay, 0.7);
      if (u <= 0 || u >= 1) continue;
      const e = outQuint(u);
      ctx.save();
      ctx.globalAlpha = strength * (1 - e) * 0.9;
      ctx.strokeStyle = "#9fd8ff";
      ctx.lineWidth = 26 * (1 - e) + 2;
      ctx.scale(1 + e * 1.6, 1 + e * 1.6);
      ctx.stroke(zeroOuter);
      ctx.restore();
    }

    // Speed lines from the left, ahead of the trail.
    for (let i = 0; i < 9; i++) {
      const u = part(t, T.gust - 0.08 + i * 0.035, 0.55);
      if (u <= 0 || u >= 1) continue;
      const e = outCubic(u);
      const row = (noise(i, 3, 11) - 0.5) * 560;
      const head = -300 - (1 - e) * 1600;
      const length = 260 + noise(i, 4, 12) * 420;
      const line = ctx.createLinearGradient(head - length, 0, head, 0);
      line.addColorStop(0, "rgba(120, 190, 255, 0)");
      line.addColorStop(1, `rgba(170, 220, 255, ${0.55 * Math.sin(u * Math.PI)})`);
      ctx.fillStyle = line;
      ctx.fillRect(head - length, row - 2 - (i % 3), length, 4 + (i % 3) * 2);
    }

    // The trail: streaks in flat and dim, locks, then lights up from the 0 back.
    // It gives way as ZER slides out over it, tail first.
    for (const b of blues) {
      const u = part(t, T.gust + b.wait, 0.75);
      const gone = outCubic(part(t, T.zer - 0.15 + (1 - b.fade) * 0.25, 0.4));
      if (u <= 0 || gone >= 1) continue;
      const e = outQuint(u);
      const [px, py] = flight(b, e);
      const on = part(t, T.light + b.fade * 0.35, 0.18);
      const spark = on * (1 - outCubic(part(t, T.light + b.fade * 0.35 + 0.18, 0.5)));

      // A streak behind it while it is still moving fast.
      if (e < 0.98) {
        const long = (1 - e) * 520 + 20;
        const tail = ctx.createLinearGradient(px - long, 0, px, 0);
        tail.addColorStop(0, "rgba(40, 130, 255, 0)");
        tail.addColorStop(1, `rgba(${b.colour.join(",")}, ${0.6 * (1 - e)})`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = tail;
        ctx.fillRect(px - long, py - b.size * 0.3, long, b.size * 0.6);
      }

      // The click as it locks: it lands a touch big and settles.
      const lock = part(t, T.gust + b.wait + 0.55, 0.2);
      const size = b.size * (0.55 + 0.45 * e) * (1 + 0.18 * Math.sin(lock * Math.PI)) * (1 + spark * 0.2);
      ctx.globalAlpha = clamp(u * 6) * (1 - gone);
      if (on > 0) {
        Z.drawSquare(ctx, px, py, size, b.colour.map((v) => Math.round(v + (255 - v) * spark * 0.5)), on, 1 - 0.35 * b.fade);
      } else {
        ctx.fillStyle = mix(DIM, b.colour, 0.35);
        square(px, py, size, 0);
      }
    }
    ctx.globalAlpha = 1;

    // ZER slides out from behind the 0, which hides each letter until it
    // moves. The R goes first and stays on top, so it is drawn last.
    for (let i = PLACES.zer.length - 1; i >= 0; i--) {
      const { key, x: to } = PLACES.zer[i];
      const u = part(t, T.zer + i * 0.09, 0.55);
      if (u > 0) drawLetter(key, to * outQuint(u), 0, 1, 1, lit);
    }

    // PROJECT, a letter at a time, dropping into place.
    PLACES.project.forEach(({ key, x: px, y: py, scale: ps }, i) => {
      const u = part(t, T.project + i * 0.04, 0.4);
      if (u <= 0) return;
      const e = outQuint(u);
      drawLetter(key, px, py - (1 - e) * 90, ps * (1.25 - 0.25 * e), clamp(u * 3), lit);
    });

    // The 0: squares first, slamming in, then itself.
    const whole = part(t, T.whole, 0.18);
    if (whole < 1) {
      ctx.fillStyle = "#ffffff";
      for (const s of whites) {
        const u = part(t, T.white + s.late * 0.4, 0.45);
        if (u <= 0) continue;
        const e = u * u * (3 - 2 * u) * u; // gathers speed, hits hard
        const size = PITCH * (0.8 + 0.28 * outCubic(whole));
        ctx.globalAlpha = clamp(u * 4) * (1 - whole);
        square(s.fromX + (s.x - s.fromX) * e, s.fromY + (s.y - s.fromY) * e, size * (0.6 + 0.4 * e), (1 - e) * s.turn);
      }
    }
    if (whole > 0) {
      ctx.save();
      // A flash of white on the face as it lands.
      Z.drawZero(ctx, lit, outCubic(whole));
      const hit = 1 - outCubic(part(t, T.whole, 0.35));
      if (hit > 0) {
        ctx.globalAlpha = hit * 0.9;
        ctx.fillStyle = "#ffffff";
        ctx.fill(zeroOuter);
      }
      if (flash > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.35 * flash;
        ctx.fillStyle = "#7cc0ff";
        ctx.fill(zeroOuter);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------ running

  let shown = 0;
  let before = 0;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function step(now) {
    shown += Math.min(0.05, (now - (before || now)) / 1000);
    before = now;
    draw(Math.min(shown, T.out));
    if (shown < T.out) requestAnimationFrame(step);
  }

  if (still || new URLSearchParams(location.search).has("still")) {
    shown = T.out;
    draw(T.out);
  } else requestAnimationFrame(step);

  new ResizeObserver(() => draw(Math.min(shown, T.out))).observe(overlay);
})();
