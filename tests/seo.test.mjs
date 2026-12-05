import assert from 'node:assert/strict';
import {publicSeo,applySeo} from '../functions/_lib/seo.js';
import {templateFamilies} from '../src/data/templates.js';
assert.equal(publicSeo('/').canonical,'https://enveely.nalaro.digital/');
for(const f of templateFamilies)assert.equal(publicSeo('/templates/'+f.id).canonical,'https://enveely.nalaro.digital/templates/'+f.id);
for(const path of ['/invite/private-id','/dashboard','/builder/abc','/login','/templates/unknown','/checkout/abc']){
 assert.equal(publicSeo(path),null);
 const res=applySeo(new Request('https://enveely.nalaro.digital'+path),new Response('<html></html>',{headers:{'content-type':'text/html'}}));
 assert.equal(res.headers.get('x-robots-tag'),'noindex, follow');
}
console.log('SEO route policy checks passed');
