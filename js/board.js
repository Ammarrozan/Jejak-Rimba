/*
 * Jejak Rimba — render papan 6x6 (SVG): petak, rintangan, bintang, penanda mulai, dan bidak.
 * Satu petak = 100 satuan viewBox. Bidak dipindah dengan transform supaya bisa dianimasikan.
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});
  var CELL = 100;

  function cellG(x, y, inner, cls) {
    return '<g class="' + cls + '" transform="translate(' + x * CELL + ' ' + y * CELL + ')">' + inner + "</g>";
  }

  /**
   * @param {HTMLElement} el   wadah papan
   * @param {object} lv        data misi (JR.LEVELS)
   */
  function Board(el, lv) {
    this.el = el;
    this.lv = lv;
    var n = JR.SIZE, size = n * CELL, parts = [];

    // petak berpola papan catur hijau muda
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        parts.push('<rect class="cell' + ((x + y) % 2 ? " cell-alt" : "") + '" x="' + x * CELL + '" y="' + y * CELL +
          '" width="' + CELL + '" height="' + CELL + '"/>');
      }
    }
    parts.push(cellG(lv.start[0], lv.start[1], JR.Art.mulai(), "start"));
    lv.obstacles.forEach(function (o) { parts.push(cellG(o[0], o[1], JR.Art.pohon(), "obstacle")); });
    parts.push(cellG(lv.target[0], lv.target[1], JR.Art.bintang(), "target"));

    // bidak: <g.pawn> untuk posisi, <g.pawn-face> untuk arah hadap (dibalik saat ke kiri)
    var art = lv.tokoh === "orangutan" ? JR.Art.orangutan() : JR.Art.badak();
    parts.push('<g class="pawn"><g class="pawn-face">' + art + "</g></g>");

    el.innerHTML =
      '<svg class="board-svg" viewBox="-6 -6 ' + (size + 12) + " " + (size + 12) + '" role="img" ' +
      'aria-label="Papan 6 kali 6. ' + (lv.tokoh === "orangutan" ? "Orangutan" : "Badak") +
      ' harus sampai ke bintang.">' +
      '<rect class="board-frame" x="-6" y="-6" width="' + (size + 12) + '" height="' + (size + 12) + '" rx="18"/>' +
      parts.join("") + "</svg>";

    this.pawn = el.querySelector(".pawn");
    this.face = el.querySelector(".pawn-face");
    this.reset();
  }

  /** Letakkan bidak di petak (x, y). `cmd` menentukan arah hadap (kiri = dibalik). */
  Board.prototype.place = function (x, y, cmd) {
    this.pose = { x: x, y: y };
    this.pawn.setAttribute("transform", "translate(" + x * CELL + " " + y * CELL + ")");
    this.pawn.style.transform = "translate(" + x * CELL + "px," + y * CELL + "px)";
    if (cmd === "kiri") this.face.setAttribute("transform", "translate(100 0) scale(-1 1)");
    else if (cmd === "kanan") this.face.removeAttribute("transform");
  };

  /** Kembalikan bidak ke petak mulai, menghadap kanan. */
  Board.prototype.reset = function () {
    this.place(this.lv.start[0], this.lv.start[1], "kanan");
    this.el.classList.remove("is-crash", "is-win");
  };

  JR.Board = Board;
})();
