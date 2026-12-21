// Top bar + sidebar menu. Needs gsap.
// Open: the page behind blurs and dims, the dark panel slides in from the right, the links follow
// one after another, the dividers draw from the right, the contact block rises, and the LanaG logo
// builds itself stroke by stroke on the blurred side. Esc, the burger or a click outside closes it.
// The bar hides while scrolling down and returns on the way up.
const nav    = document.querySelector('.nav');
const burger = document.querySelector('.burger');
const menu   = document.querySelector('.menu');
const panel  = menu.querySelector('.menu__panel');
// The toggle lives in the header, outside the drawer. Keep both available.
const background = document.querySelectorAll('body > main, body > footer, .nav__logo');
const burgerLabel = burger.querySelector('.sr-only');
const veil   = menu.querySelector('.menu__veil');
const brand  = menu.querySelector('.menu__brand');
const logo   = brand.querySelector('.menu__logo');
const strokes = [...logo.querySelectorAll('path')];
const tag    = brand.querySelector('.menu__tag');

// Resolve from the shared module so the shortcut also works on nested case studies.
const projectsItem = menu.querySelector('.menu__count')?.closest('li');
if (projectsItem) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'menu__link menu__case';
  link.href = new URL('../../projects/gem/', import.meta.url);
  link.innerHTML = '<span class="menu__text">GEM Dance Company</span>';
  item.append(link);
  projectsItem.after(item);
}

const links  = [...menu.querySelectorAll('.menu__link')];
const rules  = [...menu.querySelectorAll('.menu__rule')];
const topLabel = menu.querySelector('.menu__top .menu__label');
const rising = [...menu.querySelectorAll('.menu__mid .menu__label, .menu__mailrow, .menu__place, .menu__social li, .menu__foot > *')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- letter roll: two copies of each label, split into letters ----
links.forEach((a) => {
  const label = a.querySelector('.menu__text');
  const text = label.textContent.trim();
  const letters = (cls) => `<span class="${cls}" aria-hidden="true">` +
    [...text].map((c, i) => `<span class="ch" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('') + '</span>';
  label.innerHTML = `<span class="roll">${letters('roll__a')}${letters('roll__b')}</span><span class="sr-only">${text}</span>`;
});

// ---- Tel Aviv clock ----
const clock = menu.querySelector('[data-clock]');
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hour12: true });
const tick = () => { clock.textContent = fmt.format(new Date()); };
let clockTimer = null;

// ---- email options: copy / open mail app ----
const plus = menu.querySelector('.menu__plus');
const pop  = menu.querySelector('.menu__pop');
const copyBtn = pop.querySelector('[data-copy]');
const copyLabel = pop.querySelector('[data-copy-label]');
function togglePop(show = plus.getAttribute('aria-expanded') !== 'true') {
  plus.setAttribute('aria-expanded', String(show));
  pop.inert = !show;
  if (show) {
    pop.hidden = false;
    if (!reduced) gsap.fromTo(pop, { autoAlpha: 0, y: 8, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: 'expo.out', overwrite: true });
  } else if (!pop.hidden) {
    if (pop.contains(document.activeElement)) plus.focus({ preventScroll: true });
    if (reduced) { pop.hidden = true; return; }
    gsap.to(pop, { autoAlpha: 0, y: 6, scale: 0.96, duration: 0.25, ease: 'power2.in', overwrite: true, onComplete: () => { pop.hidden = true; } });
  }
}
plus.addEventListener('click', (e) => { e.stopPropagation(); togglePop(); });
copyBtn.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(copyBtn.dataset.copy); copyLabel.textContent = 'Copied'; }
  catch { copyLabel.textContent = copyBtn.dataset.copy; }
  setTimeout(() => { copyLabel.textContent = 'Copy email'; togglePop(false); }, 1400);
});
document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== plus) togglePop(false); });

// ---- open / close ----
let open = false, tl = null;

function openMenu() {
  if (open) return;
  open = true;
  burger.setAttribute('aria-expanded', 'true');
  burgerLabel.textContent = 'Close menu';
  background.forEach(el => { el.inert = true; });
  menu.inert = false;
  menu.classList.add('is-open');
  document.documentElement.classList.add('menu-open');
  nav.classList.remove('is-hidden');
  tick(); clockTimer = setInterval(tick, 10000);
  if (tl) tl.kill();
  if (reduced) {
    gsap.set([veil, panel, brand, logo, tag, ...strokes, ...links, topLabel, ...rising], { clearProps: 'all' });
    gsap.set([veil, panel], { opacity: 1 }); gsap.set(rules, { scaleX: 1 });
    links[0].focus({ preventScroll: true });
    return;
  }
  gsap.set(brand, { autoAlpha: 1 });
  tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(veil,  { opacity: 0 }, { opacity: 1, duration: 0.7, ease: 'power2.out' }, 0)
    .fromTo(panel, { xPercent: 14, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.95 }, 0)
    .fromTo([topLabel, ...links], { x: 70, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.05, stagger: 0.06, clearProps: 'opacity,visibility,transform' }, 0.1)   // cleared so the CSS hover dim works
    .fromTo(rules, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut', stagger: 0.12 }, 0.05)
    .fromTo(rising, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.045 }, 0.35)
    // the logo: strokes arrive one by one in a loose order while the whole mark comes into focus
    .fromTo(logo, { filter: 'blur(14px)', scale: 0.96 }, { filter: 'blur(0px)', scale: 1, duration: 1.3 }, 0.15)
    .fromTo(strokes, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: { each: 0.07, from: 'random' } }, 0.2)
    .fromTo(tag, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0.75)
    .add(() => {
      if (!panel.contains(document.activeElement)) links[0].focus({ preventScroll: true });
    }, 0.5);
}

function closeMenu(after) {
  if (!open) return;
  open = false;
  burger.setAttribute('aria-expanded', 'false');
  burgerLabel.textContent = 'Menu';
  if (menu.contains(document.activeElement)) burger.focus({ preventScroll: true });
  menu.inert = true;
  clearInterval(clockTimer);
  togglePop(false);
  const done = () => {
    menu.classList.remove('is-open');
    background.forEach(el => { el.inert = false; });
    document.documentElement.classList.remove('menu-open');
    if (after) after();
  };
  if (tl) tl.kill();
  if (reduced) { gsap.set([veil, panel], { opacity: 0 }); done(); return; }
  tl = gsap.timeline({ onComplete: done, defaults: { ease: 'power3.in' } })
    .to(brand, { autoAlpha: 0, duration: 0.35 }, 0)
    .to([topLabel, ...links], { x: 40, autoAlpha: 0, duration: 0.35, stagger: 0.03 }, 0)
    .to(panel, { xPercent: 14, opacity: 0, duration: 0.55 }, 0.1)
    .to(veil, { opacity: 0, duration: 0.55, ease: 'power2.inOut' }, 0.15);
}

menu.inert = true;
nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
burger.addEventListener('click', () => (open ? closeMenu() : openMenu()));
veil.addEventListener('click', () => closeMenu());
addEventListener('keydown', (e) => {
  if (!open) return;
  if (e.key === 'Escape') {
    if (plus.getAttribute('aria-expanded') === 'true') { togglePop(false); plus.focus(); return; }
    closeMenu(); burger.focus();
  }
  if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
    const items = [burger, ...panel.querySelectorAll('a[href], button:not([disabled])')]
      .filter(el => !el.closest('[inert]') && el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
    const i = items.indexOf(document.activeElement);
    e.preventDefault();
    items[(Math.max(0, i) + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
  }
});

// links on this page (anchors) close the menu first, then scroll
menu.querySelectorAll('a[href*="#"]:not([data-top])').forEach((a) => a.addEventListener('click', (e) => {
  const url = new URL(a.href, location.href);
  const target = url.pathname === location.pathname && url.hash
    ? document.getElementById(url.hash.slice(1))
    : null;
  if (!target) return;
  e.preventDefault();
  closeMenu(() => {
    if (location.hash !== url.hash) history.pushState(null, '', url.hash);
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });
}));
menu.querySelector('[data-top]').addEventListener('click', (e) => {
  e.preventDefault();
  closeMenu(() => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
});

// ---- bar hides on the way down, comes back on the way up ----
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  if (!open) nav.classList.toggle('is-hidden', y > lastY && y > 160 && !nav.querySelector(':focus-visible'));
  lastY = y;
}, { passive: true });
