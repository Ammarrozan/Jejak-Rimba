/*
 * Jejak Rimba — data 9 misi Set Rimba (tahap Tiru – Lengkapi – Buat).
 * start/target/obstacles memakai koordinat [x, y]; y bertambah ke bawah.
 * `acuan` = jawaban acuan (Tiru: ditampilkan sebagai contoh; Lengkapi: program awal sebelum slot dikosongkan).
 * `kosong` = indeks slot yang dikosongkan pada tahap Lengkapi.
 * `opt` dihitung otomatis oleh JR.solve saat dimuat.
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});

  JR.TAHAP = [
    { id: "tiru", nama: "Tiru", narasi: "Lihat contohnya, lalu susun keping yang sama." },
    { id: "lengkapi", nama: "Lengkapi", narasi: "Ada keping yang hilang. Isi tanda tanya dengan keping yang benar." },
    { id: "buat", nama: "Buat", narasi: "Susun jalan {tokoh} sampai ke bintang." }
  ];

  JR.LEVELS = [
    // ---------- Tiru ----------
    { id: "T1", tahap: "tiru", judul: "Badak ke kanan", tokoh: "badak",
      start: [1, 3], target: [4, 3], obstacles: [],
      acuan: ["kanan", "kanan", "kanan"] },
    { id: "T2", tahap: "tiru", judul: "Naik ke atas", tokoh: "badak",
      start: [2, 5], target: [2, 2], obstacles: [],
      acuan: ["atas", "atas", "atas"] },
    { id: "T3", tahap: "tiru", judul: "Lewat tikungan", tokoh: "badak",
      start: [1, 4], target: [4, 1], obstacles: [[2, 4], [2, 3], [2, 2]],
      acuan: ["atas", "atas", "atas", "kanan", "kanan", "kanan"] },

    // ---------- Lengkapi ----------
    { id: "L1", tahap: "lengkapi", judul: "Turun lalu ke kanan", tokoh: "badak",
      start: [0, 0], target: [3, 2], obstacles: [],
      acuan: ["bawah", "bawah", "kanan", "kanan", "kanan"], kosong: [1, 3] },
    { id: "L2", tahap: "lengkapi", judul: "Naik tangga", tokoh: "badak",
      start: [0, 5], target: [3, 2], obstacles: [[0, 3], [1, 2], [2, 1]],
      acuan: ["atas", "kanan", "atas", "kanan", "atas", "kanan"], kosong: [1, 2, 4] },
    { id: "L3", tahap: "lengkapi", judul: "Orangutan pulang", tokoh: "orangutan",
      start: [5, 5], target: [1, 1], obstacles: [[3, 5], [3, 4], [3, 3]],
      acuan: ["atas", "atas", "atas", "atas", "kiri", "kiri", "kiri", "kiri"], kosong: [3, 4, 6] },

    // ---------- Buat ----------
    { id: "B1", tahap: "buat", judul: "Hindari pohon", tokoh: "badak",
      start: [0, 2], target: [4, 4], obstacles: [[2, 2], [2, 3]] },
    { id: "B2", tahap: "buat", judul: "Menyusuri tepi hutan", tokoh: "orangutan",
      start: [5, 0], target: [0, 5], obstacles: [[4, 1], [3, 2], [2, 3], [1, 4]] },
    { id: "B3", tahap: "buat", judul: "Jalan memutar", tokoh: "badak",
      start: [0, 0], target: [4, 4], obstacles: [[1, 0], [1, 1], [1, 2], [3, 2], [3, 3], [3, 4]] }
  ];

  JR.levelById = function (id) {
    for (var i = 0; i < JR.LEVELS.length; i++) if (JR.LEVELS[i].id === id) return JR.LEVELS[i];
    return null;
  };

  /**
   * Dijalankan saat halaman dimuat: setiap misi harus bisa diselesaikan dalam ≤ 18 keping,
   * dan jawaban acuan (bila ada) harus berhasil dengan jumlah keping = optimal.
   * Mengisi `opt` di setiap level. Mengembalikan daftar error (kosong = aman).
   */
  JR.verifyLevels = function () {
    var errors = [];
    JR.LEVELS.forEach(function (lv) {
      var sol = JR.solve(lv);
      if (!sol) { errors.push(lv.id + ": bintang tidak bisa dicapai"); return; }
      if (sol.length > JR.MAX_TILES) errors.push(lv.id + ": butuh " + sol.length + " keping (> " + JR.MAX_TILES + ")");
      lv.opt = sol.length;
      lv.solusi = sol;
      if (lv.acuan) {
        var r = JR.run(lv, lv.acuan);
        if (r.outcome !== "success") errors.push(lv.id + ": jawaban acuan tidak berhasil (" + r.outcome + ")");
        if (lv.acuan.length !== sol.length) errors.push(lv.id + ": acuan " + lv.acuan.length + " keping, optimal " + sol.length);
      }
      if (lv.kosong) {
        lv.kosong.forEach(function (i) {
          if (!lv.acuan || i < 0 || i >= lv.acuan.length) errors.push(lv.id + ": slot kosong " + i + " di luar program");
        });
      }
    });
    if (errors.length) console.error("[JR] verifikasi misi GAGAL:\n" + errors.join("\n"));
    else console.info("[JR] verifikasi misi OK: " + JR.LEVELS.map(function (l) { return l.id + "=" + l.opt; }).join(", "));
    return errors;
  };
})();
