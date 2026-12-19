// Native anchor navigation also tries to align the target in the portfolio
// viewport. Move only the current document and let the case study follow.
export function scrollSection(target, reduced) {
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  window.scrollTo({
    top: target.getBoundingClientRect().top + scrollY - padding - margin,
    behavior: reduced ? 'instant' : 'smooth'
  });
}
