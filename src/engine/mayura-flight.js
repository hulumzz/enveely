// One illustrated bird throughout: the live wing hinges at the shoulder and
// the original painted body/tail bends into flight, then returns to its exact
// resting geometry. No silhouette-to-image dissolve.
const wingShape = 'M105 86C97 72 84 58 69 46 52 31 40 17 15 11Q26 33 41 46L12 34Q25 57 47 66L20 58Q31 76 53 84L35 80Q51 99 72 103C86 106 99 98 105 86Z';
let wingId=0;
function foldingWing() {
  const id=`my-wing-${++wingId}`;
  return `<svg class="my-flight-wings" viewBox="0 0 150 225" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${id}-feather" x1="4%" y1="5%" x2="90%" y2="86%">
        <stop offset="0" stop-color="#253c38"/><stop offset=".47" stop-color="#416157"/><stop offset=".78" stop-color="#507e72"/><stop offset="1" stop-color="#c5a16c"/>
      </linearGradient>
      <path id="${id}-shape" d="${wingShape}"/>
      <clipPath id="${id}-cut"><use href="#${id}-shape"/></clipPath>
      <g id="${id}-paint" stroke-linecap="round" stroke-linejoin="round">
        <use href="#${id}-shape" fill="url(#${id}-feather)" stroke="#233a36" stroke-width="1"/>
        <g clip-path="url(#${id}-cut)">
          <path d="M100 90C76 86 53 58 16 13m78 80C68 93 43 65 14 36m76 61C64 103 37 79 23 60m61 40C61 110 46 93 36 83" fill="none" stroke="#c6ab74" stroke-opacity=".72" stroke-width=".8"/>
          <path d="M102 84C92 73 82 67 71 65c3 9 11 15 18 21-11-6-21-9-28-7 5 9 17 15 28 16 8 2 13-2 13-11Z" fill="#bb9a63" fill-opacity=".83" stroke="#776345" stroke-width=".7"/>
          <path d="m76 71 11 9m-7-10 13 13m-12 4 12 4m-20-7 11 7M43 40l10 13m-16-3 11 12m-4 1 13 12m-11 1 13 9m-10 3 13 7" stroke="#e2c28c" stroke-opacity=".67" stroke-width=".62" fill="none"/>
        </g>
      </g>
    </defs>
    <g class="my-flight-wing my-flight-wing--far"><use href="#${id}-paint"/></g>
    <g class="my-flight-wing my-flight-wing--near"><use href="#${id}-paint"/></g>
  </svg>`;
}

export const unit=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=unit(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;

export function measureBird(img) {
  const rect=img.getBoundingClientRect();
  const flip=img.closest('.my-bird-idle') && getComputedStyle(img.closest('.my-bird-idle')).scale.startsWith('-');
  return {x:rect.left,y:rect.top,w:rect.width,h:rect.height,flip:!!flip,
    opacity:Number(getComputedStyle(img.closest('.my-entry')).opacity)};
}

// A bounded 2D mesh of horizontal strips preserves the real feather texture.
// The unwarped canvas uses exactly the same crop as the still ornament.
function painter(img, span) {
  const canvas=document.createElement('canvas');
  const width=360, height=540, pad=72;
  canvas.width=width+2*pad;
  canvas.height=height;
  canvas.className='my-flight-body';
  const ctx=canvas.getContext('2d');
  if(!ctx) {
    const fallback=img.cloneNode(false);
    fallback.removeAttribute('data-my-primary');fallback.removeAttribute('data-my-dock');
    fallback.className='my-flight-body my-flight-body--still';
    span.append(fallback);
    return ()=>{};
  }
  span.append(canvas);
  const sw=img.naturalWidth, sh=img.naturalHeight;
  let last;
  return (open,beat)=> {
    if(open===0 && last===0) return;
    last=open; ctx.clearRect(0,0,canvas.width,height);
    if(open===0) {
      ctx.drawImage(img,pad,0,width,height);
      return;
    }
    const sample=q=>{
      const tail=ease((q-.38)/.60);
      const body=Math.sin(Math.PI*ease((q-.16)/.79));
      const offset=width*open*(body*.055-tail*(.165+beat*.037));
      return [offset,1+open*tail*.115, height*(q-tail*open*.11)];
    };
    for(let n=0;n<54;n++) {
      const q=n/54,next=(n+1)/54;
      const [x,s,y]=sample(q), y2=sample(next)[2];
      ctx.drawImage(img,0,q*sh,sw,(next-q)*sh,pad+x+(1-s)*width/2,y,width*s,y2-y+.55);
    }
  };
}

export function flightSprite(img, inv) {
  const span=document.createElement('span');
  span.className='my-flight-sprite';
  span.setAttribute('aria-hidden','true');
  span.innerHTML=foldingWing();
  const paintBody=painter(img,span);
  const mobile=inv.getBoundingClientRect().width<520;
  return {span,paint(a,b,t,{lift=45,drift=0,power=.16,phase=t,clip}={}) {
    const u=ease(t),arc=Math.sin(Math.PI*u);
    const factor=1-arc*power;
    const w=mix(a.w,b.w,u),h=mix(a.h,b.h,u);
    const center=mix(a.x+a.w/2,b.x+b.w/2,u)+arc*drift;
    const y=mix(a.y+a.h/2,b.y+b.h/2,u)-arc*lift;
    // Ease into flight and let the wing fold for the last third of the approach.
    const spread=ease(phase/.24)*ease((1-phase)/.36);
    const beat=Math.sin(phase*8*Math.PI);
    const face=mix(a.flip?-1:1,b.flip?-1:1,ease((t-.39)/.23));
    const tilt=arc*-8+Math.sin(2*Math.PI*u)*10;
    const localX=clip?center-clip.left:center;
    const localY=clip?y-clip.top:y;
    span.style.width=`${w}px`;span.style.height=`${h}px`;
    span.style.transform=`translate3d(${localX-w/2}px,${localY-h/2}px,0) rotate(${tilt}deg) scale(${face*factor},${factor})`;
    span.style.opacity=mix(a.opacity,b.opacity,u);
    span.style.setProperty('--my-fold',spread.toFixed(4));
    span.style.setProperty('--my-near-angle',`${(9+beat*22)*spread}deg`);
    span.style.setProperty('--my-far-angle',`${(-28-beat*17)*spread}deg`);
    span.style.setProperty('--my-fold-y',(spread*(.62+beat*.24)).toFixed(4));
    paintBody(spread*(mobile?.85:1),beat);
    return {x:center+face*w*.39*factor,y:y-h*.36*factor};
  }};
}
