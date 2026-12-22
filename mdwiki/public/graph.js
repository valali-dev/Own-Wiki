// Graph view: all pages as a star map, linked by their [[links]] (GUIDE.md section 25). Loaded by index.html, used by showGraph() in app.js.
// Own small force layout on a canvas, no library. The start positions are always the same (no random numbers), so the map looks
// the same every time; positions are kept in "memory" between two calls.
window.WikiGraph = (function () {
  "use strict";
  // nodes: [{ id, name, info, group }], links: [[id, id]], memory: object that keeps positions and zoom
  // colors: { group: css colour }, look: { fg, bg, muted, accent, font }, inset: free space on the left for the panel
  function create(canvas, { nodes, links, memory, colors, look, inset, marked, onOpen, label }) {
    const g = canvas.getContext("2d");
    const pos = (memory.pos = memory.pos || new Map());
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const groups = [...new Set(nodes.map((n) => n.group))];
    const N = nodes.length;
    const ring = groups.length > 1 ? 90 + 26 * Math.sqrt(N) : 0; // the groups start around a circle
    const center = groups.map((_, i) => ({ x: Math.cos((i / groups.length) * 6.283 - 1.57) * ring, y: Math.sin((i / groups.length) * 6.283 - 1.57) * ring }));
    const seen = groups.map(() => 0);
    let fresh = 0;
    const P = nodes.map((n) => {
      const gi = groups.indexOf(n.group);
      const k = seen[gi]++;
      const old = pos.get(n.id);
      if (!old) fresh++;
      const r = 24 * Math.sqrt(k + 0.5);
      return { n, gi, x: old ? old.x : center[gi].x + Math.cos(k * 2.4) * r, y: old ? old.y : center[gi].y + Math.sin(k * 2.4) * r, vx: 0, vy: 0, near: new Set(), on: true };
    });
    const at = new Map(P.map((p) => [p.n.id, p]));
    const L = [];
    for (const [a, b] of links) {
      const p = at.get(a),
        q = at.get(b);
      if (!p || !q || p === q || p.near.has(q)) continue; // both directions are one line
      p.near.add(q);
      q.near.add(p);
      L.push([p, q]);
    }
    for (const p of P) p.r = 4.5 + Math.min(11, 2.3 * Math.sqrt(p.near.size));
    let heat = fresh ? 1 : 0.02; // how much still moves
    let W = 0, H = 0, hover = null, drag = null, frame = 0, dead = false;
    let view = memory.view || null; // { x, y, z }: middle of the window in map coordinates, zoom
    let follow = !view; // keep everything in the window until the user moves the map

    // ---- Layout ----
    function tick() {
      const push = 2600 * heat;
      for (let i = 0; i < N; i++) {
        const a = P[i];
        for (let j = i + 1; j < N; j++) {
          const b = P[j];
          let dx = a.x - b.x,
            dy = a.y - b.y,
            d2 = dx * dx + dy * dy;
          if (d2 > 160000) continue;
          if (d2 < 1) (dx = ((i * 7) % 5) - 2.1), (dy = ((j * 5) % 7) - 3.1), (d2 = 25);
          const f = push / (d2 + 60) / Math.sqrt(d2);
          a.vx += dx * f;
          a.vy += dy * f;
          b.vx -= dx * f;
          b.vy -= dy * f;
        }
      }
      for (const [a, b] of L) {
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy) || 1;
        const f = ((d - 75) / d) * 0.09 * heat;
        const share = a.near.size / (a.near.size + b.near.size); // well connected pages move less
        a.vx += dx * f * (1 - share) * 2;
        a.vy += dy * f * (1 - share) * 2;
        b.vx -= dx * f * share * 2;
        b.vy -= dy * f * share * 2;
      }
      const mid = groups.map(() => ({ x: 0, y: 0, n: 0 }));
      for (const p of P) (mid[p.gi].x += p.x), (mid[p.gi].y += p.y), mid[p.gi].n++;
      for (const p of P) {
        const m = mid[p.gi];
        p.vx += ((m.x / m.n - p.x) * 0.018 - p.x * 0.012) * heat; // together with its group, and all towards the middle
        p.vy += ((m.y / m.n - p.y) * 0.018 - p.y * 0.012) * heat;
        p.vx *= 0.6;
        p.vy *= 0.6;
        if (drag && drag.p === p) p.vx = p.vy = 0;
        p.x += p.vx;
        p.y += p.vy;
      }
      heat *= 0.985;
    }
    function fitView() {
      if (!P.length) return { x: 0, y: 0, z: 1 };
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const p of P) (x0 = Math.min(x0, p.x)), (x1 = Math.max(x1, p.x)), (y0 = Math.min(y0, p.y)), (y1 = Math.max(y1, p.y));
      const left = W > 700 ? inset : 0;
      const z = Math.min(1.8, Math.max(0.1, Math.min((W - left - 130) / (x1 - x0 + 1), (H - 90) / (y1 - y0 + 1))));
      return { x: (x0 + x1) / 2 - left / 2 / z, y: (y0 + y1) / 2 - 6 / z, z };
    }
    const toScreen = (p) => [(p.x - view.x) * view.z + W / 2, (p.y - view.y) * view.z + H / 2];
    const toMap = (sx, sy) => [(sx - W / 2) / view.z + view.x, (sy - H / 2) / view.z + view.y];

    // ---- Drawing ----
    function draw() {
      const dpr = window.devicePixelRatio || 1;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const focus = drag && drag.p ? drag.p : hover;
      const lit = (p) => (focus ? p === focus || focus.near.has(p) : p.on);
      const size = Math.max(0.55, Math.min(1.5, Math.sqrt(view.z)));
      for (const strong of [false, true]) {
        g.strokeStyle = strong ? look.accent : look.muted;
        g.globalAlpha = strong ? 0.9 : focus ? 0.13 : 0.42;
        g.lineWidth = strong ? 1.8 : 1.1;
        g.beginPath();
        for (const [a, b] of L) {
          const isStrong = !!focus && (a === focus || b === focus);
          if (isStrong !== strong || (!focus && !(a.on && b.on))) continue;
          g.moveTo(...toScreen(a));
          g.lineTo(...toScreen(b));
        }
        g.stroke();
      }
      const order = [...P].sort((a, b) => a.near.size - b.near.size);
      for (const p of order) {
        const [x, y] = toScreen(p);
        if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
        const r = p.r * size;
        const a = lit(p) ? 1 : 0.13;
        g.fillStyle = colors[p.n.group];
        g.globalAlpha = 0.2 * a;
        g.beginPath();
        g.arc(x, y, r * 1.9 + 1, 0, 6.3);
        g.fill();
        g.globalAlpha = a;
        g.beginPath();
        g.arc(x, y, r, 0, 6.3);
        g.fill();
        if (p.n.id === marked || p === focus) {
          g.strokeStyle = p === focus ? look.accent : look.fg;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(x, y, r + 4.5, 0, 6.3);
          g.stroke();
        }
      }
      // Names: the important ones first, a name that would cover another one is left out
      g.textAlign = "center";
      g.textBaseline = "top";
      g.lineJoin = "round";
      const taken = [];
      const byNeed = order.reverse().sort((a, b) => (b === focus) - (a === focus) || lit(b) - lit(a));
      for (const p of byNeed) {
        if (!lit(p)) break;
        const [x, y] = toScreen(p);
        if (x < -80 || y < -30 || x > W + 80 || y > H + 10) continue;
        const px = p === focus ? 15 : 12.5;
        g.font = `${p === focus ? 600 : 400} ${px}px ${look.font}`;
        const text = p.n.name.length > 34 && p !== focus ? p.n.name.slice(0, 32) + "…" : p.n.name;
        const w = g.measureText(text).width / 2 + 3;
        const top = y + p.r * size + 5;
        const box = [x - w, top, x + w, top + px + 3];
        if (p !== focus && taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue;
        taken.push(box);
        g.globalAlpha = 1;
        g.strokeStyle = look.bg;
        g.lineWidth = 4;
        g.strokeText(text, x, top);
        g.fillStyle = look.fg;
        g.fillText(text, x, top);
        if (p === focus && p.n.info) {
          g.font = `400 12px ${look.font}`;
          g.strokeText(p.n.info, x, top + 19);
          g.fillStyle = look.muted;
          g.fillText(p.n.info, x, top + 19);
          taken.push([x - g.measureText(p.n.info).width / 2, top + 17, x + g.measureText(p.n.info).width / 2, top + 34]);
        }
      }
      g.globalAlpha = 1;
    }
    function loop() {
      frame = 0;
      if (dead) return;
      if (!canvas.isConnected) return destroy();
      if (heat > 0.012) tick();
      if (follow) view = fitView();
      draw();
      remember();
      if (heat > 0.012) wake();
    }
    const wake = () => {
      if (!frame && !dead) frame = requestAnimationFrame(loop);
    };
    function remember() {
      for (const p of P) pos.set(p.n.id, { x: p.x, y: p.y });
      memory.view = follow ? null : view;
    }
    function resize() {
      const r = canvas.parentElement.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = window.devicePixelRatio || 1;
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      if (!view) view = fitView();
      wake();
    }

    // ---- Mouse and touch ----
    const here = (e) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    function hit(sx, sy, extra = 6) {
      let best = null,
        near = Infinity;
      const size = Math.max(0.55, Math.min(1.5, Math.sqrt(view.z)));
      for (const p of P) {
        const [x, y] = toScreen(p);
        const d = Math.hypot(x - sx, y - sy) - p.r * size;
        if (d < extra && d < near) (best = p), (near = d);
      }
      return best;
    }
    function zoomAt(sx, sy, factor) {
      const [mx, my] = toMap(sx, sy);
      const z = Math.min(5, Math.max(0.08, view.z * factor));
      view = { z, x: mx - (sx - W / 2) / z, y: my - (sy - H / 2) / z };
      follow = false;
      wake();
    }
    const fingers = new Map();
    let pinch = 0;
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      canvas.setPointerCapture(e.pointerId);
      const s = here(e);
      fingers.set(e.pointerId, s);
      if (fingers.size === 2) {
        const [a, b] = [...fingers.values()];
        pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
        drag = null;
        return;
      }
      const p = hit(...s, e.pointerType === "touch" ? 16 : 6);
      drag = { p, s, from: s, view: { ...view }, moved: false };
    });
    canvas.addEventListener("pointermove", (e) => {
      const s = here(e);
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, s);
      if (fingers.size === 2) {
        const [a, b] = [...fingers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / (pinch || d));
        pinch = d;
        return;
      }
      if (drag) {
        if (!drag.moved && Math.hypot(s[0] - drag.from[0], s[1] - drag.from[1]) < 4) return;
        drag.moved = true;
        follow = false;
        if (drag.p) {
          [drag.p.x, drag.p.y] = toMap(...s);
          heat = Math.max(heat, calm ? 0 : 0.25);
        } else view = { z: view.z, x: drag.view.x - (s[0] - drag.from[0]) / view.z, y: drag.view.y - (s[1] - drag.from[1]) / view.z };
        canvas.style.cursor = "grabbing";
        return wake();
      }
      const p = e.pointerType === "touch" ? null : hit(...s);
      if (p !== hover) {
        hover = p;
        canvas.style.cursor = p ? "pointer" : "grab";
        wake();
      }
    });
    const up = (e) => {
      fingers.delete(e.pointerId);
      const d = drag;
      drag = null;
      canvas.style.cursor = hover ? "pointer" : "grab";
      wake();
      if (e.type === "pointerup" && d && d.p && !d.moved) onOpen(d.p.n.id);
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", () => {
      if (!hover) return;
      hover = null;
      wake();
    });
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        zoomAt(...here(e), Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)));
      },
      { passive: false },
    );
    const watch = new ResizeObserver(resize);
    watch.observe(canvas.parentElement);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", label);
    canvas.style.cursor = "grab";
    function destroy() {
      dead = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
    }
    // Most of the movement happens before the first picture; with "reduce motion" all of it
    for (let i = 0; fresh && heat > 0.012 && i < (calm ? 400 : N > 600 ? 20 : 70); i++) tick();
    if (calm) heat = 0;
    resize();
    return {
      destroy,
      // Show only pages for which test(node) is true, the others are faded
      filter(test) {
        for (const p of P) p.on = test(p.n);
        wake();
      },
      zoom: (factor) => zoomAt(W / 2 + (W > 700 ? inset / 2 : 0), H / 2, factor),
      fit() {
        follow = true;
        wake();
      },
      links: L.length,
      // For tests: where is a page on the screen?
      where: (id) => at.has(id) && view && toScreen(at.get(id)),
    };
  }
  return { create };
})();
