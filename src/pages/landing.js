import {state} from '../state.js';
import {renderPage} from '../ui/app-shell.js';
import {analyticsEvents} from '../services/analytics.js';
import {invitationFrame,hydrateInvitationFrames} from '../ui/invitation-frame.js';
import {getTemplatePlan,formatRupiah} from '../data/plans.js';
import {icon} from '../core/icons.js';
import {brand,supportUrl} from '../core/brand.js';
import '../../styles/landing-editorial.css';

const selection = [
  ['mayura', 'mayura-pearl', 'Mayura Pearl', 'Detail merak, putih mutiara, dan bingkai taman.'],
  ['amora', 'amora-garden', 'Amora Garden', 'Bunga dan kertas gading untuk foto favoritmu.'],
  ['elysian', 'elysian-ivory', 'Elysian Ivory', 'Tipografi tegas dengan susunan foto editorial.'],
  ['pusaka', 'pusaka-kencana', 'Pusaka Kencana', 'Batik, wayang, dan ukiran dalam warna emas.']
];

const frame = (id, variant, section = 'cover') =>
  invitationFrame({templateId: id, variantId: variant, frame: 'sheet', section, fit: section === 'cover' ? 'cover' : 'contain'});

export function renderLanding() {
  analyticsEvents.landingView();
  renderPage(
    `<div class="landing-editorial">
  <!-- Hero Section -->
  <section class="hero" aria-labelledby="landing-title">
    <img class="hero__background" src="/images/hero-romance-v3.webp" alt="" width="1672" height="941" fetchpriority="high" decoding="async">
    <div class="hero__wash"></div>
    <div class="container hero__inner">
      <div class="hero__copy">
        <h1 id="landing-title">Undangan siap.<br><em>Tamu tinggal klik.</em></h1>
        <p>Jadwal, lokasi, foto, dan konfirmasi kehadiran dalam satu tautan.<br>Kamu atur undangannya, kami bantu bikin persiapannya lebih mudah.</p>
        <div class="hero__cta">
          <a href="/templates" data-link class="btn btn--primary btn--lg">Pilih desain undangan ${icon('arrowRight', {size: 19})}</a>
          <a href="${supportUrl()}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--lg" data-support>${icon('whatsapp', {size: 19})} Pesan terima jadi</a>
        </div>
        <a href="/templates/mayura/preview/mayura-pearl" data-link class="hero__preview">Lihat contoh Mayura Pearl ${icon('external', {size: 15})}</a>
        <div class="hero__proof">
          <strong>${brand.milestone}+</strong>
          <p>undangan sudah diwujudkan<br>bersama Enveely.</p>
          <span>Ada pilihan gratis.<br>Desain berbayar mulai Rp55.000.</span>
        </div>
      </div>

      <div class="hero__collage" role="img" aria-label="Mayura Pearl dalam mockup ponsel, bersama Amora Garden, Elysian Ivory, dan Pusaka Kencana">
        <div class="hero__sheet hero__sheet--one">${frame('amora', 'amora-garden')}</div>
        <div class="hero__sheet hero__sheet--two">${frame('elysian', 'elysian-ivory')}</div>
        <div class="hero__sheet hero__sheet--three">${frame('pusaka', 'pusaka-kencana')}</div>
        <figure class="hero__keepsake">
          <div><img src="/demo/ring-hand.webp" alt="" width="240" height="280" decoding="async"></div>
          <figcaption>Raka &amp; Alya <span>07 November 2026</span></figcaption>
        </figure>
        <div class="hero__phone">
          <div class="hero__screen">
            ${invitationFrame({templateId: 'mayura', variantId: 'mayura-pearl', frame: 'screen', fit: 'cover'})}
          </div>
          <span class="hero__speaker"></span>
        </div>
      </div>
    </div>
  </section>

  <!-- Section 2: Kenapa Enveely -->
  <section id="why-us" class="landing-problems container">
    <div class="section-heading reveal-piece">
      <h2>Persiapan sudah banyak.<br>Undangan bisa lebih simpel.</h2>
      <p>Jangan sampai detail acara tenggelam di antara chat. Taruh semuanya di tempat yang gampang dibuka tamu.</p>
    </div>
    <div class="landing-problems__grid">
      ${[
        ['link', 'Bukan kirim file berulang.', 'Bagikan satu tautan lewat WhatsApp. Tamu bisa buka dari ponsel tanpa memasang aplikasi.'],
        ['pin', 'Lokasi langsung ketemu.', 'Jadwal dan petunjuk arah ada di undangan. Tinggal buka tautan peta untuk menuju lokasi.'],
        ['users', 'Konfirmasi lebih rapi.', 'Tanggapan hadir dan jumlah tamu masuk ke dashboard, jadi tidak perlu mencatat dari chat satu per satu.']
      ]
        .map(
          ([symbol, title, copy], i) => `
      <article class="reveal-piece" style="--delay:${i * 70}ms">
        ${icon(symbol, {size: 25})}
        <h3>${title}</h3>
        <p>${copy}</p>
      </article>`
        )
        .join('')}
    </div>
  </section>

  <!-- Section 3: Card Template (Rapi persis seperti gambar lampiran) -->
  <section id="product" class="selected-designs container">
    <header class="section-heading reveal-piece">
      <div>
        <h2>Desainnya kamu pilih.<br>Isinya kamu sesuaikan.</h2>
        <p>Dari foto besar sampai detail tradisi. Buka contohnya dan pilih yang cocok dengan acaramu.</p>
      </div>
      <a href="/templates" data-link class="text-link">Jelajahi semua desain ${icon('arrowRight', {size: 18})}</a>
    </header>

    <div class="selected-designs__grid">
      ${selection
        .map(
          ([id, variant, name, desc], i) => `
      <article class="selected-design reveal-piece" style="--delay:${i * 60}ms">
        <a class="selected-design__art" href="/templates/${id}/preview/${variant}" data-link aria-label="Pratinjau ${name}">
          ${frame(id, variant)}
        </a>
        <div class="selected-design__caption">
          <div>
            <h3>${name}</h3>
            <strong>${formatRupiah(getTemplatePlan(variant).price)}</strong>
          </div>
          <p>${desc}</p>
        </div>
      </article>`
        )
        .join('')}
    </div>
  </section>

  <!-- Section 4: Card Editor (Design Story) -->
  <section class="design-story container">
    <div class="design-story__visual">
      <figure class="design-story__portrait reveal-piece">
        <img src="/demo/sunda.webp" alt="Pasangan pengantin dalam busana Sunda" width="580" height="720" loading="lazy">
        <figcaption>Foto dan detail acara milikmu.</figcaption>
      </figure>
      <div class="design-story__invitation reveal-piece">
        ${frame('mayura', 'mayura-pearl', 'couple')}
      </div>
    </div>
    <div class="design-story__copy reveal-piece">
      <h2>Edit dari ponsel.<br>Berbagi dari mana saja.</h2>
      <p>Ganti nama, foto, tanggal, dan lokasi langsung di editor. Lihat pratinjau sebelum undangan dibagikan.</p>
      <ul>
        <li>${icon('check', {size: 17})} Perubahan tersimpan di akun</li>
        <li>${icon('check', {size: 17})} Pilih bagian yang ingin ditampilkan</li>
        <li>${icon('check', {size: 17})} Kelola tanggapan tamu di dashboard</li>
      </ul>
      <a href="/create?template=serena&variant=serena-paper" data-link class="btn btn--primary">Coba buat undangan ${icon('arrowRight', {size: 18})}</a>
    </div>
  </section>

  <!-- Section 5: Chat WhatsApp (Maunya tinggal terima jadi?) -->
  <section class="landing-assisted">
    <div class="container landing-assisted__inner">
      <div class="reveal-piece">
        <h2>Maunya tinggal<br>terima jadi?</h2>
        <p>Kirim nama, foto, dan detail acara lewat WhatsApp. Tim Enveely membantu menyiapkan undangan sesuai desain yang kamu pilih.</p>
        <a href="${supportUrl()}" target="_blank" rel="noopener noreferrer" class="btn btn--light" data-support>Konsultasi lewat WhatsApp ${icon('whatsapp', {size: 19})}</a>
      </div>
      <ol class="reveal-piece">
        <li>
          <span>01</span>
          <div>
            <h3>Pilih dan ceritakan kebutuhanmu</h3>
            <p>Kirim desain pilihan, tanggal acara, dan bahan undangan.</p>
          </div>
        </li>
        <li>
          <span>02</span>
          <div>
            <h3>Periksa hasilnya bersama</h3>
            <p>Cek nama, foto, lokasi, serta jadwal sebelum dibagikan.</p>
          </div>
        </li>
        <li>
          <span>03</span>
          <div>
            <h3>Bagikan saat semuanya siap</h3>
            <p>Ketentuan, biaya layanan, dan waktu pengerjaan dikonfirmasi lewat chat.</p>
          </div>
        </li>
      </ol>
    </div>
  </section>

  <!-- Section 6: Pricing -->
  <section id="pricing" class="landing-pricing container">
    <header class="reveal-piece">
      <h2>Pilih sesuai kebutuhan.<br>Biayanya jelas di awal.</h2>
      <p>Mulai dari desain gratis atau pilih desain berbayar. Harga paket tampil sebelum kamu melakukan pembayaran.</p>
    </header>
    <div class="landing-pricing__options reveal-piece">
      <article>
        <div>
          <h3>Serena Paper</h3>
          <strong>Gratis</strong>
        </div>
        <p>7 hari sejak publikasi pertama. Editor, foto, lokasi, dan konfirmasi tamu.</p>
        <a href="/create?template=serena&variant=serena-paper" data-link class="btn btn--ghost">Buat versi gratis ${icon('arrowRight', {size: 17})}</a>
      </article>
      <article>
        <div>
          <h3>Desain berbayar</h3>
          <strong>Rp55.000 <small>sampai Rp220.000</small></strong>
        </div>
        <p>3 bulan masa tayang setelah pembayaran disetujui. Pilihan 6 bulan dengan tambahan Rp15.000.</p>
        <a href="/templates" data-link class="btn btn--primary">Lihat desain &amp; harga ${icon('arrowRight', {size: 17})}</a>
      </article>
    </div>
  </section>

  <!-- Section 7: How it Works -->
  <section id="how-it-works" class="landing-steps container">
    <header class="section-heading reveal-piece">
      <h2>Dari pilih desain<br>sampai tautan siap dikirim.</h2>
      <p>Edit sendiri kapan saja. Kalau ada yang bikin bingung, tim Enveely bisa dihubungi lewat WhatsApp.</p>
    </header>
    <ol>
      ${[
        ['Pilih desain', 'Lihat contoh lengkap, lalu pilih desain untuk undanganmu.'],
        ['Isi detail acara', 'Tambahkan nama, foto, jadwal, dan lokasi di editor.'],
        ['Periksa dan aktifkan', 'Cek pratinjau. Untuk paket berbayar, kirim bukti pembayaran untuk review.'],
        ['Bagikan tautan', 'Publikasikan undangan dan kirim tautannya ke tamu.']
      ]
        .map(
          ([title, copy], i) => `
      <li class="reveal-piece" style="--delay:${i * 70}ms">
        <span>0${i + 1}</span>
        <h3>${title}</h3>
        <p>${copy}</p>
      </li>`
        )
        .join('')}
    </ol>
  </section>

  <!-- Section 8: FAQ -->
  <section class="landing-faq container">
    <div class="reveal-piece">
      <h2>Yang sering<br>ditanyakan.</h2>
      <a href="${supportUrl()}" target="_blank" rel="noopener noreferrer" class="text-link" data-support>Tanyakan langsung ${icon('whatsapp', {size: 18})}</a>
    </div>
    <div class="reveal-piece">
      ${[
        ['Bisa coba sebelum membayar?', 'Bisa. Buka contoh desain dan gunakan editor untuk menyiapkan isi. Pilihan gratis Serena Paper aktif 7 hari sejak publikasi pertama.'],
        ['Berapa lama undangan bisa dibuka tamu?', 'Paket gratis tayang 7 hari sejak publikasi pertama. Paket desain berbayar tayang 3 bulan setelah pembayaran diverifikasi, dan bisa diperpanjang jadi 6 bulan dengan tambahan Rp15.000.'],
        ['Apa bedanya edit sendiri dengan terima jadi?', 'Edit sendiri: kamu pilih desain lalu isi detail acara di editor. Terima jadi: kamu kirim nama, foto, dan data acara lewat WhatsApp, lalu tim kami menyusunnya. Biaya layanan dan waktu pengerjaan dikonfirmasi lewat chat.'],
        ['Apakah tamu harus membuat akun?', 'Tidak. Tamu membuka undangan dari tautan. Konfirmasi kehadiran dan ucapan memakai pemeriksaan keamanan singkat.'],
        ['Bisa mengubah detail setelah undangan tayang?', 'Bisa, selama akses akun dan masa tayang tersedia. Perubahan tersinkron akan tampil pada tautan yang sama.']
      ]
        .map(
          ([q, a]) => `
      <details>
        <summary>${q}<span>${icon('plus', {size: 17})}</span></summary>
        <p>${a}</p>
      </details>`
        )
        .join('')}
    </div>
  </section>

  <!-- Section 9: Closing CTA -->
  <section class="landing-closing">
    <div class="container reveal-piece">
      <h2>Undangannya satu.<br>Persiapannya lebih teratur.</h2>
      <div>
        <a href="/templates" data-link class="btn btn--primary btn--lg">Temukan desainmu ${icon('arrowRight', {size: 18})}</a>
        <a href="${supportUrl()}" target="_blank" rel="noopener noreferrer" class="btn btn--ghost btn--lg" data-support>Bantu buatkan undangan ${icon('whatsapp', {size: 18})}</a>
      </div>
    </div>
  </section>
</div>`,
    root => {
      hydrateInvitationFrames(root);
      const stop = setupMotion(root);
      translateLanding(root);
      return stop;
    }
  );
}

function setupMotion(root) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = [...root.querySelectorAll('.reveal-piece')];
  const hero = root.querySelector('.hero__collage');
  let frame = 0;
  let heroVisible = true;
  const pending = new Set(nodes);
  const revealObserver =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          entries =>
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                pending.delete(entry.target);
                revealObserver.unobserve(entry.target);
              }
            }),
          {threshold: 0.08, rootMargin: '0px 0px -35px 0px'}
        )
      : null;
  if (revealObserver && !reduced.matches) {
    root.classList.add('has-reveal');
    nodes.forEach(node => revealObserver.observe(node));
  } else {
    nodes.forEach(node => node.classList.add('is-visible'));
  }
  const paint = () => {
    frame = 0;
    if (reduced.matches || !heroVisible || !hero) return;
    const rect = hero.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (76 - rect.top) / (rect.height * 0.95)));
    hero.style.setProperty('--hero-progress', progress.toFixed(3));
  };
  const schedule = () => {
    if (!frame && heroVisible && !reduced.matches) frame = requestAnimationFrame(paint);
  };
  const heroObserver =
    typeof IntersectionObserver === 'function' && hero
      ? new IntersectionObserver(
          entries => {
            heroVisible = entries[0].isIntersecting;
            hero.classList.toggle('is-moving', heroVisible);
            schedule();
          },
          {rootMargin: '80px'}
        )
      : null;
  heroObserver?.observe(hero);
  const change = () => {
    if (reduced.matches) {
      root.classList.remove('has-reveal');
      nodes.forEach(node => node.classList.add('is-visible'));
      hero?.style.setProperty('--hero-progress', '0');
    }
    schedule();
  };
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule, {passive: true});
  reduced.addEventListener('change', change);
  schedule();
  return () => {
    revealObserver?.disconnect();
    heroObserver?.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    reduced.removeEventListener('change', change);
  };
}

// Translate only product copy. Invitation samples keep their own locale.
function translateLanding(root) {
  const translations = {
    'undangan sudah diwujudkan': 'invitations brought to life',
    'bersama Enveely.': 'with Enveely.',
    'Ada pilihan gratis.': 'A free design is available.',
    'Desain berbayar mulai Rp55.000.': 'Paid designs start at Rp55,000.',
    'Jangan sampai detail acara tenggelam di antara chat. Taruh semuanya di tempat yang gampang dibuka tamu.':
      'Keep event details easy to find. Put everything in one place your guests can open.',
    'Bukan kirim file berulang.': 'One link to share.',
    'Bagikan satu tautan lewat WhatsApp. Tamu bisa buka dari ponsel tanpa memasang aplikasi.':
      'Share a link on WhatsApp. Guests open it on their phones without installing an app.',
    'Lokasi langsung ketemu.': 'Find the location easily.',
    'Jadwal dan petunjuk arah ada di undangan. Tinggal buka tautan peta untuk menuju lokasi.':
      'The schedule and directions are in the invitation. Open the map link to get there.',
    'Konfirmasi lebih rapi.': 'Keep responses organised.',
    'Tanggapan hadir dan jumlah tamu masuk ke dashboard, jadi tidak perlu mencatat dari chat satu per satu.':
      'Attendance and guest counts appear in your dashboard, so you can keep track of responses in one place.',
    'Dari foto besar sampai detail tradisi. Buka contohnya dan pilih yang cocok dengan acaramu.':
      'From large photos to traditional details. Open a preview and choose what suits your event.',
    'Detail merak, putih mutiara, dan bingkai taman.': 'Peacock details, pearl white, and garden frames.',
    'Bunga dan kertas gading untuk foto favoritmu.': 'Flowers and ivory paper for your favourite photos.',
    'Tipografi tegas dengan susunan foto editorial.': 'Distinct typography and an editorial photo layout.',
    'Batik, wayang, dan ukiran dalam warna emas.': 'Batik, wayang, and carvings in gold.',
    'Foto dan detail acara milikmu.': 'Your photos and event details.',
    'Ganti nama, foto, tanggal, dan lokasi langsung di editor. Lihat pratinjau sebelum undangan dibagikan.':
      'Update names, photos, dates, and locations in the editor. Preview the invitation before sharing it.',
    'Perubahan tersimpan di akun': 'Changes are saved to your account',
    'Pilih bagian yang ingin ditampilkan': 'Choose which sections to show',
    'Kelola tanggapan tamu di dashboard': 'Manage guest responses in your dashboard',
    'Kirim nama, foto, dan detail acara lewat WhatsApp. Tim Enveely membantu menyiapkan undangan sesuai desain yang kamu pilih.':
      'Send names, photos, and event details through WhatsApp. Our team helps prepare the invitation in your chosen design.',
    'Pilih dan ceritakan kebutuhanmu': 'Tell us what you need',
    'Kirim desain pilihan, tanggal acara, dan bahan undangan.':
      'Send your preferred design, event date, and invitation materials.',
    'Periksa hasilnya bersama': 'Review the result together',
    'Cek nama, foto, lokasi, serta jadwal sebelum dibagikan.':
      'Check names, photos, locations, and schedules before sharing.',
    'Bagikan saat semuanya siap': 'Share when everything is ready',
    'Ketentuan, biaya layanan, dan waktu pengerjaan dikonfirmasi lewat chat.':
      'Service terms, fees, and the timeline are confirmed in the chat.',
    'Mulai dari desain gratis atau pilih desain berbayar. Harga paket tampil sebelum kamu melakukan pembayaran.':
      'Start with the free design or choose a paid one. Package prices are shown before payment.',
    '7 hari sejak publikasi pertama. Editor, foto, lokasi, dan konfirmasi tamu.':
      '7 days from first publication. Includes the editor, photos, locations, and guest responses.',
    'Desain berbayar': 'Paid designs',
    'sampai Rp220.000': 'up to Rp220,000',
    '3 bulan masa tayang setelah pembayaran disetujui. Pilihan 6 bulan dengan tambahan Rp15.000.':
      '3 months online after payment approval. Choose 6 months for an additional Rp15,000.',
    'Edit sendiri kapan saja. Kalau ada yang bikin bingung, tim Enveely bisa dihubungi lewat WhatsApp.':
      'Edit at your own pace. Reach our team on WhatsApp if you need help.',
    'Pilih desain': 'Choose a design',
    'Lihat contoh lengkap, lalu pilih desain untuk undanganmu.':
      'Open the full preview, then select your invitation design.',
    'Isi detail acara': 'Add event details',
    'Tambahkan nama, foto, jadwal, dan lokasi di editor.':
      'Add names, photos, schedules, and locations in the editor.',
    'Periksa dan aktifkan': 'Review and activate',
    'Cek pratinjau. Untuk paket berbayar, kirim bukti pembayaran untuk review.':
      'Check the preview. For paid packages, submit payment proof for review.',
    'Bagikan tautan': 'Share the link',
    'Publikasikan undangan dan kirim tautannya ke tamu.':
      'Publish the invitation and send the link to your guests.',
    'Bisa coba sebelum membayar?': 'Can I try it before paying?',
    'Bisa. Buka contoh desain dan gunakan editor untuk menyiapkan isi. Pilihan gratis Serena Paper aktif 7 hari sejak publikasi pertama.':
      'Yes. Open a design preview and prepare the details in the editor. The free Serena Paper design is active for 7 days from first publication.',
    'Berapa lama undangan bisa dibuka tamu?': 'How long can guests open the invitation?',
    'Paket gratis tayang 7 hari sejak publikasi pertama. Paket desain berbayar tayang 3 bulan setelah pembayaran diverifikasi, dan bisa diperpanjang jadi 6 bulan dengan tambahan Rp15.000.':
      'Free package stays online for 7 days from first publication. Paid design package stays online for 3 months after payment verification, and can be extended to 6 months for an additional Rp15,000.',
    'Apa bedanya edit sendiri dengan terima jadi?': 'What is the difference between self-edit and done-for-you?',
    'Edit sendiri: kamu pilih desain lalu isi detail acara di editor. Terima jadi: kamu kirim nama, foto, dan data acara lewat WhatsApp, lalu tim kami menyusunnya. Biaya layanan dan waktu pengerjaan dikonfirmasi lewat chat.':
      'Self-edit: you choose a design and fill in the event details in the editor. Done-for-you: you send names, photos, and event data via WhatsApp, and our team sets it up. Service fees and timeline are confirmed via chat.',
    'Apakah tamu harus membuat akun?': 'Do guests need an account?',
    'Tidak. Tamu membuka undangan dari tautan. Konfirmasi kehadiran dan ucapan memakai pemeriksaan keamanan singkat.':
      'No. Guests open the invitation link. Attendance responses and messages use a short security check.',
    'Bisa mengubah detail setelah undangan tayang?': 'Can I change details after publishing?',
    'Bisa, selama akses akun dan masa tayang tersedia. Perubahan tersinkron akan tampil pada tautan yang sama.':
      'Yes, while you have account access and an active invitation. Synced changes appear at the same link.',
    'Undangan siap.': 'Invitation ready.',
    'Tamu tinggal klik.': 'Guests just tap.',
    'Pilih desain undangan': 'Choose an invitation',
    'Pesan terima jadi': 'Have it made for you',
    'Lihat contoh Mayura Pearl': 'Preview Mayura Pearl',
    'Jadwal, lokasi, foto, dan konfirmasi kehadiran dalam satu tautan. Kamu atur undangannya, kami bantu bikin persiapannya lebih mudah.':
      'Schedules, locations, photos, and guest responses in one link. You shape the invitation; we help make preparation easier.',
    'Persiapan sudah banyak.': 'Plenty to prepare.',
    'Undangan bisa lebih simpel.': 'Invitations can be simpler.',
    'Desainnya kamu pilih.': 'Choose your design.',
    'Isinya kamu sesuaikan.': 'Make the details yours.',
    'Jelajahi semua desain': 'Explore every design',
    'Edit dari ponsel.': 'Edit on your phone.',
    'Berbagi dari mana saja.': 'Share from anywhere.',
    'Coba buat undangan': 'Create an invitation',
    'Maunya tinggal': 'Prefer to have it',
    'terima jadi?': 'made for you?',
    'Konsultasi lewat WhatsApp': 'Chat on WhatsApp',
    'Pilih sesuai kebutuhan.': 'Choose what you need.',
    'Biayanya jelas di awal.': 'Know the price first.',
    'Serena Paper': 'Serena Paper',
    'Gratis': 'Free',
    'Buat versi gratis': 'Create the free version',
    'Lihat desain & harga': 'See designs and prices',
    'Dari pilih desain': 'From choosing a design',
    'sampai tautan siap dikirim.': 'to sharing the link.',
    'Yang sering': 'Frequently',
    'ditanyakan.': 'asked questions.',
    'Tanyakan langsung': 'Ask our team',
    'Undangannya satu.': 'One invitation.',
    'Persiapannya lebih teratur.': 'A more organised preparation.',
    'Temukan desainmu': 'Find your design',
    'Bantu buatkan undangan': 'Have your invitation made'
  };

  const original = new Map();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: node => (node.parentElement?.closest('.inv-frame') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
  });
  while (walker.nextNode()) original.set(walker.currentNode, walker.currentNode.nodeValue);

  const apply = () => {
    for (const [node, value] of original) {
      const trimmed = value.trim();
      node.nodeValue = state.app.locale === 'en' && translations[trimmed] ? value.replace(trimmed, translations[trimmed]) : value;
    }
  };

  document.addEventListener('env:locale-changed', apply);
  document.addEventListener('env:navigate', () => document.removeEventListener('env:locale-changed', apply), {once: true});
  apply();
}
