/* Shared behaviour for every Crion page: nav, reveal, counters and 3D effects. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const small = () => innerWidth <= 720;

/* Nav */
const nav = $('#nav');
const onScroll = () => nav && nav.classList.toggle('scrolled', scrollY > 30);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const menu = $('#menu');
if (menu) {
  $('#burger').onclick = () => { menu.classList.add('open'); document.body.style.overflow = 'hidden'; };
  const shut = () => { menu.classList.remove('open'); document.body.style.overflow = ''; };
  $('#close').onclick = shut;
  $$('a', menu).forEach(a => a.addEventListener('click', shut));
}

/* Reveal + counters */
const countUp = el => {
  const end = +el.dataset.count; if (reduce) { el.textContent = end; return; }
  const t0 = performance.now(), dur = 1600;
  (function f(t) { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
};
const io = new IntersectionObserver(ens => ens.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in');
  $$('[data-count]', en.target).forEach(countUp);
  io.unobserve(en.target);
}), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
$$('.rv, .case').forEach(n => io.observe(n));

if (reduce) return;

/* 3D tilt cards (mouse / trackpad only) */
if (finePointer) {
  $$('[data-tilt]').forEach(card => {
    const max = +card.dataset.tilt || 8;
    let raf = 0;
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        card.style.setProperty('--rx', ((.5 - y) * max).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((x - .5) * max).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        card.classList.add('tilting');
      });
    });
    card.addEventListener('pointerleave', () => {
      cancelAnimationFrame(raf);
      card.classList.remove('tilting');
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
    });
  });
}

/* Layered 3D scenes that follow the pointer (desktop) or the scroll (touch) */
$$('[data-parallax]').forEach(stage => {
  const max = +stage.dataset.parallax || 10;
  let tx = 0, ty = 0, cx = 0, cy = 0, running = false;
  const tick = () => {
    cx += (tx - cx) * .08; cy += (ty - cy) * .08;
    stage.style.setProperty('--px', cx.toFixed(3)); stage.style.setProperty('--py', cy.toFixed(3));
    stage.style.transform = `rotateX(${(-cy * max).toFixed(2)}deg) rotateY(${(cx * max).toFixed(2)}deg)`;
    if (Math.abs(tx - cx) > .001 || Math.abs(ty - cy) > .001) requestAnimationFrame(tick); else running = false;
  };
  const kick = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
  if (finePointer) {
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; kick(); }, { passive: true });
  } else {
    const onS = () => {
      const r = stage.getBoundingClientRect();
      const p = (r.top + r.height / 2) / innerHeight - .5;
      ty = Math.max(-.6, Math.min(.6, p)); tx = Math.sin(scrollY / 300) * .35; kick();
    };
    addEventListener('scroll', onS, { passive: true }); onS();
  }
});

/* Scroll-linked 3D: elements tip back in space and settle as they enter */
const s3d = $$('[data-scroll3d]');
if (s3d.length) {
  let ticking = false;
  const upd = () => {
    ticking = false;
    s3d.forEach(el => {
      const r = el.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * .75)));
      const k = 1 - p;
      el.style.setProperty('--s3d', k.toFixed(3));
    });
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener('resize', upd); upd();
}

/* Rotating 3D point clouds drawn on canvas */
function shape(kind, n) {
  const pts = [];
  if (kind === 'torus') {
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2, v = Math.random() * Math.PI * 2, R = 1, r = .38;
      pts.push([(R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u)]);
    }
  } else if (kind === 'plant') {
    // a little factory: floor grid, two tanks, a stack and a block
    const add = (x, y, z) => pts.push([x, y, z]);
    for (let i = 0; i < n * .3; i++) add(Math.random() * 2.4 - 1.2, .7, Math.random() * 2.4 - 1.2);
    const cyl = (cx, cz, rr, h, m) => { for (let i = 0; i < m; i++) { const a = Math.random() * Math.PI * 2; add(cx + rr * Math.cos(a), .7 - Math.random() * h, cz + rr * Math.sin(a)); } };
    cyl(-.6, -.4, .28, 1.1, n * .2); cyl(-.05, -.55, .2, .8, n * .12); cyl(.75, .5, .07, 1.5, n * .06);
    for (let i = 0; i < n * .32; i++) {
      const f = Math.floor(Math.random() * 3), a = Math.random(), b = Math.random();
      const x0 = .25, x1 = 1.05, y0 = .7, y1 = .05, z0 = -.1, z1 = .9;
      if (f === 0) add(x0 + a * (x1 - x0), y1, z0 + b * (z1 - z0));
      else if (f === 1) add(x0 + a * (x1 - x0), y0 + b * (y1 - y0), Math.random() < .5 ? z0 : z1);
      else add(Math.random() < .5 ? x0 : x1, y0 + b * (y1 - y0), z0 + a * (z1 - z0));
    }
  } else {
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts.push([Math.cos(th) * rad, y, Math.sin(th) * rad]);
    }
  }
  return pts;
}
$$('canvas[data-cloud]').forEach(cv => {
  const ctx = cv.getContext('2d');
  const color = cv.dataset.color || '59,224,255';
  const n = small() ? +(cv.dataset.nm || 600) : +(cv.dataset.n || 1400);
  const pts = shape(cv.dataset.cloud, n);
  let w, h, dpr, visible = false, ry = 0, rx = -.35, mx = 0, my = 0;
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size(); addEventListener('resize', size);
  if (finePointer) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) requestAnimationFrame(draw); }).observe(cv);
  const scale = +(cv.dataset.scale || .36);
  function draw() {
    if (!visible) return;
    ry += .0035;
    const cy = Math.cos(ry + mx * .8), sy = Math.sin(ry + mx * .8);
    const ax = rx + my * .4, cxr = Math.cos(ax), sxr = Math.sin(ax);
    const s = Math.min(w, h) * scale, ox = w / 2, oy = h / 2, fov = 3.2;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < pts.length; i++) {
      let [x, y, z] = pts[i];
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      const y2 = y * cxr - z1 * sxr, z2 = y * sxr + z1 * cxr;
      const k = fov / (fov + z2);
      const a = Math.max(.08, Math.min(1, .65 - z2 * .45));
      ctx.fillStyle = `rgba(${color},${a.toFixed(2)})`;
      const r = Math.max(.5, 1.5 * k);
      ctx.fillRect(ox + x1 * s * k, oy + y2 * s * k, r, r);
    }
    requestAnimationFrame(draw);
  }
});
})();
