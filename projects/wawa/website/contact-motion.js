/** About-page entrance rhythm applied to the Figma Contact split composition. */
export function createContactMotion(root) {
  const {gsap, ScrollTrigger} = window;
  if (!root || !gsap || !ScrollTrigger) return {setEnabled() {}};
  gsap.registerPlugin(ScrollTrigger);
  let media;
  let enabled = false;
  const headerHeight = () => document.querySelector('.site-header')?.offsetHeight || 96;

  function mount() {
    media = gsap.matchMedia();
    media.add({desktop:'(min-width: 1000px) and (min-height: 700px)', mobile:'(max-width: 999px)', short:'(max-height: 699px)'}, () => {
      const hero = root.querySelector('.contact-hero');
      const reveal = (targets, trigger, stagger = .09) => {
        const elements = targets.filter(Boolean);
        if (!elements.length || !trigger || trigger.getBoundingClientRect().bottom < headerHeight()) return;
        gsap.fromTo(elements, {opacity:0,y:26}, {opacity:1,y:0,duration:.85,stagger,
          ease:'power2.out',clearProps:'opacity,visibility,transform',
          scrollTrigger:{trigger,start:'top 91%',once:true}});
      };
      const heroCopy = root.querySelector('.contact-hero-copy');
      if (heroCopy) reveal([...heroCopy.children], hero, .13);
      // Animate the form rows as they enter the viewport.
      root.querySelectorAll('.enquiry-row, .enquiry-message, .enquiry-actions, .contact-details').forEach(section => reveal([section],section));
      const visual = root.querySelector('.contact-visual');
      reveal([root.querySelector('.contact-visual-label')],visual);
      const statement = root.querySelector('.contact-visual-statement');
      if (statement) reveal([...statement.children],statement);
      // A focused form field must be visible even if reached before its reveal.
      const showFocused = event => {
        const row = event.target.closest('.enquiry-row, .enquiry-message, .enquiry-actions');
        if (!row) return;
        gsap.killTweensOf(row);
        gsap.set(row,{clearProps:'opacity,visibility,transform'});
      };
      root.addEventListener('focusin',showFocused);
      return () => root.removeEventListener('focusin',showFocused);
    },root);
    ScrollTrigger.refresh();
  }
  function setEnabled(value) {
    if (value === enabled) return;
    enabled = value;
    media?.revert();
    media = undefined;
    if (enabled) mount();
  }
  const refresh = () => {if (enabled) ScrollTrigger.refresh();};
  document.fonts.ready.then(refresh);
  addEventListener('load',refresh,{once:true});
  return {setEnabled};
}
