/* Loader aset + audio. Semua gambar/audio berasal dari APK yang diekstrak. */
window.Assets = (function () {
  "use strict";

  var charData = null;
  var charImages = {};   /* id -> HTMLImageElement */
  var sprites = {};      /* id -> CharSprite */
  var bgImages = {};     /* frame name -> HTMLImageElement */
  var sfxBuf = {};       /* name -> HTMLAudioElement template */
  var muted = false;

  function loadImage(src) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error("gagal memuat " + src)); };
      im.src = src;
    });
  }

  function getJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " -> " + r.status);
      return r.json();
    });
  }

  /* dipakai ulang di banyak layar: sprite karakter */
  function sprite(id) {
    if (sprites[id]) return sprites[id];
    var data = charData[id];
    if (!data) return null;
    var im = charImages[id];
    if (!im) return null;
    sprites[id] = new CharSprite(data, im);
    return sprites[id];
  }

  function bg(name) { return bgImages[name] || null; }

  function play(name, vol) {
    if (muted) return;
    var t = sfxBuf[name];
    if (!t) return;
    try {
      var a = t.cloneNode ? t.cloneNode() : new Audio(t.src);
      a.volume = vol == null ? 0.5 : vol;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) { /* audio opsional */ }
  }

  function init(progressCb) {
    var wanted = [];
    return getJSON("data/characters.json").then(function (chars) {
      charData = chars;
      var ids = Object.keys(chars);
      var done = 0;
      var total = ids.length;
      return Promise.all(ids.map(function (id) {
        return loadImage(chars[id].img).then(function (im) {
          charImages[id] = im;
          done++;
          if (progressCb) progressCb(done / total);
        });
      }));
    }).then(function () {
      /* background layer yang dipakai */
      var list = ["huoyingcun1", "shulin1", "jiaowai1", "shamo1", "yinghua1",
                  "rsyz_bg_3", "weishouhuodong1"];
      return Promise.all(list.map(function (n) {
        return loadImage("assets/bg/" + n + ".png").then(function (im) { bgImages[n] = im; })
          .catch(function () {});
      }));
    }).then(function () {
      /* audio: dipakai lewat clone, jadi preload sekali */
      var names = ["click", "attack03", "attack01", "hit03", "hit05", "hit_strong01",
                   "hit_sword01", "bomb01", "bomb_long03", "cure01", "cure02",
                   "lightning01", "fire01", "freez01", "wind01", "stone03",
                   "ghost02", "levelup", "win", "lose", "start01", "smoke01"];
      names.forEach(function (n) {
        var a = new Audio("assets/sfx/" + n + ".mp3");
        a.preload = "auto";
        sfxBuf[n] = a;
      });
    });
  }

  return {
    init: init,
    sprite: sprite,
    bg: bg,
    play: play,
    charCount: function () { return Object.keys(charData || {}).length; },
    setMuted: function (v) { muted = !!v; },
    isMuted: function () { return muted; }
  };
})();
