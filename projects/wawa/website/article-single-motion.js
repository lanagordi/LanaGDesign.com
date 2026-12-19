/** The article uses the same fade-up entrance rhythm and hero overlap as Our Story. */
export function createArticleSingleMotion(root) {
  const {gsap, ScrollTrigger} = window;
  if (!root || !gsap || !ScrollTrigger) return {setEnabled() {}};
  gsap.registerPlugin(ScrollTrigger);
  let media;
  let enabled = false;
  const headerHeight = () => document.querySelector('.site-header')?.offsetHeight ||
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header')) || 96;

  function mount() {
    media = gsap.matchMedia();
    media.add({desktop: '(min-width: 1000px) and (min-height: 700px)'}, context => {
      const hero = root.querySelector('.article-single-hero');
      const body = root.querySelector('.article-single-body');
      if (context.conditions.desktop) {
        ScrollTrigger.create({
          id: 'article-single-hero-overlap', trigger: hero, pin: true, pinSpacing: false,
          start: () => `top top+=${headerHeight()}`, endTrigger: body,
          end: () => `top top+=${headerHeight()}`, invalidateOnRefresh: true,
        });
        gsap.to(hero.querySelector('.article-single-hero-image'), {
          scale: 1.035, ease: 'none',
          scrollTrigger: {trigger: hero, start: () => `top top+=${headerHeight()}`,
            endTrigger: body, end: () => `top top+=${headerHeight()}`, scrub: .6},
        });
      }

      function reveal(targets, trigger, stagger = .09) {
        const elements = targets.filter(Boolean);
        if (!trigger || !elements.length || trigger.getBoundingClientRect().bottom < headerHeight()) return;
        gsap.fromTo(elements, {autoAlpha: 0, y: 26}, {
          autoAlpha: 1, y: 0, duration: .85, stagger,
          ease: 'power2.out', clearProps: 'opacity,visibility,transform',
          scrollTrigger: {trigger, start: 'top 91%', once: true},
        });
      }

      reveal([...hero.querySelector('.article-single-hero-copy').children], hero, .13);
      const intro = body.querySelector('.article-single-intro');
      reveal([...intro.children], intro);
      const chapter = body.querySelector('.article-single-chapter');
      reveal([...chapter.children].filter(element => !element.matches('ol')), chapter);
      chapter.querySelectorAll('.article-single-point').forEach(point =>
        reveal([...point.children], point, .08));
      const figure = body.querySelector('.article-single-figure');
      reveal([...figure.children], figure);
      const decisions = body.querySelector('.article-single-decisions');
      reveal([...decisions.children], decisions);
      const takeaway = body.querySelector('.article-single-takeaway');
      reveal([...takeaway.children], takeaway);
      const source = body.querySelector('.article-single-source');
      reveal([source], source);
      const related = root.querySelector('.article-single-related');
      const heading = related.querySelector('.article-single-related-heading');
      reveal([...heading.children], heading);
      related.querySelectorAll('.article-card').forEach(card => reveal([card], card));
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
  document.fonts.ready.then(() => { if (enabled) ScrollTrigger.refresh(); });
  addEventListener('load', () => { if (enabled) ScrollTrigger.refresh(); }, {once: true});
  return {setEnabled};
}
