const field = document.querySelector('.charge');
const stage = field.querySelector('.charge__stage');
const original = field.querySelector('img');
const canvas = field.querySelector('canvas');
const pulse = field.querySelector('button');

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    const light = gsap.fromTo('.lane', { backgroundPositionY: '144%' }, {
      backgroundPositionY: '48%', duration: 2, ease: 'power2.out',
      repeat: -1, repeatDelay: 1.2
    });
    ScrollTrigger.create({
      trigger: '.hero', start: 'top bottom', end: 'bottom top',
      onToggle: self => light.paused(!self.isActive)
    });
    const tour = gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 18%', scrub: .5 }
    });
    tour.to('.lane', { autoAlpha: 0, duration: .1 })
      .to('.hero__display img', { yPercent: -18, duration: .9, ease: 'power2.inOut' }, 0);

    gsap.utils.toArray('.snapshot').forEach(link => {
      const image = link.querySelector('img');
      gsap.to(image, {
        y: () => Math.min(0, link.clientHeight - image.clientHeight), ease: 'none',
        scrollTrigger: {
          trigger: link, start: 'top 34%', end: 'bottom 15%', scrub: .5, invalidateOnRefresh: true
        }
      });
    });
    gsap.from('.diagram img', {
      yPercent: 8, scale: .92, ease: 'none',
      scrollTrigger: { trigger: '.diagram', start: 'top bottom', end: 'center center', scrub: .45 }
    });
  });

  // Keep the supplied still as the default until all of the interactive layers are ready.
  motion.add('(prefers-reduced-motion: no-preference)', context => {
    let disposed = false;
    let scene;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) return;
    const fallback = () => field.classList.add('lost');
    const restore = () => field.classList.remove('lost');
    canvas.addEventListener('webglcontextlost', fallback);
    canvas.addEventListener('webglcontextrestored', restore);
    const library = new Promise((resolve, reject) => {
      if (window.THREE) return resolve(window.THREE);
      const script = document.createElement('script');
      script.src = new URL('../../../projects/maya-prime-group/vendor/three.min.js', import.meta.url);
      script.onload = () => resolve(window.THREE);
      script.onerror = reject;
      document.head.append(script);
    });
    context.add('attach', () => {
      field.classList.add('active');
      pulse.hidden = false;
      gsap.to(scene.progress, {
        value: 1, ease: 'none',
        scrollTrigger: { trigger: field, start: 'top 96%', end: 'bottom 4%', scrub: .24 }
      });
      ScrollTrigger.refresh();
    });
    Promise.all([library, import('./charge.js'), original.decode()]).then(([three, module]) => {
      if (disposed) return;
      scene = module.createCharge(three, gl, original, stage, pulse);
      context.attach();
    }).catch(error => console.warn('Showing the original Elssway artwork.', error));
    return () => {
      disposed = true;
      scene?.dispose();
      pulse.hidden = true;
      canvas.removeEventListener('webglcontextlost', fallback);
      canvas.removeEventListener('webglcontextrestored', restore);
      field.classList.remove('active', 'lost');
    };
  });
}
