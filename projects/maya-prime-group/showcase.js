(() => {
  "use strict";

  const root = document.documentElement;
  const runway = document.querySelector(".studio-runway");
  const stage = document.querySelector(".studio-stage");
  const art = document.querySelector(".studio-art");
  const brand = art.querySelector(".studio-brand");
  const foreground = art.querySelector(".studio-set");
  const pixels = art.querySelector(".studio-pixels");
  const glint = art.querySelector(".studio-glint");
  const enter = document.querySelector(".studio-enter");
  const landing = document.querySelector("#landing");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

  // Coordinates of the illuminated glass in the unscaled 1738 × 905 photograph.
  const display = { x: 440, y: 202, w: 861, h: 450 };
  const eyeX = display.x + display.w / 2;
  const eyeY = display.y + display.h / 2;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const look = { x: 0, y: 0 };

  let heroScreen;
  let progress = 0;
  let brandScale = 1;
  let width, height, distance, startScale, endScale, startX, startY;
  let refreshing = false;
  let focusOnEntry = false;

  function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    distance = runway.offsetHeight;
    const portrait = width <= height;
    startScale = Math.min(width / (portrait ? 1640 : 1530), height / 905);
    endScale = Math.max(width / display.w, height / display.h) * 1.004;
    startX = (width - 1738 * startScale) / 2;
    const freeHeight = height - 905 * startScale;
    startY = portrait ? freeHeight * .48 : freeHeight;
  }

  function paintLook() {
    // The screen has a little overscan. Its pixels can move inside the stationary bezel.
    const weight = reducedMotion.matches ? 0 : Math.max(0, 1 - progress / .3) ** 2;
    const x = look.x * weight;
    const y = look.y * weight;
    const screenLead = reducedMotion.matches ? 0 : smooth(clamp(progress / .26, 0, 1));
    brand.setAttribute("transform",
      `translate(${eyeX - 5.5 * x} ${eyeY - 3.5 * y}) scale(${brandScale}) translate(${-eyeX} ${-eyeY})`);
    foreground.setAttribute("transform", `translate(${2 * x} ${1.4 * y})`);
    pixels.setAttribute("transform",
      `translate(${eyeX + 6 * x} ${eyeY + 3.2 * y - 6 * screenLead}) scale(${1 + .035 * screenLead}) translate(${-eyeX} ${-eyeY})`);
    glint.setAttribute("transform", `translate(${100 * x} 0)`);
    glint.setAttribute("opacity", Math.min(1, Math.abs(x) + Math.abs(y)));
  }

  function clearProjection() {
    if (heroScreen) {
      heroScreen.style.removeProperty("transform");
      heroScreen.style.removeProperty("clip-path");
      heroScreen.style.removeProperty("opacity");
    }
  }

  function paint(value) {
    if (refreshing) return;
    progress = clamp(value, 0, 1);
    const inside = Boolean(heroScreen && progress >= 1);
    const view = inside ? "project" : "studio";
    if (root.dataset.view !== view) {
      root.dataset.view = view;
      landing.inert = !inside;
      runway.inert = inside;
      if (inside) {
        clearProjection();
        if (focusOnEntry) heroScreen.focus({ preventScroll: true });
      }
      focusOnEntry = false;
    }
    if (inside) return;

    root.classList.toggle("studio-moving", progress > .09);
    const travel = reducedMotion.matches ? 0 : progress;
    const scale = startScale * (endScale / startScale) ** travel;
    brandScale = (startScale / scale) ** .42;
    const centerX = mix(startX + eyeX * startScale, width / 2, smooth(travel));
    const centerY = mix(startY + eyeY * startScale, height / 2, smooth(travel));
    const x = centerX - eyeX * scale;
    const y = centerY - eyeY * scale;
    art.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    paintLook();
    if (!heroScreen || reducedMotion.matches) return;

    // Only the glass is a window onto the live section. Clip its visible area
    // as the bezel leaves the viewport, keeping the site's typography undistorted.
    const left = Math.max(0, x + display.x * scale);
    const top = Math.max(0, y + display.y * scale);
    const right = Math.min(width, x + (display.x + display.w) * scale);
    const bottom = Math.min(height, y + (display.y + display.h) * scale);
    const visibleW = right - left;
    const visibleH = bottom - top;
    const pageScale = Math.max(visibleW / width, visibleH / height);
    const sideCrop = Math.max(0, (width - visibleW / pageScale) / 2);
    const verticalCrop = Math.max(0, (height - visibleH / pageScale) / 2);
    const pageX = left - sideCrop * pageScale;
    const pageY = top - verticalCrop * pageScale - (distance - window.scrollY);
    heroScreen.style.transform = `translate3d(${pageX}px, ${pageY}px, 0) scale(${pageScale})`;
    heroScreen.style.clipPath = `inset(${verticalCrop}px ${sideCrop}px)`;
    heroScreen.style.opacity = smooth(clamp((progress - .06) / .19, 0, 1));
  }

  function startCamera() {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add("camera-ready");
    measure();
    paint(window.scrollY / distance);

    const easeX = gsap.quickTo(look, "x", { duration: .42, ease: "power2.out", onUpdate: paintLook });
    const easeY = gsap.quickTo(look, "y", { duration: .42, ease: "power2.out", onUpdate: paintLook });
    const rest = () => { easeX(0); easeY(0); };
    window.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || !finePointer.matches || reducedMotion.matches || progress >= .3) return;
      easeX(clamp(2 * event.clientX / width - 1, -1, 1));
      easeY(clamp(2 * event.clientY / height - 1, -1, 1));
    }, { passive: true });
    root.addEventListener("pointerleave", rest);
    window.addEventListener("blur", rest);
    finePointer.addEventListener("change", rest);

    // Let the shared landing-page animations measure their untransformed layout.
    ScrollTrigger.addEventListener("refreshInit", () => {
      refreshing = true;
      clearProjection();
      measure();
    });
    ScrollTrigger.addEventListener("refresh", () => {
      refreshing = false;
      paint(window.scrollY / distance);
    });
    ScrollTrigger.create({
      trigger: runway,
      start: "top top",
      end: "bottom top",
      onUpdate: trigger => paint(trigger.progress)
    });
    reducedMotion.addEventListener("change", () => {
      clearProjection();
      rest();
      ScrollTrigger.refresh();
    });
    new ResizeObserver(() => {
      if (stage.clientWidth !== width || stage.clientHeight !== height || runway.offsetHeight !== distance) {
        ScrollTrigger.refresh();
      }
    }).observe(stage);
  }

  async function mountLanding() {
    // Read the canonical site each time. Its sections, controls and asset URLs
    // then live in this document and share the camera's native scroll position.
    const response = await fetch("landing.html");
    if (!response.ok) throw new Error("The project page could not be opened.");
    const template = document.createElement("template");
    template.innerHTML = await response.text();
    const source = template.content;
    const route = source.querySelector("#route-story");
    const story = source.querySelector("#top");
    heroScreen = story.querySelector(".story-screen");
    heroScreen.tabIndex = -1;
    landing.append(source.querySelector(".icon-bank"), story, route, source.querySelector(".quick-contact"),
                   ...source.querySelectorAll("#model-dialog, #plan-dialog"));
    paint(window.scrollY / distance);

    const script = document.createElement("script");
    script.src = "app.js?v=2";
    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    ScrollTrigger.refresh();
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor && landing.contains(anchor)) {
      anchor.scrollIntoView({ behavior: "instant" });
    }

    enter.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      focusOnEntry = event.detail === 0;
      window.scrollTo({ top: distance, behavior: reducedMotion.matches ? "instant" : "smooth" });
    });
  }

  if (!window.gsap || !window.ScrollTrigger) return;
  startCamera();
  mountLanding().catch(() => {
    // The link also opens the original site if this file is viewed outside an HTTP server.
    enter.querySelector("span").textContent = "כניסה לפרויקט";
    enter.removeAttribute("aria-label");
    enter.classList.add("direct-entry");
  });
})();
