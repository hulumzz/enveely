import { unit, measureBird, flightSprite } from './mayura-flight.js';

const REVEALS = '.sec-head,.welcome__text,.welcome__host,.person,.quote__mark,.quote__text,.quote__source,.story__item,.gallery__item,.event-card,.countdown__title,.countdown__grid,.map__venue,.map__addr,.map__frame,.info__card,.gift__card,.closing__fig,.closing__thanks,.closing__names';
const QUIET = new Set(['event','countdown','map','info','rsvp','gift','wishes']);

// Text enters once; the peacock is scrubbed with the scroll position and can
// reverse mid-flight. No per-section timeout, scroll hijacking, or duplicate bird.
export function initMayuraMotion(root, inv) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const scroller = root.closest('.device-frame__inner');
  const scrollTarget = scroller || window;
  const sections = [...inv.querySelectorAll('.sec')];
  const scenes = sections.filter(s => s.dataset.section !== 'cover' && s.querySelector('[data-my-primary]'));
  const nodes = [...inv.querySelectorAll(REVEALS)];
  const active = new Set(), seen = new WeakSet();
  let sceneObserver, revealObserver, frame = 0, bridge, sprite, airborne = [];
  const widthPerch = inv.classList.contains('inv--v-mayura-garnet') ? .48 : inv.classList.contains('inv--v-mayura-pearl') ? .39 : .46;

  function resetFlight() {
    airborne.forEach(b=>b.classList.remove('my-in-flight'));
    airborne=[];
    if(bridge) bridge.hidden=true;
  }
  const holdsViewport=(section,rect,box)=>!['cover','welcome'].includes(section.dataset.section) && rect.height>box.height*1.1;
  function perch(section,img,rect,box) {
    const pose=measureBird(img);
    if(holdsViewport(section,rect,box)) {
      // The y anchor belongs to the viewport, not the scrolling section.
      // In particular it does not clamp toward the lower border on the way out.
      pose.y=box.top+box.height*.65-pose.h/2;
    }
    return pose;
  }
  function layer(invRect,box,img,birds,route,mode) {
    if(!sprite) {
      bridge=document.createElement('div');bridge.className='my-scroll-bridge';
      bridge.setAttribute('aria-hidden','true');
      sprite=flightSprite(img);
      bridge.append(sprite.span);
      document.body.append(bridge);
    }
    if(airborne.length!==birds.length || airborne.some((bird,i)=>bird!==birds[i])) {
      airborne.forEach(bird=>bird.classList.remove('my-in-flight'));
      airborne=birds;
      airborne.forEach(bird=>bird.classList.add('my-in-flight'));
    }
    const left=Math.max(invRect.left,box.left,0),top=Math.max(invRect.top,box.top,0);
    const right=Math.min(invRect.right,box.right,innerWidth),bottom=Math.min(invRect.bottom,box.bottom,innerHeight);
    bridge.hidden=false;
    bridge.style.cssText=`left:${left}px;top:${top}px;width:${Math.max(0,right-left)}px;height:${Math.max(0,bottom-top)}px`;
    bridge.dataset.route=route;
    bridge.dataset.mode=mode;
    return {left,top};
  }
  function sweep(box,invRect,layouts) {
    if(root.closest('[aria-hidden="true"],.my-landing') || !inv.classList.contains('is-opened')) return resetFlight();
    const band=box.height*widthPerch;
    const center=box.top+box.height*.415;
    let pair,closest=Infinity;
    for(const section of active) {
      const i=scenes.indexOf(section);
      if(i<=0) continue;
      const rect=layouts.get(section);
      const distance=Math.abs(rect.top-center);
      if(distance<band/2 && distance<closest) {
        pair=[scenes[i-1],section,rect];closest=distance;
      }
    }
    const main=[...active].find(section=>{
      const bounds=layouts.get(section);
      return bounds.top<=center && bounds.bottom>center;
    });
    for(const section of active) section.classList.toggle('my-roost-hidden',section!==main);
    if(pair) {
      const [from,to,rect]=pair;
      const aImg=from.querySelector('[data-my-primary]'),bImg=to.querySelector('[data-my-primary]');
      if(aImg?.naturalWidth && bImg?.naturalWidth) {
        const a=perch(from,aImg,layouts.get(from)||from.getBoundingClientRect(),box);
        const b=perch(to,bImg,rect,box);
        const t=unit(.5+(center-rect.top)/band);
        if(a.w && b.w && t>.008 && t<.992) {
          const clip=layer(invRect,box,aImg,[aImg,bImg],`${from.dataset.section}–${to.dataset.section}`,'transfer');
          const quiet=QUIET.has(from.dataset.section)||QUIET.has(to.dataset.section);
          sprite.paint(a,b,t,{lift:quiet?24:62,power:quiet?.22:.12,drift:quiet?0:10,clip});
          return;
        }
      }
    }
    const img=main?.querySelector('[data-my-primary]');
    if(img?.naturalWidth && holdsViewport(main,layouts.get(main),box)) {
      const pose=perch(main,img,layouts.get(main),box);
      const clip=layer(invRect,box,img,[img],main.dataset.section,'idle');
      sprite.paint(pose,pose,1,{clip,idle:true});
      return;
    }
    resetFlight();
  }
  function update() {
    frame=0;
    if (!inv.isConnected) return cleanup();
    const rect=scroller?.getBoundingClientRect();
    const box=rect || {top:0,left:0,right:innerWidth,bottom:innerHeight,height:innerHeight};
    const invRect=inv.getBoundingClientRect();
    const distance=Math.max(1,inv.scrollHeight-box.height);
    inv.style.setProperty('--my-progress',unit((box.top-invRect.top)/distance).toFixed(4));
    if(preference.matches || document.hidden) return;
    const layouts=new Map([...active].map(section=>[section,section.getBoundingClientRect()]));
    for (const [section, rect] of layouts) {
      const offset=(box.top+box.height/2-rect.top-rect.height/2)*.04;
      section.style.setProperty('--my-drift',`${Math.max(-20,Math.min(20,offset)).toFixed(1)}px`);
    }
    sweep(box,invRect,layouts);
  }
  const schedule=()=>{if(!frame && !document.hidden) frame=requestAnimationFrame(update);};
  const reveal=node=>{
    node.classList.remove('my-pending'); seen.add(node); revealObserver?.unobserve(node);
  };
  function stop() {
    sceneObserver?.disconnect(); revealObserver?.disconnect();
    cancelAnimationFrame(frame); frame=0; active.clear(); resetFlight();
    bridge?.remove(); bridge=sprite=null;
    inv.classList.remove('my-motion');
    sections.forEach(section=>{section.classList.remove('my-in-view','my-roost-hidden'); section.style.removeProperty('--my-drift');});
    nodes.forEach(node=>node.classList.remove('my-pending'));
  }
  function start() {
    if(preference.matches || !('IntersectionObserver' in window)) return;
    inv.classList.add('my-motion');
    sceneObserver=new IntersectionObserver(entries=>{
      for(const entry of entries) {
        entry.target.classList.toggle('my-in-view',entry.isIntersecting);
        if(entry.isIntersecting) active.add(entry.target); else active.delete(entry.target);
      }
      schedule();
    },{root:scroller,threshold:0});
    sections.forEach(section=>sceneObserver.observe(section));
    revealObserver=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries) {
        if(isIntersecting && !root.closest('[aria-hidden="true"]')) reveal(target);
      }
    },{root:scroller,rootMargin:'0px 0px -8% 0px',threshold:0});
    for (const section of sections) {
      const items=nodes.filter(n=>section.contains(n));
      items.forEach((node,i)=>{
        if(seen.has(node) || (section.dataset.section==='welcome' && root.matches('.invite-body'))) return;
        node.classList.add('my-reveal','my-pending');
        node.style.setProperty('--my-delay',`${(i%4)*72}ms`);
        revealObserver.observe(node);
      });
    }
    schedule();
  }
  const wake=()=>{
    if(root.closest('[aria-hidden="true"]')) return;
    const rect=scroller?.getBoundingClientRect() || {top:0,bottom:innerHeight};
    for(const node of nodes) {
      if(!node.classList.contains('my-pending')) continue;
      const bounds=node.getBoundingClientRect();
      if(bounds.bottom>rect.top && bounds.top<rect.bottom) reveal(node);
    }
    schedule();
  };
  const state=new MutationObserver(wake);
  if(root.matches('.invite-body')) state.observe(root,{attributes:true,attributeFilter:['aria-hidden']});
  const visibility=()=>{
    inv.classList.toggle('is-motion-paused',document.hidden);
    if(document.hidden) {cancelAnimationFrame(frame);frame=0;resetFlight();} else schedule();
  };
  const changed=()=>{stop(); if(preference.matches) nodes.forEach(n=>seen.add(n)); start(); schedule();};
  const focus=event=>{const item=event.target.closest('.my-pending'); if(item) reveal(item);};
  const open=event=>{
    if(!event.target.closest('[data-open-cover]')) return;
    event.preventDefault(); inv.classList.add('is-opened');
    const next=inv.querySelector('.sec--cover')?.nextElementSibling;
    const behavior=preference.matches?'instant':'smooth';
    if(next && scroller) scroller.scrollTo({top:scroller.scrollTop+next.getBoundingClientRect().top-scroller.getBoundingClientRect().top,behavior});
    else next?.scrollIntoView({behavior,block:'start'});
    schedule();
  };
  const cleanup=()=>{
    stop(); state.disconnect();
    root.removeEventListener('click',open);root.removeEventListener('focusin',focus);
    scrollTarget.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);
    document.removeEventListener('visibilitychange',visibility);preference.removeEventListener('change',changed);
    document.removeEventListener('env:navigate',cleanup);
  };
  root.addEventListener('click',open);
  root.addEventListener('focusin',focus);
  scrollTarget.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  document.addEventListener('visibilitychange',visibility);
  preference.addEventListener('change',changed);
  document.addEventListener('env:navigate',cleanup,{once:true});
  start(); visibility();
  return cleanup;
}
