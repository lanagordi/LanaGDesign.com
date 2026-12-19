const formatNumber = new Intl.NumberFormat('en-US').format;
const duration = 1200;
const visibleThreshold = .8;

export function createAboutCount(facts) {
  const counters = new Map();
  for (const element of facts.querySelectorAll('[data-count]')) {
    const label = element.textContent.trim();
    counters.set(element, {
      element,
      label,
      target: Number(label.replace(/[,+]/g, '')),
      suffix: label.endsWith('+') ? '+' : '',
      display: document.createElement('bdi'),
      started: false
    });
  }

  const active = new Set();
  let reduced = true;
  let frame = 0;

  function finish(counter) {
    const {element, label} = counter;
    element.classList.remove('is-counting');
    element.textContent = label;
    active.delete(counter);
  }

  function tick(now) {
    frame = 0;
    for (const counter of active) {
      counter.startTime ??= now;
      const progress = (now - counter.startTime) / duration;
      if (progress >= 1) {
        finish(counter);
        continue;
      }
      const {display, target, suffix} = counter;
      const eased = target < 100 ? progress : 1 - (1 - progress) ** 2;
      const next = formatNumber(Math.floor(target * eased)) + suffix;
      if (display.textContent !== next) display.textContent = next;
    }
    if (active.size) frame = requestAnimationFrame(tick);
  }

  function start(counter) {
    const {element, label, suffix, display} = counter;
    counter.started = true;
    // Keep the final value's width and expose it to screen readers.
    const final = document.createElement('bdi');
    final.className = 'count-final';
    final.textContent = label;
    display.setAttribute('aria-hidden', 'true');
    display.textContent = '0' + suffix;
    element.replaceChildren(final, display);
    element.classList.add('is-counting');
    active.add(counter);
    if (!frame) frame = requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver(entries => {
    if (reduced) return;
    for (const entry of entries) {
      if (entry.intersectionRatio < visibleThreshold) continue;
      observer.unobserve(entry.target);
      start(counters.get(entry.target));
    }
  }, {threshold: visibleThreshold});

  return {
    setReducedMotion(enabled) {
      if (reduced === enabled) return;
      reduced = enabled;
      if (enabled) {
        observer.disconnect();
        cancelAnimationFrame(frame);
        frame = 0;
        for (const counter of active) finish(counter);
      } else {
        for (const [element, counter] of counters) {
          if (!counter.started) observer.observe(element);
        }
      }
    }
  };
}
