# Audit visual Pusaka

## Yang dipertahankan
- Motif utama: gunungan, wayang, tekstur batik, dan bingkai panggung. Foto, sapaan, pasangan, tanggal, acara, dan opsi bagian tetap mengikuti editor.
- Aset ilustrasi yang sudah ada dipakai ulang. Ukiran sudut dan rel merupakan SVG terpisah yang menyesuaikan varian dan kepadatan bagian.

## Temuan awal
- Baseline Chromium 320 px: tombol pembuka bisa dicapai, tetapi tiga sampul sebagian besar memakai susunan vertikal yang sama. Setelah dibuka, ketiga Sambutan punya komposisi dan tinggi hampir identik. Ada strip sampul sekitar 80 px yang tertinggal di atas.
- Opening memakai fade dan dua wayang keluar dari layar. Ornamen yang terlihat di Sambutan adalah elemen yang berbeda, tanpa kesinambungan bentuk atau posisi.
- Ornamen kayon lama mengikuti posisi scroll relatif terhadap blok. Acara mengulang judul tiap kegiatan di subjudul; target Peta sudah tinggi tetapi tampil terlalu mirip teks biasa. Galeri harus ditutup untuk memilih foto berikutnya.

## Perubahan per varian
| Varian | Sampul | Pembuka dan bingkai | Isi |
| --- | --- | --- | --- |
| Sogan | Judul sebelum potret berbingkai lengkung; di desktop nama dan foto berdampingan | Celah tirai melengkung terbelah dari tengah, gunungan menuju sisi kiri | Panel acara dengan pita tanggal, galeri lengkung, ukiran daun |
| Kencana | Potret lanskap dalam lengkung pendopo dan nama berpasangan | Lengkung terangkat ke atas, semburat lampu merah dan gunungan di kanan | Potret mempelai bulat, date band, kelompok galeri bundar serta foto utama lanskap |
| Nila | Komposisi editorial, nama di kiri dan potret di kanan, termasuk mobile | Kelir tergeser dari samping, cahaya dingin dan selasar garis | Sambutan rata kiri, tanggal acara di rel samping, galeri kotak asimetris |

## Gerak dan keterbacaan
- Node gambar gunungan dari sampul dipakai langsung di jembatan opening lalu diadopsi ke panggung tetap. Setiap adegan hanya punya satu gunungan aktif; tidak ditukar dengan siluet saat berhenti.
- Tinggi gunungan dikunci terhadap layar, bukan tinggi section. Scroll memilih pergantian saja. Animasi perpindahan tetap selesai jika pengguna berhenti scroll.
- Ornamen lebih kecil dan samar di Acara, Lokasi, Info, RSVP, Hadiah, dan Ucapan. Form tidak dikunci oleh efek kemunculan; fokus keyboard dapat langsung menampilkan elemen dalam animasi.
- Perbesar teks isi, pertahankan ukuran input 16 px dan target aksi Peta 44 px. Galeri punya tombol sebelumnya/berikutnya, panah keyboard, Escape, pengembalian fokus, dan gesture geser.
- Mode reduced motion melewati perpindahan dekorasi. Pratinjau bersifat privat, menggunakan data contoh, dan tidak mengirim RSVP maupun ucapan.

## Uji browser
- Ketiga varian diuji pada Chromium 320×650, 390×842, dan desktop. Sambutan mendarat dalam 1 px dari atas; elemen gambar pada panggung adalah node yang sama dengan sampul. Tidak ada strip sampul di atas Sambutan.
- Uji pergeseran Mempelai sekitar 461 px pada 320, dan 521 px pada 390. Titik tengah gunungan tetap; ia pindah saat batas Kutipan terlewati, lalu melayang pada ketinggian sama. Uji berlanjut sampai Penutup. Demo memiliki 14 bagian aktif; Orang Tua opsional tidak aktif pada fixture.
- Pada tiga varian: target Peta 44 px; galeri sampai foto 2/6, Escape dan pengembalian fokus bekerja; RSVP simulasi berhasil. Tidak ada pesan nyata yang dikirim. Gestur fisik dan browser pada ponsel fisik tidak diuji.
- Tests: `node tests/pusaka-stage.test.mjs` memeriksa bentuk pembuka berbeda dan posisi akhir presisi. Fixture real browser `tests/manual/pusaka-regression-qa.html` untuk server demo, tidak diterbitkan.
