export function createNavigation(dialog, toggle) {
  const panel = dialog.querySelector('.menu-panel');
  const menuLinks = dialog.querySelector('.menu-links');
  const topLinks = [...dialog.querySelectorAll('.menu-link')];
  const parents = [...dialog.querySelectorAll('.menu-parent[aria-controls]')];
  const hoverPointer = matchMedia('(hover: hover) and (pointer: fine)');
  const exitTimers = new Map();
  let travelTimer;
  let hoverOpenedButton;
  let closing;
  const exitDuration = 240;
  const travelDuration = 170;
  const reduceMotion = () => document.body.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  function submenuFor(button) {
    const submenu = document.getElementById(button.getAttribute('aria-controls'));
    return submenu?.classList.contains('menu-sublist') && button.closest('li')?.contains(submenu) ? submenu : null;
  }
  function cancelTravel() {
    clearTimeout(travelTimer);
    travelTimer = undefined;
  }
  function cancelExit(submenu) {
    clearTimeout(exitTimers.get(submenu));
    exitTimers.delete(submenu);
    submenu.classList.remove('is-leaving');
  }
  function hideSubmenu(button, immediate = false) {
    const submenu = submenuFor(button);
    if (!submenu) return;
    button.setAttribute('aria-expanded', 'false');
    button.closest('li')?.querySelector('.menu-subtoggle')?.setAttribute('aria-expanded', 'false');
    submenu.inert = true;
    submenu.setAttribute('aria-hidden', 'true');
    if (submenu.classList.contains('is-leaving') && !immediate && !reduceMotion()) return;
    cancelExit(submenu);
    if (submenu.hidden || immediate || reduceMotion()) {
      submenu.hidden = true;
      return;
    }
    submenu.classList.add('is-leaving');
    exitTimers.set(submenu, setTimeout(() => {
      submenu.hidden = true;
      submenu.classList.remove('is-leaving');
      exitTimers.delete(submenu);
    }, exitDuration));
  }
  function collapseSubmenus(immediate = false) {
    cancelTravel();
    hoverOpenedButton = null;
    parents.forEach(button => hideSubmenu(button, immediate));
  }
  function expandSubmenu(button, fromHover = false) {
    cancelTravel();
    parents.forEach(other => { if (other !== button) hideSubmenu(other); });
    const submenu = submenuFor(button);
    if (!submenu) return;
    cancelExit(submenu);
    submenu.hidden = false;
    submenu.inert = false;
    submenu.removeAttribute('aria-hidden');
    button.setAttribute('aria-expanded', 'true');
    button.closest('li')?.querySelector('.menu-subtoggle')?.setAttribute('aria-expanded', 'true');
    hoverOpenedButton = fromHover ? button : null;
  }
  function focusedChildInOpenSubmenu() {
    const focused = document.activeElement;
    if (!focused?.matches(':focus-visible')) return false;
    return parents.some(button => {
      const submenu = submenuFor(button);
      return submenu && !submenu.hidden && !submenu.inert && submenu.contains(focused);
    });
  }
  function resetSubmenus() {
    collapseSubmenus(true);
  }
  function scheduleTravelClose(event) {
    if (!hoverPointer.matches || event.pointerType === 'touch') return;
    cancelTravel();
    travelTimer = setTimeout(() => {
      travelTimer = undefined;
      if (!focusedChildInOpenSubmenu()) collapseSubmenus();
    }, travelDuration);
  }
  function hoverLink(link) {
    cancelTravel();
    const submenu = parents.includes(link) ? submenuFor(link) : null;
    if (focusedChildInOpenSubmenu() && !submenu?.contains(document.activeElement)) return;
    if (submenu) {
      if (submenu.hidden || submenu.classList.contains('is-leaving')) expandSubmenu(link, true);
    } else collapseSubmenus();
  }
  // Crossing a lower row diagonally on the way to the flyout should not dismiss it.
  function deferSwitch(link) {
    cancelTravel();
    travelTimer = setTimeout(() => hoverLink(link), travelDuration);
  }
  topLinks.forEach(link => {
    link.addEventListener('pointerenter', event => {
      if (!hoverPointer.matches || event.pointerType === 'touch') return;
      if (hoverOpenedButton && hoverOpenedButton !== link) deferSwitch(link);
      else hoverLink(link);
    });
    link.addEventListener('pointermove', event => {
      if (travelTimer && event.pointerType !== 'touch' && event.movementX < 0) deferSwitch(link);
    });
  });
  parents.forEach(button => {
    const submenu = submenuFor(button);
    const disclosure = button.closest('li')?.querySelector('.menu-subtoggle');
    button.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') {
        hoverOpenedButton = null;
        cancelTravel();
      }
    });
    button.addEventListener('pointerleave', scheduleTravelClose);
    if (button.tagName === 'A') button.addEventListener('focus', () => expandSubmenu(button));
    submenu?.addEventListener('pointerenter', cancelTravel);
    submenu?.addEventListener('pointerleave', scheduleTravelClose);
    disclosure?.addEventListener('pointerenter', cancelTravel);
    disclosure?.addEventListener('pointerleave', scheduleTravelClose);
    disclosure?.addEventListener('click', () => {
      if (!submenu) return;
      if (submenu.hidden || submenu.classList.contains('is-leaving')) expandSubmenu(button);
      else collapseSubmenus();
    });
    button.addEventListener('click', event => {
      if (!submenu) return;
      if (button.tagName === 'A') return;
      if (hoverOpenedButton === button && event.detail > 0 && event.pointerType !== 'touch') {
        hoverOpenedButton = null;
        return;
      }
      if (submenu.hidden || submenu.classList.contains('is-leaving')) expandSubmenu(button);
      else collapseSubmenus();
    });
  });
  menuLinks.addEventListener('pointerenter', cancelTravel);
  menuLinks.addEventListener('pointerleave', scheduleTravelClose);
  resetSubmenus();

  function close() {
    if (closing) return closing;
    if (!dialog.open) return Promise.resolve();
    cancelTravel();
    dialog.classList.remove('is-open');
    dialog.classList.add('is-closing');
    toggle.setAttribute('aria-expanded', 'false');
    closing = new Promise(resolve => {
      let timeout;
      const finish = () => {
        clearTimeout(timeout);
        panel.removeEventListener('transitionend', onEnd);
        dialog.close();
        dialog.classList.remove('is-closing');
        document.body.classList.remove('menu-open');
        collapseSubmenus(true);
        resolve();
      };
      const onEnd = event => {
        if (event.target === panel && event.propertyName === 'transform') finish();
      };
      panel.addEventListener('transitionend', onEnd);
      timeout = setTimeout(finish, reduceMotion() ? 0 : 430);
    }).finally(() => { closing = null; });
    return closing;
  }

  function open() {
    if (dialog.open || closing) return;
    document.body.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    dialog.showModal();
    resetSubmenus();
    panel.scrollTop = 0;
    // Establish the off-screen position before starting the entrance transition.
    panel.getBoundingClientRect();
    dialog.classList.add('is-open');
  }

  toggle.addEventListener('click', open);
  dialog.querySelector('.menu-close').addEventListener('click', close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = [...panel.querySelectorAll('a[href],button:not(:disabled)')].filter(element => !element.closest('[hidden], [inert]') && element.getClientRects().length);
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });
  let pointerStartedOutside = false;
  dialog.addEventListener('pointerdown', event => { pointerStartedOutside = event.target === dialog; });
  dialog.addEventListener('click', event => {
    if (event.target === dialog && pointerStartedOutside) close();
    pointerStartedOutside = false;
  });
  return {close};
}
