// Logo strip: an endless line of logos drifting to the right at a steady pace.
// Scrolling the page gives it a short push; hovering slows it so a logo can be read.
// Needs gsap and ScrollTrigger.
gsap.registerPlugin(ScrollTrigger);

const section = document.querySelector('.logos');
const track   = section.querySelector('.logos__track');
const set     = section.querySelector('.logos__set');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = 55; // px per second

let loop = null;
let boost = 0, base = 1;

// enough copies of the set to cover the screen plus one set of travel
function build() {
  section.querySelectorAll('.logos__set[data-clone]').forEach((c) => c.remove());
  const w = set.offsetWidth;
  if (!w) return;
  const copies = Math.ceil(innerWidth / w) + 1;
  for (let i = 0; i < copies; i++) {
    const c = set.cloneNode(true);
    c.dataset.clone = ''; c.setAttribute('aria-hidden', 'true');
    c.querySelectorAll('img').forEach((img) => { img.alt = ''; img.loading = 'eager'; });
    track.appendChild(c);
  }
  if (loop) loop.kill();
  if (reduced) { gsap.set(track, { x: -w * 0.5 }); return; }
  // moving right: start one set to the left and slide to 0, then repeat seamlessly
  loop = gsap.fromTo(track, { x: -w }, { x: 0, duration: w / SPEED, ease: 'none', repeat: -1 });
}

// wait for the logos to have a size before measuring
await Promise.all([...set.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
build();
let rw = innerWidth;
addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 40) { rw = innerWidth; build(); } });

if (!reduced) {
  let baseTarget = 1;
  section.addEventListener('pointerenter', () => { baseTarget = 0.3; });
  section.addEventListener('pointerleave', () => { baseTarget = 1; });
  ScrollTrigger.create({
    trigger: section, start: 'top bottom', end: 'bottom top',
    onUpdate: (self) => { boost = Math.min(Math.abs(self.getVelocity()) / 260, 6); },
  });
  gsap.ticker.add(() => {
    base += (baseTarget - base) * 0.06;
    boost *= 0.93;
    if (loop) loop.timeScale(base + boost);
  });

  gsap.from(section.querySelector('.logos__viewport'), {
    scrollTrigger: { trigger: section, start: 'top 90%' },
    autoAlpha: 0, y: 30, duration: 1.4, ease: 'expo.out',
  });
}
