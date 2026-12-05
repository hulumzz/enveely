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

// Guard against leaking nonmarketing pages into search or modifying invitation sharing.
for (const path of ['/invite/private-id','/dashboard','/builder/abc','/admin','/login','/checkout/abc']) {
 const body='<html><head><meta property="og:title" content="Original invitation"></head></html>';
 const res=applySeo(new Request('https://enveely.nalaro.digital'+path),new Response(body,{headers:{'content-type':'text/html','cache-control':'no-store'}}));
 assert.equal(await res.text(),body);
 assert.equal(res.headers.get('cache-control'),'no-store');
 assert.equal(res.headers.get('x-robots-tag'),'noindex, follow');
}
const api=applySeo(new Request('https://enveely.nalaro.digital/api/health'),new Response('{}',{headers:{'content-type':'application/json'}}));
assert.equal(api.headers.get('x-robots-tag'),null);
assert.equal(await api.text(),'{}');
const missing=applySeo(new Request('https://enveely.nalaro.digital/templates'),new Response('not found',{status:404,headers:{'content-type':'text/html'}}));
assert.equal(missing.status,404);
assert.equal(missing.headers.get('x-robots-tag'),'noindex, follow');
console.log('SEO response isolation checks passed');
