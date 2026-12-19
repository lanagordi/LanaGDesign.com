const root = document.querySelector('.parametric');
const {gsap, ScrollTrigger} = window;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canAnimate = () => gsap && !reduced.matches && !document.body.classList.contains('reduced-motion');

function shadingStudy() {
  const frame = root.querySelector('.shade-study');
  if (!frame) return;
  const slider = frame.querySelector('input');
  const before = frame.querySelector('.shade-before');
  const after = frame.querySelector('.shade-label:not(.shade-before)');
  slider.hidden = false;
  function paint() {
    const value = slider.valueAsNumber;
    frame.style.setProperty('--split', value+'%');
    before.style.opacity = value < 32 ? 0 : 1;
    after.style.opacity = value > 68 ? 0 : 1;
    slider.setAttribute('aria-valuetext', value+'% ללא הצללה, '+(100-value)+'% עם הצללה');
  }
  paint();
  slider.addEventListener('input', paint);
}

function questions() {
  for (const item of root.querySelectorAll('.study-questions details')) {
    const summary = item.querySelector('summary');
    const answer = item.querySelector('.study-answer');
    let closing = false;
    let tween;

    function finish() {
      if (closing) item.open = false;
      closing = false;
      answer.removeAttribute('style');
      tween = null;
      ScrollTrigger?.refresh();
    }

    summary.addEventListener('click', event => {
      if (!canAnimate()) return; // Use the native disclosure, including keyboard support.
      event.preventDefault();
      const start = item.open ? answer.getBoundingClientRect().height : 0;
      closing = item.open && !closing;
      tween?.kill();
      item.open = true;
      answer.style.overflow = 'hidden';
      // An accordion must move subsequent questions in the document flow.
      tween = gsap.fromTo(answer, {height:start}, {
        height:closing ? 0 : 'auto', duration:closing ? .24 : .35,
        ease:'power2.inOut', onComplete:finish
      });
      if (!closing) gsap.fromTo(answer.firstElementChild, {opacity:.35,y:-4}, {
        opacity:1, y:0, duration:.28, ease:'power2.out', clearProps:'opacity,transform', overwrite:true
      });
    });
    reduced.addEventListener('change', () => tween?.progress(1));
  }
}

function entrances() {
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('screen and (prefers-reduced-motion: no-preference)', () => {
    if (!canAnimate()) return;
    const clearProps = 'transform,opacity,visibility';
    const hero = root.querySelector('.parametric-hero');
    if (hero.getBoundingClientRect().bottom > 0 && !location.hash) {
      gsap.timeline({defaults:{duration:.64, ease:'power3.out', clearProps}})
        .from('.service-copy > *', {y:20, autoAlpha:0, stagger:.085}, 0)
        .from('.service-visual', {y:14, autoAlpha:0, duration:.7}, .05)
        .from('.service-visual img', {scale:1.045, duration:1}, .05);
    }
    // Start only at the viewport edge. Off-screen text and deep links stay
    // readable even if the library is blocked or a visitor uses Find in page.
    const elements = root.querySelectorAll('[data-reveal], .service-related > *, .variable-examples tbody tr');
    const triggers = ScrollTrigger.batch(elements, {
      start:'top bottom', once:true, interval:.04, batchMax:4,
      onEnter(batch) {
        const entering = batch.filter(el => el.getBoundingClientRect().top > 0 && !el.matches(':focus-within'));
        if (!entering.length || !canAnimate()) return;
        gsap.from(entering, {autoAlpha:.15, y:18, duration:.62, stagger:.065, ease:'power3.out', clearProps});
      }
    });
    return () => triggers.forEach(trigger => trigger.kill());
  }, root);
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

shadingStudy();
questions();
entrances();
