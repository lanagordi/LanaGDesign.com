import {clamp} from './motion.js';

const wordDuration = 145;
const wordStagger = 6;
const hoverFade = 90;
const restingOpacity = .24;
const easing = 'cubic-bezier(.22, 1, .36, 1)';

function wrapWords(element) {
  const words = [];
  const originals = new Map();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  for (const node of textNodes) {
    if (!node.data.trim()) continue;
    const wrapper = document.createElement('span');
    for (const part of node.data.match(/\s+|\S+/g)) {
      if (!part.trim()) {
        wrapper.append(part);
        continue;
      }
      const word = document.createElement('span');
      word.className = 'about-word';
      word.textContent = part;
      wrapper.append(word);
      words.push(word);
    }
    originals.set(wrapper, node);
    node.replaceWith(wrapper);
  }
  return {
    words,
    restore() {
      for (const [wrapper, node] of originals) wrapper.replaceWith(node);
    }
  };
}

function animateHoverWord(word, index) {
  const wordStart = hoverFade + index * wordStagger;
  const duration = wordStart + wordDuration;
  return word.animate([
    {opacity: 1, offset: 0, easing: 'ease-out'},
    {opacity: .46, offset: hoverFade / duration},
    {opacity: .46, offset: wordStart / duration, easing},
    {opacity: 1, offset: 1}
  ], {duration, fill: 'both'});
}

function startScrollReveal(element) {
  const {words, restore} = wrapWords(element);
  const duration = wordDuration + (words.length - 1) * wordStagger;
  const animations = words.map((word, index) => word.animate(
    [{opacity: restingOpacity}, {opacity: 1}],
    {duration: wordDuration, delay: index * wordStagger, easing, fill: 'both'}
  ));
  animations.push(element.animate(
    [{translate: '0 9px'}, {translate: 'none'}],
    {duration, easing, fill: 'both'}
  ));
  for (const animation of animations) {
    animation.pause();
    animation.currentTime = 0;
  }
  element.classList.remove('is-awaiting-reveal');
  return {animations, duration, restore, progress: 0, target: 0};
}

function release(reveal) {
  for (const animation of reveal.animations) animation.cancel();
  reveal.restore();
}

export function createAboutEntrance(copy) {
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const paragraphs = Array.from(copy.querySelectorAll('p'), element => ({element, finished: false}));
  let reduced = true;
  let replay;
  let distance;

  function finish(paragraph) {
    if (paragraph.reveal) release(paragraph.reveal);
    paragraph.reveal = null;
    paragraph.finished = true;
    paragraph.element.classList.remove('is-awaiting-reveal');
  }

  function finishReplay() {
    if (!replay) return;
    release(replay);
    replay = null;
  }

  copy.addEventListener('pointerenter', event => {
    if (reduced || replay || !hover.matches || event.pointerType !== 'mouse' ||
        paragraphs.some(paragraph => !paragraph.finished)) return;
    const {words, restore} = wrapWords(copy);
    const animations = words.map(animateHoverWord);
    const run = {animations, restore};
    replay = run;
    animations.at(-1).finished.then(() => {
      if (replay === run) finishReplay();
    }, () => {});
  });

  return {
    measure() {
      if (reduced) return;
      const top = copy.getBoundingClientRect().top + scrollY;
      distance = Math.min(205, Math.max(100, innerHeight * .24));
      for (const paragraph of paragraphs) {
        const pageTop = top + paragraph.element.offsetTop;
        paragraph.start = pageTop - innerHeight * .84;
        paragraph.bottom = pageTop + paragraph.element.offsetHeight;
      }
    },
    update(y, now) {
      if (reduced) return false;
      let catchingUp = false;
      for (const paragraph of paragraphs) {
        if (paragraph.finished || y <= paragraph.start) continue;
        if (y >= paragraph.bottom) {
          finish(paragraph);
          continue;
        }
        const reveal = paragraph.reveal ??= startScrollReveal(paragraph.element);
        reveal.target = Math.max(reveal.target, clamp((y - paragraph.start) / distance));
        const elapsed = Math.min(now - (reveal.lastFrame ?? now), 48);
        reveal.lastFrame = now;
        // Limit the rate at which fast wheel steps or anchor jumps reveal text.
        reveal.progress = Math.min(reveal.target, reveal.progress + elapsed / 450);
        if (reveal.progress >= 1) finish(paragraph);
        else {
          for (const animation of reveal.animations) {
            animation.currentTime = reveal.progress * reveal.duration;
          }
          catchingUp ||= reveal.progress < reveal.target;
        }
      }
      return catchingUp;
    },
    setReducedMotion(enabled) {
      if (reduced === enabled) return;
      reduced = enabled;
      if (enabled) finishReplay();
      for (const paragraph of paragraphs) {
        if (enabled && paragraph.reveal) finish(paragraph);
        paragraph.element.classList.toggle('is-awaiting-reveal', !enabled && !paragraph.finished);
      }
    }
  };
}
