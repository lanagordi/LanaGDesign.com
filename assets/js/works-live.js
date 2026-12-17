// Selected works — Option 2: "Live Sites".
// Needs gsap, ScrollTrigger, SplitText, ScrambleTextPlugin.
gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const section = document.querySelector('.works-live');
const items   = [...section.querySelectorAll('.wl-item')];
const win     = section.querySelector('.wl-window');
const view    = section.querySelector('.wl-view');
const shots   = [...section.querySelectorAll('.wl-shot')];
const canvas  = section.querySelector('.wl-noise');
const urlOut  = section.querySelector('[data-url]');
const countOut= section.querySelector('[data-count]');
const pctOut  = section.querySelector('[data-pct]');
const bar     = section.querySelector('.wl-progress i');
const statusOut = section.querySelector('[data-status]');
const railFill  = section.querySelector('.wl-rail i');
const more      = section.querySelector('.wl-more');
const ctx = canvas.getContext('2d');
const N = items.length;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const GLYPHS = '01<>/\\_#%@*+=LANAGORDIIEVSKA';

// glare layer
const glare = document.createElement('div');
glare.className = 'wl-glare'; glare.setAttribute('aria-hidden', 'true');
win.appendChild(glare);

let active = 0;
let triggers = [];
const ys = shots.map((s) => gsap.quickTo(s, 'y', { duration: 0.6, ease: 'power3' }));
const scales = shots.map((s) => gsap.quickTo(s, 'scale', { duration: 0.8, ease: 'power3' }));

function sizeShots() {
  const va = view.clientWidth / view.clientHeight;
  shots.forEach((s) => s.classList.toggle('is-wide', s.width / s.height >= va * 0.95));
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = view.clientWidth * dpr; canvas.height = view.clientHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// scroll the active site inside the window
function scrollShot(i, p) {
  const s = shots[i];
  const overflow = Math.max(0, s.offsetHeight - view.clientHeight);
  if (overflow > 0) ys[i](-overflow * p); else scales[i](1 + 0.08 * p);
  bar.style.height = (p * 100).toFixed(1) + '%';
  pctOut.textContent = String(Math.round(p * 100)).padStart(3, '0') + '%';
}

// glyph scanline drawn at the reveal edge while a new site decodes in
const scan = { edge: 0, on: false, dir: 1 };
function drawScan() {
  if (!scan.on) return;
  const W = view.clientWidth, H = view.clientHeight;
  ctx.clearRect(0, 0, W, H);
  const fs = 11, cw = fs * 0.62, band = 64;
  ctx.font = `500 ${fs}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'top';
  const y0 = scan.edge * H;
  for (let r = 0; r < band / fs; r++) {
    const y = scan.dir > 0 ? y0 - (r + 1) * fs : y0 + r * fs;
    const a = 1 - r / (band / fs);
    for (let x = 0; x < W; x += cw) {
      if (Math.random() > 0.55 + a * 0.4) continue;
      const v = Math.round(120 + 135 * a);
      ctx.fillStyle = `rgba(${v},${v},${v},${a})`;
      ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], x, y);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(0, y0 - 0.5, W, 1);
  requestAnimationFrame(drawScan);
}

function setActive(i, dir = 1) {
  if (i === active) return;
  const prev = active; active = i;
  const it = items[i];
  items.forEach((el, k) => el.classList.toggle('is-active', k === i));
  win.href = it.dataset.href;
  countOut.textContent = `${String(i + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
  const next = shots[i];
  next.classList.add('is-on');
  if (triggers[i]) scrollShot(i, triggers[i].progress);
  gsap.set(next, { zIndex: 2 }); gsap.set(shots[prev], { zIndex: 1 });

  if (reduced) {
    urlOut.textContent = it.dataset.domain;
    shots[prev].classList.remove('is-on');
    return;
  }
  // the "request": status blinks while the next site decodes, then settles on 200 OK
  win.classList.add('is-loading');
  gsap.to(statusOut, { duration: 0.9, scrambleText: { text: '200 OK', chars: '0123456789', revealDelay: 0.45, speed: 1 }, overwrite: true });
  gsap.to(urlOut, { duration: 0.8, scrambleText: { text: it.dataset.domain, chars: 'abcdefghijklmnopqrstuvwxyz./', speed: 0.9 }, overwrite: true });
  const from = dir > 0 ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)';
  scan.dir = dir; scan.edge = dir > 0 ? 0 : 1;
  if (!scan.on) { scan.on = true; requestAnimationFrame(drawScan); }
  gsap.timeline({ overwrite: true, onComplete: () => {
      scan.on = false; ctx.clearRect(0, 0, canvas.width, canvas.height);
      win.classList.remove('is-loading');
      shots.forEach((s, k) => { if (k !== active) s.classList.remove('is-on'); });
    } })
    .fromTo(next, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'power3.inOut' }, 0)
    .to(scan, { edge: dir > 0 ? 1 : 0, duration: 0.95, ease: 'power3.inOut' }, 0)
    .fromTo(shots[prev], { filter: 'brightness(1)' }, { filter: 'brightness(0.35)', duration: 0.95, ease: 'power2.in' }, 0)
    .set(shots[prev], { filter: 'brightness(1)' });
}

const mm = gsap.matchMedia();
mm.add('(min-width: 901px)', () => {
  sizeShots();
  shots[0].classList.add('is-on');
  items[0].classList.add('is-active');
  const onResize = () => { sizeShots(); ScrollTrigger.refresh(); };
  addEventListener('resize', onResize);

  triggers = items.map((it, i) => ScrollTrigger.create({
    trigger: it, start: 'top 55%', end: 'bottom 55%',
    onUpdate: (self) => { if (i === active) scrollShot(i, self.progress); },
  }));
  // which project is current comes from the scroll position itself, so fast jumps
  // (flick, End key, anchor links) can never leave the window on the wrong site
  let tops = [];
  triggers.push(ScrollTrigger.create({
    trigger: section.querySelector('.wl-listwrap'), start: 'top bottom', end: 'bottom top',
    onRefresh: () => { tops = items.map((it) => it.getBoundingClientRect().top + scrollY); },
    onUpdate: () => {
      const line = scrollY + innerHeight * 0.55;
      let k = 0;
      tops.forEach((t, j) => { if (t <= line) k = j; });
      if (k !== active) setActive(k, k > active ? 1 : -1);
    },
  }));

  // one rail through the list fills as you scroll from the first project to the last
  gsap.to(railFill, { scaleY: 1, ease: 'none', scrollTrigger: {
    trigger: section.querySelector('.wl-listwrap'), scrub: true,
    start: () => `top+=${innerHeight * 0.38} 55%`, end: () => `bottom-=${innerHeight * 0.38} 55%` } });

  // window: gentle 3D tilt + glare toward the cursor
  let tx, ty;
  if (!reduced) {
    tx = gsap.quickTo(win, 'rotationY', { duration: 0.9, ease: 'power3' });
    ty = gsap.quickTo(win, 'rotationX', { duration: 0.9, ease: 'power3' });
  }
  const onMove = (e) => {
    const r = win.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    win.style.setProperty('--gx', (nx + 0.5) * 100 + '%');
    win.style.setProperty('--gy', (ny + 0.5) * 100 + '%');
    if (tx) { tx(nx * 7); ty(-ny * 5); }
  };
  const onLeave = () => { if (tx) { tx(0); ty(0); } };
  win.addEventListener('pointermove', onMove);
  win.addEventListener('pointerleave', onLeave);

  if (!reduced) {
    gsap.from(win, { scrollTrigger: { trigger: section, start: 'top 70%' },
      rotationX: 18, y: 80, scale: 0.92, autoAlpha: 0, duration: 1.6, ease: 'expo.out', transformOrigin: '50% 100%' });
  }
  return () => {
    removeEventListener('resize', onResize);
    win.removeEventListener('pointermove', onMove); win.removeEventListener('pointerleave', onLeave);
    triggers.forEach((t) => t.kill());
  };
});

// ---------- mobile: each mini browser scrolls its site as it passes ----------
mm.add('(max-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
  items.forEach((it) => {
    const th = it.querySelector('.wl-thumb');
    const v = th.querySelector('.wl-thumb__view');
    const img = v.querySelector('img');
    const wide = th.classList.contains('is-wide');
    gsap.fromTo(img, { y: 0, scale: 1 }, {
      y: () => (wide ? 0 : -Math.max(0, img.offsetHeight - v.clientHeight)),
      scale: wide ? 1.12 : 1, ease: 'none',
      scrollTrigger: { trigger: v, start: 'top 85%', end: 'bottom 15%', scrub: 0.6, invalidateOnRefresh: true },
    });
  });
});

// ---------- closing row: the other projects run past; hover speeds them up ----------
if (more && !reduced) {
  const loop = gsap.to(more.querySelector('.wl-more__track'), { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
  more.addEventListener('pointerenter', () => gsap.to(loop, { timeScale: 3.5, duration: 0.8, ease: 'power2.out' }));
  more.addEventListener('pointerleave', () => gsap.to(loop, { timeScale: 1, duration: 1.2, ease: 'power2.out' }));
  gsap.from(more.querySelectorAll('.wl-more__top, .wl-more__marquee'), {
    scrollTrigger: { trigger: more, start: 'top 90%' },
    y: 40, autoAlpha: 0, duration: 1.2, stagger: 0.1, ease: 'expo.out' });
}

// ---------- entrance (all sizes) ----------
if (!reduced) {
  const split = SplitText.create(section.querySelector('.h2'), { type: 'chars', mask: 'chars' });
  const kicker = section.querySelector('.wl-kicker');
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 75%' } })
    .from(split.chars, { yPercent: 110, duration: 1.1, stagger: 0.03, ease: 'expo.out' }, 0)
    .to(kicker, { duration: 1, scrambleText: { text: kicker.textContent, chars: '01', revealDelay: 0.2, speed: 0.6 } }, 0)
    .from(section.querySelectorAll('.wl-head__side > *'), { y: 14, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: 'expo.out' }, 0.2);

  items.forEach((it) => {
    const title = it.querySelector('.wl-title a');
    const s = SplitText.create(title, { type: 'words,chars', mask: 'chars' });   // words keep long names from breaking mid-word
    gsap.timeline({ scrollTrigger: { trigger: it, start: 'top 80%' } })
      .from(it.querySelector('.wl-num'), { autoAlpha: 0, duration: 0.6 }, 0)
      .from(s.chars, { yPercent: 110, duration: 1, stagger: 0.022, ease: 'expo.out' }, 0)
      .from([it.querySelector('.wl-tags'), it.querySelector('.wl-thumb')], { y: 16, autoAlpha: 0, duration: 0.8, ease: 'expo.out' }, 0.15);
  });
}
