// Keep each comparison in view while the page scrolls. The extra track height is
// part of the normal layout, so deep links and the browser scrollbar still work.
const comparison = document.querySelector('.comparison');
const tabs = [...comparison.querySelectorAll('[data-section]')];
const pages = [...comparison.querySelectorAll('.site-crop img')];
const captions = comparison.querySelectorAll('[data-copy]');
const menu = document.querySelector('.menu-compare');
const buttons = [...menu.querySelectorAll('[data-highlight]')];
const rings = menu.querySelectorAll('.focus-area');

// The old and new captures have different lengths. Center each subject in its
// own frame, keeping the top and bottom edges inside the actual screenshot.
const centers = { intro: [0, 0], activities: [.58, .34], map: [.845, .75] };
function offset(section, index) {
  const page = pages[index];
  const frame = page.parentElement.clientHeight;
  const start = centers[section][index] * page.clientHeight - frame / 2;
  return -Math.max(0, Math.min(start, page.clientHeight - frame));
}

function selectSection(index) {
  const section = tabs[index].dataset.section;
  tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === index));
  captions.forEach(caption => caption.setAttribute('aria-hidden', caption.dataset.copy !== section));
}

// Bounds in the original 358 × 796 screenshots, in percentages. Only the
// redesigned menu has the travel shortcuts, so the old screen stays unobscured.
const areas = {
  categories: [[27, 29, 71, 21], [21, 23, 77.5, 27.5]],
  tickets: [[65, 67.5, 32, 6.3], [21, 69.8, 77.5, 8]],
  travel: [null, [21, 81, 77.5, 11]]
};

function highlightChange(index) {
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  rings.forEach((ring, i) => {
    const box = index < 0 ? null : areas[buttons[index].dataset.highlight][i];
    ring.hidden = !box;
    if (box) {
      const [left, top, width, height] = box;
      Object.assign(ring.style, { left: left + '%', top: top + '%', width: width + '%', height: height + '%' });
    }
  });
}

comparison.querySelector('.compare-nav').hidden = false;
selectSection(0);
let homeTrigger, menuTrigger;
function jump(trigger, position) {
  window.scrollTo({ top: trigger.start + position * (trigger.end - trigger.start), behavior: 'smooth' });
}

function positionStillImages() {
  if (homeTrigger) return;
  const selected = tabs.find(tab => tab.getAttribute('aria-pressed') === 'true');
  pages.forEach((page, i) => {
    page.style.transform = 'translateY(' + offset(selected.dataset.section, i) + 'px)';
  });
}
window.addEventListener('resize', positionStillImages);
tabs.forEach((tab, index) => tab.addEventListener('click', () => {
  if (homeTrigger) return jump(homeTrigger, [.045, .48, .95][index]);
  selectSection(index);
  positionStillImages();
}));
buttons.forEach((button, index) => button.addEventListener('click', () => {
  if (button.getAttribute('aria-pressed') === 'true') return highlightChange(-1);
  highlightChange(index);
  if (menuTrigger) return jump(menuTrigger, [.18, .5, .82][index]);
  const screen = rings[1].getBoundingClientRect();
  if (screen.top < 85 || screen.bottom > innerHeight) rings[1].scrollIntoView({ block: 'center' });
}));

function trackOptions(stage) {
  const track = stage.parentElement;
  const align = () => {
    if (stage === comparison) {
      // Fit the controls and the longest captions above the fold. In portrait
      // the two browser frames share the available height instead of the width.
      const frames = comparison.querySelectorAll('.site-crop');
      const rows = frames[0].getBoundingClientRect().left === frames[1].getBoundingClientRect().left ? 2 : 1;
      const textHeight = stage.offsetHeight - rows * frames[0].offsetHeight;
      const available = innerHeight - Math.min(114, innerHeight * .2) - textHeight;
      stage.style.setProperty('--frame-height', Math.max(96, Math.floor(available / rows)) + 'px');
    }
    const room = Math.max(0, window.innerHeight - stage.offsetHeight);
    stage.style.top = Math.max(Math.min(92, room * .8), room / 2) + 'px';
  };
  track.classList.add('is-scrolling');
  align();
  return {
    trigger: track,
    start: () => scrollY + track.getBoundingClientRect().top - parseFloat(stage.style.top),
    end: () => '+=' + (track.offsetHeight - stage.offsetHeight),
    onRefreshInit: align,
    invalidateOnRefresh: true
  };
}

function scrollComparisons() {
  pages.forEach(page => page.style.removeProperty('transform'));
  let lastSection = -1;
  function syncSection(progress) {
    const section = progress < .27 ? 0 : progress < .72 ? 1 : 2;
    comparison.style.setProperty('--progress', progress);
    if (lastSection !== section) {
      selectSection(section);
      lastSection = section;
    }
  }
  const tour = gsap.timeline({
    scrollTrigger: { ...trackOptions(comparison), scrub: .25, onRefresh: self => syncSection(self.progress) },
    onUpdate() { syncSection(this.progress()); }
  });
  // Brief holds at the corresponding sections let readers inspect each pair.
  tour.fromTo(pages, { y: 0 }, {
    y: i => offset('activities', i), duration: .34, ease: 'sine.inOut'
  }, .08).to(pages, {
    y: i => offset('map', i), duration: .35, ease: 'sine.inOut'
  }, .55).to({}, { duration: .1 });
  homeTrigger = tour.scrollTrigger;

  let lastChange;
  function syncMenus({ progress }) {
    const index = progress < .04 || progress > .96 ? -1 : progress < .34 ? 0 : progress < .66 ? 1 : 2;
    if (index !== lastChange) {
      highlightChange(index);
      lastChange = index;
    }
  }
  menuTrigger = ScrollTrigger.create({
    ...trackOptions(menu), onUpdate: syncMenus, onRefresh: syncMenus
  });

  return () => {
    for (const stage of [comparison, menu]) {
      stage.parentElement.classList.remove('is-scrolling');
      stage.style.removeProperty('top');
    }
    comparison.style.removeProperty('--progress');
    comparison.style.removeProperty('--frame-height');
    selectSection(0);
    highlightChange(-1);
    homeTrigger = menuTrigger = null;
  };
}

if (window.gsap && window.ScrollTrigger) {
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const clearComparisons = scrollComparisons();

    const steps = document.querySelectorAll('.flow li');
    gsap.timeline({ scrollTrigger: { trigger: '.flow', start: 'top 85%', once: true } })
      .from(steps, { y: 12, opacity: 0, stagger: .18, duration: .48, ease: 'power2.out', clearProps: 'opacity,transform' })
      .fromTo(steps, { '--line': 0 }, { '--line': 1, duration: .28, stagger: .18, ease: 'sine.out' }, .15);

    gsap.from('.showcase__phone', {
      yPercent: 22, ease: 'none',
      scrollTrigger: { trigger: '.showcase', start: 'top 90%', end: 'center center', scrub: .5 }
    });
    gsap.utils.toArray('.research__grid, .people .pair, .comparison .pair, .phones, .details, .outcome__screens').forEach(block => {
      gsap.from(block.children, {
        y: 22, opacity: 0, duration: .66, stagger: .08, ease: 'power3.out',
        clearProps: 'opacity,transform',
        scrollTrigger: { trigger: block, start: 'top 94%', once: true }
      });
    });
    return clearComparisons;
  });
}
