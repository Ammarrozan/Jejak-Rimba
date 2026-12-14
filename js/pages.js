/*
 * Jejak Rimba — halaman untuk Pendamping: Tujuan, Panduan, Rekap, Pengaturan.
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});

  function $(sel) { return document.querySelector(sel); }

  /* =================== Tujuan =================== */
  function renderTujuan() {
    $("#tujuan-root").innerHTML =
      "<p>Jejak Rimba mengenalkan <strong>berpikir komputasional</strong> kepada anak usia 4–6 tahun melalui permainan " +
      "menyusun langkah. Media ini mengacu pada Capaian Pembelajaran PAUD <strong>Fase Fondasi</strong>, elemen " +
      "<em>Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni</em>.</p>" +
      "<h2>Setelah bermain, anak dapat:</h2>" +
      "<ol>" +
      "<li>Mengenal dan menggunakan empat arah: <strong>atas, bawah, kiri, kanan</strong>.</li>" +
      "<li>Menyusun <strong>urutan langkah</strong> (algoritma sederhana) untuk membawa tokoh ke tujuan.</li>" +
      "<li>Menghitung <strong>jumlah langkah</strong> pada jalan lurus.</li>" +
      "<li>Menemukan <strong>langkah yang salah</strong> ketika tokoh menabrak, lalu mencoba memperbaikinya.</li>" +
      "</ol>" +
      "<h2>Tahapan belajar</h2>" +
      '<table class="tabel"><thead><tr><th>Tahap</th><th>Yang dilakukan anak</th><th>Kemampuan yang dilatih</th></tr></thead><tbody>' +
      "<tr><td><strong>Tiru</strong> (misi 1–3)</td><td>Melihat peragaan contoh, lalu menyusun keping yang sama</td><td>Mengenal arah, mengikuti urutan</td></tr>" +
      "<tr><td><strong>Lengkapi</strong> (misi 4–6)</td><td>Mengisi keping yang hilang pada program</td><td>Memahami urutan, menalar langkah yang kurang</td></tr>" +
      "<tr><td><strong>Buat</strong> (misi 7–9)</td><td>Menyusun program sendiri dari awal, menghindari pohon</td><td>Merancang algoritma, memperbaiki kesalahan</td></tr>" +
      "<tr><td><strong>Kuis</strong></td><td>Menjawab 6 soal bergambar</td><td>Memeriksa pemahaman arah, langkah, dan kesalahan</td></tr>" +
      "</tbody></table>" +
      "<h2>Hubungan dengan klik-klak</h2>" +
      "<p>Aturan papan di Jejak Rimba sama dengan papan fisik klik-klak Set Rimba: papan 6×6, empat keping arah, " +
      "paling banyak 18 keping, dan tokoh harus berhenti tepat di bintang. Setiap misi yang selesai diakhiri ajakan " +
      "untuk menyusun keping yang sama di papan fisik. Jejak Rimba adalah <strong>pendamping</strong>, bukan pengganti, permainan fisik.</p>";
  }

  /* =================== Panduan =================== */
  function renderPanduan() {
    $("#panduan-root").innerHTML =
      "<h2>Di kelas (layar interaktif atau proyektor)</h2>" +
      "<ol>" +
      "<li>Buka <strong>Pengaturan</strong>, nyalakan <strong>Mode layar besar</strong> agar papan dan keping terlihat dari belakang kelas.</li>" +
      "<li>Pilih misi dari <strong>Peta Misi</strong>. Di mode Pendamping semua misi terbuka.</li>" +
      "<li>Ajak satu anak maju untuk menyeret atau mengetuk keping. Teman lain boleh memberi saran: <em>“Badak harus ke mana?”</em></li>" +
      "<li>Tekan <strong>Jalankan</strong> bersama-sama, lalu bahas hasilnya.</li>" +
      "<li>Setelah misi selesai, lanjutkan dengan <strong>papan klik-klak</strong> secara berkelompok.</li>" +
      "</ol>" +
      "<h2>Di rumah (tablet atau HP)</h2>" +
      "<ol>" +
      "<li>Dampingi anak. Bermain cukup <strong>singkat</strong>, misalnya satu tahap (3 misi) dalam satu sesi.</li>" +
      "<li>Tekan <strong>Main</strong> di Beranda; misi terbuka berurutan.</li>" +
      "<li>Setelah bermain di layar, ajak anak mencoba misi yang sama di papan klik-klak.</li>" +
      "</ol>" +
      "<h2>Tips mendampingi</h2>" +
      "<ul>" +
      "<li><strong>Tanyakan, jangan langsung memberi jawaban.</strong> Misalnya: <em>“Kalau maju satu lagi, badaknya di mana?”</em></li>" +
      "<li><strong>Kesalahan itu bagian dari belajar.</strong> Saat badak menabrak, ajak anak mencari keping yang salah. Kesalahan tidak mengurangi bintang.</li>" +
      "<li>Gunakan <strong>tombol lampu (Bantuan)</strong> bila anak buntu. Bantuan pertama menunjukkan keping berikutnya; " +
      "di mode Pendamping, bantuan kedua menampilkan jawaban lengkap.</li>" +
      "<li>Bila anak belum lancar kiri dan kanan, minta anak menunjuk dengan tangannya sambil menyebut arah.</li>" +
      "</ul>" +
      "<h2>Arti bintang</h2>" +
      '<table class="tabel"><tbody>' +
      "<tr><td>" + JR.starsHTML(3) + "</td><td>Berhasil dengan keping paling sedikit, tanpa bantuan</td></tr>" +
      "<tr><td>" + JR.starsHTML(2) + "</td><td>Berhasil, tetapi kepingnya lebih banyak atau memakai bantuan sekali</td></tr>" +
      "<tr><td>" + JR.starsHTML(1) + "</td><td>Berhasil dengan bantuan lebih dari sekali</td></tr>" +
      "</tbody></table>";
  }

  /* =================== Rekap =================== */
  var resetArmed = false;
  function renderRekap() {
    var data = JR.store.get(), total = 0;
    var rows = JR.LEVELS.map(function (lv, i) {
      var n = JR.store.stars(lv.id); total += n;
      var tahap = lv.tahap.charAt(0).toUpperCase() + lv.tahap.slice(1);
      return "<tr><td>" + (i + 1) + "</td><td>" + lv.judul + "</td><td>" + tahap + "</td><td>" + lv.opt + "</td><td>" +
        (n ? JR.starsHTML(n) : '<span class="muted">' + (JR.store.isUnlocked(lv.id) ? "belum selesai" : "terkunci") + "</span>") + "</td></tr>";
    }).join("");
    $("#rekap-root").innerHTML =
      '<div class="rekap-ringkas">' +
      '<div class="rekap-kartu"><span class="rekap-angka">' + total + "/" + JR.LEVELS.length * 3 + "</span><span>bintang</span></div>" +
      '<div class="rekap-kartu"><span class="rekap-angka">' + Object.keys(data.stars).length + "/" + JR.LEVELS.length + "</span><span>misi selesai</span></div>" +
      '<div class="rekap-kartu"><span class="rekap-angka">' + (data.quiz.done ? data.quiz.best + "/" + JR.SOAL.length : "–") + "</span><span>skor kuis terbaik</span></div>" +
      "</div>" +
      '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>No</th><th>Misi</th><th>Tahap</th><th>Keping minimal</th><th>Bintang terbaik</th></tr></thead>' +
      "<tbody>" + rows + "</tbody></table></div>" +
      '<p class="muted">Data tersimpan di peramban perangkat ini saja dan tidak dikirim ke mana pun.</p>' +
      '<button type="button" class="btn btn-ghost btn-reset" data-action="reset-progres">Hapus semua progres</button>';
    resetArmed = false;
  }

  function resetProgres(btn) {
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = "Yakin? Ketuk sekali lagi untuk menghapus";
      btn.classList.add("is-armed");
      return;
    }
    JR.store.reset();
    renderRekap();
    var p = document.createElement("p");
    p.className = "feedback feedback-success";
    p.textContent = "Progres sudah dihapus. Semua misi kembali ke awal.";
    $("#rekap-root").prepend(p);
  }

  /* =================== Pengaturan =================== */
  var OPSI = [
    { key: "narasi", label: "Narasi suara", ket: "Instruksi dan soal dibacakan dalam bahasa Indonesia" },
    { key: "efek", label: "Efek suara", ket: "Bunyi saat menyusun keping, melangkah, menabrak, dan menang" },
    { key: "musik", label: "Musik latar", ket: "Musik lembut selama bermain (bawaan mati)" },
    { key: "layarBesar", label: "Mode layar besar", ket: "Papan dan keping diperbesar untuk layar interaktif atau proyektor (layar lebar), sekaligus masuk layar penuh" },
    { key: "lambat", label: "Animasi lambat", ket: "Tokoh berjalan lebih pelan agar mudah diikuti" }
  ];

  function renderPengaturan() {
    var suaraId = JR.hasVoice && JR.hasVoice();
    $("#pengaturan-root").innerHTML =
      '<div class="setelan">' + OPSI.map(function (o) {
        var on = !!JR.store.setting(o.key);
        return '<label class="setelan-item"><span class="setelan-teks"><strong>' + o.label + "</strong><span>" + o.ket + "</span></span>" +
          '<input type="checkbox" class="switch" data-setting="' + o.key + '"' + (on ? " checked" : "") + "></label>";
      }).join("") + "</div>" +
      '<p class="muted">Suara bahasa Indonesia di perangkat ini: <strong>' + (suaraId ? "tersedia" : "tidak tersedia") + "</strong>." +
      (suaraId ? "" : " Narasi tidak akan terdengar; instruksi tetap tampil sebagai tulisan.") + "</p>";
  }

  /** Terapkan pengaturan tampilan (dipanggil saat dimuat dan saat diubah). */
  JR.applySettings = function () {
    document.body.classList.toggle("layar-besar", !!JR.store.setting("layarBesar"));
    if (JR.syncSuara) JR.syncSuara();
  };

  document.addEventListener("change", function (e) {
    var el = e.target.closest("[data-setting]");
    if (!el) return;
    var key = el.getAttribute("data-setting");
    JR.store.setting(key, el.checked);
    if (key === "musik") JR.music(el.checked);
    if (key === "narasi" && !el.checked) JR.stopSpeak();
    if (key === "efek" && el.checked) JR.sfx("klik");
    if (key === "narasi" && el.checked) JR.speak("Narasi suara menyala.");
    if (key === "layarBesar" && window.innerWidth >= 1024) JR.toggleFullscreen(el.checked); // masuk/keluar layar penuh sekalian
    JR.applySettings();
  });

  document.addEventListener("click", function (e) {
    var b = e.target.closest('[data-action="reset-progres"]');
    if (b) resetProgres(b);
  });

  document.addEventListener("jr:screen", function (e) {
    var n = e.detail.name;
    if (n === "tujuan") renderTujuan();
    if (n === "panduan") renderPanduan();
    if (n === "rekap") renderRekap();
    if (n === "pengaturan") renderPengaturan();
  });

  document.addEventListener("DOMContentLoaded", function () { JR.applySettings(); });
})();
