// Shared custom cursor: a white dot (difference blend) that grows into a labelled ring
// over anything with [data-cursor="LABEL"]. Pointer devices only.
export function initCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
  const el = document.createElement('div');
  el.className = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span></span>';
  document.body.appendChild(el);
  document.body.classList.add('has-cursor');
  const label = el.querySelector('span');
  const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); });
  document.querySelectorAll('a, button, [data-cursor]').forEach((t) => {
    t.addEventListener('pointerenter', () => {
      label.textContent = t.dataset.cursor || '';
      el.classList.toggle('is-big', !!t.dataset.cursor);
      if (!t.dataset.cursor) gsap.to(el, { scale: 2.4, duration: 0.3 });
    });
    t.addEventListener('pointerleave', () => {
      el.classList.remove('is-big');
      gsap.to(el, { scale: 1, duration: 0.3 });
    });
  });
  return el;
}
