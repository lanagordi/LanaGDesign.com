import {scrollSection} from '../scroll-section.js';
const nav = document.querySelector('.field-nav');
if (nav) {
  const toggle = nav.querySelector('.field-switch');
  const current = nav.querySelector('.field-current');
  const links = [...nav.querySelectorAll('.field-list a')];
  const groups = links.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('.site-header');
  let selected = -1;
  let scheduled = false;

  function sync() {
    scheduled = false;
    const edge = header.offsetHeight + nav.offsetHeight + 30;
    const index = Math.max(0, groups.findLastIndex(group => group.getBoundingClientRect().top <= edge));
    if (index === selected) return;
    links[selected]?.removeAttribute('aria-current');
    selected = index;
    const link = links[index];
    link.setAttribute('aria-current', 'location');
    current.replaceChildren(...[...link.children].map(el => el.cloneNode(true)));
    toggle.setAttribute('aria-label', 'בחירת תחום התמחות, התחום הנוכחי ' + link.lastElementChild.textContent);
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(sync);
  }
  function closeList() { toggle.setAttribute('aria-expanded','false'); }
  toggle.addEventListener('click', () => {
    const opening = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(opening));
    if (opening && nav.querySelector('.field-list').getBoundingClientRect().bottom > innerHeight) {
      scrollSection(nav, document.body.classList.contains('reduced-motion'));
    }
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) closeList(); });
  document.addEventListener('pointerdown', e => { if (!nav.contains(e.target)) closeList(); });
  nav.addEventListener('focusout',e => { if (!nav.contains(e.relatedTarget)) closeList(); });
  nav.addEventListener('keydown', e => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeList();
      toggle.focus({preventScroll:true});
    }
  });
  nav.classList.add('ready');
  sync();
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('pageshow',schedule);
  document.fonts.ready.then(schedule);
}

const rises = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('has-risen');
    rises.unobserve(entry.target);
  }
}, {rootMargin:'0px 0px 26px 0px'});
document.querySelectorAll('[data-rise]').forEach(el => rises.observe(el));

// Warm the images for approaching sections so hovering a row can respond immediately.
const photos = new Map();
function photoFor(src) {
  if (!photos.has(src)) {
    const photo = new Image();
    photo.decoding = 'async';
    photo.src = src;
    photos.set(src, photo);
  }
  return photos.get(src);
}

const warmup = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.querySelectorAll('.solution-choice').forEach(choice => photoFor(choice.dataset.image));
    warmup.unobserve(entry.target);
  }
}, {rootMargin: '240px 0px'});

for (const group of document.querySelectorAll('.solution-group')) {
  const stage = group.querySelector('.solution-images');
  if (!stage) continue;
  const cover = stage.querySelector('[data-cover]');
  const choices = [...group.querySelectorAll('.solution-choice')];
  let requested = null;
  let displayed = null;
  let revision = 0;
  if (matchMedia('(any-hover: hover)').matches) warmup.observe(group);

  async function show(choice) {
    if (requested === choice) return;
    requested = choice;
    const ticket = ++revision;
    const photo = choice ? photoFor(choice.dataset.image) : cover;
    try {
      await photo.decode();
    } catch {
      if (ticket === revision) requested = displayed;
      return;
    }
    if (ticket !== revision || choice === displayed) return;

    const next = photo.cloneNode();
    next.alt = choice ? choice.dataset.alt : cover.alt;
    next.removeAttribute('aria-hidden');
    if (choice?.dataset.fit) next.dataset.fit = choice.dataset.fit;
    next.loading = 'eager';
    next.className = 'solution-photo-enter';
    const previous = [...stage.children];
    previous.forEach(layer => layer.setAttribute('aria-hidden', 'true'));
    stage.append(next);
    displayed = choice;


    // Fade over the current composite. Interrupted fades only retire their own older layers.
    const retire = () => previous.forEach(layer => layer.remove());
    const animation = next.getAnimations()[0];
    if (animation) animation.finished.then(retire, retire);
    else retire();
  }

  for (const choice of choices) {
    choice.closest('li').addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') show(choice);
    });
    choice.addEventListener('focus', () => show(choice));
  }
  group.querySelector('.solution-list').addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') returnToFocus();
  });
  group.addEventListener('focusout', event => {
    if (!group.contains(event.relatedTarget)) show(null);
  });
  function returnToFocus() {
    show(choices.includes(document.activeElement) ? document.activeElement : null);
  }
}
