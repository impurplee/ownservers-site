const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav-links');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  nav?.classList.toggle('open', open);
});

nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'Open navigation');
}));

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('in-view'));
}

document.querySelectorAll('.faq-list details').forEach((item) => {
  item.addEventListener('toggle', () => {
    if (item.open) document.querySelectorAll('.faq-list details').forEach((other) => {
      if (other !== item) other.open = false;
    });
  });
});

const progressLine = document.querySelector('.page-progress > span');
let progressFrame = false;
const paintProgress = () => {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
  progressLine?.style.setProperty('transform', `scaleX(${Math.min(1, Math.max(0, progress))})`);
  progressFrame = false;
};

window.addEventListener('scroll', () => {
  if (progressFrame) return;
  progressFrame = true;
  requestAnimationFrame(paintProgress);
}, { passive: true });
paintProgress();

// Add a damped, weighted feel to wheel input without replacing touch or keyboard scrolling.
if (!reducedMotion.matches && 'requestAnimationFrame' in window) {
  let targetY = window.scrollY;
  let positionY = targetY;
  let frame = 0;
  let lastFrameAt = 0;
  const root = document.documentElement;
  const originalScrollBehavior = root.style.scrollBehavior;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const stopWheelMotion = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    targetY = window.scrollY;
    positionY = targetY;
    root.style.scrollBehavior = originalScrollBehavior;
  };

  const animateWheel = (now) => {
    const elapsed = Math.min(32, Math.max(1, now - (lastFrameAt || now - 16)));
    lastFrameAt = now;
    const blend = 1 - Math.exp(-elapsed / 118);
    positionY += (targetY - positionY) * blend;

    const restoreBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, positionY);
    root.style.scrollBehavior = restoreBehavior;

    if (Math.abs(targetY - positionY) < 0.55) {
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, targetY);
      root.style.scrollBehavior = originalScrollBehavior;
      frame = 0;
      lastFrameAt = 0;
      return;
    }
    frame = requestAnimationFrame(animateWheel);
  };

  window.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.target instanceof Element && event.target.closest('[data-native-scroll]')) return;

    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 34
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1;
    const delta = event.deltaY * unit;
    if (!Number.isFinite(delta) || Math.abs(delta) < 0.1) return;

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxScroll < 1) return;
    if (!frame) targetY = window.scrollY;
    const nextTarget = clamp(targetY + delta * 1.08, 0, maxScroll);
    if (Math.abs(nextTarget - targetY) < 0.1) return;

    event.preventDefault();
    targetY = nextTarget;
    if (!frame) {
      positionY = window.scrollY;
      frame = requestAnimationFrame(animateWheel);
    }
  }, { passive: false });

  window.addEventListener('touchstart', stopWheelMotion, { passive: true });
  window.addEventListener('pointerdown', stopWheelMotion, { passive: true });
  window.addEventListener('keydown', (event) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) stopWheelMotion();
  });
  window.addEventListener('resize', () => {
    targetY = clamp(targetY, 0, Math.max(0, document.documentElement.scrollHeight - window.innerHeight));
  }, { passive: true });
}
