import { unit, flightSprite } from './mayura-flight.js';

const REVEALS = '.sec-head,.welcome__text,.welcome__host,.person,.quote__mark,.quote__text,.quote__source,.story__item,.gallery__item,.event-card,.countdown__title,.countdown__grid,.map__venue,.map__addr,.map__frame,.info__card,.gift__card,.closing__fig,.closing__thanks,.closing__names';
const QUIET = new Set(['event','countdown','map','info','rsvp','gift','wishes']);

// One viewport actor outlives the scrolling sections. A boundary chooses the
// next perch, but scroll position never drives its altitude or flight clock.
export function initMayuraMotion(root, inv) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const scroller = root.closest('.device-frame__inner');
  const scrollTarget = scroller || window;
  const sections = [...inv.querySelectorAll('.sec')];
  const scenes = sections.filter(s => s.dataset.section !== 'cover' && s.querySelector('[data-my-primary]'));
  const nodes = [...inv.querySelectorAll(REVEALS)];
  const active = new Set(), seen = new WeakSet();
  let sceneObserver,revealObserver,frame=0,bridge,sprite,current,moving,pending,restY;
  let viewportWidth,viewportHeight,bridgeBounds;
  const MID=.42, HYSTERESIS=26;

  function resetFlight() {
    inv.classList.remove('my-has-actor');
    if(bridge) bridge.hidden=true;
    current=moving=pending=null;
  }
  function syncViewport(box) {
    if(!viewportWidth || Math.abs(box.width-viewportWidth)>24 || (scroller && Math.abs(box.height-viewportHeight)>45)) {
      if(viewportHeight && restY!=null) restY*=box.height/viewportHeight;
      viewportWidth=box.width;viewportHeight=box.height;
    }
  }
  function perch(section,box) {
    const img=section.querySelector('[data-my-primary]');
    if(!img?.naturalWidth) return null;
    const holder=img.closest('.my-entry');
    const rect=holder.getBoundingClientRect();
    const h=img.offsetHeight || rect.width*1.5;
    // Layout supplies the side and size, never the y coordinate. Keep the
    // same side per scene even if its content changes height during loading.
    return {x:rect.left,y:box.top+(restY??viewportHeight*.65)-h/2,w:rect.width,h,flip:false,
      opacity:Number(getComputedStyle(holder).opacity)};
  }
  function layer(invRect,box,img) {
    if(!sprite) {
      bridge=document.createElement('div');bridge.className='my-scroll-bridge';
      bridge.setAttribute('aria-hidden','true');
      sprite=flightSprite(img);
      bridge.append(sprite.span);
      document.body.append(bridge);
    }
    inv.classList.add('my-has-actor');
    const left=Math.max(invRect.left,box.left,0),top=Math.max(box.top,0);
    const right=Math.min(invRect.right,box.right,innerWidth),bottom=Math.min(box.bottom,innerHeight);
    const style=`left:${left}px;top:${top}px;width:${Math.max(0,right-left)}px;height:${Math.max(0,bottom-top)}px`;
    if(bridgeBounds!==style) { bridge.style.cssText=style;bridgeBounds=style; }
    bridge.hidden=false;
    return {left,top};
  }
  function readBox() {
    const rect=scroller?.getBoundingClientRect();
    return rect || {top:0,left:0,right:innerWidth,bottom:innerHeight,width:innerWidth,height:innerHeight};
  }
  function select(box,reference) {
    // Pick from the actual current layout, not asynchronously delivered
    // intersection events. Hysteresis keeps a shaky finger from retriggering.
    const line=box.top+box.height*MID;
    let chosen=sections[0];
    for(const section of sections) {
      if(section.getBoundingClientRect().top>line) break;
      chosen=section;
    }
    if(reference && chosen!==reference) {
      const a=sections.indexOf(reference), b=sections.indexOf(chosen);
      if(b===a+1 && chosen.getBoundingClientRect().top>line-HYSTERESIS) return reference;
      if(b===a-1 && reference.getBoundingClientRect().top<line+HYSTERESIS) return reference;
    }
    return chosen;
  }
  function sweep(now,box,invRect) {
    if(root.closest('[aria-hidden="true"],.my-landing') || !inv.classList.contains('is-opened')) return resetFlight();
    syncViewport(box);
    const target=select(box,pending||moving?.to||current);
    if(!target || !scenes.includes(target)) return resetFlight();
    if(!current) current=target;
    const anchor=current.querySelector('[data-my-primary]');
    if(!anchor?.naturalWidth) return;
    const clip=layer(invRect,box,anchor);
    if(!moving && target!==current) {
      const from=perch(current,box);
      if(from) {
        // Stop the hover at its actual rendered position, not at its nominal
        // center, so takeoff does not jump even when the wing is mid-breath.
        const y=Number(sprite.span.firstElementChild?.getBoundingClientRect().top);
        if(Number.isFinite(y)&&Math.abs(y-from.y)<10) from.y=y;
        moving={from:current,to:target,deltaY:from.y-perch(current,box).y,start:now};
      }
    }
    pending=target;
    if(moving) {
      const {from,to,start,deltaY}=moving;
      const a=perch(from,box),b=perch(to,box);
      if(a&&b) {
        const quiet=QUIET.has(from.dataset.section)||QUIET.has(to.dataset.section);
        const phase=unit((now-start)/(quiet?680:890));
        a.y+=deltaY;
        const route=`${from.dataset.section}–${to.dataset.section}`;
        bridge.dataset.route=route;
        bridge.dataset.mode='transfer';
        const inward=from===scenes[0]&&a.x<box.left+box.width*.5 ? 45 : a.x<box.left+box.width*.5 ? 31 : -31;
        sprite.paint(a,b,phase,{lift:quiet?24:57,power:quiet?.10:.09,drift:inward,clip});
        if(phase<1) {schedule();return;}
      }
      current=to; moving=null;
      if(pending!==current) schedule();
    }
    const pose=perch(current,box);
    if(!pose) return resetFlight();
    bridge.dataset.route=current.dataset.section;
    bridge.dataset.mode='idle';
    sprite.paint(pose,pose,1,{clip,idle:true});
  }
  const landed=event=>{
    if(event.target!==root||preference.matches) return;
    const {section,pose}=event.detail;
    const box=readBox();
    syncViewport(box);
    restY=pose.y+pose.h/2-box.top;
    current=section;
    sweep(performance.now(),box,inv.getBoundingClientRect());
  };
  function update(now) {
    frame=0;
    if(!inv.isConnected)return cleanup();
    const box=readBox(),invRect=inv.getBoundingClientRect();
    const distance=Math.max(1,inv.scrollHeight-box.height);
    inv.style.setProperty('--my-progress',unit((box.top-invRect.top)/distance).toFixed(4));
    if(preference.matches||document.hidden)return;
    for(const section of active) {
      const rect=section.getBoundingClientRect();
      const offset=(box.top+box.height/2-rect.top-rect.height/2)*.04;
      section.style.setProperty('--my-drift',`${Math.max(-20,Math.min(20,offset)).toFixed(1)}px`);
    }
    sweep(now,box,invRect);
  }
  const schedule=()=>{if(!frame && !document.hidden) frame=requestAnimationFrame(update);};
  const reveal=node=>{
    node.classList.remove('my-pending'); seen.add(node); revealObserver?.unobserve(node);
  };
  function stop() {
    sceneObserver?.disconnect(); revealObserver?.disconnect();
    cancelAnimationFrame(frame); frame=0; active.clear(); resetFlight();
    bridge?.remove(); bridge=sprite=bridgeBounds=null;
    inv.classList.remove('my-motion');
    sections.forEach(section=>{section.classList.remove('my-in-view'); section.style.removeProperty('--my-drift');});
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
    root.removeEventListener('env:mayura-landed',landed);root.removeEventListener('click',open);root.removeEventListener('focusin',focus);
    scrollTarget.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);
    document.removeEventListener('visibilitychange',visibility);preference.removeEventListener('change',changed);
    document.removeEventListener('env:navigate',cleanup);
  };
  root.addEventListener('env:mayura-landed',landed);root.addEventListener('click',open);
  root.addEventListener('focusin',focus);
  scrollTarget.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  document.addEventListener('visibilitychange',visibility);
  preference.addEventListener('change',changed);
  document.addEventListener('env:navigate',cleanup,{once:true});
  start(); visibility();
  return cleanup;
}
