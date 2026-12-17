// Home hero: split name + ASCII decode lens. Needs gsap, ScrollTrigger, SplitText, ScrambleTextPlugin loaded first.
  gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch   = matchMedia('(hover: none)').matches;
  const hero   = document.querySelector('.hero-a');
  const first  = document.querySelector('.a-first');
  const last   = document.querySelector('.a-last');
  const photo  = document.querySelector('.a-photo');
  const motion = document.querySelector('.a-photo__motion');
  const frame  = document.querySelector('.a-photo__frame');
  const light  = document.querySelector('.a-light');
  const canvas = document.querySelector('.a-ascii');
  const reveal = document.querySelector('.a-reveal');
  const lens   = document.querySelector('.a-lens');
  if (touch) document.querySelector('[data-hint]').textContent = 'Press to reveal';
  const ctx = canvas.getContext('2d');

  const img = new Image();
  img.src = reveal.querySelector('img').getAttribute('src');
  await Promise.all([
    img.decode(),
    document.fonts.load('700 100px Unbounded'),
    document.fonts.load('300 16px Poppins'),
    document.fonts.load('500 16px Poppins')
  ]);

  /* ---------------- Surname fitted to full width ---------------- */
  function fitLast() {
    const avail = hero.clientWidth - parseFloat(getComputedStyle(last).left) * 2;
    last.style.fontSize = '100px';
    last.style.fontSize = (100 * avail / last.scrollWidth) + 'px';
    hero.style.setProperty('--last-h', last.offsetHeight + 'px');
  }

  /* ---------------- ASCII portrait, written in her name ---------------- */
  const NAME  = 'LANAGORDIIEVSKA';
  const RAMP  = ' .·:-=+*';
  const NOISE = '01<>/\\_#%@*+';
  const FACE  = { x: 0.53, y: 0.235 };          // face centre in the source photo (normalised)
  const view  = { reveal: reduced ? 1.2 : 0 };
  let W, H, dpr, fs, cw, lh, cols, rows, lum = [], glyph = [];

  function buildAscii() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = frame.offsetWidth; H = frame.offsetHeight;
    L.x = FACE.x * W; L.y = FACE.y * H;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fs = Math.max(7, Math.min(10, H / 100));
    cw = fs * 0.62; lh = fs * 1.04;
    cols = Math.floor(W / cw); rows = Math.floor(H / lh);
    const off = document.createElement('canvas');
    off.width = cols; off.height = rows;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, cols, rows);
    const d = o.getImageData(0, 0, cols, rows).data;
    lum = new Float32Array(cols * rows); glyph = new Array(cols * rows);
    let ni = 0;
    for (let n = 0; n < cols * rows; n++) {
      const k = n * 4;
      const l = Math.pow((0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]) / 255, 0.9);
      lum[n] = l;
      glyph[n] = l > 0.5 ? NAME[ni++ % NAME.length]
                         : RAMP[Math.min(RAMP.length - 1, Math.floor(l / 0.5 * RAMP.length))];
    }
  }

  /* ---------------- Lens state ---------------- */
  const L = { x: 0, y: 0, r: 0, hold: 0, open: 0, zoom: 1.07 };
  const fullR = () => Math.hypot(W, H) * 1.05;
  const lensR = () => { const o = 1 - (1 - L.hold) * (1 - L.open); return L.r + (fullR() - L.r) * o; };
  const baseR = () => Math.min(W * 0.34, 150);
  let lastDraw = 0;
  function draw(time) {
    requestAnimationFrame(draw);
    const R = lensR();

    // The reveal follows the pointer on desktop and rests on the face otherwise.
    reveal.style.setProperty('--x', L.x + 'px');
    reveal.style.setProperty('--y', L.y + 'px');
    reveal.style.setProperty('--r', R + 'px');
    reveal.style.setProperty('--zoom', L.zoom);
    lens.style.setProperty('--r', R + 'px');
    lens.style.transform = `translate(${L.x}px, ${L.y}px)`;
    lens.style.opacity = R > 4 ? Math.max(0, 1 - Math.max(L.open, L.hold) * 1.6) : 0;

    // ascii at ~30fps
    if (time - lastDraw < 33) return;
    lastDraw = time;
    ctx.clearRect(0, 0, W, H);
    if (R >= fullR() * 0.98) return;
    ctx.font = `500 ${fs}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';
    const front = view.reveal * rows;
    const inner = Math.max(0, R - 3), rim = R + 26;
    const inner2 = inner * inner, rim2 = rim * rim;
    let lastV = -1;
    for (let j = 0; j < rows; j++) {
      if (j > front + 2) break;
      const scan = j > front - 3;
      const y = j * lh, cy = y + lh / 2 - L.y, cy2 = cy * cy;
      for (let i = 0; i < cols; i++) {
        const n = j * cols + i;
        let ch = glyph[n];
        if (ch === ' ' && !scan) continue;
        const x = i * cw, cx = x + cw / 2 - L.x, d2 = cx * cx + cy2;
        if (R > 4 && d2 < inner2) continue;                      // hidden under the photo
        let v;
        if (scan) {                                              // entrance scanline
          if (ch === ' ' && Math.random() > 0.25) continue;
          ch = NOISE[(Math.random() * NOISE.length) | 0]; v = 255;
        } else if (R > 4 && d2 < rim2) {                         // decoding rim around the lens
          const t = 1 - (Math.sqrt(d2) - inner) / (rim - inner);
          if (Math.random() < 0.55 + t * 0.4) ch = NOISE[(Math.random() * NOISE.length) | 0];
          v = Math.round(110 + 145 * t);
        } else {
          if (!reduced && Math.random() < 0.003) ch = NOISE[(Math.random() * NOISE.length) | 0];
          v = Math.round(55 + lum[n] * 200);
        }
        v = v & ~7;                                              // fewer fillStyle changes
        if (v !== lastV) { ctx.fillStyle = `rgb(${v},${v},${v})`; lastV = v; }
        ctx.fillText(ch, x, y);
      }
    }
  }

  fitLast();
  buildAscii();
  L.r = baseR();
  requestAnimationFrame(draw);

  let rz;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { fitLast(); buildAscii(); L.r = baseR(); ScrollTrigger.refresh(); }, 150);
  });

  const holdOn  = () => gsap.to(L, { hold: 1, zoom: 1, duration: 1.1, ease: 'expo.out', overwrite: 'auto' });
  const holdOff = () => gsap.to(L, { hold: 0, zoom: 1.07, duration: 0.9, ease: 'expo.out', overwrite: 'auto' });
  photo.addEventListener('pointerdown', holdOn);
  window.addEventListener('pointerup', holdOff);
  window.addEventListener('pointercancel', holdOff);

  /* ---------------- Motion ---------------- */
  const splitFirst = SplitText.create(first, { type: 'chars', mask: 'chars' });
  const splitLast  = SplitText.create(last,  { type: 'chars', mask: 'chars' });
  const splitIntro = SplitText.create('.a-intro p, p.a-intro', { type: 'lines', mask: 'lines' });   // per paragraph, so the gap survives

  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: reduce)', () => { L.r = baseR(); });

  mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    document.querySelector('[data-hint]').textContent = 'Move to explore';
    const lensX = gsap.quickTo(L, 'x', { duration: 0.42, ease: 'power3.out' });
    const lensY = gsap.quickTo(L, 'y', { duration: 0.42, ease: 'power3.out' });
    const photoX = gsap.quickTo(motion, 'x', { duration: 0.9, ease: 'power3.out' });
    const photoY = gsap.quickTo(motion, 'y', { duration: 0.9, ease: 'power3.out' });
    const glow = { x: 58, y: 30 };
    const renderGlow = () => {
      light.style.setProperty('--light-x', `${glow.x}%`);
      light.style.setProperty('--light-y', `${glow.y}%`);
    };
    const lightX = gsap.quickTo(glow, 'x', { duration: 0.75, ease: 'power3.out', onUpdate: renderGlow });
    const lightY = gsap.quickTo(glow, 'y', { duration: 0.75, ease: 'power3.out', onUpdate: renderGlow });

    const rest = () => {
      lensX(FACE.x * W); lensY(FACE.y * H);
      photoX(0); photoY(0);
      lightX(58); lightY(30);
    };

    const follow = (event) => {
      const bounds = hero.getBoundingClientRect();
      const nx = gsap.utils.clamp(-1, 1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2);
      const ny = gsap.utils.clamp(-1, 1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2);
      photoX(nx * 13); photoY(ny * 9);
      lightX(58 + nx * 8); lightY(30 + ny * 7);

      const portrait = frame.getBoundingClientRect();
      if (event.clientX < portrait.left || event.clientX > portrait.right ||
          event.clientY < portrait.top || event.clientY > portrait.bottom) {
        lensX(FACE.x * W); lensY(FACE.y * H);
        return;
      }
      const scaleX = W / portrait.width;
      const scaleY = H / portrait.height;
      lensX(gsap.utils.clamp(24, W - 24, (event.clientX - portrait.left) * scaleX));
      lensY(gsap.utils.clamp(24, H - 24, (event.clientY - portrait.top) * scaleY));
    };

    hero.addEventListener('pointermove', follow, { passive: true });
    hero.addEventListener('pointerleave', rest);
    return () => {
      hero.removeEventListener('pointermove', follow);
      hero.removeEventListener('pointerleave', rest);
      gsap.killTweensOf(glow);
      gsap.set(motion, { x: 0, y: 0 });
      light.style.setProperty('--light-x', '58%');
      light.style.setProperty('--light-y', '30%');
      L.x = FACE.x * W; L.y = FACE.y * H;
    };
  });

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // The portrait starts in CSS; the code resolves and the ring joins it.
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(view, { reveal: 1.2, duration: 1.85, ease: 'power1.inOut' }, 0)
      .from(canvas, { scale: 1.035, duration: 1.85, transformOrigin: '50% 30%' }, 0)
      .from(splitFirst.chars, { yPercent: 115, duration: 1.25, stagger: 0.06 }, 0.3)
      .from(splitLast.chars,  { yPercent: 115, duration: 1.25, stagger: 0.035 }, 0.45)
      .from('.nav > *', { y: -16, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, 0.62)
      .from(splitIntro.lines, { yPercent: 100, duration: 1.05, stagger: 0.08 }, 0.82)
      .from('.a-cta > *', { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.1 }, 1.05)
      .from('.a-lens__ring, .a-lens__glow', { autoAlpha: 0, duration: 0.9 }, 0.08)
      .from('.a-lens__tag', { autoAlpha: 0, duration: 0.7 }, 1.35);
    // optional meta lines (not on every page)
    const meta = gsap.utils.toArray('[data-scramble]');
    if (meta.length) tl.from(meta, { duration: 1.2, stagger: 0.12,
      scrambleText: { text: '{original}', chars: '01<>/_#', revealDelay: 0.3, speed: 0.6 } }, 1.05);

    // The full portrait appears first; the whole composition then fades away.
    gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 } })
      .to(L, { open: 1, duration: 0.5, ease: 'power1.inOut' }, 0)
      .to('.a-first', { xPercent: 16, duration: 1, ease: 'none' }, 0)
      .to('.a-last',  { xPercent: -19, duration: 1, ease: 'none' }, 0)
      .to('.a-name', { autoAlpha: 0, duration: 0.48, ease: 'power1.in' }, 0.48)
      .to(frame, { scale: 0.9, yPercent: 5, duration: 1, ease: 'none', transformOrigin: '50% 100%' }, 0)
      .to(frame, { autoAlpha: 0, duration: 0.46, ease: 'power2.in' }, 0.54)
      .to(gsap.utils.toArray('.a-intro, .a-meta, .a-cta'), { y: -65, autoAlpha: 0, duration: 0.7, ease: 'power1.in' }, 0.12)
      .to(light, { autoAlpha: 0, duration: 0.5, ease: 'power1.in' }, 0.5);
  });
