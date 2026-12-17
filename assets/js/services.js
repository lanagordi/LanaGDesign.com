// Services & Expertise. Needs gsap, ScrollTrigger, SplitText, ScrambleTextPlugin.
// Entrance: lines draw, numbers decode, title words rise, descriptions focus in.
// Scroll: titles slide in from alternating sides and lean with scroll speed.
// Mouse: direction-aware fill and letter roll.
// Touch: the row crossing the middle of the screen lights up.
gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const section = document.querySelector('.svc');
if (section) {
  await document.fonts.ready;
  const list = section.querySelector('.svc-list');
  const rows = [...section.querySelectorAll('.svc-row')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---- title words → masked letter rolls (two stacked copies per word) ----
  let n = 0;
  rows.forEach((row) => {
    const name = row.querySelector('.svc-row__name');
    const text = name.textContent.trim();
    const word = (w) => {
      const letters = (cls) => `<span class="${cls}" aria-hidden="true">` +
        [...w].map((c) => `<span class="ch" style="--i:${n++}">${c}</span>`).join('') + '</span>';
      const start = n;
      const a = letters('roll__a'); n = start; const b = letters('roll__b');
      return `<span class="svc-w"><span class="roll">${a}${b}</span></span>`;
    };
    name.innerHTML = text.split(' ').map((w) => { const h = word(w); return h; }).join(' ') +
      `<span class="sr-only">${text}</span>`;
    n = 0;
  });

  // ---- fill from a side ----
  const fills = rows.map((r) => r.querySelector('.svc-row__fill'));
  const lit = new Set();
  function on(i, fromTop) {
    const row = rows[i];
    if (lit.has(i)) return;
    lit.add(i);
    row.classList.add('is-on');
    list.classList.add('has-on');
    gsap.set(fills[i], { transformOrigin: fromTop ? '50% 0%' : '50% 100%' });
    gsap.to(fills[i], { scaleY: 1, duration: reduced ? 0 : 0.6, ease: 'expo.out', overwrite: true });
  }
  function off(i, toTop) {
    if (!lit.has(i)) return;
    lit.delete(i);
    rows[i].classList.remove('is-on');
    if (!lit.size) list.classList.remove('has-on');
    gsap.set(fills[i], { transformOrigin: toTop ? '50% 0%' : '50% 100%' });
    gsap.to(fills[i], { scaleY: 0, duration: reduced ? 0 : 0.5, ease: 'expo.out', overwrite: true });
  }
  const above = (e, el) => { const r = el.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; };

  if (mouse) {
    rows.forEach((row, i) => {
      const hit = row.querySelector('.svc-row__in');
      hit.addEventListener('pointerenter', (e) => on(i, above(e, hit)));
      hit.addEventListener('pointerleave', (e) => off(i, above(e, hit)));
      hit.addEventListener('focus', () => { on(i, true); });
      hit.addEventListener('blur', () => { off(i, false); });
    });
  } else {
    // ---- touch: the row at the middle of the screen is the lit one ----
    rows.forEach((row, i) => ScrollTrigger.create({
      trigger: row, start: 'top 58%', end: 'bottom 58%',
      onToggle: (self) => (self.isActive ? on(i, self.direction > 0) : off(i, self.direction < 0)),
    }));
  }

  if (!reduced) {
    // ---- heading ----
    const title = SplitText.create('.svc-title', { type: 'words,chars', mask: 'chars' });
    const count = section.querySelector('.svc-count');
    gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 75%' }, defaults: { ease: 'expo.out' } })
      .from(title.chars, { yPercent: 115, duration: 1.3, stagger: 0.025 }, 0)
      .to(count, { duration: 1.2, scrambleText: { text: count.textContent, chars: '01<>/_', revealDelay: 0.3, speed: 0.6 } }, 0.2);

    // ---- each row: line draws, number decodes, words rise, description focuses, arrow spins in ----
    rows.forEach((row, i) => {
      const num = row.querySelector('.svc-row__num');
      const lines = row.querySelectorAll('.svc-row__line');
      gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%' }, defaults: { ease: 'expo.out' } })
        .fromTo(lines, { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'expo.inOut' }, 0)
        .to(num, { duration: 1, scrambleText: { text: num.textContent, chars: '0123456789', speed: 0.5 } }, 0.15)
        .from(row.querySelectorAll('.svc-w > .roll'), { yPercent: 110, duration: 1.2, stagger: 0.06 }, 0.25)
        .from(row.querySelector('.svc-row__desc'), { autoAlpha: 0, y: 14, filter: 'blur(8px)', duration: 1.2, clearProps: 'filter' }, 0.4)
        .from(row.querySelector('.svc-row__arrow'), { scale: 0, rotation: -120, duration: 1.1, ease: 'back.out(1.7)' }, 0.5);

      // titles glide in from alternating sides as the row comes up the screen
      gsap.fromTo(row.querySelector('.svc-row__slide'), { x: () => (i % 2 ? 1 : -1) * innerWidth * 0.09 }, {
        x: 0, ease: 'none', immediateRender: true,
        scrollTrigger: { trigger: row, start: 'top bottom', end: 'top 78%', scrub: 0.8, invalidateOnRefresh: true },
      });
    });

    // ---- titles lean with scroll speed, then settle ----
    const slides = section.querySelectorAll('.svc-row__slide');
    const lean = { v: 0 };
    const apply = () => gsap.set(slides, { skewX: lean.v });
    ScrollTrigger.create({
      trigger: section, start: 'top bottom', end: 'bottom top',
      onUpdate: (self) => {
        const v = gsap.utils.clamp(-9, 9, self.getVelocity() / -260);
        if (Math.abs(v) > Math.abs(lean.v)) {
          lean.v = v;
          gsap.to(lean, { v: 0, duration: 0.9, ease: 'power3', overwrite: true, onUpdate: apply });
        }
      },
    });
  }
}
