/*
 * Jejak Rimba — baris program dan palet keping.
 * Model: items = [{ cmd: "atas"|"bawah"|"kiri"|"kanan"|null, locked: boolean }]
 *  - cmd null  = slot kosong bertanda "?" (dipakai tahap Lengkapi)
 *  - locked    = keping bawaan yang tidak boleh dihapus/diganti (dipakai tahap Lengkapi)
 * Input: ketuk keping palet untuk menambah, ketuk keping program untuk menghapus,
 * papan ketik (panah menambah, Backspace menghapus keping terakhir).
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});

  JR.LABEL = { atas: "Atas", bawah: "Bawah", kiri: "Kiri", kanan: "Kanan" };

  function kepingHTML(cmd, extra, attrs) {
    return '<button type="button" class="keping keping-' + cmd + (extra ? " " + extra : "") + '" ' + (attrs || "") +
      ' aria-label="' + JR.LABEL[cmd] + '">' + JR.Art.panah(cmd) + "</button>";
  }
  JR.kepingHTML = kepingHTML;

  /**
   * @param {HTMLElement} host  wadah panel program
   * @param {object} lv         data misi
   * @param {object} [opts]     { onChange: fn(items) }
   */
  function Program(host, lv, opts) {
    this.host = host;
    this.lv = lv;
    this.opts = opts || {};
    this.items = [];
    this.busy = false; // true saat program sedang dijalankan (langkah 5)

    host.innerHTML =
      '<div class="prog">' +
      '<div class="prog-head"><span class="prog-label">Program</span>' +
      '<span class="prog-count" aria-live="polite"></span></div>' +
      '<div class="prog-row" role="list" aria-label="Baris program"></div>' +
      '<p class="prog-msg" aria-live="polite"></p>' +
      "</div>" +
      '<div class="palet" role="group" aria-label="Keping perintah">' +
      JR.CMDS.map(function (c) {
        return '<div class="palet-item">' + kepingHTML(c, "keping-palet", 'data-add="' + c + '"') +
          '<span class="palet-label">' + JR.LABEL[c] + "</span></div>";
      }).join("") +
      "</div>" +
      '<div class="prog-actions">' +
      '<button type="button" class="btn btn-primary btn-run" data-prog="run" disabled>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>Jalankan</button>' +
      '<button type="button" class="btn btn-ghost" data-prog="reset">Ulang</button>' +
      '<button type="button" class="btn btn-ghost" data-prog="clear">Hapus semua</button>' +
      "</div>";

    this.row = host.querySelector(".prog-row");
    this.count = host.querySelector(".prog-count");
    this.msg = host.querySelector(".prog-msg");

    var self = this;
    host.addEventListener("click", function (e) {
      if (self.busy) return;
      var add = e.target.closest("[data-add]");
      if (add) return self.add(add.getAttribute("data-add"));
      var del = e.target.closest("[data-del]");
      if (del) return self.removeAt(Number(del.getAttribute("data-del")));
      var act = e.target.closest("[data-prog]");
      if (!act) return;
      var a = act.getAttribute("data-prog");
      if (a === "clear") return self.clear();
      if (a === "run" && JR.runProgram) return JR.runProgram();
      if (a === "reset" && self.opts.onReset) return self.opts.onReset();
    });

    this.render();
  }

  /** Daftar perintah untuk engine (slot kosong tetap null). */
  Program.prototype.commands = function () {
    return this.items.map(function (it) { return it.cmd; });
  };

  Program.prototype.say = function (text, isWarn) {
    this.msg.textContent = text || "";
    this.msg.classList.toggle("is-warn", !!isWarn);
  };

  /** True bila program punya slot isian (tahap Lengkapi): panjangnya tetap, tidak bisa ditambah di akhir. */
  Program.prototype.isFixed = function () {
    return this.items.some(function (it) { return it.filled !== undefined; });
  };

  /** Tambah keping: isi slot "?" pertama bila ada, kalau tidak tambahkan di akhir. */
  Program.prototype.add = function (cmd) {
    var blank = -1;
    for (var i = 0; i < this.items.length; i++) if (this.items[i].cmd === null) { blank = i; break; }
    if (blank >= 0) {
      this.items[blank].cmd = cmd;
      this.items[blank].filled = true;
      this.render(blank);
      return;
    }
    if (this.isFixed()) {
      this.say("Semua tanda tanya sudah terisi. Ketuk keping isianmu untuk menggantinya.", true);
      return;
    }
    if (this.items.length >= JR.MAX_TILES) {
      this.say("Baris program sudah penuh (" + JR.MAX_TILES + " keping).", true);
      this.row.classList.remove("is-full"); void this.row.offsetWidth; this.row.classList.add("is-full");
      return;
    }
    this.items.push({ cmd: cmd, locked: false });
    this.render(this.items.length - 1);
  };

  /** Hapus keping ke-i. Keping bawaan (locked) tidak bisa dihapus; keping isian "?" kembali kosong. */
  Program.prototype.removeAt = function (i) {
    var it = this.items[i];
    if (!it || it.locked) return;
    if (it.filled) { it.cmd = null; it.filled = false; }
    else this.items.splice(i, 1);
    this.render();
  };

  /** Hapus keping terakhir yang bisa dihapus (untuk tombol Backspace). */
  Program.prototype.removeLast = function () {
    for (var i = this.items.length - 1; i >= 0; i--) {
      var it = this.items[i];
      if (!it.locked && it.cmd !== null) return this.removeAt(i);
    }
  };

  Program.prototype.clear = function () {
    this.items = this.items.filter(function (it) { return it.locked || it.filled !== undefined; });
    this.items.forEach(function (it) { if (it.filled) { it.cmd = null; it.filled = false; } });
    this.render();
  };

  /** Isi awal program (dipakai tahap Lengkapi). */
  Program.prototype.setItems = function (items) {
    this.items = items;
    this.render();
  };

  /** Kunci semua input selama program dijalankan. */
  Program.prototype.setBusy = function (busy) {
    this.busy = busy;
    this.host.classList.toggle("is-busy", busy);
    var btns = this.host.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) btns[i].disabled = busy;
    if (!busy) {
      var n = this.items.filter(function (it) { return it.cmd !== null; }).length;
      this.host.querySelector(".btn-run").disabled = n === 0;
      var locked = this.row.querySelectorAll(".is-locked .keping");
      for (var k = 0; k < locked.length; k++) locked[k].disabled = true;
    }
  };

  /** Tandai keping yang sedang dijalankan / yang menabrak (dipakai langkah 5). */
  Program.prototype.mark = function (i, cls) {
    var els = this.row.querySelectorAll(".prog-slot");
    for (var k = 0; k < els.length; k++) els[k].classList.remove("is-active", "is-crash");
    if (i != null && els[i]) els[i].classList.add(cls || "is-active");
  };

  Program.prototype.render = function (popIndex) {
    var html = this.items.map(function (it, i) {
      var cls = "prog-slot" + (i === popIndex ? " is-pop" : "") + (it.locked ? " is-locked" : "");
      if (it.cmd === null) {
        return '<div class="' + cls + ' is-blank" role="listitem"><span class="keping keping-blank" aria-label="Kosong">?</span></div>';
      }
      var attrs = it.locked ? 'disabled aria-disabled="true"' : 'data-del="' + i + '" title="Ketuk untuk menghapus"';
      return '<div class="' + cls + '" role="listitem">' + kepingHTML(it.cmd, "", attrs) + "</div>";
    }).join("");
    if (this.items.length < JR.MAX_TILES && !this.isFixed()) {
      html += '<div class="prog-slot is-next" aria-hidden="true"><span class="keping keping-next">+</span></div>';
    }
    this.row.innerHTML = html;

    var n = this.items.filter(function (it) { return it.cmd !== null; }).length;
    this.count.textContent = n + " / " + JR.MAX_TILES;
    this.say("");
    var runBtn = this.host.querySelector(".btn-run");
    runBtn.disabled = this.busy || n === 0 || typeof JR.runProgram !== "function";
    if (this.opts.onChange) this.opts.onChange(this.items);
  };

  JR.Program = Program;
})();
