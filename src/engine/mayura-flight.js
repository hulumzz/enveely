// An engraved, articulated SVG in flight. At either end its contours settle
// into the portrait pose before a narrow moving ink edge reveals the artwork.
export const unit=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=unit(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const n=/-?(?:\d*\.)?\d+/g;
function shape(rest, glide) {
  const a=rest.match(n).map(Number), b=glide.match(n).map(Number);
  if(a.length!==b.length) throw new Error('Incompatible Mayura poses');
  return phase=>{let i=0;return rest.replace(n,()=>{const j=i++;return mix(a[j],b[j],phase).toFixed(2);});};
}
const torso=shape(
  'M57 112 C64 94 74 73 95 67 C105 64 111 59 111 51 C107 41 104 29 111 21 C117 14 125 16 128 21 C133 23 137 25 141 27 C135 28 131 28 128 27 C121 31 124 37 127 45 C136 70 118 82 104 87 C87 96 76 108 57 112 Z',
  'M47 119 C58 105 70 86 88 83 C104 79 110 72 111 65 C109 56 112 48 121 45 C129 42 137 47 138 52 C142 54 146 55 149 59 C145 60 140 60 137 58 C130 60 128 66 126 74 C120 95 107 105 90 110 C75 116 60 125 47 119 Z'
);
const train=shape(
  'M98 75 C89 97 82 126 71 148 C82 158 69 170 68 182 C70 202 61 219 48 220 C33 226 15 217 10 205 C1 197 5 181 9 173 C9 161 16 148 24 140 C34 117 46 113 59 95 C72 81 84 73 98 75 Z',
  'M92 94 C75 112 64 125 51 137 C55 144 46 150 39 153 C33 160 27 164 18 167 C7 171 -7 166 -13 159 C-17 154 -17 151 -12 147 C-9 143 0 143 11 137 C22 130 38 120 47 110 C61 103 77 93 92 94 Z'
);
const crown=shape(
  'M115 21 Q106 14 103 9 M117 20 Q112 12 113 4 M119 20 Q121 13 126 10',
  'M123 47 Q114 37 108 38 M125 46 Q119 35 121 31 M127 46 Q130 37 135 36'
);
const shoulder=shape(
  'M103 73 C96 64 83 69 75 77 C69 84 65 92 62 102 C76 93 90 87 99 81 C104 77 105 75 103 73 Z',
  'M104 89 C93 81 78 84 71 91 C64 96 59 103 55 112 C71 108 89 104 99 97 C103 93 105 91 104 89 Z'
);
const ivoryWing='M105 87 C96 74 83 72 67 66 C48 61 30 49 14 47 C29 57 35 62 43 69 C33 69 22 65 18 66 C30 76 39 81 48 86 C39 87 32 85 28 86 C43 97 54 103 64 105 C57 107 53 106 47 107 C63 116 79 116 92 105 C98 100 102 94 105 87 Z';
const tightWing='M103 73 C96 65 85 68 80 71 C74 73 70 78 69 80 C71 80 73 80 74 80 C69 82 66 86 65 89 C68 88 69 87 72 86 C67 90 63 95 62 99 C65 97 67 96 69 95 C66 98 64 101 62 104 C72 97 84 89 90 86 C98 82 102 78 103 73 Z';
const wingUp='M105 87 C87 85 77 63 63 47 C48 29 33 22 17 24 C25 29 29 37 36 45 C27 42 18 40 10 42 C24 51 29 60 39 65 C30 64 22 63 19 65 C32 72 40 82 51 86 C45 87 40 87 35 87 C50 99 69 111 87 106 C99 102 104 96 105 87 Z';
const fall=shape(wingUp,ivoryWing);
const wingRibs=shape(
  'M100 76 Q84 73 69 91 M99 78 Q83 79 66 97 M99 80 Q87 86 65 102',
  'M101 90 Q70 80 29 36 M100 94 Q68 93 25 48 M95 98 Q64 102 32 67'
);
const filaments=[
  [[92,91,57,134,42,199],[88,99,44,139,4,156]],
  [[87,92,40,123,23,188],[83,99,37,133,-5,151]],
  [[96,84,69,113,56,183],[91,98,55,136,17,157]],
  [[98,82,76,106,66,151],[94,97,68,122,36,151]],
];
let id=0;
function markup(key) {
  return `<svg class="my-flight-vector" viewBox="-22.5 0 195 225" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${key}-body" x1=".28" y1=".93" x2=".83" y2=".1"><stop stop-color="#1c594a"/><stop offset=".61" stop-color="#147d80"/><stop offset="1" stop-color="#123f62"/></linearGradient>
    <linearGradient id="${key}-train" x1=".79" y1=".13" x2=".27" y2=".99"><stop stop-color="#2f6f55"/><stop offset="1" stop-color="#173c45"/></linearGradient>
    <linearGradient id="${key}-wing" x1=".12" y1=".13" x2=".91" y2=".90"><stop stop-color="#143a45"/><stop offset=".52" stop-color="#3a776d"/><stop offset="1" stop-color="#c5a56d"/></linearGradient>
  </defs>
  <g stroke-linecap="round" stroke-linejoin="round">
    <path data-far fill="url(#${key}-wing)" stroke="#dcc18b" stroke-width=".62" opacity=".83"/>
    <path data-train fill="url(#${key}-train)" stroke="#bc9c5f" stroke-width=".7"/>
    ${filaments.map((_,i)=>`<g data-filament="${i}"><path fill="none" stroke="#8bab83" stroke-width=".8"/><g><ellipse rx="5.6" ry="9" fill="#9b9464" stroke="#dab579" stroke-width=".6"/><ellipse rx="3.5" ry="5.9" fill="#448587"/><ellipse rx="2" ry="3.6" fill="#203e54"/></g></g>`).join('')}
    <path data-body fill="url(#${key}-body)" stroke="#c3a16f" stroke-width=".72"/>
    <path data-wing fill="url(#${key}-wing)" stroke="#e5c38e" stroke-width=".83"/>
    <path data-ribs fill="none" stroke="#dbc396" stroke-opacity=".8" stroke-width=".7"/>
    <path data-shoulder fill="#cead73" stroke="#836951" stroke-width=".55"/>
    <path class="my-flight-etch" data-crown fill="none" stroke="#e2c894" stroke-width="1.02"/>
    <circle data-eye r="1.45" fill="#ffe9aa" stroke="#234456" stroke-width=".56"/>
  </g></svg>`;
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
  span.innerHTML=markup(`my-bird-${++id}`);
  const portrait=img.cloneNode(false);
  portrait.removeAttribute('data-my-primary');portrait.removeAttribute('data-my-dock');
  portrait.className='my-flight-art';
  span.append(portrait);
  const get=k=>span.querySelector(`[data-${k}]`);
  const art=Object.fromEntries(['body','wing','ribs','crown','shoulder','train','eye','far'].map(k=>[k,get(k)]));
  const tails=[...span.querySelectorAll('[data-filament]')].map(el=>[el.firstElementChild,el.lastElementChild]);
  let lastPose;
  function draw(rel,phase) {
    if(lastPose===0 && rel===0)return;
    lastPose=rel;
    const stroke=.5+.5*Math.sin(phase*8*Math.PI-.7);
    const near=shape(tightWing,fall(stroke));
    const far=shape(tightWing,fall(.5+.5*Math.sin(phase*8*Math.PI+.33)));
    art.body.setAttribute('d',torso(rel));
    art.train.setAttribute('d',train(rel));
    art.crown.setAttribute('d',crown(rel));
    art.wing.setAttribute('d',near(rel));
    art.far.setAttribute('d',far(rel));
    art.far.setAttribute('transform',`translate(6 3) rotate(${-13*rel} 102 89)`);
    art.ribs.setAttribute('d',wingRibs(rel*(.94-stroke*.22)));
    art.shoulder.setAttribute('d',shoulder(rel*.19));
    art.eye.setAttribute('cx',mix(124,133,rel));
    art.eye.setAttribute('cy',mix(23,51,rel));
    tails.forEach(([line,mark],i)=>{
      const [x,y,qx,qy,tx,ty]=filaments[i][0].map((v,j)=>mix(v,filaments[i][1][j],rel));
      const archY=qy+Math.sin(phase*7*Math.PI+i*.45)*rel*3;
      line.setAttribute('d',`M${x} ${y} Q${qx} ${archY} ${tx} ${ty}`);
      mark.setAttribute('transform',`translate(${tx} ${ty}) rotate(${mix(20,54,rel)})`);
    });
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
    const ink=1-ease((phase-.025)/.175)+ease((phase-.825)/.175);
    const glide=ease((phase-.05)/.22)*ease((.92-phase)/.26);
    span.style.setProperty('--my-skin',`${(-8+ink*116).toFixed(2)}%`);
    span.style.setProperty('--my-glide',glide.toFixed(3));
    draw(glide,phase);
    return {x:center+face*w*.39*factor,y:y-h*.36*factor};
  }};
}
