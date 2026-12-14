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
      '<div id="prog-host"></div></div>' +
      "</div>";
    JR.board = new JR.Board($("#board"), lv);
    JR.program = new JR.Program($("#prog-host"), lv);
    $('.screen[data-screen="papan"]').setAttribute("data-title", "Misi " + (JR.LEVELS.indexOf(lv) + 1));
    JR.show("papan");
  };

  document.addEventListener("jr:screen", function (e) {
    if (e.detail.name === "peta") JR.renderPeta();
  });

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
