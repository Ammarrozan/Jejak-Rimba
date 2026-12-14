/*
 * Jejak Rimba — ilustrasi SVG inline (digambar sendiri, tanpa aset luar).
 * Setiap gambar dibuat dalam kotak 100 x 100 supaya pas satu petak papan.
 */
(function () {
  "use strict";
  var JR = (window.JR = window.JR || {});

  JR.Art = {
    /** Badak jawa (tampak samping, menghadap kanan). */
    badak: function () {
      return '' +
        '<g class="art-badak">' +
        '<ellipse cx="50" cy="86" rx="32" ry="5" fill="rgba(0,0,0,.12)"/>' +
        '<rect x="28" y="66" width="9" height="18" rx="4" fill="#5F6E69"/>' +
        '<rect x="56" y="66" width="9" height="18" rx="4" fill="#5F6E69"/>' +
        '<ellipse cx="46" cy="58" rx="30" ry="20" fill="#7C8B86"/>' +
        '<path d="M22 50q6-8 14-6M38 46q6-6 14-4" stroke="#6A7873" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="76" cy="52" rx="15" ry="13" fill="#7C8B86"/>' +
        '<path d="M84 46l10-10-2 14z" fill="#E9E2D0"/>' +
        '<path d="M68 39l3-9 5 8z" fill="#6A7873"/>' +
        '<circle cx="78" cy="49" r="2.6" fill="#1F2A24"/>' +
        '<path d="M86 58q3 2 6 0" stroke="#1F2A24" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '</g>';
    },

    /** Orangutan (tampak depan). */
    orangutan: function () {
      return '' +
        '<g class="art-orangutan">' +
        '<ellipse cx="50" cy="88" rx="28" ry="5" fill="rgba(0,0,0,.12)"/>' +
        '<path d="M22 62q-8 14 2 22M78 62q8 14-2 22" stroke="#C0612B" stroke-width="9" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="50" cy="64" rx="24" ry="22" fill="#D9742F"/>' +
        '<circle cx="50" cy="36" r="20" fill="#D9742F"/>' +
        '<ellipse cx="50" cy="40" rx="14" ry="12" fill="#F1C9A0"/>' +
        '<circle cx="44" cy="36" r="2.6" fill="#1F2A24"/>' +
        '<circle cx="56" cy="36" r="2.6" fill="#1F2A24"/>' +
        '<path d="M44 46q6 4 12 0" stroke="#1F2A24" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
        '<path d="M38 20q12-10 24 0" stroke="#C0612B" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '</g>';
    },

    /** Pohon hutan hujan = rintangan. */
    pohon: function () {
      return '' +
        '<g class="art-pohon">' +
        '<ellipse cx="50" cy="90" rx="26" ry="5" fill="rgba(0,0,0,.14)"/>' +
        '<rect x="43" y="56" width="14" height="34" rx="4" fill="#8B5E3C"/>' +
        '<circle cx="50" cy="40" r="26" fill="#3E9B63"/>' +
        '<circle cx="34" cy="50" r="16" fill="#2E7D4F"/>' +
        '<circle cx="66" cy="50" r="16" fill="#2E7D4F"/>' +
        '<circle cx="42" cy="30" r="5" fill="#5DB97F"/>' +
        '</g>';
    },

    /** Bintang tujuan. */
    bintang: function () {
      return '' +
        '<g class="art-bintang">' +
        '<circle cx="50" cy="50" r="34" fill="#FFF3C4"/>' +
        '<path d="M50 18l9.4 19 21 3-15.2 14.8 3.6 20.9L50 66l-18.8 9.7 3.6-20.9L19.6 40l21-3z" ' +
        'fill="#FFC83D" stroke="#E0A800" stroke-width="2.5" stroke-linejoin="round"/>' +
        '</g>';
    },

    /** Penanda petak mulai. */
    mulai: function () {
      return '<circle cx="50" cy="50" r="30" fill="none" stroke="#2E7D4F" stroke-width="4" stroke-dasharray="8 6"/>';
    },

    /** Ikon panah untuk keping perintah (dipakai mulai langkah 4). */
    panah: function (cmd) {
      var rot = { atas: 0, kanan: 90, bawah: 180, kiri: 270 }[cmd] || 0;
      return '<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(' + rot + ' 50 50)">' +
        '<path d="M50 14L84 50H62v36H38V50H16z" fill="#fff" stroke="rgba(0,0,0,.18)" stroke-width="3" stroke-linejoin="round"/>' +
        '</g></svg>';
    }
  };
})();
