// Original vector feathers complement the generated garden illustrations.
export function plumeFan() {
  return `<svg viewBox="0 0 240 160" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.1">${Array.from({ length: 9 }, (_, i) => `<g class="my-quill" style="--quill:${i}" transform="rotate(${(i-4)*16} 120 145)"><path d="M120 145C86 110 98 56 120 12C142 56 154 110 120 145Z" fill="currentColor" fill-opacity=".08"/><path d="M120 145V25M120 115l-19-21m19 8 21-22m-21 9-16-20m16 4 15-18"/><ellipse cx="120" cy="44" rx="10" ry="17"/><ellipse cx="120" cy="44" rx="4" ry="7" fill="currentColor" fill-opacity=".5"/></g>`).join('')}<path d="M50 150Q120 138 190 150M70 157Q120 149 170 157"/></svg>`;
}

const QUIET_SECTIONS = new Set(['event','countdown','map','info','rsvp','gift','wishes']);
const peacock = (kind, dock = false) => `<span class="my-entry my-entry--${kind}"><span class="my-bird-idle"><img ${dock ? 'data-my-dock' : ''} ${kind === 'bird' ? 'data-my-primary' : ''} src="/art/mayura/peacock.webp" alt="" width="700" height="1050" loading="eager" decoding="async"/></span></span>`;
export function mayuraDecoration(section, variant) {
  const hero = section === 'cover' || section === 'closing';
  const welcome = section === 'welcome';
  const showBird = hero || welcome || ['couple','quote','story','gallery'].includes(section);
  const quiet = QUIET_SECTIONS.has(section);
  return `<div class="my-scene ${hero ? 'my-scene--garden' : ''} ${quiet ? 'my-scene--quiet' : ''}" aria-hidden="true">
    <span class="my-inlay"></span><span class="my-lattice"></span>
    ${['tl','br'].map(pos => `<span class="my-entry my-canopy my-canopy--${pos}"><span class="my-canopy-idle"><img src="/art/mayura/canopy.webp" alt="" width="900" height="900" loading="eager" decoding="async"/></span></span>`).join('')}
    ${(variant === 'mayura-garnet' && (hero || welcome) ? ['crown'] : quiet ? ['tr'] : ['tr','bl']).map(pos => `<span class="my-entry my-fan my-fan--${pos}">${plumeFan()}</span>`).join('')}
    ${showBird ? peacock('bird', welcome) : ''}
    ${hero && variant === 'mayura-jade' ? peacock('partner') : ''}
    <span class="my-shimmer"></span>${quiet ? '' : '<span class="my-fireflies"><i></i><i></i><i></i></span>'}
  </div>`;
}
