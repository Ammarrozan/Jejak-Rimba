/*
 * Jejak Rimba — kuis bergambar (6 soal).
 * Setiap soal punya papan mini; pilihan jawaban berupa gambar (keping, baris program) atau tombol angka.
 * Skor = jumlah soal yang dijawab benar pada percobaan pertama (0–6). Boleh mencoba lagi sampai benar.
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});

  /* papan mini: w x h petak, sp = start, tg = target, ob = rintangan */
  var SOAL = [
    { jenis: "pg-keping", teks: "Badak mau ke kanan menuju bintang. Keping mana yang dipilih?",
      papan: { w: 4, h: 1, sp: [0, 0], tg: [3, 0], ob: [] }, jawab: "kanan" },
    { jenis: "pg-keping", teks: "Bintang ada di atas badak. Keping mana yang dipilih?",
      papan: { w: 1, h: 4, sp: [0, 3], tg: [0, 0], ob: [] }, jawab: "atas" },
    { jenis: "angka", teks: "Berapa langkah badak sampai ke bintang?",
      papan: { w: 5, h: 1, sp: [0, 0], tg: [3, 0], ob: [], jejak: true }, jawab: 3 },
    { jenis: "pg-program", teks: "Program mana yang membawa badak ke bintang tanpa menabrak pohon?",
      papan: { w: 3, h: 3, sp: [0, 2], tg: [2, 0], ob: [[1, 1]] },
      pilihan: [["kanan", "atas", "atas", "kanan"], ["atas", "atas", "kanan", "kanan"], ["atas", "kanan", "kanan"]], jawab: 1 },
    { jenis: "pilih-salah", teks: "Badak menabrak pohon. Ketuk keping yang salah!",
      papan: { w: 4, h: 2, sp: [0, 0], tg: [3, 0], ob: [[2, 1]] },
      program: ["kanan", "bawah", "kanan"], jawab: 1, benarnya: "kanan" },
    { jenis: "angka", teks: "Berapa keping KANAN yang dibutuhkan badak?",
      papan: { w: 5, h: 2, sp: [0, 1], tg: [4, 0], ob: [] }, jawab: 4 }
  ];
  JR.SOAL = SOAL;

  function papanMini(p) {
    var C = 100, parts = [];
    for (var y = 0; y < p.h; y++) for (var x = 0; x < p.w; x++) {
      parts.push('<rect class="cell' + ((x + y) % 2 ? " cell-alt" : "") + '" x="' + x * C + '" y="' + y * C + '" width="100" height="100"/>');
    }
    if (p.jejak) { // titik langkah di antara badak dan bintang
      for (var i = p.sp[0] + 1; i <= p.tg[0]; i++) {
        parts.push('<circle cx="' + (i * C + 50) + '" cy="' + (p.sp[1] * C + 86) + '" r="6" fill="#2E7D4F" opacity=".35"/>');
      }
    }
    p.ob.forEach(function (o) { parts.push('<g transform="translate(' + o[0] * C + " " + o[1] * C + ')">' + JR.Art.pohon() + "</g>"); });
    parts.push('<g transform="translate(' + p.tg[0] * C + " " + p.tg[1] * C + ')">' + JR.Art.bintang() + "</g>");
    parts.push('<g transform="translate(' + p.sp[0] * C + " " + p.sp[1] * C + ')">' + JR.Art.badak() + "</g>");
    var W = p.w * C, H = p.h * C;
    return '<svg class="mini-board" viewBox="-6 -6 ' + (W + 12) + " " + (H + 12) + '" style="--ar:' + (W + 12) / (H + 12) + '" aria-hidden="true">' +
      '<rect class="board-frame" x="-6" y="-6" width="' + (W + 12) + '" height="' + (H + 12) + '" rx="14"/>' + parts.join("") + "</svg>";
  }

  /** Keping sebagai gambar (span), karena tombol tidak boleh berada di dalam tombol lain. */
  function kepingGambar(c) {
    return '<span class="keping keping-' + c + ' keping-quiz" aria-hidden="true">' + JR.Art.panah(c) + "</span>";
  }

  function barisKeping(prog) {
    return '<span class="quiz-prog">' + prog.map(kepingGambar).join("") + "</span>";
  }

  var st = null; // { i, skor, percobaan }

  function root() { return document.getElementById("kuis-root"); }

  function bicara(t) { if (typeof JR.speak === "function") JR.speak(t); }

  JR.Quiz = {
    start: function () {
      st = { i: 0, skor: 0, percobaan: 0 };
      this.render();
    },

    render: function () {
      var q = SOAL[st.i], opsi = "";
      if (q.jenis === "pg-keping") {
        opsi = '<div class="quiz-opsi quiz-opsi-keping">' + JR.CMDS.map(function (c) {
          return '<button type="button" class="quiz-btn" data-jawab="' + c + '">' + kepingGambar(c) +
            '<span class="quiz-btn-label">' + JR.LABEL[c] + "</span></button>";
        }).join("") + "</div>";
      } else if (q.jenis === "angka") {
        opsi = '<div class="quiz-opsi quiz-opsi-angka">' + [1, 2, 3, 4, 5, 6].map(function (n) {
          return '<button type="button" class="quiz-btn quiz-angka" data-jawab="' + n + '">' + n + "</button>";
        }).join("") + "</div>";
      } else if (q.jenis === "pg-program") {
        opsi = '<div class="quiz-opsi quiz-opsi-program">' + q.pilihan.map(function (prog, i) {
          return '<button type="button" class="quiz-btn quiz-baris" data-jawab="' + i + '" aria-label="Pilihan ' + (i + 1) + '">' +
            '<span class="quiz-huruf">' + "ABC"[i] + "</span>" + barisKeping(prog) + "</button>";
        }).join("") + "</div>";
      } else if (q.jenis === "pilih-salah") {
        opsi = '<div class="quiz-opsi quiz-opsi-salah">' + q.program.map(function (c, i) {
          return '<button type="button" class="quiz-btn" data-jawab="' + i + '" aria-label="Keping ke-' + (i + 1) + " " + JR.LABEL[c] + '">' +
            kepingGambar(c) + '<span class="quiz-btn-label">ke-' + (i + 1) + "</span></button>";
        }).join("") + "</div>";
      }
      root().innerHTML =
        '<div class="quiz">' +
        '<div class="quiz-dots" aria-label="Soal ' + (st.i + 1) + " dari " + SOAL.length + '">' +
        SOAL.map(function (_, k) { return '<span class="' + (k < st.i ? "done" : k === st.i ? "now" : "") + '"></span>'; }).join("") + "</div>" +
        '<div class="quiz-soal"><span class="quiz-no">Soal ' + (st.i + 1) + "</span>" +
        '<p class="quiz-teks">' + q.teks + "</p>" +
        '<button type="button" class="btn btn-small btn-dengar" data-action="dengar" aria-label="Dengarkan soal">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg></button></div>' +
        '<div class="quiz-papan">' + papanMini(q.papan) + "</div>" +
        opsi +
        '<p class="quiz-fb" role="status" aria-live="polite"></p>' +
        '<div class="quiz-next" hidden><button type="button" class="btn btn-primary btn-xl" data-action="kuis-lanjut">' +
        (st.i < SOAL.length - 1 ? "Soal berikutnya" : "Lihat hasil") + "</button></div>" +
        "</div>";
      st.percobaan = 0;
      bicara(q.teks);
    },

    jawab: function (btn) {
      var q = SOAL[st.i], val = btn.getAttribute("data-jawab"), fb = root().querySelector(".quiz-fb");
      if (root().querySelector(".quiz.is-done")) return;
      var benar = String(val) === String(q.jawab);
      st.percobaan++;
      if (benar) {
        if (st.percobaan === 1) st.skor++;
        btn.classList.add("is-benar");
        root().querySelector(".quiz").classList.add("is-done");
        var pesan = "Betul!" + (q.jenis === "pilih-salah" ? " Keping itu seharusnya " + JR.LABEL[q.benarnya] + "." : "");
        fb.className = "quiz-fb is-benar"; fb.textContent = pesan;
        root().querySelector(".quiz-next").hidden = false;
        if (JR.sfx) JR.sfx("menang");
        bicara(pesan);
      } else {
        btn.classList.remove("is-salah"); void btn.offsetWidth; btn.classList.add("is-salah");
        btn.disabled = true;
        fb.className = "quiz-fb is-salah"; fb.textContent = "Belum tepat. Coba lagi, ya!";
        if (JR.sfx) JR.sfx("tabrak");
        bicara("Belum tepat. Coba lagi, ya!");
      }
    },

    lanjut: function () {
      if (st.i < SOAL.length - 1) { st.i++; this.render(); return; }
      JR.store.setQuiz(st.skor);
      var n = st.skor >= 6 ? 3 : st.skor >= 4 ? 2 : st.skor >= 1 ? 1 : 0;
      root().innerHTML =
        '<div class="hasil">' +
        '<h1 class="hasil-title">Kuis selesai!</h1>' + JR.starsHTML(n, "stars-big") +
        '<p class="hasil-sub">Kamu menjawab benar <strong>' + st.skor + " dari " + SOAL.length + "</strong> soal pada percobaan pertama.</p>" +
        '<div class="hasil-actions">' +
        '<button type="button" class="btn btn-primary btn-xl" data-go="peta">Kembali ke Peta Misi</button>' +
        '<button type="button" class="btn btn-ghost" data-action="kuis-ulang">Ulangi kuis</button></div></div>';
      bicara("Kuis selesai! Kamu menjawab benar " + st.skor + " dari " + SOAL.length + " soal.");
    },

    ulangiSuara: function () { bicara(SOAL[st.i].teks); }
  };

  // Klik pada pilihan jawaban (delegasi di wadah kuis)
  document.addEventListener("click", function (e) {
    var b = e.target.closest("#kuis-root [data-jawab]");
    if (b && !b.disabled) JR.Quiz.jawab(b);
  });
})();
