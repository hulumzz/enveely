import {renderPage} from '../ui/app-shell.js';
import {requireAdmin} from '../services/access.js';
import {getAuthToken} from '../services/auth.js';
import {formatRupiah, templatePlans, applyPricingOverrides, getActiveOverrides} from '../data/plans.js';
import {templateFamilies, getTemplate} from '../data/templates.js';
import {getVariantsFor} from '../data/variants.js';
import {icon} from '../core/icons.js';
import {esc} from '../core/format.js';
import {openModal,toast} from '../ui/overlays.js';

let reportingDays=30;

export function renderAdminDashboard(section='overview'){
  return requireAdmin(()=>workspace(section),`/admin${section==='overview'?'':`/${section}`}${location.search}`);
}

function workspace(section){
  const titles = {
    overview: 'Ringkasan Enveely',
    analytics: 'Analitik penggunaan',
    reviews: 'Ulasan pengguna',
    pricing: 'Atur Harga Desain'
  };
  const subs = {
    overview: 'Data transaksi dan aktivitas untuk menentukan apa yang perlu ditindaklanjuti.',
    analytics: 'Analisis pengunjung dan interaksi produk.',
    reviews: 'Periksa ulasan asli dan izin tampil sebelum dipublikasikan.',
    pricing: 'Kelola dan perbarui harga setiap desain secara manual dan dinamis.'
  };

  renderPage(`<section class="admin-workspace"><div class="container"><header class="admin-page-head"><div><h1>${titles[section] || 'Dashboard Admin'}</h1><p>${subs[section] || ''}</p></div><div>${!['reviews','pricing'].includes(section)?`<select data-reporting-days aria-label="Periode laporan"><option value="7" ${reportingDays===7?'selected':''}>7 hari</option><option value="30" ${reportingDays===30?'selected':''}>30 hari</option></select>`:''}<button type="button" class="btn btn--ghost btn--sm" data-admin-refresh>${icon('refresh',{size:16})} Segarkan</button></div></header><div data-admin-content aria-live="polite"><div class="workspace-loading">Memuat data…</div></div></div></section>`,root=>{
    let disposed=false,loadSequence=0;
    const host=root.querySelector('[data-admin-content]');
    const load=async()=>{
      const sequence=++loadSequence;
      host.innerHTML='<div class="workspace-loading">Memuat data…</div>';
      try{
        if(section==='pricing'){
          const res=await fetch('/api/pricing');
          if(res.ok){
            const data=await res.json();
            if(data.prices)applyPricingOverrides(data.prices);
          }
          if(disposed || sequence!==loadSequence || !host.isConnected)return;
          paintPricing(host,load);
          return;
        }

        const token=await getAuthToken();
        const endpoint=section==='reviews'?'/api/admin/reviews':`/api/admin/overview?days=${reportingDays}`;
        const response=await fetch(endpoint,{headers:{authorization:`Bearer ${token}`}});
        const payload=await response.json();
        if(!response.ok)throw new Error(payload.message);
        if(disposed || sequence!==loadSequence || !host.isConnected)return;
        if(section==='reviews')paintReviews(host,payload,load);
        else{
          host.innerHTML=section==='analytics'?analyticsMarkup(payload):overviewMarkup(payload);
          host.querySelector('[data-export-insights]')?.addEventListener('click',()=>downloadInsights(payload));
        }
      }catch(error){
        if(!disposed && sequence===loadSequence && host.isConnected){
          host.innerHTML=`<div class="admin-data-error">${icon('shield',{size:30})}<h2>Data belum tersedia</h2><p>${esc(error.message || 'Periksa koneksi dan akses admin.')}</p><a href="/dashboard" data-link class="btn btn--ghost btn--sm">Kembali ke akun</a></div>`;
        }
      }
    };
    root.querySelector('[data-admin-refresh]').addEventListener('click',load);
    root.querySelector('[data-reporting-days]')?.addEventListener('change',event=>{reportingDays=Number(event.currentTarget.value);load();});
    load();
    return()=>{disposed=true;};
  });
}

function stat(label,value,hint,symbol='chart'){
  return `<article class="admin-stat"><span>${icon(symbol,{size:19})}</span><p>${label}</p><strong>${value===null?'Tidak tersedia':esc(value)}</strong><small>${hint}</small></article>`;
}

function overviewMarkup(data){
  const s=data.summary,change=s.previousAmount?Math.round((s.amount-s.previousAmount)/s.previousAmount*100):null;
  return `<div class="admin-stats">${stat('Pembayaran diterima',formatRupiah(s.amount),change===null?'Transaksi disetujui pada periode ini':`${change>=0?'+':''}${change}% dari periode sebelumnya`,'wallet')}${stat('Menunggu review',s.reviewPending,'Bukti yang memerlukan pemeriksaan','shield')}${stat('Undangan di platform',data.invitations.total,'Termasuk draf dan yang dipublikasikan','mail')}${stat('Sesi pengunjung',s.sessions,'Hanya sesi dengan izin analitik','users')}</div><div class="admin-insights"><h2>Perlu diperhatikan</h2>${data.insights.map(item=>`<p class="admin-insight admin-insight--${item.level}">${icon(item.level==='warning'?'clock':item.level==='success'?'check':'chart',{size:18})}<span>${esc(item.message)}</span></p>`).join('')}</div><div class="admin-charts"><article class="admin-panel"><header><div><h2>Pembayaran disetujui</h2><p>Nominal diterima, termasuk kode unik.</p></div><strong>${s.approved} transaksi</strong></header>${trendChart(data.paymentTrend,'amount',data.window,true)}<a href="/admin/payments" data-link class="text-link">Buka pembayaran ${icon('arrowRight',{size:15})}</a></article><article class="admin-panel"><header><div><h2>Aktivitas pengunjung</h2><p>Kunjungan halaman dengan izin analitik.</p></div><strong>${s.views} kunjungan</strong></header>${trendChart(data.visitorTrend,'views',data.window)}<a href="/admin/analytics" data-link class="text-link">Lihat analitik ${icon('arrowRight',{size:15})}</a></article></div><div class="admin-charts"><article class="admin-panel"><h2>Transaksi dan masa tayang</h2><dl class="admin-metrics"><div><dt>Paket berbayar aktif</dt><dd>${s.activePackages}</dd></div><div><dt>Aktivasi sedang diproses</dt><dd>${s.activationPending}</dd></div><div><dt>Pesanan kedaluwarsa</dt><dd>${s.expiredOrders}</dd></div><div><dt>Pemesan di platform</dt><dd>${s.buyers}</dd></div><div><dt>Undangan dipublikasikan</dt><dd>${data.invitations.published===null?'Tidak tersedia':data.invitations.published}</dd></div></dl><p class="admin-data-note">Paket aktif dihitung per undangan. Publikasi mencakup undangan yang masa tayangnya sudah berakhir. Capaian 100+ juga mencakup pesanan di luar platform.</p></article><article class="admin-panel"><h2>Desain yang dilihat</h2>${topTemplates(data.topTemplates)}<p class="admin-data-note">Berdasarkan pembukaan pratinjau oleh pengguna yang mengizinkan analitik.</p></article></div><p class="admin-updated">Diperbarui ${new Date(data.generatedAt).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</p>`;
}

function analyticsMarkup(data){
  return `<div class="admin-stats">${stat('Sesi pengunjung',data.summary.sessions,'Sesi per hari, dengan izin analitik','users')}${stat('Kunjungan halaman',data.summary.views,'Jumlah pembukaan halaman produk','eye')}${stat('Klik WhatsApp',data.summary.whatsapp,'Klik tombol bantuan dan pemesanan','chat')}${stat('Pratinjau desain',data.events.template_preview||0,'Pembukaan contoh desain','layers')}</div><article class="admin-panel admin-analytics-notice"><p>Analitik mulai tercatat setelah rilis fitur ini dan hanya untuk pengguna yang mengizinkan. Sesi dihitung per hari, bukan jumlah orang unik. Aktivitas tamu undangan, nama, email, serta isi undangan tidak dicatat.</p><button type="button" class="btn btn--ghost btn--sm" data-export-insights>${icon('download',{size:16})} Unduh data</button></article><div class="admin-charts"><article class="admin-panel"><header><div><h2>Kunjungan harian</h2><p>Hari pelaporan mengikuti waktu Jakarta.</p></div></header>${trendChart(data.visitorTrend,'views',data.window)}</article><article class="admin-panel"><h2>Aktivitas yang tercatat</h2>${activityBars(data.events)}</article></div><div class="admin-charts"><article class="admin-panel"><h2>Desain yang sering dibuka</h2>${topTemplates(data.topTemplates)}</article><article class="admin-panel"><h2>Transaksi pada periode ini</h2><dl class="admin-metrics"><div><dt>Pembayaran diterima</dt><dd>${formatRupiah(data.summary.amount)}</dd></div><div><dt>Nilai paket tanpa kode unik</dt><dd>${formatRupiah(data.summary.packageSales)}</dd></div><div><dt>Transaksi disetujui</dt><dd>${data.summary.approved}</dd></div></dl><p class="admin-data-note">Aktivasi belum selesai, penolakan, dan refund tidak masuk nominal diterima. Pembayaran nyata dihitung terpisah dari event analitik.</p></article></div>`;
}

export function trendChart(rows,key,window,money=false){
  const start=new Date(window.start).getTime(),data=Array.from({length:window.days},(_,index)=>{const date=new Date(start+index*86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'});return {day:date,value:Number(rows.find(row=>row.day===date)?.[key] || 0)};}),max=Math.max(1,...data.map(item=>item.value)),width=620,height=190,pad=34,gap=4,barWidth=(width-pad*2)/data.length-gap;
  const bars=data.map((item,index)=>{const x=pad+index*(barWidth+gap),barHeight=item.value/max*(height-55);return `<rect x="${x.toFixed(1)}" y="${(height-25-barHeight).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${Math.max(barHeight,1).toFixed(1)}" rx="3" fill="${item.value?'#648aa5':'#e5eef4'}"><title>${item.day}: ${money?formatRupiah(item.value):item.value}</title></rect>`;}).join('');
  return `<div class="admin-trend"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${money?'Pembayaran':'Kunjungan'} selama ${window.days} hari. Total ${money?formatRupiah(data.reduce((total,item)=>total+item.value,0)):data.reduce((total,item)=>total+item.value,0)}"><path d="M${pad} ${height-25}H${width-pad}" stroke="#dce7ef"/>${bars}<text x="${pad}" y="14" fill="#8ba3b4" font-size="10">${money?formatRupiah(max):max}</text></svg><div><span>${new Date(window.start).toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'})}</span><span>${new Date(new Date(window.end).getTime()-86400000).toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'})}</span></div></div>`;
}

function activityBars(events){
  const labels=[['page_view','Kunjungan halaman'],['template_preview','Pratinjau desain'],['create_invitation','Membuat undangan'],['checkout_start','Membuka pembayaran'],['proof_submitted','Mengirim bukti'],['published','Publikasi'],['whatsapp_click','Klik WhatsApp']],max=Math.max(1,...Object.values(events));
  return `<div class="admin-activity">${labels.map(([key,label])=>`<div><header><span>${label}</span><strong>${events[key]||0}</strong></header><i><b style="width:${Math.max(0,(events[key]||0)/max*100)}%"></b></i></div>`).join('')}</div><p class="admin-data-note">Event berdiri sendiri dan dapat berulang. Urutan ini tidak menyatakan rasio konversi pengguna.</p>`;
}

function topTemplates(rows){
  return rows.length?`<ol class="admin-top-designs">${rows.map((item,index)=>`<li><span>${String(index+1).padStart(2,'0')}</span><strong>${esc(getTemplate(item.templateId)?.name || item.templateId)}</strong><small>${item.previews} pratinjau</small></li>`).join('')}</ol>`:'<div class="admin-chart-empty">Belum ada pratinjau desain yang tercatat pada periode ini.</div>';
}

function downloadInsights(data){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='enveely-analitik.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function paintPricing(host, reload) {
  const currentOverrides = getActiveOverrides();
  host.innerHTML = `
    <article class="admin-panel" style="padding: 24px; background: #fff; border: 1px solid var(--border); border-radius: var(--radius-xl);">
      <header style="margin-bottom: 24px;">
        <h2 style="font-size: 1.5rem; margin: 0 0 6px;">Katalog Harga Template</h2>
        <p class="admin-data-note" style="margin: 0; color: var(--text-soft); font-size: 0.85rem; line-height: 1.5;">Perubahan harga di bawah ini langsung berlaku di Landing Page, Galeri Desain, Dashboard Akun, dan Checkout Pembayaran.</p>
      </header>
      <form class="admin-pricing-form" data-pricing-form>
        <div style="display: grid; gap: 20px;">
          ${templateFamilies.map(fam => {
            const variants = getVariantsFor(fam.id);
            return `
              <div style="border: 1px solid #ded5cd; border-radius: 16px; padding: 20px; background: #faf8f5;">
                <h3 style="font-size: 1.2rem; margin: 0 0 12px; color: var(--text);">${esc(fam.name)} <small style="font-size: 0.75rem; color: var(--muted); font-weight: normal;">(${esc(fam.moodLabel)})</small></h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px;">
                  ${variants.map(v => {
                    const defaultPlan = templatePlans[v.id] || { price: 0 };
                    const currentPrice = v.id in currentOverrides ? currentOverrides[v.id] : defaultPlan.price;
                    const isFree = v.id === 'serena-paper';
                    return `
                      <label style="display: grid; gap: 6px; font-size: 0.82rem; background: #fff; padding: 12px; border-radius: 12px; border: 1px solid #e7ded5;">
                        <span style="font-weight: 600;">${esc(v.name)}</span>
                        <span style="color: var(--muted); font-size: 0.72rem;">ID: <code>${esc(v.id)}</code> · ${isFree ? 'Paket Gratis' : defaultPlan.tier}</span>
                        <div style="display: flex; align-items: center; gap: 6px; margin-top: 4px;">
                          <span style="font-size: 0.85rem; color: var(--muted);">Rp</span>
                          <input type="number" name="${esc(v.id)}" value="${currentPrice}" min="0" max="5000000" step="5000" ${isFree ? 'readonly style="background:#eee;"' : ''} style="width: 100%; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; font-weight: 600;" required>
                        </div>
                      </label>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        <div style="margin-top: 24px; display: flex; gap: 12px; justify-content: flex-end;">
          <button type="submit" class="btn btn--primary" data-save-pricing>${icon('check', {size: 16})} Simpan Semua Harga</button>
        </div>
      </form>
    </article>
  `;

  host.querySelector('[data-pricing-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = host.querySelector('[data-save-pricing]');
    btn.disabled = true;
    btn.textContent = 'Menyimpan harga…';
    const form = e.currentTarget;
    const formData = new FormData(form);
    const newPrices = {};
    for (const [key, val] of formData.entries()) {
      newPrices[key] = Math.max(0, Number(val) || 0);
    }
    try {
      const token = await getAuthToken();
      const res = await fetch('/api/pricing', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json'
        },
        body: JSON.stringify({ prices: newPrices })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal menyimpan harga.');
      applyPricingOverrides(newPrices);
      toast('Harga berhasil disimpan dan otomatis disinkronkan ke seluruh platform!', { type: 'success' });
      reload();
    } catch (err) {
      toast(err.message, { type: 'error' });
      btn.disabled = false;
      btn.innerHTML = `${icon('check', {size: 16})} Simpan Semua Harga`;
    }
  });
}

function paintReviews(host,payload,reload){
  let cursor=payload.cursor;
  const reviewMarkup=row=>`<article class="admin-review-card" data-review-id="${esc(row.id)}"><header><div><h3>${esc(row.displayName)}</h3><p>${row.rating} dari 5 · ${row.source==='external'?'Dikirim melalui admin':'Akun pengguna'}</p></div><span>${{approved:'Tampil',pending:'Menunggu review',hidden:'Disembunyikan'}[row.status]}</span></header><blockquote>${esc(row.message)}</blockquote><footer><button type="button" class="btn btn--ghost btn--sm" data-review-action="hide" ${row.status==='hidden'?'disabled':''}>Sembunyikan</button><button type="button" class="btn btn--primary btn--sm" data-review-action="approve" ${row.status==='approved'?'disabled':''}>Setujui tampil ${icon('check',{size:15})}</button></footer></article>`;
  host.innerHTML=`<div class="admin-reviews-layout"><div><div class="admin-reviews-list">${payload.reviews.length?payload.reviews.map(reviewMarkup).join(''):'<div class="admin-chart-empty">Belum ada ulasan pengguna. Ulasan yang dikirim lewat profil akan muncul di sini.</div>'}</div><button type="button" class="btn btn--ghost btn--sm" data-more-reviews ${cursor?'':'hidden'}>Muat ulasan berikutnya</button></div><article class="admin-panel"><h2>Tambahkan ulasan dari pelanggan</h2><p class="admin-data-note">Gunakan kata-kata pelanggan yang asli dan hanya dengan izin tampil publik. Jangan gunakan ulasan dari platform lain.</p><form class="admin-review-form"><label>Nama tampilan<input name="displayName" required minlength="2" maxlength="80"></label><label>Penilaian<select name="rating">${[5,4,3,2,1].map(n=>`<option>${n}</option>`).join('')}</select></label><label>Ulasan asli<textarea name="message" required minlength="12" maxlength="1200" rows="5"></textarea></label><label class="review-consent"><input type="checkbox" name="publicConsent" required> Pelanggan mengizinkan nama dan ulasan tampil publik.</label><label class="review-consent"><input type="checkbox" name="authentic" required> Ulasan ini berasal dari pelanggan Enveely yang sebenarnya.</label><button type="submit" class="btn btn--primary btn--sm">Simpan & tampilkan</button></form></article></div>`;
  const byId=new Map(payload.reviews.map(row=>[row.id,row]));
  host.querySelector('.admin-reviews-list').addEventListener('click',event=>{
    const button=event.target.closest('[data-review-action]');
    if(!button)return;
    const row=byId.get(button.closest('[data-review-id]').dataset.reviewId),action=button.dataset.reviewAction;
    openModal({title:action==='approve'?'Tampilkan ulasan ini?':'Sembunyikan ulasan ini?',body:action==='approve'?'<p>Nama dan ulasan akan tampil publik di landing Enveely.</p>':'<p>Ulasan tetap tersimpan dan berhenti tampil di landing.</p>',actions:[{label:'Batal'},{label:action==='approve'?'Tampilkan':'Sembunyikan',kind:'primary',onClick:async()=>{await mutateReview({id:row.id,updatedAt:row.updatedAt,action});reload();}}]});
  });
  host.querySelector('[data-more-reviews]').addEventListener('click',async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    try{
      const token=await getAuthToken(),r=await fetch(`/api/admin/reviews?cursor=${encodeURIComponent(cursor)}`,{headers:{authorization:`Bearer ${token}`}}),data=await r.json();
      if(!r.ok)throw new Error(data.message);
      if(!host.isConnected)return;
      data.reviews.forEach(row=>byId.set(row.id,row));
      host.querySelector('.admin-reviews-list').insertAdjacentHTML('beforeend',data.reviews.map(reviewMarkup).join(''));
      cursor=data.cursor;
      button.hidden=!cursor;
    }catch(error){toast(error.message,{type:'error'});}
    finally{button.disabled=false;}
  });
  host.querySelector('form').addEventListener('submit',async event=>{
    event.preventDefault();
    const form=event.currentTarget;
    if(!form.reportValidity())return;
    const button=form.querySelector('button');
    button.disabled=true;
    const data=new FormData(form);
    try{
      await mutateReview({action:'add',displayName:data.get('displayName'),rating:Number(data.get('rating')),message:data.get('message'),publicConsent:data.has('publicConsent'),authentic:data.has('authentic')});
      toast('Ulasan disimpan dan ditampilkan.',{type:'success'});
      reload();
    }catch(error){toast(error.message,{type:'error'});button.disabled=false;}
  });
}

async function mutateReview(body){
  const token=await getAuthToken(),response=await fetch('/api/admin/reviews',{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)}),result=await response.json();
  if(!response.ok)throw new Error(result.message || 'Ulasan belum dapat diubah.');
  return result;
}
