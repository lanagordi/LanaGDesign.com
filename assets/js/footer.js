// The portfolio links and contact action work without these visual effects.
(() => {
  const footer = document.querySelector('.site-footer');
  if (!footer) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const button = footer.querySelector('.contact-glass');
  const fill = button.querySelector('.contact-glass__face').cloneNode(true);
  fill.setAttribute('aria-hidden', 'true');
  button.append(fill);

  // Move just the pool of light, and stop requesting frames once it catches up.
  function addLight(section) {
    const light = document.createElement('span');
    light.className = 'pointer-light';
    light.setAttribute('aria-hidden', 'true');
    section.prepend(light);
    let x, y, targetX, targetY, frame, last;

    function paint(now) {
      const ease = last ? 1 - Math.exp(-Math.min(now - last, 50) / 100) : 1;
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      light.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      last = now;
      frame = Math.hypot(targetX - x, targetY - y) > .25 ? requestAnimationFrame(paint) : 0;
    }
    function follow(event) {
      if (!fine.matches || reduced.matches || event.pointerType === 'touch') return;
      const rect = section.getBoundingClientRect();
      targetX = event.clientX - rect.left;
      targetY = event.clientY - rect.top;
      if (!last) {
        x = targetX;
        y = targetY;
        light.classList.add('is-visible');
      }
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function hide() {
      if (!last && !frame) return;
      if (frame) cancelAnimationFrame(frame);
      frame = last = 0;
      light.classList.remove('is-visible');
    }
    section.addEventListener('pointermove', follow, { passive: true });
    section.addEventListener('pointerleave', hide);
    section.addEventListener('pointercancel', hide);
    window.addEventListener('scroll', hide, { passive: true });
    window.addEventListener('blur', hide);
    reduced.addEventListener('change', hide);
    fine.addEventListener('change', hide);
  }
  document.querySelectorAll('.home-hero, .site-footer').forEach(addLight);

  // Reuse the eleven paths already in the header. Only the lower layer accepts
  // pointer hits. The upper one adds a soft reflection to the same contours.
  const mark = footer.querySelector('.footer-mark');
  const original = document.querySelector('.nav__logo .logo');
  if (!mark || !original) return;
  const outline = original.cloneNode(true);
  outline.setAttribute('class', 'footer-mark__outline');
  const reflection = outline.cloneNode(true);
  reflection.setAttribute('class', 'footer-mark__reflection');
  mark.append(outline, reflection);
  const beam = mark.querySelector('.footer-mark__beam');
  const halo = mark.querySelector('.footer-mark__halo');

  // The CSS beam is tilted 27 degrees from vertical. Project the pointer onto
  // the middle of the mark so the background and the lit strokes stay aligned.
  const { width, height } = original.viewBox.baseVal;
  const slope = Math.tan(27 * Math.PI / 180) * height / width;
  let x = .55, y = .5, beamX = .55, intensity = 0;
  let point, letter, timer, frame, last, visible;
  let time = 0;

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = last ? Math.min((now - last) / 1000, .1) : 1 / 60;
    last = now;
    const ease = (a, b, rate) => reduced.matches ? b : b + (a - b) * Math.pow(1 - rate, dt * 60);
    const drift = !reduced.matches && !point;
    if (drift) time += dt;
    const idle = .55 + .095 * Math.sin(time * .21);
    const aim = reduced.matches ? .55 : point ? point.x + slope * (point.y - .5) : idle;
    beamX = ease(beamX, aim, .055);
    intensity = ease(intensity, point ? 1 : 0, .09);
    if (point) {
      x = ease(x, point.x, .16);
      y = ease(y, point.y, .16);
      reflection.style.setProperty('--x', 100 * x + '%');
      reflection.style.setProperty('--y', 100 * y + '%');
      halo.style.setProperty('--position', `translate3d(${100 * x}cqw, ${100 * y * height / width}cqw, 0)`);
    }
    beam.style.transform = `translateX(${100 * (beamX - .5)}cqw)`;
    reflection.style.setProperty('--beam', (50 + 100 * (beamX - .5) / (1 + slope)).toFixed(2) + '%');
    reflection.style.setProperty('--intensity', intensity.toFixed(3));
    const distance = point ? Math.abs(x - point.x) + Math.abs(y - point.y) : 0;
    const unsettled = distance + Math.abs(aim - beamX) + (point ? 1 - intensity : intensity);
    if (drift || unsettled > .0005) schedule();
    else last = 0;
  }

  function light(path) {
    if (letter === path) return;
    letter?.classList.remove('is-lit');
    letter = path;
    letter?.classList.add('is-lit');
  }
  function track(event) {
    if (event.pointerType === 'mouse' && !fine.matches) return;
    clearTimeout(timer);
    const rect = mark.getBoundingClientRect();
    const u = (event.clientX - rect.left) / rect.width;
    const v = (event.clientY - rect.top) / rect.height;
    if (!point && intensity < .05) { x = u; y = v; }
    point = { x: u, y: v };
    const hit = event.pointerType === 'touch'
      ? document.elementFromPoint(event.clientX, event.clientY)
      : event.target;
    light(hit?.closest('.footer-mark__outline path'));
    mark.classList.add('is-tracking');
    schedule();
  }
  function rest() {
    clearTimeout(timer);
    point = null;
    light(null);
    mark.classList.remove('is-tracking');
    schedule();
  }
  mark.addEventListener('pointerenter', track);
  mark.addEventListener('pointermove', track, { passive: true });
  mark.addEventListener('pointerdown', track, { passive: true });
  mark.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') rest(); });
  mark.addEventListener('pointerup', e => {
    if (e.pointerType === 'touch') timer = setTimeout(rest, 1100);
  });
  mark.addEventListener('pointercancel', rest);
  reduced.addEventListener('change', rest);
  document.addEventListener('visibilitychange', rest);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) schedule();
    else rest();
  }).observe(mark);
})();
