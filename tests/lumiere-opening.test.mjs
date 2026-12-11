import assert from 'node:assert/strict';
import {lumiereCut,lumiereFrameAt} from '../src/engine/lumiere-opening.js';
import {lumiereDecoration} from '../src/data/lumiere-art.js';
const a={left:12,top:17,width:280,height:570}, b={left:200,top:28,width:82,height:60};
const kinds=['gallery','film','clean'];
assert.equal(new Set(kinds.map(k=>lumiereCut(k,.5))).size,3);
for(const kind of kinds) {
  assert.equal(lumiereCut(kind,1),'inset(100%)');
  assert.deepEqual(lumiereFrameAt(kind,a,b,0),{x:12,y:17,w:280,h:570});
  const landed=lumiereFrameAt(kind,a,b,1);
  assert.ok(Math.abs(landed.y-28)<.001);
  assert.equal(landed.x,200);
  assert.equal(landed.w,82);
  assert.equal(landed.h,60);
}
assert.match(lumiereDecoration('cover','/photo.jpg'),/data-lm-frame><img /);
assert.match(lumiereDecoration('welcome','/photo.jpg'),/data-lm-dock><span/);
assert.doesNotMatch(lumiereDecoration('rsvp'),/lm-light-plane|data-lm-frame/);
console.log('Lumière: 3 distinct gates, shared frame endpoints and quiet panels');
