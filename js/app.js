/* Jejak Rimba — navigasi antar-layar dan mode (Anak / Pendamping) */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});

  var state = {
    current: "beranda",
    history: [],
    mode: "anak"
  };
  JR.state = state;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /** Tampilkan satu layar. `push` = simpan layar sekarang ke riwayat (untuk tombol Kembali). */
  JR.show = function (name, push) {
    var target = $('.screen[data-screen="' + name + '"]');
    if (!target) { console.warn("[JR] layar tidak ditemukan:", name); return; }
    if (push !== false && state.current !== name) state.history.push(state.current);
    $all(".screen").forEach(function (s) { s.hidden = s !== target; });
    state.current = name;
    $("#topbar-title").textContent = target.getAttribute("data-title") || "Jejak Rimba";
    $('[data-action="back"]').style.visibility = state.history.length ? "visible" : "hidden";
    $('.topbar [data-go="beranda"]').style.visibility = name === "beranda" ? "hidden" : "visible";
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent("jr:screen", { detail: { name: name } }));
  };

  JR.back = function () {
    var prev = state.history.pop();
    JR.show(prev || "beranda", false);
  };

  // Beranda adalah titik netral: mode dipilih ulang dari sana
  JR.home = function () {
    state.history = [];
    JR.setMode("anak");
    JR.show("beranda", false);
  };

  /** Sakelar suara di topbar: menyalakan/mematikan narasi + efek suara sekaligus. */
  JR.toggleSuara = function () {
    var nyala = !(JR.store.setting("narasi") || JR.store.setting("efek"));
    JR.store.setting("narasi", nyala);
    JR.store.setting("efek", nyala);
    if (!nyala) { JR.stopSpeak(); JR.music(false); } else { JR.music(true); JR.sfx("klik"); }
    syncSuara();
  };

  function syncSuara() {
    var nyala = JR.store.setting("narasi") || JR.store.setting("efek");
    var btn = $('[data-action="suara"]');
    if (!btn) return;
    btn.classList.toggle("is-off", !nyala);
    btn.setAttribute("aria-label", nyala ? "Matikan suara" : "Nyalakan suara");
    btn.setAttribute("aria-pressed", String(!nyala));
  }
  JR.syncSuara = syncSuara;

  /** Layar penuh (Fullscreen API). Tombol hanya tampil bila peramban mendukung. */
  JR.toggleFullscreen = function (force) {
    var d = document, el = d.documentElement;
    var isFs = !!(d.fullscreenElement || d.webkitFullscreenElement);
    var want = force === undefined ? !isFs : force;
    try {
      if (want && !isFs) (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      else if (!want && isFs) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    } catch (e) { /* abaikan */ }
  };
  function syncFullscreen() {
    document.body.classList.toggle("is-fullscreen", !!(document.fullscreenElement || document.webkitFullscreenElement));
  }
  document.addEventListener("fullscreenchange", syncFullscreen);
  document.addEventListener("webkitfullscreenchange", syncFullscreen);

  JR.setMode = function (mode) {
    state.mode = mode === "pendamping" ? "pendamping" : "anak";
    document.body.classList.toggle("mode-anak", state.mode === "anak");
    document.body.classList.toggle("mode-pendamping", state.mode === "pendamping");
  };

  function namaTahap(id) {
    for (var i = 0; i < JR.TAHAP.length; i++) if (JR.TAHAP[i].id === id) return JR.TAHAP[i];
    return { nama: id, narasi: "" };
  }

  /** Bintang kecil 0–3 (SVG). */
  JR.starsHTML = function (n, cls) {
    var out = '<span class="stars ' + (cls || "") + '" aria-label="' + n + ' dari 3 bintang">';
    for (var i = 1; i <= 3; i++) {
      out += '<svg viewBox="0 0 24 24" class="' + (i <= n ? "on" : "off") + '" aria-hidden="true">' +
        '<path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z"/></svg>';
    }
    return out + "</span>";
  };

  /** Misi terbuka? Mode Pendamping membuka semua misi. */
  function terbuka(lv) {
    return state.mode === "pendamping" || JR.store.isUnlocked(lv.id);
  }

  /** Peta Misi: tiga tahap × tiga misi, dengan bintang terbaik dan kunci berurutan. */
  JR.renderPeta = function () {
    var root = $("#peta-misi");
    var berikut = null; // misi terbuka pertama yang belum berbintang = "main berikutnya"
    JR.LEVELS.forEach(function (lv) { if (!berikut && terbuka(lv) && !JR.store.stars(lv.id)) berikut = lv.id; });
    root.innerHTML = JR.TAHAP.map(function (t, ti) {
      var misi = JR.LEVELS.filter(function (lv) { return lv.tahap === t.id; });
      return '<section class="peta-tahap peta-' + t.id + '">' +
        '<h2 class="peta-tahap-title"><span class="peta-no">' + (ti + 1) + "</span>" + t.nama + "</h2>" +
        '<div class="peta-row">' + misi.map(function (lv) {
          var no = JR.LEVELS.indexOf(lv) + 1, open = terbuka(lv);
          return '<button type="button" class="peta-misi' + (open ? "" : " is-locked") + (lv.id === berikut ? " is-next" : "") + '"' +
            (open ? ' data-level="' + lv.id + '"' : ' disabled aria-label="Misi ' + no + ' masih terkunci"') + ">" +
            '<span class="peta-misi-no">' + (open ? no :
              '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>') + "</span>" +
            '<span class="peta-misi-judul">' + lv.judul + "</span>" +
            JR.starsHTML(JR.store.stars(lv.id)) + "</button>";
        }).join("") + "</div></section>" +
        (t.id === "tiru" ? kuisCard() : "");
    }).join("");
  };

  /** Kartu Kuis: terbuka setelah semua misi tahap Tiru berbintang (mode Pendamping: selalu). */
  function kuisCard() {
    var tiru = JR.LEVELS.filter(function (lv) { return lv.tahap === "tiru"; });
    var open = state.mode === "pendamping" || tiru.every(function (lv) { return JR.store.stars(lv.id) > 0; });
    var q = JR.store.get().quiz;
    return '<button type="button" class="peta-kuis' + (open ? "" : " is-locked") + '"' + (open ? ' data-go="kuis"' : " disabled") + ">" +
      '<span class="peta-kuis-ikon" aria-hidden="true">?</span>' +
      '<span class="peta-kuis-teks"><strong>Kuis Rimba</strong><span>' +
      (open ? (q.done ? "Skor terbaik: " + q.best + " dari " + JR.SOAL.length : "6 soal bergambar") : "Selesaikan misi 1–3 dulu") +
      "</span></span></button>";
  }

  /** Buka satu misi di layar Papan. */
  JR.openLevel = function (id) {
    var lv = JR.levelById(id);
    if (!lv) return;
    state.level = lv;
    state.hints = 0;
    var t = namaTahap(lv.tahap);
    $("#papan-root").innerHTML =
      '<div class="papan-head">' +
      '<span class="tahap-chip tahap-' + lv.tahap + '">' + t.nama + "</span>" +
      '<h1 class="papan-judul">Misi ' + (JR.LEVELS.indexOf(lv) + 1) + ": " + lv.judul + "</h1>" +
      "</div>" +
      '<div class="papan-layout">' +
      '<div class="board-wrap" id="board"></div>' +
      '<div class="panel" id="panel">' +
      '<div class="panel-top"><p class="panel-narasi">' + t.narasi.replace("{tokoh}", lv.tokoh) + "</p>" +
      '<div class="panel-top-btns">' +
      '<button type="button" class="btn btn-small btn-dengar" data-action="dengar-misi" aria-label="Dengarkan petunjuk" title="Dengarkan">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg></button>' +
      '<button type="button" class="btn btn-small btn-bantuan" data-action="bantuan" title="Bantuan">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>' +
      '<span class="only-pendamping-inline">Bantuan</span></button></div></div>' +
      '<div class="feedback" id="feedback" role="status" aria-live="polite" hidden></div>' +
      (lv.tahap === "tiru" ? contohHTML(lv) : "") +
      '<div id="prog-host"></div></div>' +
      "</div>";
    JR.board = new JR.Board($("#board"), lv);
    JR.program = new JR.Program($("#prog-host"), lv, {
      onChange: function () { if (JR.board && !(JR.program && JR.program.busy)) { JR.board.reset(); JR.feedback(null); } },
      onReset: function () { JR.board.reset(); JR.program.mark(null); JR.feedback(null); }
    });
    if (lv.tahap === "lengkapi") JR.program.setItems(itemsLengkapi(lv));
    $('.screen[data-screen="papan"]').setAttribute("data-title", "Misi " + (JR.LEVELS.indexOf(lv) + 1));
    if (state.current === "hasil") { state.history = ["peta"]; JR.show("papan", false); }
    else JR.show("papan");
    JR.speak(narasiMisi(lv));
    // Tahap Tiru: peragakan contoh sekali secara otomatis saat misi dibuka
    if (lv.tahap === "tiru") setTimeout(function () { if (state.level === lv && state.current === "papan") JR.playContoh(); }, 500);
  };

  function narasiMisi(lv) {
    return "Misi " + (JR.LEVELS.indexOf(lv) + 1) + ". " + lv.judul + ". " + namaTahap(lv.tahap).narasi.replace("{tokoh}", lv.tokoh);
  }

  /**
   * Program awal tahap Lengkapi: keping acuan terkunci, slot pada `kosong` menjadi "?".
   * Slot isian punya `filled` (false/true) supaya Program tahu panjangnya tetap.
   */
  function itemsLengkapi(lv) {
    return lv.acuan.map(function (c, i) {
      return lv.kosong.indexOf(i) >= 0 ? { cmd: null, locked: false, filled: false } : { cmd: c, locked: true };
    });
  }

  /** Baris contoh (tahap Tiru): keping redup yang tidak bisa disentuh + tombol Lihat contoh. */
  function contohHTML(lv) {
    return '<div class="contoh">' +
      '<div class="prog-head"><span class="prog-label">Contoh</span>' +
      '<button type="button" class="btn btn-small btn-contoh" data-action="lihat-contoh">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' +
      "Lihat contoh</button></div>" +
      '<div class="contoh-row" aria-label="Contoh program">' +
      lv.acuan.map(function (c) {
        return '<span class="contoh-slot">' + JR.kepingHTML(c, "keping-contoh", 'tabindex="-1" disabled') + "</span>";
      }).join("") + "</div></div>";
  }

  /** Jalankan peragaan contoh: bidak bayangan berjalan, keping contoh disorot satu per satu. */
  JR.playContoh = function () {
    var lv = state.level, P = JR.program, B = JR.board;
    if (!lv || !lv.acuan || !P || !B || P.busy) return;
    var slots = document.querySelectorAll(".contoh-slot");
    var btn = $(".btn-contoh");
    function mark(i) {
      for (var k = 0; k < slots.length; k++) slots[k].classList.toggle("is-active", k === i);
    }
    JR.feedback(null);
    P.mark(null);
    P.setBusy(true);
    if (btn) btn.disabled = true;
    B.demo(lv.acuan, mark, function () {
      mark(-1);
      P.setBusy(false);
      if (btn) btn.disabled = false;
      JR.feedback("info", "Sekarang giliranmu: susun keping yang sama, lalu tekan Jalankan.");
    });
  };

  /**
   * Bintang (spesifikasi 6.3):
   *  3 = berhasil dengan jumlah keping = optimal, tanpa bantuan
   *  2 = berhasil tetapi keping lebih banyak dari optimal, atau memakai bantuan sekali
   *  1 = memakai bantuan lebih dari sekali
   * Kesalahan sebelum berhasil tidak mengurangi bintang.
   */
  JR.hitungBintang = function (lv, program, hints) {
    var n = program.filter(function (c) { return c; }).length;
    if (hints >= 2) return 1;
    if (hints === 1 || n > lv.opt) return 2;
    return 3;
  };

  /** Jarak terpendek dari petak (x, y) ke bintang, atau null bila tak terjangkau. */
  function jarakKeBintang(lv, x, y) {
    var sol = JR.solve({ start: [x, y], target: lv.target, obstacles: lv.obstacles });
    return sol ? sol : null;
  }

  /**
   * Keping berikutnya yang tepat: cari awalan program terpanjang yang masih berada di salah satu
   * jalur terpendek, lalu ambil langkah pertama jalur terpendek dari posisi itu.
   */
  function petunjukBerikut(lv, program) {
    var x = lv.start[0], y = lv.start[1], best = { k: 0, x: x, y: y };
    for (var k = 0; k < program.length; k++) {
      var d = JR.DELTA[program[k]];
      if (!d) break;
      x += d[0]; y += d[1];
      if (JR.blocked(lv, x, y)) break;
      var sisa = jarakKeBintang(lv, x, y);
      if (sisa && k + 1 + sisa.length === lv.opt) best = { k: k + 1, x: x, y: y };
    }
    var jalan = jarakKeBintang(lv, best.x, best.y);
    return { k: best.k, cmd: jalan && jalan.length ? jalan[0] : null };
  }

  /** Tombol Bantuan (lampu). Bantuan ke-2 di mode Pendamping menampilkan seluruh jawaban. */
  JR.bantuan = function () {
    var lv = state.level, P = JR.program;
    if (!lv || !P || P.busy) return;
    state.hints++;
    var items = P.items;

    if (state.hints >= 2 && state.mode === "pendamping") {
      var jawab = lv.acuan || lv.solusi;
      JR.feedback("info", "Jawaban: " + jawab.map(function (c) { return JR.LABEL[c]; }).join(", ") + ".");
      return;
    }
    if (P.isFixed()) {
      for (var i = 0; i < items.length; i++) {
        if (items[i].filled !== undefined && items[i].cmd !== lv.acuan[i]) {
          P.flash(lv.acuan[i]);
          JR.feedback("info", "Petunjuk: keping ke-" + (i + 1) + " adalah " + JR.LABEL[lv.acuan[i]] + ".");
          return;
        }
      }
      JR.feedback("info", "Semua isian sudah benar. Tekan Jalankan!");
      return;
    }
    var h = petunjukBerikut(lv, P.commands());
    if (!h.cmd) { JR.feedback("info", "Programmu sudah sampai di bintang. Tekan Jalankan!"); return; }
    P.flash(h.cmd);
    var benar = P.commands().length > h.k ? " Keping setelahnya perlu diganti." : "";
    JR.feedback("info", (h.k === 0 ? "Petunjuk: mulai dengan keping " : "Petunjuk: sesudah keping ke-" + h.k + ", pakai keping ") +
      JR.LABEL[h.cmd] + "." + benar);
  };

  /** Layar Hasil Misi: bintang, ajakan mencoba papan fisik, tombol lanjut. */
  JR.showHasil = function (lv, n, rekor) {
    var idx = JR.LEVELS.indexOf(lv), next = JR.LEVELS[idx + 1];
    var tokoh = namaTokoh(lv);
    $("#hasil-root").innerHTML =
      '<div class="hasil">' +
      '<h1 class="hasil-title">Hore! Misi ' + (idx + 1) + " selesai!</h1>" +
      JR.starsHTML(n, "stars-big") +
      '<p class="hasil-sub">' + (n === 3
        ? "Sempurna! " + tokoh + " sampai di bintang dengan keping paling sedikit."
        : tokoh + " sampai di bintang! Untuk 3 bintang, coba lagi dengan keping lebih sedikit dan tanpa bantuan.") + "</p>" +
      (rekor ? "" : '<p class="hasil-sub muted">Bintang terbaikmu tetap ' + JR.store.stars(lv.id) + ".</p>") +
      '<div class="hasil-fisik">' +
      '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="4" y="10" width="72" height="62" rx="8" fill="#8B5E3C"/>' +
      '<rect x="10" y="16" width="60" height="50" rx="4" fill="#E6F4EA"/><path d="M22 41h28m-8-8 8 8-8 8" stroke="#2E7D4F" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="84" y="22" width="30" height="30" rx="6" fill="#27AE60"/><path d="M92 37h14m-5-5 5 5-5 5" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      "<p><strong>Sekarang coba di papan klik-klak!</strong><br>Susun keping yang sama di papan sungguhan.</p></div>" +
      '<div class="hasil-actions">' +
      (next ? '<button type="button" class="btn btn-primary btn-xl" data-level="' + next.id + '">Lanjut ke Misi ' + (idx + 2) + "</button>"
            : '<button type="button" class="btn btn-primary btn-xl" data-go="peta">Semua misi selesai!</button>') +
      '<button type="button" class="btn btn-ghost" data-level="' + lv.id + '">Ulangi misi</button>' +
      '<button type="button" class="btn btn-ghost" data-go="peta">Peta Misi</button>' +
      "</div></div>";
    state.history = ["peta"]; // Kembali dari Hasil menuju Peta Misi
    JR.show("hasil", false);
    JR.sfx("bintang");
    JR.speak("Hore! Misi " + (idx + 1) + " selesai! Kamu dapat " + n + " bintang. Sekarang coba di papan klik-klak!");
    $('[data-action="back"]').style.visibility = "visible";
  };

  document.addEventListener("jr:screen", function (e) {
    if (JR.stopSpeak) JR.stopSpeak();
    if (e.detail.name === "peta") JR.renderPeta();
    if (e.detail.name === "kuis") JR.Quiz.start();
    if (e.detail.name !== "papan" && JR.board) { JR.board.stop(); if (JR.program) JR.program.setBusy(false); }
  });

  /** Lama satu langkah animasi (ms); pengaturan "Animasi lambat" memperpanjangnya. */
  JR.stepMs = function () {
    return JR.store.setting("lambat") ? Math.round(JR.STEP_MS * 1.6) : JR.STEP_MS;
  };

  function namaTokoh(lv) { return lv.tokoh === "orangutan" ? "Orangutan" : "Badak"; }

  /** Kotak umpan balik di panel. kind: "success" | "incomplete" | "collision" | "info" | null (sembunyikan). */
  JR.feedback = function (kind, text) {
    var box = $("#feedback");
    if (!box) return;
    if (!kind) { box.hidden = true; box.className = "feedback"; return; }
    box.className = "feedback feedback-" + kind;
    box.textContent = text;
    box.hidden = false;
    JR.speak(text);
  };

  /** Pesan untuk setiap hasil engine (Bagian 6.2 spesifikasi). */
  JR.pesanHasil = function (res, lv, program) {
    var tokoh = namaTokoh(lv);
    if (res.outcome === "success") return "Hore! " + tokoh + " sampai di bintang!";
    if (res.outcome === "incomplete") {
      var last = res.steps.length ? res.steps[res.steps.length - 1] : { x: lv.start[0], y: lv.start[1] };
      var lewat = res.steps.some(function (s) { return s.x === lv.target[0] && s.y === lv.target[1]; });
      if (lewat && (last.x !== lv.target[0] || last.y !== lv.target[1]))
        return "Wah, " + tokoh.toLowerCase() + " melewati bintang! Harus berhenti tepat di bintang.";
      return "Hampir! " + tokoh + " belum sampai di bintang. Tambah atau ganti kepingnya.";
    }
    // collision: keluar papan atau menabrak pohon
    var from = res.steps.length ? res.steps[res.steps.length - 1] : { x: lv.start[0], y: lv.start[1] };
    var d = JR.DELTA[program[res.at]], nx = from.x + d[0], ny = from.y + d[1];
    var keluar = nx < 0 || ny < 0 || nx >= JR.SIZE || ny >= JR.SIZE;
    return keluar ? "Aduh, " + tokoh.toLowerCase() + " keluar dari papan! Cek keping ke-" + (res.at + 1) + "."
                  : "Aduh, menabrak pohon! Cek keping ke-" + (res.at + 1) + ".";
  };

  /** Jalankan program di papan: animasi, sorot keping, lalu umpan balik. */
  JR.runProgram = function () {
    var P = JR.program, B = JR.board, lv = state.level;
    if (!P || !B || P.busy) return;
    var program = P.commands();
    if (!program.length) return;
    if (program.indexOf(null) >= 0) {
      JR.feedback("info", "Isi dulu semua tanda tanya, ya.");
      return;
    }
    var res = JR.run(lv, program);
    B.reset();
    JR.feedback(null);
    P.setBusy(true);
    B.animate(res, program, function (i) { P.mark(i); JR.sfx("langkah"); }, function () {
      P.setBusy(false);
      JR.sfx(res.outcome === "success" ? "menang" : res.outcome === "collision" ? "tabrak" : "hapus");
      P.mark(res.outcome === "collision" ? res.at : null, "is-crash");
      JR.feedback(res.outcome, JR.pesanHasil(res, lv, program));
      if (res.outcome === "success") {
        B.confetti();
        P.setBusy(true); // kunci sampai layar Hasil muncul
        var n = JR.hitungBintang(lv, program, state.hints);
        var rekor = JR.store.setStars(lv.id, n);
        var idx = JR.LEVELS.indexOf(lv);
        if (JR.LEVELS[idx + 1]) JR.store.unlock(JR.LEVELS[idx + 1].id);
        setTimeout(function () {
          if (state.level === lv && state.current === "papan") JR.showHasil(lv, n, rekor);
        }, 1600);
      }
      document.dispatchEvent(new CustomEvent("jr:result", { detail: { level: lv, program: program, result: res } }));
    });
  };

  // Satu pendengar klik untuk semua tombol navigasi
  document.addEventListener("click", function (e) {
    var lvBtn = e.target.closest("[data-level]");
    if (lvBtn) return JR.openLevel(lvBtn.getAttribute("data-level"));

    var el = e.target.closest("[data-go], [data-action]");
    if (!el) return;
    var go = el.getAttribute("data-go");
    var action = el.getAttribute("data-action");

    if (go === "beranda") return JR.home();
    if (go) return JR.show(go);

    switch (action) {
      case "back": return JR.back();
      case "lihat-contoh": return JR.playContoh();
      case "bantuan": return JR.bantuan();
      case "dengar": return JR.Quiz.ulangiSuara();
      case "dengar-misi": return state.level && JR.speak(narasiMisi(state.level));
      case "suara": return JR.toggleSuara();
      case "fullscreen": return JR.toggleFullscreen();
      case "kuis-lanjut": return JR.Quiz.lanjut();
      case "kuis-ulang": return JR.Quiz.start();
      case "mode-anak": JR.setMode("anak"); return JR.show("peta");
      case "mode-pendamping": JR.setMode("pendamping"); return JR.show("menu-pendamping");
    }
  });

  // Papan ketik: Escape = Kembali; di layar Papan: panah = tambah keping, Backspace = hapus, Enter = jalankan
  var ARROW = { ArrowUp: "atas", ArrowDown: "bawah", ArrowLeft: "kiri", ArrowRight: "kanan" };
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && state.current !== "beranda") return JR.back();
    if (state.current !== "papan" || !JR.program || JR.program.busy) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (ARROW[e.key]) { e.preventDefault(); return JR.program.add(ARROW[e.key]); }
    if (e.key === "Backspace") { e.preventDefault(); return JR.program.removeLast(); }
    if (e.key === "Enter" && typeof JR.runProgram === "function" && !e.target.closest("button")) {
      e.preventDefault(); return JR.runProgram();
    }
  });

  document.addEventListener("DOMContentLoaded", function () {
    var el = document.documentElement;
    document.body.classList.toggle("fs-ok", !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
      !!(el.requestFullscreen || el.webkitRequestFullscreen));
    syncSuara();
    JR.setMode("anak");
    JR.show("beranda", false);
    if (typeof JR.verifyLevels === "function") JR.verifyLevels();
  });
})();
