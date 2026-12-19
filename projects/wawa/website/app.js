import {scrollSection} from '../scroll-section.js';
import {createHeroExperience} from './hero.js';
import {createFooterLight} from './footer.js';
import {createExpertise} from './expertise.js';
import {revealAwards} from './awards.js';
import {createNavigation} from './navigation.js';
import {createProcess} from './process.js';
import {createProjectGallery} from './project-gallery.js';
import {createAboutEntrance} from './about-entrance.js';
import {createAboutCount} from './about-count.js';

const select = selector => document.querySelector(selector);
const navigation = createNavigation(select('#site-menu'), select('.nav-toggle'));
const hero = createHeroExperience(select('#top'), select('#about'));
const aboutEntrance = createAboutEntrance(select('#about .about-copy'));
const aboutCount = createAboutCount(select('#about .about-facts'));
const footer = createFooterLight(select('#footer'));
createExpertise(select('#expertise'));
const process = createProcess(select('#process'));
const gallery = createProjectGallery(select('#projects'));
revealAwards(select('#awards'));

const sections = [...document.querySelectorAll('[data-page-section]')];
const nextLink = select('.section-next');
const logos = select('.client-logos');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let savedMotion = null;
try { savedMotion = localStorage.getItem('wawa-reduced-motion'); } catch {}
let reduced = savedMotion === null ? motionPreference.matches : savedMotion === 'true';
let staticLayout;
let sectionTops = [];
let nextDestination;
let lastHeroPosition;
let frame = 0;
let measureFrame = 0;

function paint(now) {
  frame = 0;
  const y = window.scrollY;
  const heroPosition = Math.min(Math.max(y, 0), innerHeight);
  if (!staticLayout && heroPosition !== lastHeroPosition) {
    hero.update(heroPosition);
    lastHeroPosition = heroPosition;
  }
  gallery.update(y);
  process.update(y);
  if (aboutEntrance.update(y, now)) schedule();
  // Advance the shortcut once the new section has reached the reading area.
  const next = sections[sectionTops.findIndex(top => top > y + innerHeight * .36)];
  if (next !== nextDestination || nextLink.hidden !== !next) {
    nextDestination = next;
    nextLink.hidden = !next;
    if (next) {
      nextLink.href = '#' + next.id;
      nextLink.setAttribute('aria-label', 'למקטע הבא — ' + next.dataset.pageSection);
    }
  }
}

function schedule() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
}

function measure() {
  measureFrame = 0;
  const useStaticLayout = reduced || innerHeight < 600;
  if (staticLayout !== useStaticLayout) {
    staticLayout = useStaticLayout;
    document.body.classList.toggle('reduced-motion', staticLayout);
    footer.setEnabled(!staticLayout);
    setScrollEntrances(!staticLayout);
  }
  hero.setReducedMotion(staticLayout, reduced);
  aboutEntrance.setReducedMotion(reduced);
  aboutCount.setReducedMotion(reduced);
  lastHeroPosition = undefined;
  gallery.measure(staticLayout);
  process.measure(staticLayout);
  aboutEntrance.measure();
  sectionTops = sections.map(section => section.getBoundingClientRect().top + scrollY);
  schedule();
}

function scheduleMeasure() {
  if (!measureFrame) measureFrame = requestAnimationFrame(measure);
}

const pendingEntrances = new Set(document.querySelectorAll('[data-scroll-reveal]'));
const entranceObserver = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting || !target.classList.contains('scroll-reveal-pending')) continue;
    pendingEntrances.delete(target);
    entranceObserver.unobserve(target);
    target.classList.replace('scroll-reveal-pending', 'scroll-reveal-playing');
  }
}, {rootMargin: '0px 0px -16px 0px'});

function setScrollEntrances(enabled) {
  if (enabled) {
    for (const target of pendingEntrances) {
      if (target.contains(document.activeElement)) continue;
      target.classList.add('scroll-reveal-pending');
      entranceObserver.observe(target);
    }
    return;
  }
  entranceObserver.disconnect();
  for (const target of document.querySelectorAll('[data-scroll-reveal]')) {
    target.classList.remove('scroll-reveal-pending', 'scroll-reveal-playing');
  }
}

document.addEventListener('animationend', event => {
  if (event.animationName === 'scroll-fade-up') {
    event.target.classList.remove('scroll-reveal-playing');
  }
});

document.addEventListener('focusin', event => {
  const target = event.target.closest('[data-scroll-reveal]');
  if (!target) return;
  pendingEntrances.delete(target);
  entranceObserver.unobserve(target);
  target.classList.remove('scroll-reveal-pending', 'scroll-reveal-playing');
});

const marquee = new IntersectionObserver(([entry]) => {
  logos.classList.toggle('logos-offscreen', !entry.isIntersecting);
}, {rootMargin: '80px'});
marquee.observe(logos);

const sizes = new ResizeObserver(scheduleMeasure);
sections.forEach(section => sizes.observe(section));
sizes.observe(logos);
window.addEventListener('scroll', schedule, {passive: true});
window.addEventListener('resize', scheduleMeasure, {passive: true});
window.addEventListener('pageshow', scheduleMeasure);
document.fonts.ready.then(scheduleMeasure);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) scheduleMeasure();
});
motionPreference.addEventListener('change', () => {
  if (savedMotion === null) reduced = motionPreference.matches;
  scheduleMeasure();
});

document.addEventListener('click', async event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') return;
  const destination = new URL(link.href);
  if (destination.origin !== location.origin || destination.pathname !== location.pathname || !destination.hash) return;
  const target = document.getElementById(decodeURIComponent(destination.hash.slice(1)));
  if (!target) return;
  event.preventDefault();
  await navigation.close();
  target.setAttribute('tabindex', '-1');
  target.focus({preventScroll: true});
  scrollSection(target, staticLayout);
  history.replaceState(null, '', destination.hash);
});

measure();
