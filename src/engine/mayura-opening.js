// Keep the original illustrated bird in view while the stationery opens.
const stories = {
  jade: { duration: 1280, bend: .34, lift: 35, turn: -4, sweep: 'my-sweep-jade' },
  garnet: { duration: 1460, bend: .46, lift: 62, turn: 3, sweep: 'my-sweep-garnet' },
  pearl: { duration: 1170, bend: .32, lift: 18, turn: -2, sweep: 'my-sweep-pearl' },
};
export function openMayura(gate, body, landing, finish) {
  const inv = gate.querySelector('.inv');
  const kind = inv?.classList.contains('inv--v-mayura-garnet') ? 'garnet'
    : inv?.classList.contains('inv--v-mayura-pearl') ? 'pearl' : 'jade';
  const spec = stories[kind];
  const original = gate.querySelector('[data-my-primary]');
  const target = landing?.querySelector('[data-my-dock]') || landing?.querySelector('[data-my-primary]');
  if (!inv || !landing || typeof gate.animate !== 'function') return false;

  const from = original?.getBoundingClientRect();
  body.classList.add('is-mayura-staged', 'is-mayura-arriving');
  landing.classList.add('my-landing');
  body.querySelector('.inv')?.classList.add('is-opened');
  landing.scrollIntoView({ behavior: 'instant', block: 'start' });
  const to = target?.getBoundingClientRect();
  let flight, birdAnimation;
  let settled = false;
  if (from?.width && to?.width && original.complete && original.naturalWidth) {
    const stored = original.style.cssText;
    const size = to.width / from.width;
    const dx = to.left - from.left;
    const dy = to.top - from.top;
    const opacityOf = el => Number(getComputedStyle(el.closest('.my-entry')).opacity) || 1;
    const a = opacityOf(original);
    const b = opacityOf(target);
    const bridge = document.createElement('div');
    bridge.className = 'my-opening-bridge';
    bridge.setAttribute('aria-hidden', 'true');
    gate.after(bridge);
    target.style.visibility = 'hidden';
    original.style.cssText = `position:absolute;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;transform-origin:0 0`;
    bridge.append(original);
    const flipped = getComputedStyle(target.closest('.my-bird-idle')).scale.startsWith('-');
    const sx = flipped ? -size : size;
    const finalX = flipped ? dx + to.width : dx;
    birdAnimation = original.animate([
      { transform:'translate(0,0) scale(1)', opacity:a },
      { transform:`translate(${dx * spec.bend}px,${dy * .44 - spec.lift}px) scale(1.06) rotate(${spec.turn}deg)`, opacity:Math.max(a,b), offset:.43 },
      { transform:`translate(${finalX}px,${dy}px) scale(${sx},${size})`, opacity:b },
    ], {duration:spec.duration, easing:'cubic-bezier(.46,.04,.2,1)', fill:'both'});
    flight = (commit) => {
      birdAnimation.cancel();
      if (commit && target.isConnected) {
        original.style.cssText = stored;
        target.replaceWith(original);
      } else target.style.removeProperty('visibility');
      bridge.remove();
    };
  }
  gate.style.setProperty('--my-opening-ms', `${spec.duration}ms`);
  body.style.setProperty('--my-opening-ms', `${spec.duration}ms`);
  gate.classList.add('is-mayura-sweeping', spec.sweep);

  const cleanup = () => {
    clearTimeout(fallback);
    gate.removeEventListener('animationend', end);
    document.removeEventListener('env:navigate', navigate);
    window.removeEventListener('resize', resize);
  };
  const settle = () => {
    if (settled) return; settled = true;
    cleanup(); flight?.(true); finish();
    landing.setAttribute('tabindex','-1');
    landing.focus({preventScroll:true});
    body.classList.remove('is-mayura-arriving');
    landing.classList.remove('my-landing');
  };
  const end = event => { if (event.target === gate && event.animationName === spec.sweep) settle(); };
  const navigate = () => { settled = true; cleanup(); flight?.(false); };
  const resize = () => settle();
  const fallback = setTimeout(settle, spec.duration + 180);
  gate.addEventListener('animationend', end);
  document.addEventListener('env:navigate', navigate, {once:true});
  window.addEventListener('resize', resize, {once:true});
  return true;
}
