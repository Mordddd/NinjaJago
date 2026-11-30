/* Titik masuk: muat status, aset, lalu bersihkan loader. */
(function () {
  "use strict";

  window.addEventListener("error", function (e) {
    if (window.UI) window.UI.toast("Galat: " + (e.message || "tidak diketahui"));
  });

  var loader = document.getElementById("loader");
  var loaderText = document.getElementById("loaderText");
  var loaderBar = document.getElementById("loaderBar");

  function progress(p) {
    loaderBar.style.width = Math.round(p * 100) + "%";
    loaderText.textContent = "Memuat seni ninja… " + Math.round(p * 100) + "%";
  }

  function boot() {
    var s = State.load();
    Assets.setMuted(!!s.muted);
    loader.classList.remove("hidden");
    Assets.init(progress).then(function () {
      UI.init();
      UI.refreshHud();
      loader.classList.add("hidden");
      console.log("Ninja Heroes web siap — " + Assets.charCount() + " karakter dimuat");
      window.__nhReady = true;
    }).catch(function (err) {
      loaderText.textContent = "Gagal memuat: " + err.message;
      console.error(err);
      window.__nhError = String(err);
    });
  }

  if (document.readyState === "complete" || document.readyState === "interactive") boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();
