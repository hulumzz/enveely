// The same frame language repeats across each variant, without extra downloads.
import { esc } from '../core/format.js';
const planes={
  cover:'title',welcome:'threshold',couple:'portrait',parents:'quiet',quote:'interlude',
  event:'quiet',countdown:'quiet',story:'chapter',gallery:'contact',map:'quiet',
  info:'quiet',rsvp:'quiet',gift:'quiet',wishes:'quiet',closing:'last',
};

export function lumiereDecoration(section,photo) {
  const frame = `<span class="lm-live-frame" data-lm-frame>${photo ? `<img src="${esc(photo)}" alt="" decoding="async"/>` : ''}<i></i><i></i><i></i><i></i></span>`;
  const plane=planes[section]||'quiet';
  return `<div class="lm-scene lm-scene--${plane}" aria-hidden="true">
    ${plane==='quiet'?'':`<span class="lm-light-plane"></span>`}
    ${section==='cover'?`<span class="lm-cover-frame">${frame}</span><span class="lm-film-edge lm-film-edge--left"></span><span class="lm-film-edge lm-film-edge--right"></span>`:''}
    ${section==='welcome'?`<span class="lm-dock" data-lm-dock>${frame}</span>`:''}
    ${['portrait','chapter','contact','last'].includes(plane)?'<span class="lm-registration"></span>':''}
  </div>`;
}
