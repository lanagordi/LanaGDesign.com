import {scrollSection} from '../scroll-section.js';
import {createNavigation} from './navigation.js';
import {createFooterLight} from './footer.js';
import {createAboutMotion} from './about-motion.js';
import {createTeamMotion} from './team-motion.js';
import {createCareersMotion} from './careers-motion.js';
import {createCareerSingleMotion} from './career-single-motion.js';
import {createContactMotion} from './contact-motion.js';
import {createProjectSingleMotion} from './project-single-motion.js';
import {createArticlesMotion} from './articles-motion.js';
import {createArticleSingleMotion} from './article-single-motion.js';
import {createPressMotion} from './press-motion.js';
import {createExpertiseSingle} from './expertise-single.js';

const navigation = createNavigation(document.querySelector('#site-menu'), document.querySelector('.nav-toggle'));
const footerLight = createFooterLight(document.querySelector('#footer'));
const mediaQuery = matchMedia('(prefers-reduced-motion: reduce)');
const storyVideo = document.querySelector('.story-motion video');
let savedMotion;
try { savedMotion = localStorage.getItem('wawa-reduced-motion'); } catch {}
let reduced = savedMotion == null ? mediaQuery.matches : savedMotion === 'true';
const aboutMotion = createAboutMotion(document.querySelector('.story-page'));
const teamMotion = createTeamMotion(document.querySelector('.team-page'));
const careersMotion = createCareersMotion(document.querySelector('.careers-page'));
const careerSingleMotion = createCareerSingleMotion(document.querySelector('.career-single'));
const contactMotion = createContactMotion(document.querySelector('.contact-page'));
const projectSingleMotion = createProjectSingleMotion(document.querySelector('.project-case'));
const articlesMotion = createArticlesMotion(document.querySelector('.articles-page'));
const articleSingleMotion = createArticleSingleMotion(document.querySelector('.article-single'));
const pressMotion = createPressMotion(document.querySelector('.press-page'));
const expertiseSingle = createExpertiseSingle(document.querySelector('.expertise-single'));

function syncStoryVideo() {
  if (!storyVideo) return;
  const bounds = storyVideo.getBoundingClientRect();
  const visible = bounds.top < innerHeight && bounds.bottom > 0;
  if (reduced || document.hidden || !visible) storyVideo.pause();
  else if (storyVideo.paused) storyVideo.play().catch(() => {});
}
if (storyVideo) {
  const observer = new IntersectionObserver(syncStoryVideo, {threshold: .2});
  observer.observe(storyVideo);
  document.addEventListener('visibilitychange', syncStoryVideo);
  addEventListener('load', syncStoryVideo, {once: true});
}

function applyMotion() {
  document.body.classList.toggle('reduced-motion', reduced);
  footerLight.setEnabled(!reduced);
  aboutMotion.setEnabled(!reduced);
  teamMotion.setEnabled(!reduced);
  careersMotion.setEnabled(!reduced);
  careerSingleMotion.setEnabled(!reduced);
  contactMotion.setEnabled(!reduced);
  projectSingleMotion.setEnabled(!reduced);
  articlesMotion.setEnabled(!reduced);
  articleSingleMotion.setEnabled(!reduced);
  pressMotion.setEnabled(!reduced);
  expertiseSingle.setEnabled(!reduced);
  syncStoryVideo();
}
mediaQuery.addEventListener('change', event => { reduced = event.matches; applyMotion(); });

document.querySelectorAll('a[href]').forEach(link => link.addEventListener('click', async event => {
  const destination = new URL(link.href, location.href);
  if (destination.origin !== location.origin || destination.pathname !== location.pathname || !destination.hash) return;
  const target = document.getElementById(decodeURIComponent(destination.hash.slice(1)));
  if (!target) return;
  event.preventDefault();
  await navigation.close();
  target.setAttribute('tabindex', '-1');
  target.focus({preventScroll: true});
  scrollSection(target, reduced);
  history.replaceState(null, '', destination.hash);
}));
applyMotion();
