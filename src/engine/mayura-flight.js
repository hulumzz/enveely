// Lightweight engraved silhouette for the airborne phase. The illustrated
// peacock remains the exact artwork at takeoff and at the destination.
const flyingInk = `<svg viewBox="0 0 150 225" aria-hidden="true" focusable="false">
  <g fill="var(--my-flight-paper)" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round">
    <g class="my-flight-tail">
      <path d="M102 91C77 104 66 150 25 194c-12 13-17 18-19 24 14-4 39-20 54-33 28-24 51-57 54-84Z"/>
      <path d="M102 102C86 138 54 173 17 210m85-102c-7 33-27 66-55 89m51-86c-26 23-30 44-56 68" fill="none"/>
      <path d="M41 185q-7-12 10-21 2 14-10 21Zm16-19q-7-12 10-21 2 14-10 21Zm14-20q-7-12 10-21 2 14-10 21Z" fill="currentColor" fill-opacity=".36"/>
    </g>
    <path d="M86 102c-9-3-5-13 3-19 13-9 26-13 29-26 4-14-3-20-1-29 2-7 10-10 16-5 3 3 4 5 9 7l6 3-13 1c-4 8 8 24 3 43-6 21-23 33-42 30Z" fill="currentColor"/>
    <path d="m123 22-6-11m10 9-2-13m5 14 6-10" fill="none" stroke-width="1.7"/>
    <circle cx="130" cy="28" r="1.65" fill="var(--my-flight-paper)" stroke="none"/>
    <g class="my-flight-wing">
      <path d="M108 89C96 80 87 61 79 40 70 22 58 9 39 7c6 9 13 22 16 37-7-9-16-17-24-19 9 13 18 29 22 43L36 57c8 19 20 40 39 47 13 5 25-2 33-15Z"/>
      <path d="M105 89C80 91 77 64 59 29m40 63C79 96 67 72 53 57m40 38c-17 2-30-7-41-21m34 24c-14 4-24-1-34-7" fill="none"/>
    </g>
  </g></svg>`;

export const unit = x => Math.max(0, Math.min(1, x));
export const ease = x => { x = unit(x); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

export function measureBird(img) {
  const rect = img.getBoundingClientRect();
  const flip = img.closest('.my-bird-idle') && getComputedStyle(img.closest('.my-bird-idle')).scale.startsWith('-');
  return {x:rect.left, y:rect.top, w:rect.width, h:rect.height, flip:!!flip,
    opacity:Number(getComputedStyle(img.closest('.my-entry')).opacity)};
}
export function flightSprite(img, inv) {
  const span = document.createElement('span');
  span.className = 'my-flight-sprite';
  span.setAttribute('aria-hidden', 'true');
  const portrait = img.cloneNode(false);
  portrait.removeAttribute('data-my-primary'); portrait.removeAttribute('data-my-dock');
  span.append(portrait);
  span.insertAdjacentHTML('beforeend', flyingInk);
  const vector = span.querySelector('svg');
  const theme = getComputedStyle(inv);
  span.style.color = theme.getPropertyValue('--inv-primary');
  span.style.setProperty('--my-flight-paper', theme.getPropertyValue('--my-paper') || '#f7edd7');
  return {span, paint(a, b, t, {lift = 45, drift = 0, power = .16, clock = t, clip} = {}) {
    const u = ease(t), arc = Math.sin(Math.PI * u);
    const factor = 1 - arc * power;
    const w = mix(a.w, b.w, u), h = mix(a.h, b.h, u);
    const center = mix(a.x + a.w/2, b.x + b.w/2, u) + arc * drift;
    const y = mix(a.y + a.h/2, b.y + b.h/2, u) - arc * lift;
    const air = ease((t - .075) / .21) * ease((.945 - t) / .22);
    const opacity = mix(a.opacity, b.opacity, u);
    // Direction changes while the wing is in flight, not at the perch.
    const turns = a.flip !== b.flip;
    const face = (turns ? (t < .48 ? a.flip : b.flip) : a.flip) ? -1 : 1;
    const foreshorten = turns ? 1 - .30*Math.exp(-((t-.48)**2)/.009) : 1;
    const localX = clip ? center - clip.left : center;
    const localY = clip ? y - clip.top : y;
    span.style.width = `${w}px`; span.style.height = `${h}px`;
    span.style.transform = `translate3d(${localX - w/2}px,${localY - h/2}px,0) rotate(${arc * -8 + Math.sin(2*Math.PI*u)*11}deg) scale(${face*factor*foreshorten},${factor})`;
    span.style.opacity = opacity;
    portrait.style.opacity = 1-air;
    vector.style.opacity = air;
    const beat = Math.sin(clock*6*Math.PI);
    span.style.setProperty('--my-wing', `${(-13 + beat*36)*air}deg`);
    span.style.setProperty('--my-tail', `${beat*9*air}deg`);
    return {x:center+face*w*.39*factor,y:y-h*.36*factor};
  }};
}
