# Mayura — audit awal dan touch-up

Uji tampilan pada undangan contoh dengan fixture yang sama, agar perbedaan layout tidak bergantung pada foto atau teks. Ukuran ponsel yang dipakai 320 dan 390 px; desktop sekitar 1360 px.

| Varian | Yang dipertahankan | Temuan awal | Touch-up |
|---|---|---|---|
| Jade | Hijau tua, bingkai lengkung, dua merak di sampul | Pada desktop nama panjang terbelah di tengah kata dan tombol hampir terpotong. Area awal Acara panjang dan pranala peta kurang menonjol. | Nama disesuaikan ke lebar kolom. Sampul membuka ke atas dan merak asli menetap di sisi sambutan. Tanggal bundar besar tetap menjadi jangkar kartu. |
| Garnet | Oval, serif miring, palet burgundy | Sampul memakai susunan yang hampir sama dengan Jade. Gambar bulu besar bersaing dengan potret dan teks. | Potret oval menjadi fokus sebelum nama. Bukaan oval mengecil, mahkota bulu muncul di kaki sambutan. Kartu acara memakai tanggal horizontal; galeri menjadi susunan medali. |
| Pearl | Bidang terang dan sudut asimetris | Komposisi kanan/kiri belum terbaca pada layar sempit; sambutan tetap di tengah seperti varian lain. | Sampul mempertahankan komposisi dua kolom di HP. Bukaan menyibak ke samping; merak tetap di kanan sambutan yang rata kiri. Kartu tanggal dan detail acara berjajar; galeri memakai bidang tegak berselang-seling. |

Perbaikan bersama: sampul tidak tersisa sebagai strip di atas sambutan; kontras teks kartu acara ditetapkan eksplisit; judul acara tidak diduplikasi; tombol peta setidaknya 44 px; dekorasi Acara, Lokasi, Info, RSVP, Hadiah, dan Ucapan diturunkan. Galeri Mayura menerima tombol foto, tombol panah keyboard, dan gesture geser. Tata letak konten serta pengisian dari editor tetap mengikuti data undangan.

Pada demo, perpindahan merak diuji mengacu pada node yang sama, termasuk pengembalian fokus ke sambutan. Navigasi Acara, galeri (tombol, keyboard dan Escape), serta RSVP demo dites pada ketiga varian. RSVP demo tidak dikirim. Pengujian memakai Chromium, bukan perangkat fisik. Tidak ada verifikasi kirim RSVP nyata, saldo hadiah, atau Maps produksi. Pusaka, Amora, dan editor tidak termasuk patch.

## Revisi gerak setelah review

- Sampul dibuka lewat tepi tirai yang melengkung mengikuti arah tarikan merak. Jade membuka ke atas, Garnet menyerong, dan Pearl membuka menyamping. Sambutan muncul sambil bingkai terisi.
- Ilustrasi yang sudah ada dipakai di titik awal dan pendaratan. Siluet SVG bersayap dan ekor terpisah mengisi fase terbang. Gerak merak berikutnya dikendalikan posisi scroll, jadi pengguna bisa berbalik arah tanpa memicu animasi baru.
- Isi muncul sekali saat mendekati layar, dengan jeda pendek per kelompok. Form RSVP dan ucapan tetap langsung tersedia. Reduced motion menampilkan isi tanpa flyover atau reveal.

### Pendaratan tanpa pergantian gambar

Tubuh, kepala, dan tekstur ekor menggunakan ilustrasi merak yang sama sepanjang penerbangan. Tekstur itu ditekuk selama terbang dan kembali ke geometri semula saat sayap melipat ke bahu. Perlakuan yang sama dipakai saat membuka sampul dan saat merak pindah bagian mengikuti scroll.

### Pose terbang v4 dan posisi idle

- Fase terbang kini digambar sebagai SVG, dengan pose kepala, badan, ekor, dan sayap yang berubah secara terpisah. Menjelang hinggap, garis burung mendekati pose ornamen lalu tekstur peacock.webp terbuka dari kepala ke ekor. Jalur opening satu kurva, tanpa berhenti di puncak untuk berganti pose.
- Pada section panjang merak menahan posisi terhadap viewport sambil melayang ringan. Isi tetap scroll seperti biasa. Merak berpindah sudut saat masuk section berikutnya; jika scroll dibalik, perjalanannya ikut dibalik.
