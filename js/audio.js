/*
 * Jejak Rimba — suara.
 *  - Narasi: Web Speech API (speechSynthesis), bahasa id-ID. Bila perangkat tidak punya suara
 *    bahasa Indonesia, tombol "Dengarkan" disembunyikan dan teks instruksi tetap tampil besar.
 *  - Efek suara: Web Audio API, dibuat lewat kode (tanpa berkas audio).
 *  - Musik latar: opsional, bawaan MATI. Melodi pentatonik lembut, juga dibuat lewat kode.
 * Peramban hanya mengizinkan suara setelah interaksi pertama pengguna; karena itu konteks audio
 * dibuat/dilanjutkan pada klik/ketukan pertama.
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});

  function on(name) { return JR.store ? JR.store.setting(name) !== false : true; }

  /* =================== Narasi =================== */
  var synth = window.speechSynthesis || null;
  var voiceId = null;
  var unlocked = false;

  function pickVoice() {
    if (!synth) return;
    var voices = synth.getVoices() || [];
    voiceId = null;
    for (var i = 0; i < voices.length; i++) {
      if (/^id([-_]|$)/i.test(voices[i].lang)) { voiceId = voices[i]; break; }
    }
    // tanpa suara id-ID: sembunyikan tombol Dengarkan (diperbarui lagi saat daftar suara selesai dimuat)
    if (document.body) document.body.classList.toggle("no-voice", !voiceId);
  }
  if (synth) {
    document.addEventListener("DOMContentLoaded", pickVoice);
    pickVoice();
    if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", pickVoice);
    else synth.onvoiceschanged = pickVoice;
  } else {
    document.addEventListener("DOMContentLoaded", function () { document.body.classList.add("no-voice"); });
  }

  JR.hasVoice = function () { return !!voiceId; };

  /** Bacakan teks (memotong narasi sebelumnya). Diam bila narasi dimatikan atau tidak ada suara id-ID. */
  JR.speak = function (text) {
    if (!synth || !voiceId || !on("narasi") || !unlocked || !text) return;
    synth.cancel();
    var u = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, " "));
    u.voice = voiceId;
    u.lang = voiceId.lang;
    u.rate = 0.9;
    u.pitch = 1.05;
    synth.speak(u);
  };

  JR.stopSpeak = function () { if (synth) synth.cancel(); };

  /* =================== Efek suara =================== */
  var ctx = null;
  function audio() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, vol) {
    var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (start || 0);
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  var SFX = {
    klik: function () { tone(660, 0, 0.07, "triangle", 0.12); },
    hapus: function () { tone(330, 0, 0.08, "triangle", 0.1); },
    langkah: function () { tone(520, 0, 0.06, "sine", 0.08); tone(780, 0.03, 0.05, "sine", 0.05); },
    tabrak: function () { tone(180, 0, 0.18, "sawtooth", 0.08); tone(120, 0.08, 0.2, "square", 0.05); },
    menang: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.22, "triangle", 0.14); }); },
    bintang: function () { tone(1175, 0, 0.15, "sine", 0.1); }
  };

  JR.sfx = function (name) {
    if (!on("efek") || !unlocked || !SFX[name]) return;
    try { SFX[name](); } catch (e) { /* abaikan */ }
  };

  /* =================== Musik latar (opsional) =================== */
  var music = { timer: null, step: 0 };
  // C mayor pentatonik; 4 birama x 8 ketukan, akord C - Am - F - G
  var BASS = [131, 110, 87, 98];
  var MEL = [523, 587, 659, 784, 880, 784, 659, 587];

  function tickMusic() {
    var a = audio(); if (!a) return;
    var bar = Math.floor(music.step / 8) % 4, beat = music.step % 8;
    if (beat === 0) tone(BASS[bar], 0, 0.9, "sine", 0.05);
    if (beat % 2 === 0 && Math.random() < 0.8) {
      var f = MEL[(beat + bar * 2 + Math.floor(Math.random() * 3)) % MEL.length];
      tone(f, 0, 0.35, "triangle", 0.035);
    }
    music.step++;
  }

  JR.music = function (play) {
    if (play && on("musik") && unlocked) {
      if (!music.timer) music.timer = setInterval(tickMusic, 300);
    } else if (music.timer) {
      clearInterval(music.timer); music.timer = null;
    }
  };

  /* Interaksi pertama: buka kunci audio peramban */
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    audio();
    if (synth) { pickVoice(); }
    JR.music(true);
  }
  document.addEventListener("pointerdown", unlock, { capture: true });
  document.addEventListener("keydown", unlock, { capture: true });
})();
