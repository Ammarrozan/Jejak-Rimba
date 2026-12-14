/*
 * Jejak Rimba — penyimpanan progres (localStorage, satu kunci: "jejakrimba_v1").
 * Semua akses dibungkus try/catch: bila localStorage tidak tersedia (mode privat, file:// tertentu),
 * media tetap berjalan dengan data di memori.
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});
  var KEY = "jejakrimba_v1";

  function defaults() {
    return {
      settings: { narasi: true, efek: true, musik: false, layarBesar: false, lambat: false },
      stars: {},          // { T1: 3, T2: 2, ... } bintang terbaik per misi
      unlocked: ["T1"],   // misi yang sudah terbuka (mode Anak)
      quiz: { best: null, done: false }
    };
  }

  function load() {
    var d = defaults();
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        d.settings = Object.assign(d.settings, saved.settings || {});
        d.stars = saved.stars || {};
        d.unlocked = Array.isArray(saved.unlocked) && saved.unlocked.length ? saved.unlocked : d.unlocked;
        d.quiz = Object.assign(d.quiz, saved.quiz || {});
      }
    } catch (e) { /* abaikan: pakai data bawaan */ }
    return d;
  }

  var data = load();

  JR.store = {
    get: function () { return data; },

    save: function () {
      try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* tetap di memori */ }
    },

    stars: function (id) { return data.stars[id] || 0; },

    /** Simpan bintang bila lebih baik dari sebelumnya. Mengembalikan true bila rekor baru. */
    setStars: function (id, n) {
      if (n > (data.stars[id] || 0)) { data.stars[id] = n; this.save(); return true; }
      return false;
    },

    isUnlocked: function (id) { return data.unlocked.indexOf(id) >= 0; },

    unlock: function (id) {
      if (id && data.unlocked.indexOf(id) < 0) { data.unlocked.push(id); this.save(); }
    },

    setting: function (name, value) {
      if (value === undefined) return data.settings[name];
      data.settings[name] = value;
      this.save();
      return value;
    },

    setQuiz: function (score) {
      data.quiz.done = true;
      if (data.quiz.best === null || score > data.quiz.best) data.quiz.best = score;
      this.save();
    },

    reset: function () {
      var keep = data.settings;
      data = defaults();
      data.settings = keep; // pengaturan suara/tampilan tidak ikut terhapus
      this.save();
    }
  };
})();
