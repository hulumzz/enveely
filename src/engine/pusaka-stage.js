// Stage cues are independent of document scroll. The same kayon image is
// carried from the cover into the stage layer; no painted/silhouette swap.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const scenes={
  sogan:{duration:1900,skew:-8,bow:62},
  kencana:{duration:2050,skew:6,bow:105},
  nila:{duration:1820,skew:12,bow:72},
};
export const pusakaKind=inv=>inv.classList.contains('inv--v-pusaka-kencana')?'kencana':inv.classList.contains('inv--v-pusaka-nila')?'nila':'sogan';

export function stageOpeningPath(kind,w,h,p) {
  if(p<=0||p>=1)return {mask:p>=1?'inset(100%)':'none',edge:''};
  if(kind==='kencana'){
    const e=h*(1-p)-h*.13*Math.sin(Math.PI*p);
    const curve=`M0 ${e} C${w*.24} ${e-h*.34*p},${w*.76} ${e-h*.34*p},${w} ${e}`;
    return {mask:`path("${curve} L${w} 0 H0 Z")`,edge:curve};
  }
  if(kind==='nila'){
    const e=w*(1-p),bend=Math.sin(Math.PI*p)*w*.25;
    const curve=`M${e+bend*.72} 0 C${e+bend} ${h*.31},${e-bend} ${h*.67},${e-bend*.72} ${h}`;
    return {mask:`path("${curve} H0 V0 Z")`,edge:curve};
  }
  const mid=w*.5,wide=w*.65*p,curve=h*.09*Math.sin(Math.PI*p);
  const l=mid-wide,r=mid+wide;
  const left=`M${l} -1 C${l-curve} ${h*.26},${l+curve} ${h*.71},${l} ${h+1}`;
  const right=`M${r} -1 C${r+curve} ${h*.26},${r-curve} ${h*.71},${r} ${h+1}`;
  return {mask:`path("${left} H-1 V-1 Z ${right} H${w+1} V-1 Z")`,edge:`${left} ${right}`};
}

export function frameKayon(actor,a,b,p,{bow=0,skew=0}={}) {
  const t=smooth(p),s=Math.sin(Math.PI*t);
  const w=lerp(a.w,b.w,t),h=lerp(a.h,b.h,t);
  const x=lerp(a.x+a.w/2,b.x+b.w/2,t)-w/2+(skew<0?-1:1)*s*18;
  const y=lerp(a.y+a.h/2,b.y+b.h/2,t)-h/2-s*bow;
  actor.style.width=`${w}px`;actor.style.height=`${h}px`;
  actor.style.transform=`translate3d(${x}px,${y}px,0) rotate(${skew*s}deg)`;
  actor.style.opacity=lerp(a.opacity??1,b.opacity??1,t);
  return {x,y,w,h};
}

export function openPusaka(gate,body,landing,finish) {
  const inv=gate.querySelector('.inv'), source=gate.querySelector('[data-pk-crest]');
  const dock=landing?.querySelector('[data-pk-dock]');
  if(!inv||!source||!dock||!source.naturalWidth||!CSS.supports('clip-path','path("M0 0H1V1Z")'))return false;
  const kind=pusakaKind(inv),spec=scenes[kind];
  const {width,height}=gate.getBoundingClientRect();
  const aRect=source.getBoundingClientRect();
  const a={x:aRect.left,y:aRect.top,w:aRect.width,h:aRect.height,opacity:1};
  const skin=getComputedStyle(inv).getPropertyValue('--inv-primary');
  const bridge=document.createElement('div');
  bridge.className='pk-opening-layer';bridge.setAttribute('aria-hidden','true');bridge.style.color=skin;
  bridge.innerHTML='<svg class="pk-seam" aria-hidden="true"><path data-pk-seam stroke-width="1.4"/><path data-pk-seam-shadow stroke-width="11"/></svg><span class="pk-live-kayon"></span>';
  const actor=bridge.querySelector('.pk-live-kayon');
  const edge=bridge.querySelector('[data-pk-seam]'),shadow=bridge.querySelector('[data-pk-seam-shadow]');
  gate.after(bridge);
  actor.append(source);
  source.className='pk-live-kayon__art';
  gate.classList.add('pk-gate-playing');
  gate.inert=true;gate.setAttribute('aria-hidden','true');
  body.classList.add('pk-body-staged','pk-body-arriving');body.querySelector('.inv')?.classList.add('is-opened');
  landing.classList.add('pk-landing');landing.scrollIntoView({behavior:'instant',block:'start'});
  const align=()=>{
    const offset=landing.getBoundingClientRect().top;
    if(Math.abs(offset)>1)window.scrollBy({top:offset,behavior:'instant'});
    return dock.getBoundingClientRect();
  };
  const bRect=align();
  const b={x:bRect.left,y:bRect.top,w:bRect.width,h:bRect.height,opacity:.86};
  if(!b.w||!b.h){landing.classList.remove('pk-landing');body.classList.remove('pk-body-arriving');bridge.remove();finish();return true;}
  const landingText=[...landing.querySelectorAll(':scope > :is(.welcome__text,.welcome__host)')];
  let raf,done=false;
  const started=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const viewport=innerWidth;
  const cancel=()=>settle(false);
  const resize=()=>{if(Math.abs(innerWidth-viewport)>22)settle(true);};
  const reduce=()=>{if(reduced.matches)settle(true);};
  const bail=setTimeout(()=>settle(true),spec.duration+450);
  function settle(commit) {
    if(done)return;done=true;cancelAnimationFrame(raf);clearTimeout(bail);
    document.removeEventListener('env:navigate',cancel);window.removeEventListener('resize',resize);reduced.removeEventListener('change',reduce);
    landingText.forEach(e=>{e.style.removeProperty('opacity');e.style.removeProperty('transform');});
    landing.classList.remove('pk-landing');body.classList.remove('pk-body-arriving');
    if(commit) {
      finish();
      // Adopt the live node synchronously. Opening and idle share one texture.
      body.dispatchEvent(new CustomEvent('env:pusaka-landed',{detail:{actor,section:landing,pose:b}}));
    }
    bridge.remove();
  }
  function tick(now) {
    const p=clamp((now-started)/spec.duration);
    const cut=smooth((p-.16)/.71);
    const {mask,edge:line}=stageOpeningPath(kind,width,height,cut);
    gate.style.clipPath=mask;
    edge.setAttribute('d',line);shadow.setAttribute('d',line);
    bridge.style.setProperty('--pk-seam-power',Math.sin(Math.PI*cut));
    // A late font/image layout change above the fold must not expose a
    // strip of cover. Use the live landing bounds to close the shared motion.
    const positioned=align();
    Object.assign(b,{x:positioned.left,y:positioned.top,w:positioned.width,h:positioned.height});
    frameKayon(actor,a,b,p,{bow:Math.min(spec.bow,height*.15),skew:spec.skew});
    const light=smooth((p-.35)/.50);
    body.style.setProperty('--pk-aperture',light);
    landingText.forEach((el,i)=>{const q=smooth((p-.43-i*.10)/.32);el.style.opacity=q;el.style.transform=`translate3d(0,${(1-q)*15}px,0)`;});
    if(p<1)raf=requestAnimationFrame(tick);else settle(true);
  }
  document.addEventListener('env:navigate',cancel,{once:true});window.addEventListener('resize',resize);reduced.addEventListener('change',reduce);
  tick(started);
  return true;
}
