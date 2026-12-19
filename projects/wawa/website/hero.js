import {clamp, range, smooth} from './motion.js';
import {createStudies} from './assets/archi-hero/studies.js';

export function createHeroExperience(hero, about) {
  const stage = hero.querySelector('.hero-stage');
  const copy = hero.querySelector('.hero-copy');
  const watermark = hero.querySelector('.hero-watermark');
  const aura = hero.querySelector('.hero-aura');
  const bottom = hero.querySelector('.hero-bottom');
  const visual = hero.querySelector('.archi-column');
  const caption = visual.querySelector('.study-caption');
  const aboutStage = about.querySelector('.about-stage');
  let animation;
  let still = false;
  let staticLayout = false;
  let scrollSpan = innerHeight;
  let lastY = scrollY;

  document.body.classList.add('hero-experience-ready');

  // The model sits below the copy on narrow screens. Measure the unscrolled
  // text so changes in line breaks and font loading leave room for both.
  const copySize = new ResizeObserver(() => {
    visual.style.setProperty('--copy-bottom', (copy.offsetTop + copy.offsetHeight) + 'px');
  });
  copySize.observe(copy);
  copySize.observe(stage);

  function mount() {
    animation = createStudies(visual,still);
  }

  function unmount() {
    animation?.destroy();
    animation = undefined;
  }

  function resume(event) {
    if (event.persisted && !animation) mount();
  }

  window.addEventListener('pagehide', unmount);
  window.addEventListener('pageshow', resume);

  function update(y) {
    lastY = y;
    const p = clamp(y / scrollSpan);
    const visible = staticLayout || p < .66;
    if (stage.inert === visible) {
      stage.style.visibility = visible ? 'visible' : 'hidden';
      stage.inert = !visible;
      visual.inert = !visible;
      animation?.schedule();
    }
    // The transparent top of About overlaps the last 8% of the hero.
    // Leave the simulation buttons reachable until their scroll exit.
    const showControls = staticLayout || p < .09;
    caption.inert = !showControls;
    caption.style.opacity = staticLayout ? 1 : 1 - smooth(range(p,.01,.09));
    about.style.pointerEvents = !staticLayout && showControls ? 'none' : '';
    if (staticLayout) {
      visual.style.removeProperty('--exit');
      aboutStage.style.removeProperty('opacity');
      return;
    }
    const travel = range(p, 0, .64);
    // A linear contribution starts the retreat on the first scroll. Ease through the handoff.
    visual.style.setProperty('--exit', (travel * 0.4 + smooth(travel) * 0.6).toFixed(5));
    copy.style.transform = `translate3d(0,${-p * innerHeight * .66}px,0)`;
    copy.style.opacity = 1 - smooth(range(p, .06, .46));
    watermark.style.transform = `translate3d(0,${-p * innerHeight * .48}px,0)`;
    watermark.style.opacity = 1 - smooth(range(p, .08, .61));
    bottom.style.opacity = 1 - smooth(range(p, 0, .3));
    bottom.inert = p >= .3;
    bottom.style.transform = `translateY(${-p * 50}px)`;
    aura.style.opacity = 1 - smooth(range(p, .42, .66));
    aboutStage.style.opacity = smooth(range(p, .025, .18)).toFixed(3);
  }

  return {
    update,
    setReducedMotion(layout, reduceAnimation) {
      staticLayout = layout;
      scrollSpan = Math.max(1, hero.offsetHeight);
      if (still !== reduceAnimation || !animation) {
        unmount();
        still = reduceAnimation;
        mount();
      }
      bottom.inert = false;
      update(lastY);
    },
    destroy() {
      unmount();
      copySize.disconnect();
      about.style.removeProperty('pointer-events');
      window.removeEventListener('pagehide', unmount);
      window.removeEventListener('pageshow', resume);
      document.body.classList.remove('hero-experience-ready');
    },
  };
}
