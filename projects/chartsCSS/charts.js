const hero = document.querySelector('.hero');
const sculpture = document.querySelector('.sculpture');
const replay = document.querySelector('.replay');

const picker = document.querySelector('.chart-picker');
const example = document.querySelector('.chart-example');
const chart = example.querySelector('table');
const rows = [...chart.tBodies[0].rows];
const columns = rows.map(row => Number(row.cells[1].textContent));
const series = [
  [36, 74, 53, 92, 68],
  [18, 41, 30, 56, 48],
  [10, 25, 12, 36, 23]
];
const totals = columns.map((_, i) => series.reduce((sum, values) => sum + values[i], 0));

function showChart(link, button) {
  const title = button.textContent.trim().replace(/\s+/g, ' ');
  picker.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-pressed', 'true');
  example.querySelector('h3').textContent = title;
  example.querySelector('a').href = link.href;
  chart.caption.textContent = title + ' example';
  chart.className = 'charts-css show-labels show-primary-axis show-4-secondary-axes ' + link.dataset.chart;

  const types = chart.classList;
  const continuous = types.contains('area') || types.contains('line');
  const datasets = types.contains('multiple') ? series : [continuous ? series[0] : columns];
  rows.forEach((row, index) => {
    // A percentage stack fills every column. A regular stack shares one scale.
    const scale = types.contains('percentage') ? totals[index] :
      types.contains('stacked') ? Math.max(...totals) : 100;
    const cells = datasets.map((values, i) => {
      const cell = document.createElement('td');
      cell.style.setProperty('--size', values[index] / scale);
      if (continuous) cell.style.setProperty('--start', (values[index - 1] ?? 0) / scale);
      const value = document.createElement('span');
      value.className = 'sr-only';
      value.textContent = types.contains('percentage') ? Math.round(100 * values[index] / scale) + '%' : values[index];
      if (datasets.length > 1) value.prepend('Series ' + (i + 1) + ', ');
      cell.append(value);
      return cell;
    });
    row.replaceChildren(row.cells[0], ...cells);
  });
}

// Without scripting the same icons take visitors straight to the documentation.
picker.querySelectorAll('a').forEach(link => {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-controls', example.id);
  button.setAttribute('aria-pressed', String(link.dataset.chart === 'column'));
  button.append(...link.childNodes);
  button.addEventListener('click', () => showChart(link, button));
  link.replaceWith(button);
});
document.querySelector('.color-tools').hidden = false;

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  const mark = gsap.timeline({ paused: true }).from('.symbol g', {
    svgOrigin: '256 256', rotation: -1080, duration: 1.6, stagger: .15, ease: 'power2.inOut'
  });
  replay.hidden = false;
  replay.addEventListener('click', () => mark.restart());

  motion.add('(prefers-reduced-motion: no-preference)', () => {
    const stage = document.querySelector('.hero__stage');
    const scroll = { trigger: hero, start: 'top top', end: 'bottom top', scrub: .5 };
    gsap.to(sculpture, { yPercent: 18, scale: .8, ease: 'none', scrollTrigger: scroll });
    gsap.to('.dial', { rotation: 35, ease: 'none', scrollTrigger: { ...scroll } });
    if (scrollY < 10) {
      gsap.from('.hero__description, .hero .text-link', {
        opacity: 0, y: 12, duration: .7, stagger: .08, delay: .48, clearProps: 'opacity,transform'
      });
    }
    ScrollTrigger.create({ trigger: '.symbol', start: 'top 80%', once: true, onEnter: () => mark.restart() });
    gsap.utils.toArray('.study > section > .chapter, .steps li, .challenges > div, .architecture > div, .specimens > *, .feedback').forEach(el => {
      gsap.from(el, {
        opacity: 0, y: 24, ease: 'power3.out', duration: .78, clearProps: 'opacity,transform',
        scrollTrigger: { trigger: el, start: 'top 96%', once: true }
      });
    });
    gsap.utils.toArray('.process img, .research__goal img, .solution__art img, .wireframes img, .model img, .screens img').forEach(img => {
      gsap.fromTo(img, { yPercent: 8, scale: .94 }, {
        yPercent: -3, scale: 1, ease: 'none',
        scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom 28%', scrub: .55 }
      });
    });
    gsap.from('.chart-picker button', {
      y: 16, opacity: 0, duration: .55, stagger: .035, ease: 'power3.out',
      clearProps: 'opacity,transform',
      scrollTrigger: { trigger: picker, start: 'top 96%', once: true }
    });

    // Load the 3D renderer only when supported. The same pose is the static cover.
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    let active = true, model, controls;
    if (gl) import('./mark.js').then(({ mountMark }) => {
      if (!active) return;
      model = mountMark(sculpture, canvas, gl);
      controls = gsap.context(() => {
        const { state, render } = model;
        if (scrollY < 10 && performance.now() < 1200) {
          gsap.from(state, { intro: 1, duration: 1.6, ease: 'power3.out', onUpdate: render });
        }
        gsap.to(state, { scroll: 1, ease: 'none', onUpdate: render, scrollTrigger: { ...scroll } });
        if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const moveX = gsap.quickTo(state, 'x', { duration: .85, ease: 'power3.out', onUpdate: render });
        const moveY = gsap.quickTo(state, 'y', { duration: .85, ease: 'power3.out', onUpdate: render });
        function point(event) {
          const rect = stage.getBoundingClientRect();
          moveX(gsap.utils.clamp(-1, 1, (event.clientX - rect.left) * 2 / rect.width - 1));
          moveY(gsap.utils.clamp(-1, 1, (event.clientY - rect.top) * 2 / rect.height - 1));
        }
        function reset() { moveX(0); moveY(0); }
        hero.addEventListener('pointermove', point);
        hero.addEventListener('pointerleave', reset);
        return () => {
          hero.removeEventListener('pointermove', point);
          hero.removeEventListener('pointerleave', reset);
        };
      });
    }).catch(() => model?.dispose());
    return () => {
      active = false;
      controls?.revert();
      model?.dispose();
      mark.pause(0);
    };
  });
}
