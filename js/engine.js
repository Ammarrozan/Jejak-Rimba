/*
 * Jejak Rimba — engine papan (murni, tanpa DOM).
 * Diadaptasi dari engine papan virtual situs BUMILOGI (web/lib/board.ts, ditulis oleh Danis / admir4ljoni),
 * diport ke JavaScript vanilla. Aturannya sama dengan papan fisik klik-klak:
 *  - papan 6x6, x 0–5 (kiri→kanan), y 0–5 (atas→bawah)
 *  - 4 keping: atas, bawah, kiri, kanan; tiap keping memindah bidak 1 petak; tidak ada belok/perulangan
 *  - maksimal 18 keping
 *  - keluar papan / masuk rintangan = tabrakan, program berhenti
 *  - berhasil hanya jika bidak BERHENTI tepat di bintang setelah keping terakhir
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});

  JR.SIZE = 6;
  JR.MAX_TILES = 18;
  JR.STEP_MS = 450;
  JR.CMDS = ["atas", "bawah", "kiri", "kanan"];
  JR.DELTA = { atas: [0, -1], kanan: [1, 0], bawah: [0, 1], kiri: [-1, 0] };

  JR.blocked = function (lv, x, y) {
    if (x < 0 || y < 0 || x >= JR.SIZE || y >= JR.SIZE) return true;
    for (var i = 0; i < lv.obstacles.length; i++) {
      if (lv.obstacles[i][0] === x && lv.obstacles[i][1] === y) return true;
    }
    return false;
  };

  /**
   * Menjalankan program.
   * Hasil: { outcome: "success" | "incomplete" | "collision", steps: [{x, y, cmd, at}], at? }
   * `at` pada collision = indeks keping yang membuat bidak menabrak.
   */
  JR.run = function (lv, program) {
    var x = lv.start[0], y = lv.start[1], steps = [];
    for (var i = 0; i < program.length; i++) {
      var d = JR.DELTA[program[i]];
      if (!d) return { outcome: "collision", steps: steps, at: i }; // slot kosong / keping tak dikenal
      var nx = x + d[0], ny = y + d[1];
      if (JR.blocked(lv, nx, ny)) return { outcome: "collision", steps: steps, at: i };
      x = nx; y = ny;
      steps.push({ x: x, y: y, cmd: program[i], at: i });
    }
    var ok = x === lv.target[0] && y === lv.target[1];
    return { outcome: ok ? "success" : "incomplete", steps: steps };
  };

  /**
   * Satu program terpendek dari start ke target, atau null bila tak terjangkau.
   * Tanpa perulangan, jumlah keping tersedikit = jalur terpendek, jadi BFS atas petak sudah cukup.
   */
  JR.solve = function (lv) {
    var key = function (x, y) { return x + "," + y; };
    var seen = {};
    seen[key(lv.start[0], lv.start[1])] = true;
    var queue = [{ x: lv.start[0], y: lv.start[1], path: [] }];
    for (var i = 0; i < queue.length; i++) {
      var cur = queue[i];
      if (cur.x === lv.target[0] && cur.y === lv.target[1]) return cur.path;
      for (var c = 0; c < JR.CMDS.length; c++) {
        var cmd = JR.CMDS[c];
        var nx = cur.x + JR.DELTA[cmd][0], ny = cur.y + JR.DELTA[cmd][1];
        if (JR.blocked(lv, nx, ny) || seen[key(nx, ny)]) continue;
        seen[key(nx, ny)] = true;
        queue.push({ x: nx, y: ny, path: cur.path.concat(cmd) });
      }
    }
    return null;
  };
})();
