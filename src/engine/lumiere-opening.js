// The frame is one DOM node: it travels out of the photo and stays in the welcome.
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{const t=clamp(n);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const kinds={gallery:1450,film:1280,clean:1320};
export function lumiereCut(kind,p) {
  const t=clamp(p), x=100*(1-t);
  if(t>=1)return 'inset(100%)';
  if(kind==='clean')return `polygon(0 0, ${x}% 0, ${100-129*t}% 100%, 0 100%)`;
  if(kind==='film')return `inset(0 ${100*t}% 0 0)`;
  return `inset(${t*50}% 0 ${t*50}% 0)`;
}
export function lumiereFrameAt(kind,a,b,p) {
  const t=ease(p), arc=Math.sin(Math.PI*t);
  return {
    x:mix(a.left,b.left,t)+(kind==='clean'?18:-12)*arc,
    y:mix(a.top,b.top,t)-(kind==='film'?6:28)*arc,
    w:mix(a.width,b.width,t),h:mix(a.height,b.height,t),
  };
}
export function carryLumiereFrame(gate,body,landing,finish) {
  const inv=gate.querySelector('.inv'), frame=gate.querySelector('[data-lm-frame]'), dock=landing?.querySelector('[data-lm-dock]');
  if(!inv||!frame||!dock||!CSS.supports('clip-path','inset(0 0 0 0)'))return false;
  const kind=Object.keys(kinds).find(key=>inv.classList.contains('inv--v-lumiere-'+key))||'gallery';
  const a=frame.getBoundingClientRect();
  if(!a.width||!a.height)return false;
  const layer=document.createElement('div');
  layer.className='lm-opening-layer lm-opening-layer--'+kind;
  layer.setAttribute('aria-hidden','true');
  layer.style.color=getComputedStyle(frame).color;
  gate.after(layer);
  layer.append(frame);
  gate.classList.add('lm-gate-travelling');
  gate.inert=true;
  body.classList.add('lm-body-staged');
  body.querySelector('.inv')?.classList.add('is-opened');
  landing.classList.add('lm-arriving');
  landing.scrollIntoView({behavior:'instant',block:'start'});
  const align=()=>{
    const offset=landing.getBoundingClientRect().top;
    if(Math.abs(offset)>1)window.scrollBy({top:offset,behavior:'instant'});
    return dock.getBoundingClientRect();
  };
  let raf,done=false;
  const duration=kinds[kind], started=performance.now(), width=innerWidth;
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const cancel=()=>complete(false);
  const reduce=()=>{if(preference.matches)complete(true);};
  const resize=()=>{if(Math.abs(innerWidth-width)>18)complete(true);};
  const fallback=setTimeout(()=>complete(true),duration+320);
  function complete(commit) {
    if(done)return;done=true;cancelAnimationFrame(raf);clearTimeout(fallback);
    document.removeEventListener('env:navigate',cancel);
    window.removeEventListener('resize',resize);
    preference.removeEventListener('change',reduce);
    if(commit) {
      align();dock.replaceChildren(frame);
      frame.removeAttribute('style');
      dock.dataset.lmCarried='true';
      landing.classList.remove('lm-arriving');
      landing.classList.add('lm-arrived');
      finish();
    }
    layer.remove();
  }
  function tick(now) {
    const p=clamp((now-started)/duration);
    const cut=ease((p-.14)/.70), b=align();
    const pose=lumiereFrameAt(kind,a,b,p);
    gate.style.clipPath=lumiereCut(kind,cut);
    gate.style.setProperty('--lm-gate-scale',String(1+(kind==='gallery'?.17:.07)*ease(p)));
    gate.style.setProperty('--lm-gate-title',String(1-ease(p/.42)));
    frame.style.width=pose.w+'px';frame.style.height=pose.h+'px';
    frame.style.transform=`translate3d(${pose.x}px,${pose.y}px,0)`;
    layer.style.setProperty('--lm-glint',String(mix(1,.68,p)));
    layer.style.setProperty('--lm-print',String(ease((p-.59)/.38)));
    landing.style.setProperty('--lm-arrive-light',String(ease((p-.48)/.51)));
    if(p<1)raf=requestAnimationFrame(tick);else complete(true);
  }
  document.addEventListener('env:navigate',cancel,{once:true});
  window.addEventListener('resize',resize);preference.addEventListener('change',reduce);
  tick(started);
  return true;
}
