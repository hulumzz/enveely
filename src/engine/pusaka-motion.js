import { frameKayon, pusakaKind } from './pusaka-stage.js';

const REVEAL='.sec-head,.welcome__text,.welcome__host,.person,.sec--parents p,.quote__mark,.quote__text,.quote__source,.event-card,.countdown__title,.countdown__grid,.story__item,.gallery__item,.map__venue,.map__addr,.map__frame,.info__card,.gift__note,.gift__card,.closing__fig,.closing__thanks,.closing__names';
const QUIET=new Set(['event','countdown','map','info','rsvp','gift','wishes']);
const clamp=x=>Math.max(0,Math.min(1,x));

// The surrounding sets scroll; the kayon has its own viewport anchor and clock.
export function initPusakaMotion(root,inv) {
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const scroller=root.closest('.device-frame__inner');
  const input=scroller||window;
  const sections=[...inv.querySelectorAll('.sec')];
  const nodes=[...inv.querySelectorAll(REVEAL)];
  const seen=new WeakSet();
  const kind=pusakaKind(inv);
  const guest=root.matches('.invite-body');
  let sceneObserver,revealObserver,raf=0,bridge,actor,current,motion,restY,restWidth;
  function box() {
    return scroller?.getBoundingClientRect()||{left:0,top:0,width:innerWidth,height:innerHeight};
  }
  function hide() {
    inv.classList.remove('pk-has-actor');
    if(bridge)bridge.hidden=true;
    current=motion=null;
  }
  function pick(v,prior) {
    const line=v.top+v.height*.42;
    let section=sections[0];
    for(const s of sections) {
      if(s.getBoundingClientRect().top>line)break;
      section=s;
    }
    if(prior&&prior!==section) {
      const delta=sections.indexOf(section)-sections.indexOf(prior);
      if(delta===1&&section.getBoundingClientRect().top>line-24)return prior;
      if(delta===-1&&prior.getBoundingClientRect().top<line+24)return prior;
    }
    return section;
  }
  const dock=s=>s?.querySelector('[data-pk-dock]');
  function measure(s,v) {
    const el=dock(s),r=el.getBoundingClientRect();
    return {x:r.left,y:v.top+restY-r.height/2,w:r.width,h:r.height,opacity:+getComputedStyle(el).opacity};
  }
  function prepare(img,adopt) {
    if(!bridge) {
      bridge=document.createElement('div');bridge.className=`pk-scroll-layer pk-scroll-layer--${kind}`;
      bridge.setAttribute('aria-hidden','true');document.body.append(bridge);
    }
    if(adopt) {
      actor?.remove();actor=adopt;bridge.append(actor);
    } else if(!actor) {
      actor=document.createElement('span');actor.className='pk-live-kayon';bridge.append(actor);
      const image=img.cloneNode(false);image.className='pk-live-kayon__art';actor.append(image);
    }
  }
  function draw(now,v,rect) {
    if(!guest||root.inert||root.classList.contains('pk-body-staged')||!inv.classList.contains('is-opened'))return hide();
    const target=pick(v,motion?.to||current);
    if(!dock(target))return hide();
    if(!restWidth||Math.abs(restWidth-v.width)>22) {
      restWidth=v.width;restY=Math.min(v.height*.68,v.height-84);
    }
    const img=dock(target).querySelector('img');
    if(!img?.naturalWidth&&!actor)return;
    prepare(img);
    bridge.hidden=false;inv.classList.add('pk-has-actor');
    bridge.style.clipPath=`inset(0 ${Math.max(0,innerWidth-rect.right)}px 0 ${Math.max(0,rect.left)}px)`;
    if(!current)current=target;
    if(current!==target&&!motion) {
      const a=measure(current,v),r=actor.firstElementChild.getBoundingClientRect();
      motion={from:current,to:target,start:now,dy:Math.abs(r.top-a.y)<9?r.top-a.y:0};
    }
    if(motion) {
      const {from,to,start,dy}=motion;
      const calm=QUIET.has(from.dataset.section)||QUIET.has(to.dataset.section);
      const a=measure(from,v),b=measure(to,v),p=clamp((now-start)/(calm?610:810));
      a.y+=dy;
      actor.classList.remove('pk-live-kayon--idle');
      bridge.dataset.mode='transfer';bridge.dataset.route=`${from.dataset.section}–${to.dataset.section}`;
      frameKayon(actor,a,b,p,{bow:calm?15:kind==='kencana'?53:kind==='nila'?32:40,skew:kind==='nila'?9:kind==='sogan'?-6:4});
      if(p<1){schedule();return;}
      current=to;motion=null;
      if(target!==current)schedule();
    }
    const p=measure(current,v);
    bridge.dataset.mode='idle';bridge.dataset.route=current.dataset.section;
    frameKayon(actor,p,p,1);
    actor.classList.add('pk-live-kayon--idle');
  }
  function update(now) {
    raf=0;if(!inv.isConnected)return cleanup();
    const v=box(),rect=inv.getBoundingClientRect();
    inv.style.setProperty('--pk-progress',clamp((v.top-rect.top)/Math.max(1,inv.scrollHeight-v.height)).toFixed(4));
    if(!reduce.matches&&!document.hidden)draw(now,v,rect);
  }
  function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(update);}
  function openComplete(e) {
    if(e.target!==root||reduce.matches)return;
    const {actor:original,section,pose}=e.detail;
    const v=box();
    restWidth=v.width;restY=pose.y+pose.h/2-v.top;current=section;
    prepare(original.firstElementChild,original);
    draw(performance.now(),v,inv.getBoundingClientRect());
  }
  function reveal(node) {
    seen.add(node);node.classList.remove('pk-pending');revealObserver?.unobserve(node);
  }
  function start() {
    if(reduce.matches||!('IntersectionObserver' in window))return;
    inv.classList.add('pk-motion');
    sceneObserver=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>target.classList.toggle('pk-in-view',isIntersecting)),{root:scroller});
    sections.forEach(s=>sceneObserver.observe(s));
    revealObserver=new IntersectionObserver(entries=>{
      if(root.inert||root.closest('[aria-hidden="true"]'))return;
      entries.filter(a=>a.isIntersecting).forEach(e=>reveal(e.target));
    },{root:scroller,rootMargin:'0px 0px -7% 0px'});
    for(const s of sections){
      nodes.filter(x=>s.contains(x)).forEach((node,i)=>{
        if(seen.has(node)||(guest&&s.dataset.section==='welcome'))return;
        node.classList.add('pk-reveal','pk-pending');
        node.style.setProperty('--pk-delay',`${(i%3)*65}ms`);
        revealObserver.observe(node);
      });
    }
    schedule();
  }
  function stop(){
    sceneObserver?.disconnect();revealObserver?.disconnect();
    cancelAnimationFrame(raf);raf=0;hide();bridge?.remove();bridge=actor=null;
    inv.classList.remove('pk-motion');sections.forEach(s=>s.classList.remove('pk-in-view'));
    nodes.forEach(n=>n.classList.remove('pk-pending'));
  }
  function unlock(){
    if(root.inert||root.closest('[aria-hidden="true"]'))return;
    const v=box();
    for(const node of nodes)if(node.classList.contains('pk-pending')){
      const r=node.getBoundingClientRect();
      if(r.top<v.top+v.height&&r.bottom>v.top)reveal(node);
    }
    schedule();
  }
  const state=new MutationObserver(unlock);
  if(guest)state.observe(root,{attributes:true,attributeFilter:['aria-hidden','inert']});
  const change=()=>{stop();if(reduce.matches)nodes.forEach(n=>seen.add(n));start();};
  const visibility=()=>{
    inv.classList.toggle('is-motion-paused',document.hidden);
    if(bridge)bridge.classList.toggle('is-motion-paused',document.hidden);
    if(document.hidden){cancelAnimationFrame(raf);raf=0;}else schedule();
  };
  const focus=e=>{const n=e.target.closest('.pk-pending');if(n)reveal(n);};
  const inline=e=>{
    if(!e.target.closest('[data-open-cover]'))return;
    e.preventDefault();inv.classList.add('is-opened');
    const next=inv.querySelector('.sec--cover')?.nextElementSibling;
    next?.scrollIntoView({behavior:reduce.matches?'instant':'smooth',block:'start'});
  };
  function cleanup(){
    stop();state.disconnect();root.removeEventListener('click',inline);root.removeEventListener('focusin',focus);
    root.removeEventListener('env:pusaka-landed',openComplete);input.removeEventListener('scroll',schedule);
    window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',visibility);
    reduce.removeEventListener('change',change);document.removeEventListener('env:navigate',cleanup);
  }
  root.addEventListener('click',inline);root.addEventListener('focusin',focus);
  root.addEventListener('env:pusaka-landed',openComplete);input.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',visibility);
  reduce.addEventListener('change',change);document.addEventListener('env:navigate',cleanup,{once:true});
  start();visibility();return cleanup;
}
