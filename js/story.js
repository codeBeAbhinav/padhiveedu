/* Home scroll story: hero card that eases back, a pinned heading with stacking cards,
   a route line that fills with scroll, and a field of waste that rises where the cursor goes. */
window.PVStory = (() => {
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0, bound = false, litter = null;

  function frame() {
    raf = 0;
    const root = document.getElementById("story"); if (!root) return;
    const vh = innerHeight;
    // hero card eases back as it leaves
    const hero = root.querySelector(".hcard");
    if (hero) {
      const r = hero.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      hero.style.setProperty("--hp", p.toFixed(3));
    }
    // pinned feature panel: scroll moves through the steps, the tab fills as you go
    const fs = root.querySelector(".feat");
    if (fs && !document.documentElement.classList.contains("gs")) {
      const r = fs.getBoundingClientRect(), n = +getComputedStyle(fs).getPropertyValue("--n") || 4;
      const span = Math.max(1, r.height - vh);
      const p = Math.min(.9999, Math.max(0, -r.top / span));
      const act = Math.floor(p * n), local = p * n - act;
      if (fs.dataset.act !== String(act)) {
        fs.dataset.act = act;
        fs.querySelectorAll(".fv,.ft").forEach(e => e.classList.toggle("on", +e.dataset.i === act));
        fs.querySelectorAll("[data-ftab]").forEach(b => b.setAttribute("aria-selected", String(+b.dataset.ftab === act)));
        const tb = fs.querySelector(`[data-ftab="${act}"]`), tc = tb && tb.parentElement; if (tc && tc.scrollWidth > tc.clientWidth) tc.scrollTo({ left: tb.offsetLeft - tc.clientWidth / 2 + tb.offsetWidth / 2, behavior: reduce() ? "auto" : "smooth" });
      }
      fs.querySelectorAll("[data-ftab]").forEach(b => { const k = +b.dataset.ftab; b.style.setProperty("--tp", k < act ? 1 : k > act ? 0 : local.toFixed(3)); });
    }
    // statement words light up one by one
    const lp = root.querySelector(".litp");
    if (lp) { const r = lp.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (vh * .78 - r.top) / Math.max(1, r.height + vh * .2))); const ws = lp.children; const n = Math.round(p * ws.length); for (let i = 0; i < ws.length; i++) { ws[i].classList.toggle("on", i < n); } }
    // route line fills as you read down it
    root.querySelectorAll(".sroute").forEach(l => {
      const r = l.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * .62 - r.top) / Math.max(1, r.height)));
      l.style.setProperty("--fill", (p * 100).toFixed(1) + "%");
      l.querySelectorAll("li").forEach(li => li.classList.toggle("lit", li.getBoundingClientRect().top < vh * .62));
    });
  }
  const want = () => { if (!raf) raf = requestAnimationFrame(frame); };

  /* ---------- waste field ---------- */
  const SHAPES = [
    c => { // tied garbage bag
      c.beginPath(); c.moveTo(-6, -2); c.quadraticCurveTo(-9, 9, 0, 9); c.quadraticCurveTo(9, 9, 6, -2); c.quadraticCurveTo(0, -4.5, -6, -2); c.fill();
      c.beginPath(); c.moveTo(-2.4, -3.4); c.lineTo(-3.5, -8); c.lineTo(0, -5.5); c.lineTo(3.5, -8); c.lineTo(2.4, -3.4); c.fill();
    },
    c => { c.fillRect(-3, -4, 6, 12); c.fillRect(-1.5, -8, 3, 4.5); }, // bottle
    c => { c.beginPath(); c.roundRect ? c.roundRect(-4, -6, 8, 12, 2) : c.rect(-4, -6, 8, 12); c.fill(); }, // can
    c => { c.beginPath(); c.moveTo(-6, -3); c.lineTo(-2, -6); c.lineTo(3, -5); c.lineTo(6, -1); c.lineTo(4, 5); c.lineTo(-1, 6); c.lineTo(-6, 3); c.closePath(); c.fill(); }, // crumpled paper
    c => { c.beginPath(); c.moveTo(-5, -5); c.lineTo(5, -5); c.lineTo(3.5, 7); c.lineTo(-3.5, 7); c.closePath(); c.fill(); }, // cup
    c => { c.beginPath(); c.moveTo(-7, 2); c.quadraticCurveTo(0, -9, 7, 2); c.quadraticCurveTo(0, -3, -7, 2); c.fill(); } // peel
  ];
  function startLitter(cv) {
    stopLitter();
    const ctx = cv.getContext("2d"); if (!ctx) return;
    const host = cv.parentElement; let W = 0, H = 0, cells = [];
    const st = { x: -999, y: -999, live: false, t: 0, vis: true, id: 0 };
    const size = () => {
      const r = host.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = W < 600 ? 30 : 36; cells = [];
      for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; const f = h - Math.floor(h); cells.push({ x, y, s: Math.floor(f * SHAPES.length), r: (f - .5) * 1.6, j: f }); }
    };
    const draw = () => {
      st.t += 1;
      if (!st.live) { const a = st.t / 140; st.x = W * (.5 + .34 * Math.sin(a)); st.y = H * (.55 + .28 * Math.sin(a * 1.7)); }
      ctx.clearRect(0, 0, W, H);
      for (const c of cells) {
        const d = Math.hypot(c.x - st.x, c.y - st.y); const f = Math.max(0, 1 - d / 150); const e = f * f * (3 - 2 * f);
        const sc = .5 + e * .75, al = .07 + e * .6;
        ctx.save(); ctx.translate(c.x, c.y - e * 4); ctx.rotate(c.r + e * .5 * (c.j - .5)); ctx.scale(sc, sc);
        ctx.fillStyle = e > .45 ? `rgba(221,76,34,${al})` : `rgba(28,28,26,${al})`;
        SHAPES[c.s](ctx); ctx.restore();
      }
      if (st.vis && !reduce()) st.id = requestAnimationFrame(draw);
    };
    const move = e => { const r = cv.getBoundingClientRect(); st.x = e.clientX - r.left; st.y = e.clientY - r.top; st.live = true; };
    const leave = () => { st.live = false; };
    host.addEventListener("pointermove", move); host.addEventListener("pointerdown", move); host.addEventListener("pointerleave", leave);
    const ro = new ResizeObserver(() => { size(); if (reduce()) draw(); }); ro.observe(host);
    const io = new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !st.vis) { st.vis = true; draw(); } else if (!v) { st.vis = false; cancelAnimationFrame(st.id); } }); io.observe(host);
    size(); draw();
    litter = { stop() { cancelAnimationFrame(st.id); st.vis = false; ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerdown", move); host.removeEventListener("pointerleave", leave); } };
  }
  function stopLitter() { if (litter) { litter.stop(); litter = null; } }

  /* ---------- taped marquees: drift on their own, run faster with scroll ---------- */
  let tapeRaf = 0, tapeOff = new WeakMap(), lastY = scrollY, boost = 0;
  function tapeLoop() {
    tapeRaf = 0;
    const tr = document.querySelectorAll("#story .trk"); if (!tr.length) return;
    const dy = scrollY - lastY; lastY = scrollY; boost = boost * .9 + Math.abs(dy) * .12;
    tr.forEach(el => {
      const seq = el.firstElementChild; const w = seq ? seq.getBoundingClientRect().width : 0; if (!w) return;
      const dir = +el.dataset.dir || -1, sp = +el.dataset.sp || .6;
      let o = (tapeOff.get(el) || 0) + (sp + boost * sp) * (dy >= 0 ? 1 : -1);
      o = ((o % w) + w) % w; tapeOff.set(el, o);
      el.style.transform = `translate3d(${dir < 0 ? -o : o - w}px,0,0)`;
    });
    if (!reduce()) tapeRaf = requestAnimationFrame(tapeLoop);
  }
  function init() {
    if (!tapeRaf && !reduce()) tapeRaf = requestAnimationFrame(tapeLoop);
    const root = document.getElementById("story");
    if (!root) { stopLitter(); return; }
    if (!bound) {
      addEventListener("scroll", want, { passive: true }); addEventListener("resize", want); bound = true;
      // a tab jumps to the middle of its step in the pinned panel
      document.addEventListener("click", e => {
        const b = e.target.closest("[data-ftab]"); if (!b) return;
        const fs = b.closest(".feat"); const n = +getComputedStyle(fs).getPropertyValue("--n") || 4;
        const top = fs.getBoundingClientRect().top + scrollY, span = fs.offsetHeight - innerHeight;
        scrollTo({ top: top + span * (+b.dataset.ftab + .35) / n, behavior: reduce() ? "auto" : "smooth" });
      });
    }
    const cv = root.querySelector("canvas.litter");
    if (cv && (!litter || !cv.dataset.on)) { cv.dataset.on = "1"; startLitter(cv); }
    frame();
  }
  return { init, stop: stopLitter };
})();
