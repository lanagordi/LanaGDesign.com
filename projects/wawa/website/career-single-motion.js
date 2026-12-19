/** Career details share Our Story's fade-up rhythm and desktop hero overlap. */
export function createCareerSingleMotion(root) {
  const {gsap, ScrollTrigger} = window;
  if (!root || !gsap || !ScrollTrigger) return {setEnabled() {}};
  gsap.registerPlugin(ScrollTrigger);
  let media;
  let enabled = false;
  const headerHeight = () => document.querySelector('.site-header')?.offsetHeight ||
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 96;

  function mount() {
    media = gsap.matchMedia();
    media.add({desktop: '(min-width: 1000px) and (min-height: 700px)', mobile: '(max-width: 999px)', short: '(max-height: 699px)'}, context => {
      const hero = root.querySelector('.career-single-hero');
      const body = root.querySelector('.career-single-body');
      const heroCopy = root.querySelector('.career-single-hero-copy');
      const heroImage = root.querySelector('.career-single-hero-image');

      if (context.conditions.desktop) {
        ScrollTrigger.create({
          id: 'career-single-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: body,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        gsap.to(heroImage, {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: body, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }

      const reveal = (targets, trigger, stagger = .09) => {
        const elements = targets.filter(Boolean);
        // Keep restored positions readable and links reachable by keyboard.
        if (!elements.length || !trigger || trigger.getBoundingClientRect().bottom < headerHeight()) return;
        gsap.fromTo(elements, {opacity: 0, y: 26}, {
          opacity: 1, y: 0, duration: .85, stagger,
          ease: 'power2.out', clearProps: 'opacity,visibility,transform',
          scrollTrigger: {trigger, start: 'top 91%', once: true},
        });
      };

      reveal([...heroCopy.children], hero, .13);
      body.querySelectorAll('.career-single-intro, .career-single-chapter, .career-single-apply').forEach(section => {
        reveal([...section.children].filter(element => !element.matches('ul')), section);
        section.querySelectorAll('li').forEach(item => reveal([item], item));
      });
      const end = body.querySelector('.career-single-end');
      reveal([...end.children], end);
    }, root);
    ScrollTrigger.refresh();
  }

  function setEnabled(value) {
    if (value === enabled) return;
    enabled = value;
    media?.revert();
    media = undefined;
    if (enabled) mount();
  }

  const refresh = () => { if (enabled) ScrollTrigger.refresh(); };
  document.fonts.ready.then(refresh);
  addEventListener('load', refresh, {once: true});
  return {setEnabled};
}
