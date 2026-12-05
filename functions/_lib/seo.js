import {templateFamilies} from '../../src/data/templates.js';

const origin='https://enveely.nalaro.digital';
const baseTitle='Enveely | Undangan Digital by Nalaro Digital';
const baseDescription='Pilih desain undangan digital, isi detail acara, dan bagikan satu tautan. Edit sendiri atau pesan terima jadi bersama Enveely by Nalaro Digital.';
const publisher={'@id':'https://nalaro.digital/#organization'};
const pages=new Map([
 ['/',[baseTitle,baseDescription]],
 ['/templates',['Template Undangan Pernikahan Digital | Enveely','Jelajahi koleksi desain undangan pernikahan digital Enveely dan pilih template yang sesuai dengan acara kamu.']],
 ['/help',['Bantuan Undangan Digital | Enveely','Panduan menggunakan Enveely, mulai dari memilih desain hingga membagikan undangan digital.']],
 ['/privacy',['Kebijakan Privasi | Enveely','Kebijakan privasi layanan undangan digital Enveely.']],
 ['/terms',['Ketentuan Penggunaan | Enveely','Ketentuan penggunaan layanan undangan digital Enveely.']],
 ...templateFamilies.map(f=>['/templates/'+f.id,[f.name+' — Template Undangan Digital | Enveely','Jelajahi desain undangan pernikahan digital '+f.name+' dengan nuansa '+f.moodLabel+'. Lihat varian desain di Enveely.']]),
]);
export function publicSeo(pathname){
 const path=pathname.replace(/\/+$/,'')||'/';
 const page=pages.get(path);
 return page?{path,title:page[0],description:page[1],canonical:origin+path}:null;
}
export function applySeo(request,response){
 const url=new URL(request.url);
 const page=publicSeo(url.pathname);
 const html=(response.headers.get('content-type')||'').includes('text/html');
 if(!html)return response;
 if(!page||url.hostname!=='enveely.nalaro.digital'||response.status!==200)response.headers.set('x-robots-tag','noindex, follow');
 if(!page||response.status!==200)return response;
 const graph={'@context':'https://schema.org','@graph':[
 {'@type':'Organization','@id':publisher['@id'],name:'Nalaro Digital',url:'https://nalaro.digital/'},
 {'@type':'WebSite','@id':origin+'/#website',name:'Enveely',url:origin+'/',inLanguage:'id-ID',publisher},
 {'@type':'WebApplication','@id':origin+'/#application',name:'Enveely',url:origin+'/',applicationCategory:'LifestyleApplication',description:baseDescription,publisher}
 ]};
 return new HTMLRewriter()
 .on('title',{element(e){e.setInnerContent(page.title);}})
 .on('meta[name="description"], meta[property="og:description"]',{element(e){e.setAttribute('content',page.description);}})
 .on('meta[property="og:title"]',{element(e){e.setAttribute('content',page.title);}})
 .on('meta[property="og:url"]',{element(e){e.setAttribute('content',page.canonical);}})
 .on('head',{element(e){
  e.append('<link rel="canonical" href="'+page.canonical+'">',{html:true});
  if(page.path==='/')e.append('<script type="application/ld+json">'+JSON.stringify(graph).replace(/</g,'\\u003c')+'</script>',{html:true});
 }})
 .transform(response);
}
