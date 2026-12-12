/* The launcher's startup animation, which the page opens with and leaves up. */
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

  const zeroOuter = letter(ring(206, 312, 146, 174), 0.06);
  const zeroSlot = letter(ring(72, 168, 58, 92), 0.04);
  const zeroWhite = new Path2D(zeroOuter);
  zeroWhite.addPath(zeroSlot);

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
    const far = (x, y) => {
      for (let d = 0; d <= 236; d += 8) {
        for (let a = 0; a < 24; a++) {
          const angle = (a / 24) * Math.PI * 2;
          if (inside(x + Math.cos(angle) * d, y + Math.sin(angle) * d)) return d;
        }
      }
      return Infinity;
    };

    for (let gy = -17; gy <= 17; gy++) {
      for (let gx = -17; gx <= 17; gx++) {
        const x = gx * PITCH;
        const y = gy * PITCH;
        if (inside(x, y)) {
          if (!ctx.isPointInPath(zeroSlot, x, y)) whites.push({ x, y, gx, gy });
          continue;
        }
        // Half of the grid decides for both, so it is the same upside down.
        const [nx, ny] = gy > 0 || (gy === 0 && gx > 0) ? [gx, gy] : [-gx, -gy];
        const out = (far(x, y) - 20) / 205;
        if (out < 0 || out > 1) continue;
        if (out > 0.15 && noise(nx, ny, 1) < Math.pow((out - 0.15) / 0.85, 0.95)) continue;
        const step = Math.max(0, Math.min(4, Math.round(out * 4.6 + (noise(nx, ny, 3) - 0.5) * 1.1)));
        blues.push({
          x, y, out,
          size: PITCH * (0.86 - 0.46 * Math.pow(out, 0.85)),
          colour: BLUES[step],
          angle: Math.atan2(y, x),
          radius: Math.hypot(x, y),
          late: noise(gx, gy, 5),
          turn: noise(gx, gy, 6),
        });
      }
    }

    for (const square of whites) {
      const way = Math.atan2(square.y, square.x) + (noise(square.gx, square.gy, 7) - 0.5) * 1.6;
      const distance = 1000 + noise(square.gx, square.gy, 8) * 700;
      square.fromX = Math.cos(way) * distance;
      square.fromY = Math.sin(way) * distance;
      square.late = noise(square.gx, square.gy, 9);
      square.turn = (noise(square.gx, square.gy, 10) - 0.5) * 5;
    }
    // The outermost land last, so it settles from the middle out.
    for (const square of blues) square.wait = square.late * 0.34 + square.out * 0.2;
  })();

  // ----------------------------------------------------------- timeline

  const T = {
    white: 0.1, // squares start to arrive
    whole: 1.1, // the squares become the 0
    gust: 1.45, // the blue ones come up from underneath
    light: 3.05, // they all light up
    move: 3.55, // the 0 steps aside
    project: 4.05,
    zer: 4.5,
    out: 6.1,
    end: 6.6,
  };

  // ----------------------------------------------------------- pictures

  // The lit 0, letters and squares, rendered by build/logo/render-logo.py.
  // Without them everything is drawn flat, which is how it starts anyway.
  const art = {};
  const loaded = Promise.all(
    ["zero", "zero-off", "tiles", ...Object.keys(LETTERS).map((key) => `letter-${key}`)].map(async (name) => {
      const image = new Image();
      image.src = `intro/${name}.webp`;
      await image.decode().catch(() => null);
      if (image.naturalWidth) art[name] = image;
    })
  );

  /** A picture that covers `across` of the drawing's units, about its middle. */
  function picture(name, across, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(art[name], -across / 2, -across / 2, across, across);
  }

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

  /** Where a blue square is when its flight is `e` of the way done. */
  function flight(b, e) {
    const left = 1 - e;
    const angle = b.angle - left * (2.2 + b.turn * 0.9);
    const radius = b.radius + left * (260 + b.turn * 320);
    const fall = Math.pow(left, 1.35) * 1350;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius * (1 - left * 0.25) + fall];
  }

  function drawLetter(key, x, y, scale, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (art[`letter-${key}`]) {
      picture(`letter-${key}`, 800, alpha);
      ctx.restore();
      return;
    }
    ctx.lineWidth = 40;
    ctx.lineJoin = "round";
    ctx.strokeStyle = NAVY;
    ctx.stroke(LETTERS[key].path);
    ctx.fillStyle = "#ffffff";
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
    const aside = inOut(part(t, T.move, 1.0));
    const breath = 1 + 0.02 * outCubic(part(t, T.whole, 4));
    const scale = (near + (wide - near) * aside) * breath;
    const x = w / 2 - ((box.left + box.right) / 2) * wide * aside;
    const y = h / 2 - ((box.top + box.bottom) / 2) * wide * aside;

    // Everything lit throws a little light on the room behind it.
    const lit = outCubic(part(t, T.light, 0.6));
    const flash = part(t, T.light, 0.18) * (1 - outCubic(part(t, T.light + 0.18, 0.8)));
    if (lit > 0) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 900 * scale);
      glow.addColorStop(0, `rgba(27, 120, 255, ${0.26 * lit + 0.3 * flash})`);
      glow.addColorStop(0.45, `rgba(15, 80, 230, ${0.12 * lit + 0.12 * flash})`);
      glow.addColorStop(1, "rgba(5, 11, 34, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // The gust: a few streaks of air that turn around the 0 ahead of the squares.
    for (let i = 0; i < 7; i++) {
      const u = part(t, T.gust + i * 0.07, 1.15);
      if (u <= 0 || u >= 1) continue;
      ctx.strokeStyle = `rgba(170, 215, 255, ${0.5 * Math.sin(u * Math.PI)})`;
      ctx.lineWidth = 4 + (i % 3) * 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let k = 0; k <= 22; k++) {
        const e = outCubic(clamp(u - 0.22 + (k / 22) * 0.22));
        const left = 1 - e;
        const a = 0.6 + i * 0.9 + e * 3.4;
        const r = 330 + i * 34 + left * 260;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.9 + Math.pow(left, 1.35) * 1200;
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
    }

    // Blue squares: flat and dim on the way, then the lights come on in them.
    const glowing = art.tiles ? outCubic(part(t, T.light + 0.04, 0.55)) : 0;
    for (const b of glowing < 1 ? blues : []) {
      const u = part(t, T.gust + b.wait, 1.45);
      if (u <= 0) continue;
      const e = outQuint(u);
      const [px, py] = flight(b, e);
      const turn = u < 1 ? (1 - e) * (2 + b.turn * 5) : 0;
      const on = part(t, T.light + b.out * 0.22, 0.16);
      const spark = on * (1 - outCubic(part(t, T.light + b.out * 0.22 + 0.16, 0.7)));
      const colour = mix(b.colour.map((v, i) => DIM[i] + (v - DIM[i]) * on), WHITE, spark * 0.45);

      // Its own wake, while it is still moving fast.
      if (e < 0.97) {
        ctx.fillStyle = colour;
        for (let g = 1; g <= 3; g++) {
          const [gx, gy] = flight(b, outQuint(clamp(u - g * 0.018)));
          ctx.globalAlpha = 0.2 * (1 - e) * (4 - g);
          square(gx, gy, b.size * (1 - g * 0.16), turn);
        }
      }
      if (on > 0) {
        ctx.globalAlpha = 0.1 * on + 0.2 * spark;
        ctx.fillStyle = mix(b.colour, WHITE, 0.2);
        square(px, py, b.size * (1.5 + spark * 0.7), turn);
      }
      ctx.globalAlpha = clamp(u * 5);
      ctx.fillStyle = colour;
      square(px, py, b.size * (0.5 + 0.5 * e) * (1 + spark * 0.16), turn);
    }
    if (glowing > 0) {
      picture("tiles", 1090, glowing);
      // a surge as they come on
      ctx.globalCompositeOperation = "lighter";
      picture("tiles", 1090, 0.65 * flash);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.globalAlpha = 1;

    // ZER slides out from behind the 0, which hides each letter until it
    // moves. The R goes first and stays on top, so it is drawn last.
    for (let i = PLACES.zer.length - 1; i >= 0; i--) {
      const { key, x: to } = PLACES.zer[i];
      const u = part(t, T.zer + i * 0.1, 0.66);
      if (u > 0) drawLetter(key, to * outCubic(u), 0, 1, 1);
    }

    // PROJECT, a letter at a time.
    PLACES.project.forEach(({ key, x: px, y: py, scale: ps }, i) => {
      const u = part(t, T.project + i * 0.045, 0.45);
      if (u <= 0) return;
      const e = outQuint(u);
      drawLetter(key, px - (1 - e) * 60, py + (1 - e) * 40, ps, clamp(u * 2.5));
    });

    // The 0: squares first, then itself.
    const whole = part(t, T.whole, 0.3);
    if (whole < 1) {
      ctx.fillStyle = "#ffffff";
      for (const s of whites) {
        const u = part(t, T.white + s.late * 0.42, 0.6);
        if (u <= 0) continue;
        const e = outQuint(u);
        const size = PITCH * (0.8 + 0.28 * outCubic(whole));
        ctx.globalAlpha = clamp(u * 4);
        square(s.fromX + (s.x - s.fromX) * e, s.fromY + (s.y - s.fromY) * e, size * (0.6 + 0.4 * e), (1 - e) * s.turn);
      }
    }
    if (whole > 0) {
      const pop = 1 + 0.05 * Math.sin(part(t, T.whole, 0.45) * Math.PI);
      ctx.save();
      ctx.scale(pop, pop);
      if (art.zero && art["zero-off"]) {
        picture("zero-off", 800, outCubic(whole));
        picture("zero", 800, lit);
        ctx.globalCompositeOperation = "lighter";
        picture("zero", 800, 0.4 * flash);
        ctx.globalCompositeOperation = "source-over";
      } else {
        ctx.globalAlpha = outCubic(whole);
        ctx.lineWidth = 40;
        ctx.lineJoin = "round";
        ctx.strokeStyle = NAVY;
        ctx.fillStyle = NAVY;
        ctx.stroke(zeroOuter);
        ctx.fill(zeroOuter);
        ctx.fillStyle = "#ffffff";
        ctx.fill(zeroWhite, "evenodd");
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

  const waited = Promise.race([loaded, new Promise((done) => setTimeout(done, 2500))]);
  waited.then(() => {
    if (still || new URLSearchParams(location.search).has("still")) {
      shown = T.out;
      draw(T.out);
    } else requestAnimationFrame(step);
  });
  // any that were slow still turn up in the finished picture
  loaded.then(() => {
    if (shown >= T.out) draw(T.out);
  });

  new ResizeObserver(() => draw(Math.min(shown, T.out))).observe(overlay);
})();
