import { ease, unit, measureBird, flightSprite } from './mayura-flight.js';

const stories = {
  jade: { duration: 1980, lift: 100, direction: 'up', reach: .31, drift: .27 },
  garnet: { duration: 2160, lift: 130, direction: 'diagonal', reach: .36, drift: .24 },
  pearl: { duration: 1840, lift: 80, direction: 'left', reach: .29, drift: -.25 },
};

// A fabric edge that flexes toward the bird as it is pulled across the cover.
// SVG seam/cord, clip geometry and flight use one clock so nothing overtakes it.
function curtain(gate, scene, kind, p, tip) {
  const rect = scene.rect;
  const pull = ease((p - .14) / .59);
  const w = rect.width, h = rect.height;
  const up = kind === 'up' || kind === 'diagonal';
  const limit = up ? h : w;
  const across = up ? w : h;
  const tension = Math.sin(Math.PI * pull);
  const anchor = unit((up ? tip.x-rect.left : tip.y-rect.top)/across);
  const edge = [];
  for (let i=0; i<=16; i++) {
    const q=i/16;
    const bulge = Math.exp(-((q-anchor)**2)/.065);
    const slant = kind === 'diagonal' ? (q-.5)*h*.19*tension : 0;
    const e = limit*(1-pull) - tension*(limit*.12*bulge) + slant;
    edge.push(up ? [q*across,e] : [e,q*across]);
  }
  const fold = up ? [[0,0],[w,0],...edge.reverse()] : [[0,0],...edge,[0,h]];
  const coordinate = ([x,y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  gate.style.clipPath = pull===0 ? '' : pull===1 ? 'inset(100%)' : `polygon(${fold.map(coordinate).join(',')})`;
  const edgePoint = (i) => [edge[i][0]+rect.left,edge[i][1]+rect.top];
  const [x,y] = edgePoint(Math.round((up ? 1-anchor : anchor)*16));
  scene.seam.setAttribute('d', 'M' + edge.map(([u,v])=>`${(u+rect.left).toFixed(1)},${(v+rect.top).toFixed(1)}`).join(' L'));
  scene.cord.setAttribute('d', `M${x},${y} Q${(x+tip.x)/2},${(y+tip.y)/2+16} ${tip.x},${tip.y}`);
  scene.seam.style.opacity = tension * .82;
  // The cord is visible only while there's a short, taut connection to the edge.
  scene.cord.style.opacity = tension * ease((150 - Math.hypot(tip.x-x,tip.y-y))/75);
}

export function openMayura(gate, body, landing, finish) {
  const inv = gate.querySelector('.inv');
  const source = gate.querySelector('[data-my-primary]');
  const dock = landing?.querySelector('[data-my-dock]') || landing?.querySelector('[data-my-primary]');
  if (!inv || !landing || !source || !dock || !source.naturalWidth) return false;
  const spec = stories[inv.classList.contains('inv--v-mayura-garnet') ? 'garnet' : inv.classList.contains('inv--v-mayura-pearl') ? 'pearl' : 'jade'];
  gate.classList.add('is-mayura-sweeping');
  gate.setAttribute('aria-hidden','true');
  gate.inert = true;
  const a = measureBird(source);
  const rect = gate.getBoundingClientRect();
  body.classList.add('is-mayura-staged','is-mayura-arriving');
  landing.classList.add('my-landing');
  body.querySelector('.inv')?.classList.add('is-opened');
  landing.scrollIntoView({behavior:'instant',block:'start'});
  const b = measureBird(dock);
  const bridge = document.createElement('div');
  bridge.className = 'my-opening-bridge';
  bridge.setAttribute('aria-hidden','true');
  bridge.innerHTML = '<svg class="my-curtain-ink" aria-hidden="true"><path data-seam/><path data-cord/></svg>';
  gate.after(bridge);
  const seam = bridge.querySelector('[data-seam]');
  const cord = bridge.querySelector('[data-cord]');
  const sprite = flightSprite(source, inv);
  bridge.append(sprite.span);
  source.classList.add('my-in-flight');
  dock.classList.add('my-in-flight');
  const reach = Math.min(rect.width*spec.reach, 230);
  const carry = { ...a, x:a.x+Math.sign(spec.drift)*reach, y:Math.max(rect.top+rect.height*.21,a.y-Math.min(rect.height*.29,205)), w:a.w*.79,h:a.h*.79,opacity:Math.min(1,a.opacity+.1) };
  const text = [...landing.querySelectorAll(':scope > .welcome__text,:scope > .welcome__host')];
  const frames = [...landing.querySelectorAll('.my-canopy-idle,.my-fan svg')];
  const width = innerWidth;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let id, done = false;
  const since = performance.now();

  function tick(now) {
    const p=unit((now-since)/spec.duration);
    const tip=p<.53 ? sprite.paint(a,carry,p/.53,{lift:spec.lift,drift:spec.drift*reach,power:.12,clock:p})
      : sprite.paint(carry,b,(p-.53)/.47,{lift:spec.lift*.45,drift:-spec.drift*reach/2,power:.10,clock:p});
    // Keep the vector in flight through the apex (no illustration swap halfway).
    const air=ease((p-.07)/.19)*ease((.96-p)/.20);
    sprite.span.firstElementChild.style.opacity=1-air;
    sprite.span.lastElementChild.style.opacity=air;
    const beat=Math.sin(p*8*Math.PI);
    sprite.span.style.setProperty('--my-wing',`${(-10+beat*40)*air}deg`);
    sprite.span.style.setProperty('--my-tail',`${beat*8*air}deg`);
    curtain(gate, {rect,seam,cord}, spec.direction, p, tip);
    const arrival=ease((p-.38)/.44);
    frames.forEach((el,i)=>{el.style.transform=`translate3d(${(1-arrival)*(i%2 ? 20 : -20)}px,${(1-arrival)*14}px,0) scale(${.94+arrival*.06})`;});
    text.forEach((el,i)=>{const q=ease((p-.45-i*.10)/.32); el.style.opacity=q; el.style.transform=`translate3d(0,${(1-q)*15}px,0)`;});
    if (p<1) id=requestAnimationFrame(tick); else settle(true);
  }
  function settle(commit) {
    if (done) return;
    done=true; cancelAnimationFrame(id); clearTimeout(failsafe);
    window.removeEventListener('resize', resize); preference.removeEventListener('change', reduce);
    document.removeEventListener('env:navigate', navigate);
    text.forEach(el=>{el.style.removeProperty('opacity');el.style.removeProperty('transform');});
    frames.forEach(el=>el.style.removeProperty('transform'));
    source.classList.remove('my-in-flight'); dock.classList.remove('my-in-flight');
    if (commit && dock.isConnected) dock.replaceWith(source);
    bridge.remove();
    landing.classList.remove('my-landing');
    body.classList.remove('is-mayura-arriving');
    if (commit) finish();
  }
  function resize() { if(Math.abs(innerWidth-width)>24) settle(true); }
  function reduce() { if(preference.matches) settle(true); }
  function navigate() { settle(false); }
  window.addEventListener('resize',resize);
  preference.addEventListener('change',reduce);
  document.addEventListener('env:navigate',navigate,{once:true});
  const failsafe=setTimeout(()=>settle(true),spec.duration+450);
  tick(since);
  return true;
}
