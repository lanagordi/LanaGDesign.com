// Selected works — "The Turntable" (chosen).
// A wide ring of project slabs that turns on its own, slowly and continuously, like a film.
// Drag throws it with momentum, scrolling the page gives it a spin, and the arrows, keys or a
// click on a side slab glide it to that project. It always eases back to its cruise speed.
// Needs gsap, ScrollTrigger, SplitText, ScrambleTextPlugin.
gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const section = document.querySelector('.works-ring');
const stage   = section.querySelector('.wr-stage');
const ring    = section.querySelector('.wr-ring');
const tilt    = section.querySelector('.wr-tilt');
const plates  = [...section.querySelectorAll('.wr-plate')];
const ghost   = section.querySelector('.wr-ghost');
const ticks   = [...section.querySelectorAll('.wr-ticks i')];
const prevBtn = section.querySelector('[data-prev]');
const nextBtn = section.querySelector('[data-next]');
const foot = section.querySelector('.wr-foot');
const status = section.querySelector('[data-project-status]');
const out = {
  index: foot.querySelector('[data-index]'),
  title: foot.querySelector('[data-title]'),
  tags:  foot.querySelector('[data-tags]'),
  desc:  foot.querySelector('[data-desc]'),
  link:  foot.querySelector('[data-link]'),
  angle: foot.querySelector('[data-angle]'),
};
const N = plates.length, STEP = 360 / N;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CRUISE = reduced ? 0 : -5.5;   // degrees per second; negative = slabs drift right, with the logo strip
const DEG_PER_PX = 0.22;              // drag sensitivity
const { clamp } = gsap.utils;

const S = { angle: 0, vel: 0, mode: 'auto', hover: false, visible: true };
let R = 0, active = -1, lastDeg = -1, resume = null, suppressClick = false;
const seen = plates.map(() => ({ g: -1, b: -1 }));

// ---------- geometry: every slab is 3:2, packed close together on the ring ----------
const AR = 3 / 2;
const GAP = 1.3;   // ring radius as a multiple of slab width: lower = slabs closer together
function layout() {
  const mobile = innerWidth < 900;
  // height from the viewport, width capped so the whole ring stays about as wide as the screen
  const h = Math.round(Math.min(innerHeight * 0.4, innerWidth * (mobile ? 0.6 : 0.275) / AR, 360) / 2) * 2;
  const w = Math.round(h * AR);
  R = Math.round(w * GAP * 0.5 / Math.sin(Math.PI / N));   // same slab spacing whatever the number of projects
  section.style.setProperty('--t', (mobile ? 8 : 12) + 'px');
  plates.forEach((p, i) => {
    p.style.setProperty('--w', w + 'px');
    p.style.setProperty('--h', h + 'px');
    p.style.transform = `rotateY(${i * STEP}deg) translateZ(${R}px)`;
  });
  section.style.setProperty('--stage-h', Math.round(h * 1.12) + 'px');
  seen.forEach((s) => { s.g = s.b = -1; });
  render();
}

function render() {
  ring.style.transform = `translateZ(${-R}px) rotateY(${-S.angle}deg)`;
  plates.forEach((p, i) => {
    const c = Math.cos((i * STEP - S.angle) * Math.PI / 180);       // 1 = facing you, -1 = at the back
    const g = Math.round((1 - Math.pow(Math.max(0, c), 8)) * 100) / 100;   // colour only near the front
    const b = Math.round((0.2 + 0.8 * Math.pow((c + 1) / 2, 2.2)) * 100) / 100;
    const s = seen[i];
    if (g !== s.g) { p.style.setProperty('--g', g); s.g = g; }
    if (b !== s.b) { p.style.setProperty('--b', b); s.b = b; }
  });
  const deg = ((Math.round(S.angle) % 360) + 360) % 360;
  if (out.angle && deg !== lastDeg) { out.angle.textContent = `θ ${String(deg).padStart(3, '0')}°`; lastDeg = deg; }
  const a = ((Math.round(S.angle / STEP) % N) + N) % N;
  if (a !== active) setActive(a);
}

function setActive(i) {
  active = i;
  const d = plates[i].dataset;
  plates.forEach((p, k) => {
    p.classList.toggle('is-front', k === i);
    if (k === i) p.setAttribute('aria-current', 'true');
    else p.removeAttribute('aria-current');
  });
  ticks.forEach((t, k) => t.classList.toggle('on', k === i));
  if (out.index) out.index.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b> / ${String(N).padStart(2, '0')}`;
  out.link.href = plates[i].href;
  out.link.dataset.name = d.name;
  const preview = plates[i].hasAttribute('data-preview');
  out.link.toggleAttribute('data-preview', preview);
  if (preview) out.link.setAttribute('aria-haspopup', 'dialog');
  else out.link.removeAttribute('aria-haspopup');
  out.link.setAttribute('aria-label', preview ? `Preview ${d.name}` : `View the ${d.name} case study`);
  ghost.textContent = String(i + 1).padStart(2, '0');
  if (reduced) {
    out.title.textContent = d.name; out.tags.textContent = d.meta; if (out.desc) out.desc.textContent = d.about;
    return;
  }
  gsap.to(out.title, { duration: 0.7, scrambleText: { text: d.name, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', speed: 0.8 }, overwrite: true });
  gsap.to(out.tags,  { duration: 0.6, scrambleText: { text: d.meta, chars: '01<>/_', speed: 1 }, overwrite: true });
  if (out.desc) gsap.fromTo(out.desc, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out', overwrite: true,
    onStart: () => { out.desc.textContent = d.about; } });
  gsap.fromTo(ghost, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 0.9, ease: 'expo.out', overwrite: true });
}

// ---------- the motor: one loop, cruise speed it always returns to ----------
gsap.ticker.add((time, dt) => {
  if (!S.visible) return;
  if (S.mode === 'auto') {
    const d = Math.min(dt, 50) / 1000;
    const cruise = S.hover ? CRUISE * 0.3 : CRUISE;
    S.vel += (cruise - S.vel) * (1 - Math.exp(-d * 1.3));   // momentum fades smoothly back to cruise
    S.angle += S.vel * d;
  }
  render();
});

// glide to a project along the shortest way round, then pick the cruise back up
function go(i) {
  let target = i * STEP;
  target += Math.round((S.angle - target) / 360) * 360;
  S.mode = 'glide';
  if (resume) resume.kill();
  gsap.to(S, { angle: target, duration: reduced ? 0 : 1.3, ease: 'power3.inOut', overwrite: true,
    onComplete: () => {
      S.vel = 0;
      // Announce deliberate selections once, never the auto-rotation or scrambled letters.
      const index = (i + N) % N;
      const { name, meta } = plates[index].dataset;
      status.textContent = `${index + 1} of ${N}, ${name}, ${meta}`;
      resume = gsap.delayedCall(1.6, () => { if (S.mode === 'glide') S.mode = 'auto'; });
    } });
}
prevBtn.addEventListener('click', () => go(active - 1));
nextBtn.addEventListener('click', () => go(active + 1));
stage.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const delta = e.key === 'ArrowRight' ? 1 : -1;
  const focused = plates.indexOf(document.activeElement);
  if (focused === -1) go(active + delta);
  else plates[(focused + delta + N) % N].focus({ preventScroll: true });
});
let drag = null;
plates.forEach((p, i) => {
  p.setAttribute('aria-label', p.dataset.name);
  p.addEventListener('click', (e) => {
    if (suppressClick) { e.preventDefault(); return; }
    if (i !== active && !p.hasAttribute('data-direct')) { e.preventDefault(); go(i); }
  });
  // Keyboard focus turns the ring. Pointer focus must not move a card before click.
  p.addEventListener('focus', () => { if (!drag && i !== active) go(i); });
});

// ---------- drag: follows the pointer 1:1, lets go with momentum ----------
stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, y: e.clientY, last: e.clientX, t: performance.now(), v: 0, moved: false, id: e.pointerId };
});
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved) {
    const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
    if (dx < 6 && dy < 6) return;
    if (dy > dx) { drag = null; return; }              // a vertical swipe is a page scroll
    drag.moved = true; S.mode = 'drag';
    gsap.killTweensOf(S); if (resume) resume.kill();
    stage.classList.add('is-dragging');
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
  }
  const now = performance.now(), dt = Math.max(1, now - drag.t);
  const dA = -(e.clientX - drag.last) * DEG_PER_PX;
  S.angle += dA;
  drag.v = drag.v * 0.6 + (dA / dt) * 1000 * 0.4;      // smoothed degrees per second
  drag.last = e.clientX; drag.t = now;
});
function endDrag() {
  if (!drag) return;
  if (drag.moved) {
    S.vel = clamp(-300, 300, performance.now() - drag.t > 90 ? 0 : drag.v);   // held still = no throw
    S.mode = 'auto';
    stage.classList.remove('is-dragging');
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 60);
  }
  drag = null;
}
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

// hovering the ring slows it right down, so a project can be read and clicked
stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') S.hover = true; });
stage.addEventListener('pointerleave', () => { S.hover = false; });

// ---------- scroll: page velocity spins the ring; offscreen it rests ----------
ScrollTrigger.create({
  trigger: section, start: 'top bottom', end: 'bottom top',
  onToggle: (self) => { S.visible = self.isActive; },
  onRefresh: (self) => { S.visible = self.isActive; },
  onUpdate: (self) => {
    if (reduced || S.mode !== 'auto') return;
    S.vel = clamp(-260, 260, S.vel + clamp(-24, 24, self.getVelocity() * -0.0045));
  },
});

layout();
let rw = innerWidth, rh = innerHeight;
addEventListener('resize', () => {
  if (innerWidth === rw && Math.abs(innerHeight - rh) < 120) return;   // ignore mobile toolbar jitter
  rw = innerWidth; rh = innerHeight; layout();
});

// ---------- entrance ----------
if (!reduced) {
  const split = SplitText.create(section.querySelector('.h2'), { type: 'words,chars', mask: 'chars' });
  const kicker = section.querySelector('.wr-head .mono');
  if (kicker) gsap.to(kicker, { duration: 1, delay: 0.1, scrambleText: { text: kicker.textContent, chars: '01', revealDelay: 0.2, speed: 0.6 },
    scrollTrigger: { trigger: section, start: 'top 75%' } });
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 75%' } })
    .from(split.chars, { yPercent: 110, duration: 1.1, stagger: 0.03, ease: 'expo.out' }, 0)
    // fade the perspective stage, not the 3D group: opacity on a preserve-3d element flattens it
    // Keep links in the tab order before the scroll-triggered fade starts.
    .from(stage, { opacity: 0, duration: 1.2, ease: 'power2.out' }, 0.1)
    .from(tilt, { rotationX: 24, scale: 0.8, y: 80, duration: 1.8, ease: 'expo.out' }, 0.1)
    .from(ghost, { autoAlpha: 0, duration: 1.4 }, 0.4)
    .from(section.querySelectorAll('.wr-foot > *'), { y: 24, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out' }, 0.5);
}
