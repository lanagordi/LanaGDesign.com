// Cache the pinned section's bounds; scrolling elsewhere does not repaint the steps.
export function createProcess(section) {
  const stage = section.querySelector('.process-stage');
  const steps = [...section.querySelectorAll('.process-step')];
  const fill = section.querySelector('.process-progress-fill');
  const compact = matchMedia('(max-width: 900px), (max-height: 540px)');
  const clamp = value => Math.min(1, Math.max(0, value));
  let start = 0;
  let travel = 1;
  let last = -1;
  let isStatic = false;
  const previousReveals = [];

  function update(scrollPosition) {
    const progress = isStatic ? 1 : clamp((scrollPosition - start) / travel);
    if (progress === last) return;
    last = progress;
    const position = progress * (steps.length - 1);
    steps.forEach((step, index) => {
      const fraction = index === 0 ? 1 : clamp(position - index + 1);
      const reveal = fraction * fraction * (3 - 2 * fraction);
      if (previousReveals[index] === reveal) return;
      previousReveals[index] = reveal;
      step.style.setProperty('--reveal', reveal.toFixed(4));
    });
    fill.style.transform = 'scaleX(' + progress + ')';
    fill.style.opacity = String(Math.min(1, progress * 10));
  }

  function measure(reduced) {
    isStatic = reduced || compact.matches;
    section.classList.toggle('is-static', isStatic);
    section.classList.add('is-enhanced');
    const box = section.getBoundingClientRect();
    start = box.top + scrollY - innerHeight * .12;
    travel = Math.max(1, box.height - stage.offsetHeight + innerHeight * .05);
    update(scrollY);
  }
  section.dataset.processReady = 'true';
  return {measure, update};
}
