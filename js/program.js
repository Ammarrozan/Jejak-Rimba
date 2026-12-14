/*
 * Jejak Rimba — baris program dan palet keping.
 * Model: items = [{ cmd: "atas"|"bawah"|"kiri"|"kanan"|null, locked: boolean }]
 *  - cmd null  = slot kosong bertanda "?" (dipakai tahap Lengkapi)
 *  - locked    = keping bawaan yang tidak boleh dihapus/diganti (dipakai tahap Lengkapi)
 * Input:
 *  - ketuk keping palet = tambah, ketuk keping program = hapus
 *  - seret (Pointer Events: mouse, jari, pena) dari palet ke baris program = sisipkan di posisi jatuh;
 *    seret keping program = pindah urutan; seret keluar baris = hapus
 *  - papan ketik: panah menambah, Backspace menghapus keping terakhir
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
      // ketuk/seret dengan pointer sudah ditangani di pointerup; klik susulan diabaikan.
      // Klik dari papan ketik (Enter/Spasi pada tombol yang difokus) tetap diproses.
      var pointerHandled = Date.now() < (self.suppressUntil || 0);
      var add = e.target.closest("[data-add]");
      if (add && pointerHandled) return;
      if (e.target.closest("[data-del]") && pointerHandled) return;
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

    initDrag(this);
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
      if (JR.sfx) JR.sfx("klik");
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
    if (JR.sfx) JR.sfx("klik");
  };

  /** Hapus keping ke-i. Keping bawaan (locked) tidak bisa dihapus; keping isian "?" kembali kosong. */
  Program.prototype.removeAt = function (i) {
    var it = this.items[i];
    if (!it || it.locked) return;
    if (it.filled) { it.cmd = null; it.filled = false; }
    else this.items.splice(i, 1);
    this.render();
    if (JR.sfx) JR.sfx("hapus");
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

  /** Sisipkan keping di posisi i (mode biasa). */
  Program.prototype.insertAt = function (i, cmd) {
    if (this.isFixed()) return this.add(cmd);
    if (this.items.length >= JR.MAX_TILES) return this.add(cmd); // memunculkan pesan "penuh"
    i = Math.max(0, Math.min(i, this.items.length));
    this.items.splice(i, 0, { cmd: cmd, locked: false });
    this.render(i);
    if (JR.sfx) JR.sfx("klik");
  };

  /** Pindahkan keping dari indeks `from` ke posisi sisip `to` (mode biasa). */
  Program.prototype.move = function (from, to) {
    var it = this.items[from];
    if (!it || it.locked) return;
    this.items.splice(from, 1);
    if (to > from) to--;
    to = Math.max(0, Math.min(to, this.items.length));
    this.items.splice(to, 0, it);
    this.render(to);
  };

  /** Isi slot ke-i (tahap Lengkapi): slot "?" atau keping isian yang sudah ada. */
  Program.prototype.fillAt = function (i, cmd) {
    var it = this.items[i];
    if (!it || it.locked || it.filled === undefined) return false;
    it.cmd = cmd;
    it.filled = true;
    this.render(i);
    if (JR.sfx) JR.sfx("klik");
    return true;
  };

  /** Isi awal program (dipakai tahap Lengkapi). */
  Program.prototype.setItems = function (items) {
    this.items = items;
    var fixed = this.isFixed();
    this.host.querySelector(".prog-label").textContent = fixed ? "Program (isi tanda tanya)" : "Program";
    this.host.querySelector('[data-prog="clear"]').textContent = fixed ? "Kosongkan isian" : "Hapus semua";
    this.render();
  };

  /** Sorot keping palet sebentar (dipakai Bantuan). */
  Program.prototype.flash = function (cmd) {
    var el = this.host.querySelector('[data-add="' + cmd + '"]');
    if (!el) return;
    el.classList.remove("is-flash"); void el.offsetWidth; el.classList.add("is-flash");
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
    if (this.isFixed()) {
      var slots = this.items.filter(function (it) { return it.filled !== undefined; });
      var done = slots.filter(function (it) { return it.cmd !== null; }).length;
      this.count.textContent = "terisi " + done + " / " + slots.length;
    } else {
      this.count.textContent = n + " / " + JR.MAX_TILES;
    }
    this.say("");
    var runBtn = this.host.querySelector(".btn-run");
    runBtn.disabled = this.busy || n === 0 || typeof JR.runProgram !== "function";
    if (this.opts.onChange) this.opts.onChange(this.items);
  };

  /* =====================================================
     Drag and drop (Pointer Events)
     ===================================================== */
  var DRAG_PX = 8; // gerakan minimal sebelum dianggap menyeret (di bawahnya = ketuk)

  function initDrag(P) {
    var d = null; // status seret yang sedang berlangsung

    P.host.addEventListener("pointerdown", function (e) {
      if (P.busy || (e.pointerType === "mouse" && e.button !== 0)) return;
      var el = e.target.closest("[data-add], [data-del]");
      if (!el || el.disabled) return;
      var fromIndex = el.hasAttribute("data-del") ? Number(el.getAttribute("data-del")) : -1;
      d = {
        id: e.pointerId, el: el, x0: e.clientX, y0: e.clientY, active: false,
        from: fromIndex,
        cmd: fromIndex >= 0 ? P.items[fromIndex].cmd : el.getAttribute("data-add")
      };
    });

    window.addEventListener("pointermove", function (e) {
      if (!d || e.pointerId !== d.id) return;
      if (!d.active) {
        if (Math.abs(e.clientX - d.x0) + Math.abs(e.clientY - d.y0) < DRAG_PX) return;
        start(e);
      }
      e.preventDefault();
      moveGhost(e.clientX, e.clientY);
      showTarget(findTarget(e.clientX, e.clientY));
    }, { passive: false });

    window.addEventListener("pointerup", function (e) {
      if (!d || e.pointerId !== d.id) return;
      if (d.active) drop(findTarget(e.clientX, e.clientY));
      else tap();
      P.suppressUntil = Date.now() + 600;
      end();
    });
    window.addEventListener("pointercancel", function (e) {
      if (d && e.pointerId === d.id) end();
    });

    function start(e) {
      d.active = true;
      var r = d.el.getBoundingClientRect();
      d.ghost = d.el.cloneNode(true);
      d.ghost.className += " keping-ghost";
      d.ghost.removeAttribute("data-add");
      d.ghost.removeAttribute("data-del");
      d.ghost.style.width = r.width + "px";
      d.ghost.style.height = r.height + "px";
      d.dx = r.width / 2; d.dy = r.height / 2;
      document.body.appendChild(d.ghost);
      d.el.classList.add("is-dragging");
      document.body.classList.add("is-dragging-keping");
      moveGhost(e.clientX, e.clientY);
    }

    function moveGhost(x, y) {
      d.ghost.style.transform = "translate(" + (x - d.dx) + "px," + (y - d.dy) + "px) scale(1.08)";
    }

    /**
     * Cari tujuan jatuh:
     *  { kind: "fill", index }   di atas slot isian (tahap Lengkapi)
     *  { kind: "insert", index } di dalam baris program (mode biasa), sisip sebelum `index`
     *  { kind: "out" }           di luar baris program
     */
    function findTarget(x, y) {
      var row = P.row.getBoundingClientRect();
      var inRow = x >= row.left - 12 && x <= row.right + 12 && y >= row.top - 12 && y <= row.bottom + 12;
      if (!inRow) return { kind: "out" };
      var slots = P.row.querySelectorAll(".prog-slot:not(.is-next)");
      if (P.isFixed()) {
        for (var i = 0; i < slots.length; i++) {
          var r = slots[i].getBoundingClientRect();
          if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6) {
            var it = P.items[i];
            if (it && !it.locked && it.filled !== undefined) return { kind: "fill", index: i };
          }
        }
        return { kind: "none" };
      }
      // urutan baca: baris demi baris, kiri ke kanan
      for (var k = 0; k < slots.length; k++) {
        var b = slots[k].getBoundingClientRect();
        if (y < b.top - 4) return { kind: "insert", index: k };              // di baris sebelumnya
        if (y <= b.bottom + 4 && x < b.left + b.width / 2) return { kind: "insert", index: k };
      }
      return { kind: "insert", index: slots.length };
    }

    function showTarget(t) {
      var slots = P.row.querySelectorAll(".prog-slot");
      for (var i = 0; i < slots.length; i++) slots[i].classList.remove("drop-before", "drop-fill");
      P.row.classList.toggle("drop-end", t.kind === "insert" && t.index >= P.items.length);
      P.row.classList.toggle("is-drop", t.kind === "insert" || t.kind === "fill");
      if (t.kind === "insert" && slots[t.index] && t.index < P.items.length) slots[t.index].classList.add("drop-before");
      if (t.kind === "fill" && slots[t.index]) slots[t.index].classList.add("drop-fill");
      d.ghost.classList.toggle("is-remove", t.kind === "out" && d.from >= 0);
    }

    function drop(t) {
      var fromProg = d.from >= 0;
      if (t.kind === "fill") {
        if (fromProg && d.from !== t.index) {
          var src = P.items[d.from];
          P.fillAt(t.index, d.cmd);
          if (src && src.filled) { src.cmd = null; src.filled = false; P.render(t.index); }
        } else if (!fromProg) P.fillAt(t.index, d.cmd);
      } else if (t.kind === "insert") {
        if (fromProg) P.move(d.from, t.index);
        else P.insertAt(t.index, d.cmd);
      } else if (t.kind === "out" && fromProg) {
        P.removeAt(d.from);
      }
    }

    /** Ketuk (tanpa seret): palet = tambah, keping program = hapus. */
    function tap() {
      if (d.from >= 0) P.removeAt(d.from);
      else P.add(d.cmd);
    }

    function end() {
      if (d && d.active) {
        if (d.ghost) d.ghost.remove();
        d.el.classList.remove("is-dragging");
        document.body.classList.remove("is-dragging-keping");
        P.row.classList.remove("drop-end", "is-drop");
        var slots = P.row.querySelectorAll(".prog-slot");
        for (var i = 0; i < slots.length; i++) slots[i].classList.remove("drop-before", "drop-fill");
      }
      d = null;
    }
  }

  JR.Program = Program;
})();
