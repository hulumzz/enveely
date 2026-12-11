// Decorative carved geometry and the existing Pusaka art.
const QUIET=new Set(['event','countdown','map','info','rsvp','gift','wishes']);
export function carvedCorner(variant='') {
  if(variant==='pusaka-nila')return '<svg viewBox="0 0 160 110" aria-hidden="true" fill="none" stroke="currentColor"><path d="M5 106V5h150M12 94V12h130M12 62q23 0 23-22 0-11 12-11 19 0 19-17M17 82Q26 49 51 48q32-2 32-28"/><path d="M22 24h16v16H22zM22 24l16 16m0-16L22 40"/><path d="M15 18h48M18 15v48"/></svg>';
  if(variant==='pusaka-kencana')return '<svg viewBox="0 0 160 140" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.15"><path d="M6 132V74Q6 6 76 6h79M13 123V74q0-61 64-61h63M21 113V75q0-51 56-54"/><path d="M24 57q16-28 39-24t43-9M24 74q27-5 23-22-3-9-13-2m10 27q38-17 52-31m-5 0q7-15 24-14-3 16-24 14m-12 7q-3-12 10-20m-19 30q13 6 24-3"/><circle cx="7" cy="81" r="3"/><circle cx="80" cy="7" r="3"/></svg>';
  const leaves=Array.from({length:5},(_,i)=>`<g transform="translate(${i*18} ${i*10})"><path d="M22 36Q-5 14 18 6Q32 10 22 36Z"/><path d="M24 37Q50 16 53 34Q49 47 24 37Z"/></g>`).join('');
  return `<svg viewBox="0 0 180 150" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.15"><path d="M8 142V20Q8 8 20 8H172M15 132V26Q15 15 26 15H160"/><path d="M18 22C80 5 151 60 142 110C130 145 82 133 95 107C103 92 129 97 126 113M20 26C35 90 10 104 43 117C74 130 85 103 65 95C52 90 46 108 60 109"/>${leaves}<path d="m22 22 11-9 10 9-10 10Z" fill="currentColor"/></svg>`;
}
function rail(variant) {
  const d=variant==='pusaka-kencana'?'M2 45H238M19 44V38Q120-32 221 38v6M32 44v-4Q120-17 208 40v4':variant==='pusaka-nila'?'M2 16h236M2 21h236m-218 12h200M115 21l5 7 5-7':'M1 33C48 34 62 29 81 22s28-11 39-13c11 2 20 5 39 13s33 12 80 11M2 40h236m-139-8 21-9 21 9';
  return `<svg class="pk-rail" viewBox="0 0 240 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1"><path d="${d}"/><path d="m115 40 5-4 5 4-5 4Z" fill="currentColor"/></svg>`;
}
export function pusakaDecoration(section,variant) {
  const stage=section==='cover'||section==='closing';
  const welcome=section==='welcome';
  const quiet=QUIET.has(section);
  const richness=stage||welcome?'stage':quiet?'quiet':section==='gallery'||section==='story'?'folio':'room';
  return `<div class="pk-scene pk-scene--${richness} ${welcome?'pk-scene--welcome':''}" aria-hidden="true">
    <span class="pk-frame"></span><span class="pk-batik"></span>${rail(variant)}
    ${(quiet?['tl','br']:['tl','tr','bl','br']).map(pos=>`<span class="pk-corner pk-corner--${pos}">${carvedCorner(variant)}</span>`).join('')}
    ${section==='cover'?'<span class="pk-entry pk-entry--kayon pk-kayon-shadow"><img src="/art/pusaka/gunungan.webp" alt="" width="700" height="1050" decoding="async"/></span>':
    '<span class="pk-kayon-dock" data-pk-dock><img src="/art/pusaka/gunungan.webp" alt="" width="700" height="1050" decoding="async"/></span>'}
    ${!quiet?`<span class="pk-entry pk-entry--puppet"><span class="pk-puppet-idle"><img src="/art/pusaka/wayang.webp" alt="" width="700" height="1050" loading="${section==='cover'?'eager':'lazy'}" decoding="async"/></span></span>`:''}
    ${stage?'<span class="pk-entry pk-entry--partner"><span class="pk-puppet-idle"><img src="/art/pusaka/wayang.webp" alt="" width="700" height="1050" loading="lazy" decoding="async"/></span></span>':''}
    <span class="pk-lamp"><i></i></span>${quiet?'':'<span class="pk-dust"><i></i><i></i><i></i></span>'}
  </div>`;
}
