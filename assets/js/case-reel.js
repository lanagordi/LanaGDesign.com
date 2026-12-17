const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function setupReel(reel) {
  const stage = reel.querySelector('.reel__stage');
  const slides = [...stage.children];
  const controls = reel.querySelector('.reel__controls');
  reel.classList.add('is-carousel');
  reel.setAttribute('aria-roledescription', 'carousel');
  controls.hidden = false;
  const count = slides.length;
  const wrap = n => ((n % count) + count) % count;
  const distance = n => wrap(n + count / 2) - count / 2;
  const cursor = { position: Number(reel.dataset.start ?? 0) };
  let target = cursor.position;
  let drag, moved;
  let width = slides[0].offsetWidth;

  const dots = slides.map((slide, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', 'Show ' + slide.dataset.title);
    dot.addEventListener('click', () => go(target + distance(i - target)));
    controls.querySelector('.reel__dots').append(dot);
    return dot;
  });

  function draw() {
    slides.forEach((slide, i) => {
      const offset = distance(i - cursor.position);
      const depth = Math.min(1, Math.abs(offset));
      // Tip each outer edge toward the viewer. Keep the gap open while two cards turn.
      const x = offset * (103 - depth * 13);
      const turn = -Math.sign(offset) * depth * 30;
      const opacity = Math.max(0, 1 - Math.max(0, Math.abs(offset) - 1) * 1.75);
      slide.style.setProperty('--pose', `translateX(${x}%) perspective(${width * 2.8}px) rotateY(${turn}deg) scale(${1 - depth * .09})`);
      slide.style.setProperty('--tone', opacity * (1 - depth * .22));
      slide.style.visibility = opacity ? 'visible' : 'hidden';
      slide.style.zIndex = Math.round((2 - depth) * 100);
    });
  }

  function go(next, animate = true) {
    target = next;
    const index = wrap(next);
    const focusSlide = stage.contains(document.activeElement);
    slides.forEach((slide, i) => {
      const current = i === index;
      slide.tabIndex = current ? 0 : -1;
      if (current) {
        slide.setAttribute('aria-current', 'true');
        dots[i].setAttribute('aria-current', 'true');
      } else {
        slide.removeAttribute('aria-current');
        dots[i].removeAttribute('aria-current');
      }
    });
    controls.querySelector('[role="status"]').textContent =
      `${index + 1} of ${count}, ${slides[index].dataset.title}`;
    const finish = () => {
      if (focusSlide) slides[index].focus({ preventScroll: true });
    };
    if (animate && window.gsap && !reduced.matches) {
      gsap.to(cursor, {
        position: target, duration: .58, ease: 'power3.out', overwrite: true,
        onUpdate: draw, onComplete: finish
      });
    } else {
      window.gsap?.killTweensOf(cursor);
      cursor.position = target;
      draw();
      finish();
    }
  }

  controls.querySelector('[data-prev]').addEventListener('click', () => go(target - 1));
  controls.querySelector('[data-next]').addEventListener('click', () => go(target + 1));
  reel.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    go(target + (event.key === 'ArrowRight' ? 1 : -1));
  });

  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    drag = { x: event.clientX, y: event.clientY, start: cursor.position, id: event.pointerId };
    event.target.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = drag.x - event.clientX;
    if (!moved) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(dx) < Math.abs(drag.y - event.clientY)) { drag = null; return; }
      moved = true;
      window.gsap?.killTweensOf(cursor);
      stage.classList.add('is-dragging');
    }
    cursor.position = drag.start + dx / width;
    draw();
  });
  function release(event) {
    if (event.pointerId !== drag?.id) return;
    stage.classList.remove('is-dragging');
    const delta = cursor.position - drag.start;
    if (moved) go(Math.round(cursor.position + Math.sign(delta) * Math.min(.34, Math.abs(delta))));
    drag = null;
  }
  stage.addEventListener('lostpointercapture', release);
  // A browser fling can consume the first tap after a fast horizontal drag.
  // Keep ordinary vertical scrolling and two-finger zoom native.
  stage.addEventListener('touchmove', event => {
    if (drag && moved && event.touches.length === 1 && event.cancelable) event.preventDefault();
  }, { passive: false });
  // A side card advances the reel. Only the centered artwork opens in the viewer.
  stage.addEventListener('click', event => {
    const slide = event.target.closest('a');
    if (!slide || (slide.hasAttribute('aria-current') && (!moved || !event.detail))) return;
    event.preventDefault();
    event.stopPropagation();
    if (!moved) go(target + distance(slides.indexOf(slide) - target));
  }, true);
  stage.addEventListener('dragstart', event => event.preventDefault());
  stage.addEventListener('viewerselect', event => {
    go(slides.indexOf(event.target), false);
  });
  new ResizeObserver(() => {
    width = slides[0].offsetWidth;
    draw();
  }).observe(slides[0]);
  go(target, false);
}

document.querySelectorAll('[data-reel]').forEach(setupReel);
window.ScrollTrigger?.refresh();
