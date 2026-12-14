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

  JR.setMode = function (mode) {
    state.mode = mode === "pendamping" ? "pendamping" : "anak";
    document.body.classList.toggle("mode-anak", state.mode === "anak");
    document.body.classList.toggle("mode-pendamping", state.mode === "pendamping");
  };

  function namaTahap(id) {
    for (var i = 0; i < JR.TAHAP.length; i++) if (JR.TAHAP[i].id === id) return JR.TAHAP[i];
    return { nama: id, narasi: "" };
  }

  /** Peta Misi: tiga tahap, masing-masing tiga misi. (Kunci dan bintang menyusul di langkah 9.) */
  JR.renderPeta = function () {
    var root = $("#peta-misi");
    root.innerHTML = JR.TAHAP.map(function (t, ti) {
      var misi = JR.LEVELS.filter(function (lv) { return lv.tahap === t.id; });
      return '<section class="peta-tahap peta-' + t.id + '">' +
        '<h2 class="peta-tahap-title"><span class="peta-no">' + (ti + 1) + "</span>" + t.nama + "</h2>" +
        '<div class="peta-row">' + misi.map(function (lv) {
          var no = JR.LEVELS.indexOf(lv) + 1;
          return '<button type="button" class="peta-misi" data-level="' + lv.id + '">' +
            '<span class="peta-misi-no">' + no + "</span>" +
            '<span class="peta-misi-judul">' + lv.judul + "</span></button>";
        }).join("") + "</div></section>";
    }).join("");
  };

  /** Buka satu misi di layar Papan. */
  JR.openLevel = function (id) {
    var lv = JR.levelById(id);
    if (!lv) return;
    state.level = lv;
    var t = namaTahap(lv.tahap);
    $("#papan-root").innerHTML =
      '<div class="papan-head">' +
      '<span class="tahap-chip tahap-' + lv.tahap + '">' + t.nama + "</span>" +
      '<h1 class="papan-judul">Misi ' + (JR.LEVELS.indexOf(lv) + 1) + ": " + lv.judul + "</h1>" +
      "</div>" +
      '<div class="papan-layout">' +
      '<div class="board-wrap" id="board"></div>' +
      '<div class="panel" id="panel"><p class="panel-narasi">' + t.narasi.replace("{tokoh}", lv.tokoh) + "</p>" +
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
    JR.show("papan");
    // Tahap Tiru: peragakan contoh sekali secara otomatis saat misi dibuka
    if (lv.tahap === "tiru") setTimeout(function () { if (state.level === lv && state.current === "papan") JR.playContoh(); }, 500);
  };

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

  document.addEventListener("jr:screen", function (e) {
    if (e.detail.name === "peta") JR.renderPeta();
    if (e.detail.name !== "papan" && JR.board) { JR.board.stop(); if (JR.program) JR.program.setBusy(false); }
  });

  /** Lama satu langkah animasi (ms). Pengaturan "lambat" menyusul di langkah 11–12. */
  JR.stepMs = function () {
    return state.lambat ? Math.round(JR.STEP_MS * 1.6) : JR.STEP_MS;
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
    B.animate(res, program, function (i) { P.mark(i); }, function () {
      P.setBusy(false);
      P.mark(res.outcome === "collision" ? res.at : null, "is-crash");
      JR.feedback(res.outcome, JR.pesanHasil(res, lv, program));
      if (res.outcome === "success") B.confetti();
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
    JR.setMode("anak");
    JR.show("beranda", false);
    if (typeof JR.verifyLevels === "function") JR.verifyLevels();
  });
})();
