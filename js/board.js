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
    // bidak bayangan untuk memperagakan contoh (tahap Tiru)
    parts.push('<g class="ghost" aria-hidden="true"><g class="ghost-face">' + art + "</g></g>");
    parts.push('<g class="pawn"><g class="pawn-face">' + art + "</g></g>");

    el.innerHTML =
      '<svg class="board-svg" viewBox="-6 -6 ' + (size + 12) + " " + (size + 12) + '" role="img" ' +
      'aria-label="Papan 6 kali 6. ' + (lv.tokoh === "orangutan" ? "Orangutan" : "Badak") +
      ' harus sampai ke bintang.">' +
      '<rect class="board-frame" x="-6" y="-6" width="' + (size + 12) + '" height="' + (size + 12) + '" rx="18"/>' +
      parts.join("") + "</svg>";

    this.pawn = el.querySelector(".pawn");
    this.face = el.querySelector(".pawn-face");
    this.ghost = el.querySelector(".ghost");
    this.ghostFace = el.querySelector(".ghost-face");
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
    this.stop();
    this.place(this.lv.start[0], this.lv.start[1], "kanan");
    this.el.classList.remove("is-crash", "is-win");
  };

  /** Hentikan animasi yang sedang berjalan (mis. saat pindah layar). */
  Board.prototype.stop = function () {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.hideGhost();
  };

  /** Letakkan bidak bayangan. */
  Board.prototype.placeGhost = function (x, y, cmd) {
    this.ghost.style.transform = "translate(" + x * CELL + "px," + y * CELL + "px)";
    if (cmd === "kiri") this.ghostFace.setAttribute("transform", "translate(100 0) scale(-1 1)");
    else if (cmd === "kanan") this.ghostFace.removeAttribute("transform");
  };

  Board.prototype.hideGhost = function () {
    if (!this.ghost) return;
    this.el.classList.remove("is-demo");
    this.ghost.classList.remove("is-on");
  };

  /**
   * Peragakan contoh dengan bidak bayangan (bidak asli tetap di petak mulai).
   * onStep(i) dipanggil untuk setiap keping contoh; done() setelah selesai.
   */
  Board.prototype.demo = function (program, onStep, done) {
    var self = this, res = JR.run(this.lv, program), i = 0, ms = JR.stepMs();
    this.stop();
    this.place(this.lv.start[0], this.lv.start[1], "kanan");
    this.ghost.style.transition = "none";
    this.placeGhost(this.lv.start[0], this.lv.start[1], "kanan");
    void this.ghost.getBoundingClientRect(); // terapkan posisi awal sebelum transisi dinyalakan
    this.ghost.style.transition = "";
    this.ghost.style.transitionDuration = ms + "ms";
    this.ghost.classList.add("is-on");
    this.el.classList.add("is-demo");

    function next() {
      if (i < res.steps.length) {
        var st = res.steps[i++];
        onStep(st.at);
        self.placeGhost(st.x, st.y, st.cmd);
        self.timer = setTimeout(next, ms);
        return;
      }
      self.timer = setTimeout(function () {
        self.hideGhost();
        self.timer = null;
        done();
      }, ms + 250);
    }
    this.timer = setTimeout(next, 250);
  };

  /**
   * Animasikan hasil JR.run langkah demi langkah.
   * onStep(i)  dipanggil sebelum bidak bergerak karena keping ke-i
   * done()     dipanggil setelah langkah terakhir (dan setelah efek tabrakan)
   */
  Board.prototype.animate = function (result, program, onStep, done) {
    var self = this, i = 0, ms = JR.stepMs();
    this.stop();
    this.pawn.style.transitionDuration = ms + "ms";

    function next() {
      if (i < result.steps.length) {
        var st = result.steps[i];
        onStep(st.at);
        self.place(st.x, st.y, st.cmd);
        i++;
        self.timer = setTimeout(next, ms);
        return;
      }
      if (result.outcome === "collision") {
        onStep(result.at);
        self.bump(program[result.at]);
        self.timer = setTimeout(done, ms + 150);
        return;
      }
      if (result.outcome === "success") self.el.classList.add("is-win");
      done();
    }
    this.timer = setTimeout(next, 120);
  };

  /** Efek menabrak: bidak maju sedikit ke arah keping lalu memantul kembali dan bergoyang. */
  Board.prototype.bump = function (cmd) {
    var d = JR.DELTA[cmd] || [0, 0], x = this.pose.x, y = this.pose.y, self = this;
    if (cmd === "kiri" || cmd === "kanan") this.place(x, y, cmd);
    this.pawn.style.transform = "translate(" + (x + d[0] * 0.3) * CELL + "px," + (y + d[1] * 0.3) * CELL + "px)";
    setTimeout(function () {
      self.pawn.style.transform = "translate(" + x * CELL + "px," + y * CELL + "px)";
      self.el.classList.add("is-crash");
    }, 180);
  };

  /** Hujan konfeti ringan di atas papan saat berhasil. */
  Board.prototype.confetti = function () {
    var colors = ["#FFC83D", "#2E7D4F", "#2F80ED", "#F2994A", "#9B51E0"], box = document.createElement("div");
    box.className = "confetti";
    for (var i = 0; i < 28; i++) {
      var c = document.createElement("span");
      c.style.left = Math.random() * 100 + "%";
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = Math.random() * 0.4 + "s";
      c.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      box.appendChild(c);
    }
    this.el.appendChild(box);
    setTimeout(function () { box.remove(); }, 2200);
  };

  JR.Board = Board;
})();
