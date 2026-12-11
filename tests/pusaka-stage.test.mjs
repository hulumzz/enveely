import assert from 'node:assert/strict';
import { stageOpeningPath,frameKayon } from '../src/engine/pusaka-stage.js';
for(const v of ['sogan','kencana','nila']){
  assert.equal(stageOpeningPath(v,320,650,0).mask,'none');
  assert.equal(stageOpeningPath(v,320,650,1).mask,'inset(100%)');
  for(const phase of [.01,.35,.55,.9,.99]){
    const f=stageOpeningPath(v,320,650,phase);
    assert.ok(f.mask.startsWith('path('));
    assert.ok(f.edge.length>35);
    assert.doesNotMatch(f.mask,/NaN|Infinity/);
  }
}
assert.equal(new Set(['sogan','kencana','nila'].map(v=>stageOpeningPath(v,390,842,.5).mask)).size,3);
const node={style:{}},a={x:116,y:170,w:65,h:95},b={x:-8,y:395,w:100,h:150,opacity:.86};
assert.deepEqual(frameKayon(node,a,b,0),{x:116,y:170,w:65,h:95});
const end=frameKayon(node,a,b,1,{bow:60,skew:9});
assert.ok(Math.abs(end.x-b.x)<.01&&Math.abs(end.y-b.y)<.01);
assert.equal(node.style.opacity,.86);
console.log('PASS: distinct Pusaka stage paths and exact shared ornament endpoints.');
