// Carry the original branches across the gate. The frame silhouetted in the
// next scene is just a measuring slot, never a second visible set of flowers.
export const AMORA_OPENING_MS = 1460;
const sides = ['left', 'right'];
const selector = side => `.amora-flower--${side}`;

function measure(leaf) {
  const box = leaf.offsetParent?.getBoundingClientRect();
  if (!box) return null;
  const style = getComputedStyle(leaf);
  const image = leaf.querySelector('img');
  const width = leaf.offsetWidth;
  const height = leaf.offsetHeight;
  return width && height ? {
    x: box.left + leaf.offsetLeft, y: box.top + leaf.offsetTop, width, height,
    rotate: style.rotate || 'none', transform: style.transform, opacity: style.opacity,
    filter: image ? getComputedStyle(image).filter : 'none',
  } : null;
}

export function carryAmoraBranches(gate, landing) {
  const scene = landing?.querySelector('.amora-scene');
  if (!scene || !Element.prototype.animate) return;
  const pairs = sides.map(side => {
    const source = gate.querySelector(selector(side));
    const target = scene.querySelector(selector(side));
    if (!source || !target) return null;
    const start = measure(source);
    const end = measure(target);
    return start && end && { side, source, target, start, end };
  });
  if (pairs.some(pair => !pair)) return;

  const layer = document.createElement('div');
  layer.className = 'amora-shared-canopy';
  layer.setAttribute('aria-hidden', 'true');
  const bounds = scene.getBoundingClientRect();
  const frameClip = `inset(${Math.max(0, bounds.top)}px 0px ${Math.max(0, window.innerHeight - bounds.bottom)}px 0px)`;
  gate.after(layer);

  for (const pair of pairs) {
    const { source, target, start, end, side } = pair;
    const frame = document.createElement('div');
    frame.className = 'amora-shared-branch';
    Object.assign(frame.style, {
      left: `${start.x}px`, top: `${start.y}px`,
      width: `${start.width}px`, height: `${start.height}px`,
    });
    pair.slot = document.createComment('Amora opening branch');
    pair.originalStyle = source.getAttribute('style');
    source.before(pair.slot);
    target.classList.add('is-amora-frame-slot');
    source.style.filter = start.filter;
    frame.append(source);
    layer.append(frame);

    const x = end.x - start.x;
    const y = end.y - start.y;
    const sx = end.width / start.width;
    const sy = end.height / start.height;
    const nudge = Math.min(27, window.innerWidth * .06) * (side === 'left' ? -1 : 1);
    const morph = (x, y, sx, sy) => `translate3d(${x}px, ${y}px, 0) scale(${sx}, ${sy})`;
    const easing = 'cubic-bezier(.32, .08, .28, 1)';
    frame.animate([
      { transform: morph(0, 0, 1, 1), easing },
      { offset: .46, transform: morph(x * .50 + nudge, y * .40, 1 + (sx - 1) * .18, 1 + (sy - 1) * .18), easing },
      { transform: morph(x, y, sx, sy) },
    ], { duration: AMORA_OPENING_MS, fill: 'both' });
    const bend = Number.parseFloat(start.rotate);
    source.animate([
      { rotate: start.rotate, transform: start.transform, opacity: start.opacity },
      { offset: .44, rotate: Number.isFinite(bend) ? `${bend + (side === 'left' ? -8 : 8)}deg` : start.rotate,
        transform: 'none', opacity: start.opacity },
      { rotate: end.rotate, transform: 'none', opacity: end.opacity },
    ], { duration: AMORA_OPENING_MS, easing: 'cubic-bezier(.25,.6,.35,1)', fill: 'both' });
  }
  layer.animate([
    { clipPath: 'inset(0px)' },
    { offset: .52, clipPath: 'inset(0px)', easing: 'ease-in-out' },
    { clipPath: frameClip },
  ], { duration: AMORA_OPENING_MS, fill: 'both' });

  let cleaned = false;
  return {
    finish(dock = true) {
      if (cleaned) return;
      cleaned = true;
      for (const { source, target, slot, originalStyle } of pairs) {
        source.getAnimations().forEach(animation => animation.cancel());
        if (originalStyle == null) source.removeAttribute('style');
        else source.setAttribute('style', originalStyle);
        target.classList.remove('is-amora-frame-slot');
        if (dock) {
          source.classList.add('is-amora-docked');
          target.replaceWith(source);
        } else slot.replaceWith(source);
        slot.remove();
      }
      layer.getAnimations().forEach(animation => animation.cancel());
      layer.remove();
    },
  };
}
