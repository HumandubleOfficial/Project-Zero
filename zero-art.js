/*
 * The Project Zero mark, drawn rather than pictured.
 *
 * A heavy leaning 0 and, behind it, a trail of squares on a strict grid that
 * thins out as it falls back: the 0 moving forward, leaving the pixel world
 * it came from. Everything is a path or a rectangle, so it is sharp at any
 * size; nothing is a picture scaled up or down. The startup animation, the
 * website and build/logo/make-icons.cjs (the app icon) all draw from here.
 *
 * Units: the 0 is 624 tall and centred on 0,0.
 */
"use strict";

(() => {
  const LEAN = 0.13;
  const PITCH = 40;

  const NIGHT = "#050b22";
  const NAVY = "#071a5e";

  /** Letter units to the page: wider at the top, leaning right. */
  function at(x, y, taper = 0.02) {
    const t = y / 315;
    return [x * (1 - taper * t) - y * LEAN, y];
  }

  /** "M x y L x y C ..." in letter units, as a path that leans. */
  function leaning(text, taper) {
    let n = 0;
    let x = 0;
    return new Path2D(
      text.replace(/-?\d+(\.\d+)?/g, (v) => {
        if (n++ % 2 === 0) {
          x = Number(v);
          return "";
        }
        return at(x, Number(v), taper).map((p) => p.toFixed(2)).join(" ");
      })
    );
  }

  /** A heavy round-shouldered ring: near-straight sides, rounder than a clipped corner. */
  function ring(hw, hh, cx, cy) {
    const k = 0.42;
    return `M ${-hw + cx} ${-hh} L ${hw - cx} ${-hh} C ${hw - cx * k} ${-hh} ${hw} ${-hh + cy * k} ${hw} ${-hh + cy} L ${hw} ${hh - cy} C ${hw} ${hh - cy * k} ${hw - cx * k} ${hh} ${hw - cx} ${hh} L ${-hw + cx} ${hh} C ${-hw + cx * k} ${hh} ${-hw} ${hh - cy * k} ${-hw} ${hh - cy} L ${-hw} ${-hh + cy} C ${-hw} ${-hh + cy * k} ${-hw + cx * k} ${-hh} ${-hw + cx} ${-hh} Z`;
  }

  const outer = leaning(ring(206, 312, 146, 174), 0.06);
  const slot = leaning(ring(72, 168, 58, 92), 0.04);
  const body = new Path2D(outer);
  body.addPath(slot);

  // ------------------------------------------------------------ the trail

  /**
   * Rows of squares running back from the 0's left edge. Each row is longer
   * the nearer it is to the middle, and each square is smaller than the one
   * in front of it, so the trail is a lens that dissolves into the dark.
   */
  const trail = (() => {
    const probe = document.createElement("canvas").getContext("2d");
    const inside = (x, y) => probe.isPointInPath(outer, x, y);
    const squares = [];
    const rows = 7;
    for (let r = -rows; r <= rows; r++) {
      const y = r * PITCH;
      // Where the 0's left edge is on this row (and half a square above and
      // below it), so the trail leans with the letter instead of standing up.
      let edge = 0;
      while (edge > -400 && [-0.45, 0, 0.45].some((d) => inside(edge, y + d * PITCH))) edge -= 2;
      const start = edge - PITCH * 0.72;
      const reach = Math.round(2 + 6 * Math.pow(1 - Math.abs(r) / (rows + 1), 1.4));
      for (let k = 0; k < reach; k++) {
        const fade = k / reach;
        squares.push({
          x: start - k * PITCH,
          y,
          k,
          fade,
          size: PITCH * (0.8 - 0.52 * Math.pow(fade, 0.9)),
          row: r,
        });
      }
    }
    return squares;
  })();

  /** Near the 0 the trail is bright sky blue; it cools to deep blue as it falls back. */
  const TONES = [
    [124, 198, 255],
    [42, 139, 255],
    [15, 98, 240],
    [10, 69, 214],
  ];

  function tone(fade) {
    const at = Math.min(TONES.length - 1.001, fade * (TONES.length - 1));
    const i = Math.floor(at);
    const u = at - i;
    return TONES[i].map((v, c) => Math.round(v + (TONES[i + 1][c] - v) * u));
  }

  // ------------------------------------------------------------ drawing

  /** shadowBlur is in device pixels, not drawing units, so it has to be scaled by hand. */
  function unit(ctx) {
    const m = ctx.getTransform();
    return Math.hypot(m.a, m.b);
  }

  /**
   * One square of the trail. `lit` 0 is flat and dim, 1 is lit with a soft
   * glow of its own colour.
   */
  function drawSquare(ctx, x, y, size, rgb, lit = 1, alpha = 1) {
    const [r, g, b] = rgb.map((v) => Math.round(v * (0.55 + 0.45 * lit)));
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (lit > 0) {
      ctx.shadowColor = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.75 * lit})`;
      ctx.shadowBlur = size * 0.6 * unit(ctx);
    }
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    const s = size / 2;
    ctx.fillRect(x - s, y - s, size, size);
    ctx.restore();
  }

  function drawTrail(ctx, lit = 1, alpha = 1) {
    for (const sq of trail) drawSquare(ctx, sq.x, sq.y, sq.size, tone(sq.fade), lit, alpha * (1 - 0.35 * sq.fade));
  }

  /**
   * The 0. Unlit it is flat white on navy; lit, the face takes a cool
   * top-to-bottom light, the counter glows blue from inside, and the whole
   * letter throws a soft blue light on whatever is behind it.
   */
  function drawZero(ctx, lit = 1, alpha = 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;

    // The light it throws.
    if (lit > 0) {
      ctx.save();
      ctx.shadowColor = `rgba(40, 130, 255, ${0.6 * lit})`;
      ctx.shadowBlur = 90 * unit(ctx);
      ctx.fillStyle = "#ffffff";
      ctx.fill(outer);
      ctx.restore();
    }

    // The counter: deep blue, brighter toward the middle.
    const core = ctx.createRadialGradient(-10, -20, 10, 0, 0, 200);
    core.addColorStop(0, lit > 0 ? `rgb(${Math.round(30 + 60 * lit)}, ${Math.round(110 + 60 * lit)}, 255)` : "#0f62f0");
    core.addColorStop(1, lit > 0 ? "#0a3cc0" : NAVY);
    ctx.fillStyle = core;
    ctx.fill(slot);

    // The face.
    const face = ctx.createLinearGradient(0, -312, 0, 312);
    face.addColorStop(0, "#ffffff");
    face.addColorStop(1, lit > 0 ? "#cfe0ff" : "#ffffff");
    ctx.fillStyle = face;
    ctx.fill(body, "evenodd");

    // A crisp inner edge where the face meets the counter, so it reads at a glance.
    ctx.save();
    ctx.clip(slot);
    ctx.lineWidth = 14;
    ctx.strokeStyle = `rgba(5, 20, 80, ${0.55})`;
    ctx.stroke(slot);
    ctx.restore();

    ctx.restore();
  }

  /** The finished mark: trail, then the 0 in front of it. */
  function drawMark(ctx, { lit = 1, trail: withTrail = true } = {}) {
    if (withTrail) drawTrail(ctx, lit);
    drawZero(ctx, lit);
  }

  /** Where the whole mark sits, for fitting it into a box. */
  const bounds = (() => {
    const xs = trail.map((s) => s.x - s.size / 2);
    return { left: Math.min(-260, ...xs), right: 250, top: -330, bottom: 330 };
  })();

  window.ZeroArt = { LEAN, PITCH, NIGHT, NAVY, at, leaning, ring, outer, slot, body, trail, tone, drawSquare, drawTrail, drawZero, drawMark, bounds };
})();
