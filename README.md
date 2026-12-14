# Jejak Rimba

**Jejak Rimba** adalah media pembelajaran berbasis web untuk mengenalkan **algoritma (urutan dan arah)** kepada anak usia 4–6 tahun (PAUD, Fase Fondasi). Media ini mendampingi permainan fisik **klik-klak Set Rimba** dari BUMILOGI. Anak menyusun keping perintah *atas, bawah, kiri, kanan* untuk membawa badak atau orangutan ke bintang. Setelah itu, anak diajak mencoba misi yang sama di papan klik-klak sungguhan.

**Coba langsung:** https://ammarrozan.github.io/Jejak-Rimba/

---

## Fitur

- **9 misi bertahap** dalam tiga tahap:
  - **Tiru** (misi 1–3): anak melihat peragaan contoh, lalu menyusun keping yang sama.
  - **Lengkapi** (misi 4–6): anak mengisi keping yang hilang (tanda **?**).
  - **Buat** (misi 7–9): anak menyusun program sendiri sambil menghindari pohon.
- **Aturan papan sama dengan papan fisik**: papan 6×6, empat keping arah, maksimal 18 keping, dan tokoh harus berhenti tepat di bintang.
- **Seret, ketuk, atau papan ketik**: Pointer Events untuk mouse, jari, dan pena di layar interaktif.
- **Umpan balik yang spesifik**: berhasil, belum sampai, melewati bintang, menabrak pohon, atau keluar papan. Keping penyebabnya ikut disorot.
- **Bintang 1–3** per misi, **tombol Bantuan** (lampu), dan misi yang terbuka berurutan.
- **Kuis bergambar** 6 soal, termasuk isian angka lewat tombol.
- **Narasi suara bahasa Indonesia** (Web Speech API), efek suara, dan musik latar opsional. Semua suara dibuat lewat kode.
- **Mode Anak** dan **Mode Pendamping** (guru/orang tua), dengan halaman Tujuan Pembelajaran, Panduan, Rekap, dan Pengaturan.
- **Mode layar besar dan layar penuh** untuk layar interaktif atau proyektor di kelas.
- Progres tersimpan di peramban (localStorage). Tanpa akun dan tanpa server.

## Cara memakai

- **Online:** buka tautan di atas di Chrome, Edge, atau Firefox, di laptop, tablet, maupun HP.
- **Offline:** unduh repositori ini (*Code → Download ZIP*), ekstrak, lalu klik dua kali `index.html`. Tidak perlu instalasi.
- Di kelas: buka **Untuk Guru & Orang Tua → Pengaturan → Mode layar besar**.

## Teknologi

HTML, CSS, dan JavaScript murni, tanpa framework, tanpa build step, dan tanpa aset dari luar. Ilustrasi dibuat sebagai SVG inline, dan suara dibuat dengan Web Audio API serta Web Speech API.

```
index.html          satu halaman, beberapa layar
css/style.css       token warna, tata letak, mode layar besar, responsif
js/engine.js        aturan papan: run() dan solve()
js/levels.js        data 9 misi + verifikasi saat dimuat
js/store.js         penyimpanan progres (localStorage)
js/audio.js         narasi, efek suara, musik
js/art.js           ilustrasi SVG (badak, orangutan, pohon, bintang, keping)
js/board.js         papan, animasi bidak, bidak bayangan
js/program.js       baris program, palet keping, seret & ketuk
js/quiz.js          kuis bergambar
js/pages.js         halaman Tujuan, Panduan, Rekap, Pengaturan
js/app.js           navigasi, alur misi, bintang, bantuan
```

## Pengembang dan kredit

- **Pengembang:** Ammar Rozan Annafi (K3524043), Pendidikan Teknik Informatika dan Komputer, FKIP Universitas Sebelas Maret. Media ini dikembangkan untuk mata kuliah **Teknologi Pembelajaran** sebagai bagian dari program **WIBAWA UNS 2026 – BUMILOGI**.
- **Engine papan:** aturan papan dan logika `run()`/`solve()` diadaptasi dari engine papan virtual situs BUMILOGI (`web/lib/board.ts`) yang ditulis oleh **Danis ([@admir4ljoni](https://github.com/admir4ljoni))**, lalu ditulis ulang ke JavaScript murni. Halaman papan virtual di situs tersebut dikerjakan oleh Ammar.
- **Produk fisik:** klik-klak Set Rimba oleh tim BUMILOGI.
- **Alat bantu:** pengembangan dibantu AI generatif (Claude) untuk penyusunan dan pengujian kode. Seluruh keputusan desain, isi, dan pengujian akhir menjadi tanggung jawab pengembang.

## Lisensi

[MIT](LICENSE)
