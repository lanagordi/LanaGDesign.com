function setupGallery(gallery) {
  const viewport = gallery.querySelector('.expertise-gallery-slides');
  const slides = [...viewport.querySelectorAll('figure')];
  const nav = gallery.querySelector('.expertise-gallery-nav');
  const thumbnails = gallery.querySelector('.expertise-gallery-thumbs');
  const count = nav.querySelector('[data-gallery-count]');
  const status = gallery.querySelector('[data-gallery-status]');
  const captions = slides.map(slide => slide.querySelector('figcaption').textContent);
  let current = 0;

  const buttons = slides.map((slide, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `תמונה ${index + 1} — ${captions[index]}`);
    const thumbnail = slide.querySelector('img').cloneNode(false);
    thumbnail.alt = '';
    button.append(thumbnail);
    button.addEventListener('click', () => select(index));
    thumbnails.append(button);
    return button;
  });

  function select(index, announce = true) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      const selected = position === current;
      slide.classList.toggle('is-current', selected);
      slide.setAttribute('aria-hidden', String(!selected));
      buttons[position].setAttribute('aria-pressed', String(selected));
    });
    count.textContent = [current + 1, slides.length].map(number => String(number).padStart(2, '0')).join(' / ');
    if (announce) status.textContent = `תמונה ${current + 1} מתוך ${slides.length} — ${captions[current]}`;
  }

  nav.querySelector('[data-gallery-next]').addEventListener('click', () => select(current + 1));
  nav.querySelector('[data-gallery-previous]').addEventListener('click', () => select(current - 1));
  gallery.addEventListener('keydown', event => {
    const destinations = {ArrowLeft: current + 1, ArrowRight: current - 1, Home: 0, End: slides.length - 1};
    if (event.altKey || event.ctrlKey || event.metaKey || !Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    select(destinations[event.key]);
    if (thumbnails.contains(event.target)) buttons[current].focus({preventScroll: true});
  });

  let touch;
  viewport.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType !== 'mouse') touch = {id: event.pointerId, x: event.clientX, y: event.clientY};
  });
  viewport.addEventListener('pointerup', event => {
    if (!touch || touch.id !== event.pointerId) return;
    const dx = event.clientX - touch.x;
    const dy = event.clientY - touch.y;
    touch = undefined;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.25 * Math.abs(dy)) select(current + Math.sign(dx));
  });
  viewport.addEventListener('pointercancel', () => { touch = undefined; });

  select(0, false);
  gallery.classList.add('is-interactive');
  nav.hidden = false;
  thumbnails.hidden = false;
}

export function createExpertiseSingle(root) {
  if (!root) return {setEnabled() {}};
  const gallery = root.querySelector('.expertise-single-gallery');
  setupGallery(gallery);

  const {gsap, ScrollTrigger} = window;
  if (!gsap || !ScrollTrigger) return {setEnabled() {}};
  gsap.registerPlugin(ScrollTrigger);
  let context;

  function mount() {
    const header = document.querySelector('.site-header');
    function reveal(targets, trigger, stagger = .09) {
      if (trigger.getBoundingClientRect().bottom < header.offsetHeight) return;
      gsap.fromTo(targets, {autoAlpha: 0, y: 26}, {
        autoAlpha: 1, y: 0, duration: .85, stagger, ease: 'power2.out',
        clearProps: 'opacity,visibility,transform',
        scrollTrigger: {trigger, start: 'top 91%', once: true},
      });
    }

    const intro = root.querySelector('.expertise-single-intro');
    reveal([...intro.children], intro, .13);

    const feature = root.querySelector('.expertise-single-feature');
    const frame = feature.firstElementChild;
    const image = frame.querySelector('img');
    const travel = () => (image.offsetHeight - frame.clientHeight) / 2;
    reveal(frame, feature);
    gsap.fromTo(image, {y: () => -travel()}, {
      y: travel, ease: 'none',
      scrollTrigger: {
        trigger: feature, start: 'clamp(top bottom)', end: 'clamp(bottom top)',
        scrub: .8, invalidateOnRefresh: true,
      },
    });

    const articleHeading = root.querySelector('.expertise-single-article header');
    reveal([...articleHeading.children], articleHeading);
    root.querySelectorAll('.expertise-single-prose p').forEach(paragraph => reveal(paragraph, paragraph));
    const galleryHeading = gallery.querySelector('header');
    reveal([...galleryHeading.children], galleryHeading);
    const stage = gallery.querySelector('.expertise-gallery-stage');
    const thumbs = gallery.querySelector('.expertise-gallery-thumbs');
    reveal([stage, ...thumbs.children], gallery, .08);
  }

  function setEnabled(enabled) {
    if (enabled === Boolean(context)) return;
    root.classList.toggle('has-motion', enabled);
    if (enabled) context = gsap.context(mount, root);
    else {
      context.revert();
      context = undefined;
    }
    ScrollTrigger.refresh();
  }

  document.fonts.ready.then(() => { if (context) ScrollTrigger.refresh(); });
  return {setEnabled};
}
