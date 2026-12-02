/* GSAP motion layer for the home story.
   Loads only when GSAP + ScrollTrigger arrived and the reader has not asked for reduced motion;
   otherwise the CSS reveals in index.html carry the page on their own. */
window.PVMotion = (() => {
  const ok = () => !!(window.gsap && window.ScrollTrigger) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (ok()) { gsap.registerPlugin(ScrollTrigger); document.documentElement.classList.add("gs"); }
  const E = "expo.out";
  let ctx = null;

  // play a reveal when its trigger scrolls in; on a quiet re-render, leave what is already on screen alone
  function onEnter(trigger, targets, vars, animate) {
    if (!trigger || !targets || (targets.length === 0)) return;
    if (!animate && trigger.getBoundingClientRect().top < innerHeight * .92) return;
    gsap.from(targets, Object.assign({ ease: E, duration: 1, scrollTrigger: { trigger, start: "top 88%", once: true } }, vars));
  }

  // how it works: cards rise from below and land on the deck; earlier cards shrink back and lift
  function deck(ds) {
    const cards = [...ds.querySelectorAll(".dcard")], head = ds.querySelector(".dhead");
    const tl = gsap.timeline({ scrollTrigger: { trigger: ds, start: "top top", end: "bottom bottom", scrub: .9, invalidateOnRefresh: true } });
    gsap.set(cards, { filter: "brightness(1)" });
    cards.forEach((c, i) => {
      tl.fromTo(c, { y: () => innerHeight * .95, scale: 1.18 }, { y: 0, scale: 1, ease: "power2.out", duration: 1 }, i);
      cards.slice(0, i).forEach((p, j) => { const d = i - j; tl.to(p, { scale: 1 - .125 * d, y: -38 * d, filter: `brightness(${(1 - .06 * d).toFixed(2)})`, ease: "power2.out", duration: 1 }, i); });
    });
    if (head) tl.to(head, { y: -40, autoAlpha: 0, ease: "power1.in", duration: .7 }, .15);
    tl.to({}, { duration: .3 });
  }

  function count(b) {
    const v = parseFloat(b.textContent); if (!isFinite(v) || v <= 0) return;
    const dec = /\./.test(b.textContent) ? 1 : 0, o = { v: 0 };
    b.textContent = (0).toFixed(dec);
    gsap.to(o, { v, duration: 1.6, ease: "power3.out", scrollTrigger: { trigger: b, start: "top 90%", once: true }, onUpdate: () => { b.textContent = o.v.toFixed(dec); } });
  }

  function magnet(el) {
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    const x = gsap.quickTo(el, "x", { duration: .5, ease: "power3.out" }), y = gsap.quickTo(el, "y", { duration: .5, ease: "power3.out" });
    el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .25); y((e.clientY - r.top - r.height / 2) * .35); });
    el.addEventListener("pointerleave", () => { x(0); y(0); });
  }

  function init(view, animate) {
    if (ctx) { ctx.revert(); ctx = null; }
    if (!ok()) return;
    const story = view.querySelector("#story");
    if (!story) { ScrollTrigger.refresh(); return; }
    ctx = gsap.context(() => {
      // hero: kicker, then the headline rises word by word, then the actions
      const h = story.querySelector(".hin");
      if (animate && h) {
        gsap.timeline({ defaults: { ease: E } })
          .from(h.querySelector(".kicker"), { y: 18, autoAlpha: 0, duration: .8 })
          .from(h.querySelectorAll(".hero1 .w>span"), { yPercent: 118, duration: 1.3, stagger: .07 }, "<.1")
          .from(h.querySelectorAll(".lede,.hcta>*,.mv"), { y: 22, autoAlpha: 0, duration: 1, stagger: .08 }, "<.45");
      }
      // every section heading rises out of its mask
      story.querySelectorAll(".mh:not(.hero1)").forEach(m => onEnter(m, m.querySelectorAll(".w>span"), { yPercent: 118, duration: 1.15, stagger: .055 }, animate));
      story.querySelectorAll(".lbl2").forEach(l => onEnter(l, l, { x: -14, autoAlpha: 0, duration: .8 }, animate));
      story.querySelectorAll(".split .lede,.fhead>p").forEach(l => onEnter(l, l, { y: 24, autoAlpha: 0, duration: 1, delay: .15 }, animate));
      // numbers: cards rise in a row, figures count up once seen
      const bs = story.querySelector(".bstats");
      if (bs) { onEnter(bs, bs.children, { y: 50, autoAlpha: 0, duration: 1.1, stagger: .12 }, animate); bs.querySelectorAll("b").forEach(b => { if (animate || b.getBoundingClientRect().top > innerHeight) count(b); }); }
      const fx = story.querySelector(".facts"); if (fx) onEnter(fx, fx.children, { y: 40, autoAlpha: 0, duration: 1, stagger: .1 }, animate);
      const idc = story.querySelector(".issinfo"); if (idc) { onEnter(idc, idc, { y: 40, autoAlpha: 0, duration: 1 }, animate);
        onEnter(idc, idc.querySelectorAll(".iggrid svg"), { scale: 0, autoAlpha: 0, duration: .35, stagger: .018, ease: "back.out(2)" }, animate);
        onEnter(idc, idc.querySelectorAll(".igbar i"), { scaleY: 0, duration: .3, stagger: .04, transformOrigin: "50% 100%" }, animate);
        onEnter(idc, idc.querySelectorAll(".igfire svg,.igcond li"), { y: 12, autoAlpha: 0, duration: .5, stagger: .1, delay: .6 }, animate); }
      const lp = story.querySelector(".loops"); if (lp) { onEnter(lp, lp.children, { y: 50, autoAlpha: 0, duration: 1.1, stagger: .15 }, animate); lp.querySelectorAll("ol").forEach(o => onEnter(o, o.children, { x: -12, autoAlpha: 0, duration: .6, stagger: .08, delay: .3 }, animate)); }
      const lr = story.querySelector(".lays"); if (lr) onEnter(lr, lr.children, { y: 16, autoAlpha: 0, duration: .7, stagger: .05 }, animate);
      // pinned steps
      const ds = story.querySelector(".deck"); if (ds) deck(ds);
      // map card grows into place as it arrives; the badge turns with the scroll
      const mf = story.querySelector(".hmap .mapframe");
      if (mf) {
        gsap.fromTo(mf, { scale: .9, y: 70, rotate: -1.2 }, { scale: 1, y: 0, rotate: 0, ease: "none", scrollTrigger: { trigger: mf, start: "top bottom", end: "top 35%", scrub: .8 } });
      }
      // route: dark panel opens out, step cards fall in on alternating tilts
      const dp = story.querySelector(".dpanel");
      if (dp) {
        gsap.fromTo(dp, { scale: .93, borderRadius: 64 }, { scale: 1, borderRadius: 36, ease: "none", scrollTrigger: { trigger: dp, start: "top bottom", end: "top 40%", scrub: .8 } });
        const li = dp.querySelectorAll(".rcards li");
        onEnter(dp.querySelector(".rcards"), li, { y: 70, autoAlpha: 0, duration: 1, stagger: { each: .07, grid: "auto", from: "start" } }, animate);
      }
      // questions slide up row by row
      const fl = story.querySelector(".fl"); if (fl) onEnter(fl, fl.children, { y: 34, autoAlpha: 0, duration: .9, stagger: .05 }, animate);
      // close: the button pops after the heading
      const ec = story.querySelector(".endc"); if (ec) onEnter(ec, ec.querySelectorAll(".endp li,.hcta .btn"), { scale: .85, autoAlpha: 0, duration: 1, delay: .35, stagger: .1, ease: "back.out(1.6)" }, animate);
    }, view);
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }
  return { init, on: ok };
})();
