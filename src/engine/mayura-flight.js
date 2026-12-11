import { BIRD_INK, PERCH_INK } from '../data/mayura-ink.js';

// An articulated SVG traced to the resting ornament. Movement and texture
// are separate, so highlights resolve without changing the silhouette.
export const unit=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=unit(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const n=/-?(?:\d*\.)?\d+/g;
function shape(rest, glide) {
  const a=rest.match(n).map(Number), b=glide.match(n).map(Number);
  if(a.length!==b.length) throw new Error('Incompatible Mayura poses');
  return phase=>{let i=0;return rest.replace(n,()=>{const j=i++;return mix(a[j],b[j],phase).toFixed(2);});};
}
const ivoryWing='M105 87 C96 74 83 72 67 66 C48 61 30 49 14 47 C29 57 35 62 43 69 C33 69 22 65 18 66 C30 76 39 81 48 86 C39 87 32 85 28 86 C43 97 54 103 64 105 C57 107 53 106 47 107 C63 116 79 116 92 105 C98 100 102 94 105 87 Z';
const tightWing='M103 73 C96 65 85 68 80 71 C74 73 70 78 69 80 C71 80 73 80 74 80 C69 82 66 86 65 89 C68 88 69 87 72 86 C67 90 63 95 62 99 C65 97 67 96 69 95 C66 98 64 101 62 104 C72 97 84 89 90 86 C98 82 102 78 103 73 Z';
const wingUp='M105 87 C87 85 77 63 63 47 C48 29 33 22 17 24 C25 29 29 37 36 45 C27 42 18 40 10 42 C24 51 29 60 39 65 C30 64 22 63 19 65 C32 72 40 82 51 86 C45 87 40 87 35 87 C50 99 69 111 87 106 C99 102 104 96 105 87 Z';
const fall=shape(wingUp,ivoryWing);
const wingRibs=shape(
  'M100 76 Q84 73 69 91 M99 78 Q83 79 66 97 M99 80 Q87 86 65 102',
  'M101 90 Q70 80 29 36 M100 94 Q68 93 25 48 M95 98 Q64 102 32 67'
);
let id=0;
// The outline and colour islands share the same coordinates as the painted
// ornament. The flight deformation acts on those points, not on a second bird.
const traced=(layers)=>layers.map(([color])=>`<path fill="${color}" fill-rule="evenodd"/>`).join('');
function markup(key) {
  return `<svg class="my-flight-vector" viewBox="-36 0 222 225" aria-hidden="true" focusable="false">
    <defs><linearGradient id="${key}-wing" x1=".12" y1=".13" x2=".91" y2=".90">
    <stop stop-color="#143a45"/><stop offset=".52" stop-color="#3a776d"/><stop offset="1" stop-color="#c5a56d"/>
    </linearGradient></defs>
    <g stroke-linecap="round" stroke-linejoin="round">
      <g data-perch-ink>${traced(PERCH_INK)}</g>
      <path data-far fill="url(#${key}-wing)" stroke="#dcc18b" stroke-width=".64" opacity=".83"/>
      <g data-bird-ink>${traced(BIRD_INK)}</g>
      <g data-wing-ink>
        <path data-wing fill="url(#${key}-wing)" stroke="#e5c38e" stroke-width=".83"/>
        <path data-ribs fill="none" stroke="#dbc396" stroke-opacity=".82" stroke-width=".7"/>
      </g>
    </g>
  </svg>`;
}
function inkPath(rings,rel,beat) {
  const parts=[];
  for(const ring of rings) {
    let path='';
    for(let i=0;i<ring.length;i+=2) {
      const x=ring[i],y=ring[i+1];
      const tail=ease((y-91)/126);
      const neck=ease((x-44)/69)*ease((77-y)/59);
      const left=rel*(neck*15-tail*(36+beat*3.8));
      const drop=rel*(neck*26-tail*(62+beat*3.2));
      path+=`${i?'L':'M'}${Math.round((x+left)*10)/10} ${Math.round((y+drop)*10)/10}`;
    }
    parts.push(path+'Z');
  }
  return parts.join('');
}

export function measureBird(img) {
  const rect=img.getBoundingClientRect();
  const flip=img.closest('.my-bird-idle') && getComputedStyle(img.closest('.my-bird-idle')).scale.startsWith('-');
  return {x:rect.left,y:rect.top,w:rect.width,h:rect.height,flip:!!flip,
    opacity:Number(getComputedStyle(img.closest('.my-entry')).opacity)};
}
const cubic=(a,p,q,b,t)=>((1-t)**3)*a+3*(1-t)**2*t*p+3*(1-t)*t*t*q+t**3*b;

export function flightSprite(img) {
  const span=document.createElement('span');
  span.className='my-flight-sprite';
  span.setAttribute('aria-hidden','true');
  span.innerHTML=`<span class="my-flight-livery">${markup(`my-bird-${++id}`)}</span>`;
  const portrait=img.cloneNode(false);
  portrait.removeAttribute('data-my-primary');portrait.removeAttribute('data-my-dock');
  portrait.className='my-flight-art';
  span.firstElementChild.append(portrait);
  const get=k=>span.querySelector(`[data-${k}]`);
  const art=Object.fromEntries(['wing','wing-ink','ribs','perch-ink','far'].map(k=>[k,get(k)]));
  const shapes=[...get('bird-ink').children];
  PERCH_INK.forEach(([,rings],i)=>art['perch-ink'].children[i].setAttribute('d',inkPath(rings,0,0)));
  let lastPose;
  function draw(rel,phase) {
    if(lastPose===0 && rel===0)return;
    lastPose=rel;
    const wave=Math.sin(phase*8*Math.PI-.7);
    const stroke=.5+.5*wave;
    const near=shape(tightWing,fall(stroke));
    const far=shape(tightWing,fall(.5+.5*Math.sin(phase*8*Math.PI+.33)));
    BIRD_INK.forEach(([,rings],i)=>shapes[i].setAttribute('d',inkPath(rings,rel,wave)));
    shapes[0].setAttribute('stroke','#ccb47e');
    shapes[0].setAttribute('stroke-width',(.72*rel).toFixed(2));
    shapes[0].setAttribute('stroke-opacity',(.58*rel).toFixed(2));
    art.wing.setAttribute('d',near(rel));
    art.far.setAttribute('d',far(rel));
    const hinges=`translate(0 ${8*rel})`;
    art.far.setAttribute('transform',`${hinges} translate(6 3) rotate(${-13*rel} 102 89)`);
    art['wing-ink'].setAttribute('transform',hinges);
    art['wing-ink'].style.opacity=ease(rel/.33);
    art.far.style.opacity=ease(rel/.32)*.83;
    art.ribs.setAttribute('d',wingRibs(rel*(.94-stroke*.22)));
    // The decorative twig unfolds only as the peacock lands; it never flies.
    const sprig=1-ease(rel/.57);
    art['perch-ink'].setAttribute('transform',`translate(96 96) scale(${sprig} ${sprig}) translate(-96 -96)`);
  }
  return {span,paint(a,b,t,{lift=45,drift=0,power=.16,phase=t,clip,control,idle=false}={}) {
    const u=ease(t),arc=Math.sin(Math.PI*u),factor=1-arc*power;
    const w=mix(a.w,b.w,u),h=mix(a.h,b.h,u);
    const ax=a.x+a.w/2,ay=a.y+a.h/2,bx=b.x+b.w/2,by=b.y+b.h/2;
    const center=control?cubic(ax,control[0].x,control[1].x,bx,u):mix(ax,bx,u)+arc*drift;
    const y=control?cubic(ay,control[0].y,control[1].y,by,u):mix(ay,by,u)-arc*lift;
    const face=mix(a.flip?-1:1,b.flip?-1:1,ease((t-.35)/.31));
    const tilt=(control?Math.sin(2*Math.PI*u)*8:Math.sin(2*Math.PI*u)*11)-arc*4;
    span.style.width=`${w}px`;span.style.height=`${h}px`;
    const x0=clip?clip.left:0,y0=clip?clip.top:0;
    span.style.transform=`translate3d(${center-x0-w/2}px,${y-y0-h/2}px,0) rotate(${tilt}deg) scale(${face*factor},${factor})`;
    span.style.opacity=mix(a.opacity,b.opacity,u);
    span.classList.toggle('my-flight-sprite--idle',idle);
    const texture=1-ease((phase-.015)/.125)+ease((phase-.78)/.22);
    const glide=ease((phase-.128)/.195)*ease((.805-phase)/.22);
    span.style.setProperty('--my-texture',texture.toFixed(4));
    span.style.setProperty('--my-glide',glide.toFixed(3));
    draw(glide,phase);
    return {x:center+face*w*.39*factor,y:y-h*.36*factor};
  }};
}
