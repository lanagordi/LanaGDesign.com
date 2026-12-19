const preview = document.querySelector('.preview');
const frame = preview.querySelector('iframe');
const views = preview.querySelectorAll('[data-site]');
const progress = preview.querySelector('.preview__bar i');
const identity = document.querySelector('#identity');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let site = 'website';
let travel = 0;
let childDocument;
let sizeObserver;
let refreshFrame;
let lastChildY = 0;

// Give the outer scrollbar exactly the same travel as the active document.
// A wheel, a touch gesture or a link inside WAWA can also move the inner viewport.
function syncOuter() {
  const top = preview.getBoundingClientRect().top;
  const active = top <= .75 && top >= -travel - .75;
  preview.classList.toggle('active', active);
  document.body.classList.toggle('inside-preview', top < 80 && top > -travel - frame.clientHeight);
  if (!childDocument || childDocument !== frame.contentDocument) return;
  const y = Math.min(travel, Math.max(0, -top));
  progress.style.transform = `scaleX(${travel ? y / travel : 0})`;
  // A native smooth scroll or touch fling may already be one frame ahead.
  // Don't write the mirrored position back and cut off that movement.
  if (Math.abs(y - lastChildY) > 1) {
    lastChildY = y;
    frame.contentWindow.scrollTo({ top: y, behavior: 'instant' });
  }
}

function syncInner() {
  const y = frame.contentWindow.scrollY;
  if (Math.abs(y - lastChildY) <= 1) return;
  lastChildY = y;
  const top = preview.getBoundingClientRect().top;
  if (top > 1 || top < -travel - 1) return;
  if (Math.abs(y + top) > 1) window.scrollBy({ top: top + y, behavior: 'instant' });
}

function measure() {
  if (!childDocument || childDocument !== frame.contentDocument) return;
  const height = Math.max(0, childDocument.documentElement.scrollHeight - frame.contentWindow.innerHeight);
  if (height !== travel) {
    const offset = identity.getBoundingClientRect().top;
    travel = height;
    preview.style.setProperty('--travel', travel + 'px');
    // A late image load or an orientation change must not pull the reader back into the site.
    if (offset <= 1) window.scrollBy(0, identity.getBoundingClientRect().top - offset);
    cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
  }
  syncOuter();
}

function connect() {
  const doc = frame.contentDocument;
  if (!doc || doc === childDocument || doc.URL === 'about:blank') return;
  const replacing = Boolean(childDocument);
  childDocument = doc;
  sizeObserver?.disconnect();
  sizeObserver = new ResizeObserver(measure);
  sizeObserver.observe(doc.documentElement);
  sizeObserver.observe(doc.body);
  const style = doc.createElement('style');
  style.textContent = 'html { scrollbar-width: none; scrollbar-gutter: auto; }';
  doc.head.append(style);
  frame.contentWindow.addEventListener('scroll', syncInner, { passive: true });
  lastChildY = frame.contentWindow.scrollY;
  if (replacing && preview.classList.contains('active')) {
    window.scrollBy(0, preview.getBoundingClientRect().top + lastChildY);
  }
  measure();
}
frame.addEventListener('load', connect);
if (frame.contentDocument?.readyState === 'complete') connect();
window.addEventListener('scroll', syncOuter, { passive: true });
window.addEventListener('resize', measure);
syncOuter();

function showSite(name) {
  const destination = new URL(name + '/', location.href);
  if (name === site && (frame.contentWindow.location.pathname === destination.pathname ||
      frame.contentWindow.location.href === 'about:blank')) {
    if (preview.classList.contains('active')) {
      frame.contentWindow.scrollTo({ top: 0, behavior: reduce.matches ? 'instant' : 'smooth' });
    }
    return;
  }
  site = name;
  for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.site === site));
  frame.title = site === 'website' ? 'WAWA green building website' : 'WAWA Design Intelligence';
  if (frame.contentWindow.location.href === 'about:blank') frame.src = destination.href;
  else frame.contentWindow.location.replace(destination.href);
}
for (const button of views) {
  button.addEventListener('click', () => showSite(button.dataset.site));
}

gsap.registerPlugin(ScrollTrigger);
const media = gsap.matchMedia();
media.add('(prefers-reduced-motion: no-preference)', () => {
  gsap.from('.preview__window', {
    scale: innerWidth < 700 ? .88 : .68, borderRadius: 26, ease: 'none',
    scrollTrigger: { trigger: preview, start: 'top 94%', end: 'top top', scrub: true }
  });
  gsap.to('.preview__window', {
    opacity: .55, ease: 'none',
    scrollTrigger: { trigger: identity, start: 'top bottom', end: 'top top', scrub: true }
  });
});

// Each device travels the whole page, even when their aspect ratios differ.
media.add('(prefers-reduced-motion: no-preference) and (min-height: 530px)', () => {
  const section = document.querySelector('.responsive');
  section.classList.add('touring');
  const tour = gsap.timeline({
    scrollTrigger: {
      trigger: section, start: 'top top', end: 'bottom bottom',
      scrub: .55, invalidateOnRefresh: true
    }
  });
  for (const view of section.querySelectorAll('[data-screen]')) {
    const image = view.querySelector('img');
    tour.to(image, { y: () => Math.min(0, view.clientHeight - image.offsetHeight), duration: .84, ease: 'none' }, .08);
  }
  tour.from('.responsive__meter i', { scaleX: 0, duration: .84, ease: 'none' }, .08);
  tour.to({}, { duration: .08 });
  return () => section.classList.remove('touring');
});
