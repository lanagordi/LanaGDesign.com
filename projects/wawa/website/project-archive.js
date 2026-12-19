const ALL_PROJECTS = 'כל הפרויקטים';
const FILTER_EXIT_MS = 180;

// Sidebar shortcuts use the archive's existing tags without changing its filter list.
const MENU_CATEGORIES = new Map([
  ['בנייה ירוקה – ת"י 5281', ['5281']],
  ['משרדים ומסחר', ['משרדים', 'מסחר']],
  ['מבני ציבור ותשתיות', ['מבני ציבור', 'תשתיות']],
]);

export function normalizeArchiveCategory(value, categories) {
  return categories.includes(value) || MENU_CATEGORIES.has(value) ? value : ALL_PROJECTS;
}

function matchesCategory(project, category) {
  if (category === ALL_PROJECTS) return true;
  const tags = MENU_CATEGORIES.get(category);
  return tags ? tags.some(tag => project.categories.includes(tag)) : project.categories.includes(category);
}

export function projectsForCategory(projects, category) {
  return category === ALL_PROJECTS ? projects : projects.filter(project => matchesCategory(project, category));
}

export function archiveCategoryUrl(href, category) {
  const url = new URL(href);
  if (category === ALL_PROJECTS) url.searchParams.delete('category');
  else url.searchParams.set('category', category);
  return `${url.pathname}${url.search}${url.hash}`;
}

function countLabel(count) {
  return count === 1 ? 'פרויקט אחד' : `${count} פרויקטים`;
}

/** One selected taxonomy category is shared by the desktop rail and mobile dialog. */
export function createProjectArchive(root, environment = {}) {
  if (!root) return {selectCategory() {}, destroy() {}};
  const doc = root.ownerDocument;
  const view = environment.view || doc.defaultView;
  const setTimer = environment.setTimeout || view.setTimeout.bind(view);
  const clearTimer = environment.clearTimeout || view.clearTimeout.bind(view);
  const requestFrame = environment.requestAnimationFrame || view.requestAnimationFrame.bind(view);
  const cancelFrame = environment.cancelAnimationFrame || view.cancelAnimationFrame.bind(view);
  const grid = root.querySelector('.archive-grid');
  const buttons = [...root.querySelectorAll('.archive-filter[data-category]')];
  const categories = [...new Set([ALL_PROJECTS, ...buttons.map(button => button.dataset.category)])];
  const projects = [...root.querySelectorAll('.archive-card[data-categories]')].map(card => {
    let categories = [];
    try { categories = JSON.parse(card.dataset.categories); } catch {}
    return {card, categories: Array.isArray(categories) ? categories : []};
  });
  const media = view.matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = root.querySelector('#project-filters');
  const openers = [...root.querySelectorAll('[data-open-project-filters]')];
  const listeners = [];
  let selected = normalizeArchiveCategory(new URL(view.location.href).searchParams.get('category'), categories);
  let timer;
  let frame;
  let revision = 0;
  let returnFocus;
  let outsideStarted = false;
  const reducedMotion = () => media.matches || doc.body.classList.contains('reduced-motion');
  const on = (target, type, callback) => {
    if (!target) return;
    target.addEventListener(type, callback);
    listeners.push(() => target.removeEventListener(type, callback));
  };

  function cancelPending() {
    clearTimer(timer);
    cancelFrame(frame);
    timer = undefined;
    frame = undefined;
  }

  function updateControls(category) {
    const count = projectsForCategory(projects, category).length;
    const activeTags = MENU_CATEGORIES.get(category) || [category];
    buttons.forEach(button => {
      const active = activeTags.includes(button.dataset.category);
      button.setAttribute('aria-pressed', String(active));
      const counter = button.querySelector('[data-filter-count]');
      if (counter) counter.textContent = String(projectsForCategory(projects, button.dataset.category).length);
    });
    root.querySelectorAll('.archive-result-count').forEach(label => { label.textContent = countLabel(count); });
    root.querySelectorAll('.archive-active-category').forEach(label => { label.textContent = category; });
  }

  function commitCards(category, scrollResults = false) {
    projects.forEach(project => {
      project.card.hidden = !matchesCategory(project, category);
    });
    root.dispatchEvent(new view.CustomEvent('archive:filterchange', {
      bubbles: true,
      detail: {category, count: projectsForCategory(projects, category).length},
    }));
    if (scrollResults) {
      const results = root.querySelector('.archive-results');
      const header = doc.querySelector('.site-header');
      const headerHeight = header?.offsetHeight || Number.parseFloat(view.getComputedStyle(doc.documentElement).getPropertyValue('--header')) || 0;
      if (results && results.getBoundingClientRect().top < headerHeight) {
        view.scrollTo({top: results.getBoundingClientRect().top + view.scrollY - headerHeight, behavior: reducedMotion() ? 'instant' : 'smooth'});
      }
    }
  }

  function finishTransition() {
    grid?.classList.remove('is-filtering');
    grid?.setAttribute('aria-busy', 'false');
  }

  function selectCategory(value, {animate = true, updateUrl = true} = {}) {
    const category = normalizeArchiveCategory(value, categories);
    if (category === selected && animate) {
      if (updateUrl) view.history.replaceState(view.history.state, '', archiveCategoryUrl(view.location.href, category));
      return;
    }
    selected = category;
    const currentRevision = ++revision;
    cancelPending();
    updateControls(category);
    if (updateUrl) view.history.replaceState(view.history.state, '', archiveCategoryUrl(view.location.href, category));
    if (!animate || reducedMotion() || !grid) {
      commitCards(category, animate);
      finishTransition();
      return;
    }
    grid.setAttribute('aria-busy', 'true');
    grid.classList.add('is-filtering');
    timer = setTimer(() => {
      if (currentRevision !== revision) return;
      commitCards(category, true);
      frame = requestFrame(() => {
        if (currentRevision === revision) finishTransition();
      });
    }, FILTER_EXIT_MS);
  }

  function openFilters(opener) {
    if (!dialog || dialog.open) return;
    returnFocus = opener;
    openers.forEach(button => button.setAttribute('aria-expanded', 'true'));
    dialog.showModal();
  }

  function closeFilters() {
    if (dialog?.open) dialog.close();
  }

  buttons.forEach(button => on(button, 'click', () => selectCategory(button.dataset.category)));
  root.querySelectorAll('[data-archive-reset]').forEach(button => on(button, 'click', () => selectCategory(ALL_PROJECTS)));
  openers.forEach(button => on(button, 'click', () => openFilters(button)));
  root.querySelectorAll('[data-close-project-filters], [data-apply-project-filters]').forEach(button => on(button, 'click', closeFilters));
  on(dialog, 'cancel', event => { event.preventDefault(); closeFilters(); });
  on(dialog, 'close', () => {
    openers.forEach(button => button.setAttribute('aria-expanded', 'false'));
    returnFocus?.focus({preventScroll: true});
  });
  on(dialog, 'pointerdown', event => { outsideStarted = event.target === dialog; });
  on(dialog, 'click', event => {
    if (event.target === dialog && outsideStarted) closeFilters();
    outsideStarted = false;
  });
  on(view, 'popstate', () => {
    selectCategory(new URL(view.location.href).searchParams.get('category'), {animate: false, updateUrl: false});
  });
  on(media, 'change', () => {
    if (reducedMotion()) selectCategory(selected, {animate: false, updateUrl: false});
  });
  // Invalid deep links fall back to the complete archive without rewriting other parameters.
  selectCategory(selected, {animate: false, updateUrl: false});
  return {
    selectCategory,
    get selectedCategory() { return selected; },
    destroy() {
      ++revision;
      cancelPending();
      finishTransition();
      listeners.forEach(remove => remove());
    },
  };
}

if (typeof document !== 'undefined') createProjectArchive(document.querySelector('.projects-page'));
