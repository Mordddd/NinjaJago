/* Antarmuka: router layar, HUD, peta stage, daftar ninja, modal, HUD pertarungan.
   Semua potongan gambar UI berasal dari atlas asli APK (assets/ui/kit/**). */
window.UI = (function () {
  "use strict";

  var D = window.GameData;
  var S = null;
  var cur = "title";
  var selStage = 1;
  var tab = "all";
  var battleSpeed = 1;
  var poll = 0;
  var idleTimer = 0;

  var KIT = "assets/ui/kit/";
  var HEADS = "assets/heads/";
  var IMG = {};                    /* cache gambar untuk kanvas */

  function $(id) { return document.getElementById(id); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  /* gambar UI sekali muat, dipakai berulang di kanvas */
  function uiImg(src, cb) {
    if (IMG[src]) { if (cb) cb(IMG[src]); return IMG[src]; }
    var im = new Image();
    im.onload = function () { IMG[src] = im; if (cb) cb(im); };
    im.src = src;
    IMG[src] = null;
    return null;
  }

  /* ---------------- skala & router ---------------- */
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var sc = Math.min(vw / 1020, vh / 720);
    var app = $("app");
    app.style.transform = "translate(" + Math.round((vw - 1020 * sc) / 2) + "px," +
      Math.round((vh - 720 * sc) / 2) + "px) scale(" + sc + ")";
  }

  function show(name) {
    cur = name;
    var list = document.querySelectorAll(".screen");
    for (var i = 0; i < list.length; i++) list[i].classList.toggle("active", list[i].id === "screen-" + name);
    if (name === "home") drawHome();
    if (name === "stages") { drawScenery("stagesCv"); renderMap(); }
    if (name === "heroes") { drawScenery("heroesCv", true); renderGrid(); }
  }

  /* ---------------- HUD umum ---------------- */
  function refreshHud() {
    S = State.get();
    var th = D.themeFor(S.stage);
    $("hudGold").textContent = fmt(S.gold);
    $("hudGems").textContent = fmt(S.gems);
    $("hudPower").textContent = fmt(State.teamPower());
    $("hudLvl").textContent = S.level;
    $("hudXp").style.width = Math.min(100, Math.round(S.exp / State.expNeed(S.level) * 100)) + "%";
    $("homeStage").textContent = "Stage " + S.stage + (S.stage % 5 === 0 ? " · Boss" : "") + " · " + th.name;
    $("qStage").textContent = S.stage + " · rekor " + Math.max(S.bestStage || 1, S.stage);
    var rw = State.stageRewards(S.stage);
    $("qReward").textContent = fmt(rw.gold) + " gold";
    $("qIdle").textContent = fmt(State.idleRate()) + " / menit";
    $("qTeam").textContent = S.team.length + " / 3";
    ["hudGold2", "hudGold3"].forEach(function (id) { var e = $(id); if (e) e.textContent = fmt(S.gold); });
    ["hudGems2"].forEach(function (id) { var e = $(id); if (e) e.textContent = fmt(S.gems); });
    $("mapPower").textContent = fmt(State.teamPower());
    $("heroesCount").textContent = Object.keys(S.heroes).length + " / " + D.heroes.length;
    $("stagesTheme").textContent = th.name + " · Stage " + S.stage;
    $("btnMute").textContent = Assets.isMuted() ? "SFX OFF" : "SFX ON";
    var first = S.team[0] || "mingren";
    $("profPic").src = HEADS + first + "_h.png";
    refreshIdleChip();
  }

  function refreshIdleChip() {
    var p = State.pendingIdle();
    var chip = $("idleChip");
    if (p > 0) {
      chip.classList.remove("hidden");
      chip.textContent = "Ambil " + fmt(p) + " gold dari idle";
    } else {
      chip.classList.add("hidden");
    }
  }

  /* ---------------- kanvas: latar ---------------- */
  function cover(ctx, im, dy) {
    var s = Math.max(1020 / im.width, 720 / im.height);
    var w = im.width * s, h = im.height * s;
    ctx.drawImage(im, (1020 - w) / 2, (720 - h) / 2 + (dy || 0), w, h);
  }

  function drawScenery(cvId, blur) {
    var cv = $(cvId), ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, 1020, 720);
    var bg = Assets.bg(D.themeFor(S.stage).bg);
    ctx.save();
    if (bg) {
      if (blur) ctx.filter = "blur(7px) brightness(.52)";
      cover(ctx, bg, -8);
      ctx.filter = "none";
    } else {
      var g0 = ctx.createLinearGradient(0, 0, 0, 720);
      g0.addColorStop(0, "#241726"); g0.addColorStop(1, "#0b0710");
      ctx.fillStyle = g0; ctx.fillRect(0, 0, 1020, 720);
    }
    var g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, "rgba(10,6,12,.72)");
    g.addColorStop(.45, "rgba(10,6,12,.42)");
    g.addColorStop(1, "rgba(8,4,8,.9)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1020, 720);
    ctx.restore();
  }

  /* ---------------- layar desa ---------------- */
  function drawHome() {
    var cv = $("homeCv"), ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, 1020, 720);
    var bg = Assets.bg(D.themeFor(S.stage).bg);
    if (bg) cover(ctx, bg, -6);
    else { ctx.fillStyle = "#180f18"; ctx.fillRect(0, 0, 1020, 720); }

    var g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, "rgba(12,7,14,.62)");
    g.addColorStop(.34, "rgba(12,7,14,.06)");
    g.addColorStop(.7, "rgba(10,6,8,.4)");
    g.addColorStop(1, "rgba(8,4,8,.92)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1020, 720);

    var glow = ctx.createRadialGradient(630, 340, 40, 630, 340, 430);
    glow.addColorStop(0, "rgba(255,206,133,.16)");
    glow.addColorStop(1, "rgba(255,206,133,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(240, 0, 780, 660);

    var team = S.team.filter(function (x) { return !!x; }).slice(0, 3);
    var gy = 556;
    var xs = team.length === 1 ? [615] : team.length === 2 ? [520, 715] : [472, 618, 764];
    var order = team.map(function (id, i) { return { id: id, x: xs[i] || 615 }; })
      .sort(function (a, b) { return a.x - b.x; });

    order.forEach(function (o) {
      var sp = Assets.sprite(o.id);
      if (!sp) return;
      var b = sp.bounds();
      var sc = Math.min(1.38, 218 / b.h);
      pedestal(ctx, o.x, gy + 2, 70 + (o.x % 3) * 4);
      sp.draw(ctx, o.x, gy, { scale: sc });
      plateUnder(ctx, o.x, Math.max(150, gy - b.h * sc - 26), o.id);
    });

    /* pasir waktu: tiap 1 detik gambar ulang supaya pose tetap hidup */
  }

  function pedestal(ctx, x, y, r) {
    ctx.save();
    var grd = ctx.createRadialGradient(x, y - 6, 6, x, y, r);
    grd.addColorStop(0, "rgba(120,80,42,.9)");
    grd.addColorStop(.62, "rgba(64,40,20,.85)");
    grd.addColorStop(1, "rgba(24,14,8,.15)");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(243,199,77,.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y - 2, r, r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function plateUnder(ctx, x, y, id) {
    var h = D.heroById(id);
    var lv = S.heroes[id] ? S.heroes[id].lvl : 1;
    var txt = h.name + "  Lv " + lv;
    ctx.save();
    ctx.font = "700 13px 'Trebuchet MS', sans-serif";
    var w = ctx.measureText(txt).width + 26;
    roundRect(ctx, x - w / 2, y, w, 24, 12);
    ctx.fillStyle = "rgba(20,11,5,.82)";
    ctx.fill();
    ctx.strokeStyle = "rgba(243,199,77,.6)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#ffe9c2";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, x, y + 13);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---------------- peta petualangan ---------------- */
  var SLOTS = [
    [84, 74], [302, 48], [520, 86], [742, 54],
    [862, 216], [642, 244], [424, 208], [196, 238],
    [92, 382], [312, 406], [534, 372], [756, 402]
  ];
  var DECOR = [
    { src: "adven_3.png", x: 380, y: 118, w: 132 },
    { src: "adven_6.png", x: 806, y: 128, w: 138 },
    { src: "adven_9.png", x: 60, y: 300, w: 112 },
    { src: "adven_11.png", x: 900, y: 320, w: 120 },
    { src: "adven_12.png", x: 420, y: 300, w: 150 },
    { src: "yun2.png", x: 640, y: 80, w: 74 },
    { src: "yun3.png", x: 150, y: 130, w: 150 }
  ];

  function renderMap() {
    S = State.get();
    var map = $("stageMap");
    var start = Math.max(1, S.stage - 6);
    var end = start + 11;
    var html = "";

    /* dekorasi peta */
    DECOR.forEach(function (d) {
      html += '<img class="dec" src="' + KIT + 'iadventure/' + d.src + '" style="position:absolute;left:' +
        d.x + "px;top:" + d.y + "px;width:" + d.w + "px;opacity:.92;pointer-events:none;" +
        'filter:drop-shadow(0 6px 10px rgba(0,0,0,.55))">';
    });

    /* garis jalur */
    var pts = SLOTS.slice(0, Math.max(2, Math.min(12, end - start + 1)))
      .map(function (p) { return (p[0]) + "," + (p[1]); }).join(" ");
    html += '<svg class="map-path" viewBox="0 0 940 532" preserveAspectRatio="none">' +
      '<polyline points="' + pts + '" fill="none" stroke="rgba(255,222,150,.55)" stroke-width="5" ' +
      'stroke-dasharray="12 10" stroke-linecap="round"/></svg>';

    for (var stage = start; stage <= end; stage++) {
      var idx = stage - start;
      var p = SLOTS[idx];
      var boss = stage % 5 === 0;
      var open = stage <= S.stage;
      var cls = "node" + (boss ? " boss" : "") + (open ? "" : " locked") + (stage === selStage ? " current" : "");
      var ring = "guankaBg0" + ((idx % 6) + 1) + ".png";
      html += '<button class="' + cls + '" data-stage="' + stage + '" style="left:' + p[0] + "px;top:" + p[1] + 'px">' +
        (stage === selStage ? '<img class="glow" src="' + KIT + 'iadventure/adven_Bg.png" alt="">' : "") +
        '<img class="ring" src="' + KIT + "iadventure/" + ring + '" alt="">' +
        '<img class="icon" src="' + KIT + "iadventure/" + (open ? "guanka_kai" : "guanka_guan") + '.png" alt="">' +
        '<span class="num">' + (boss ? "Boss " : "") + stage + "</span></button>";
    }
    map.innerHTML = html;

    var nodes = map.querySelectorAll(".node");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].addEventListener("click", function () {
        var st = parseInt(this.getAttribute("data-stage"), 10);
        if (st > S.stage) { toast("Tuntaskan stage " + S.stage + " dulu"); return; }
        selStage = st;
        Assets.play("click", 0.4);
        renderMap();
      });
    }
  }

  /* ---------------- daftar ninja ---------------- */
  function renderGrid() {
    S = State.get();
    var grid = $("heroGrid");
    var list = D.heroes.slice();
    if (tab === "owned") list = list.filter(function (h) { return !!S.heroes[h.id]; });
    if (tab === "team") list = list.filter(function (h) { return S.team.indexOf(h.id) >= 0; });
    list.sort(function (a, b) {
      var oa = S.heroes[a.id] ? 1 : 0, ob = S.heroes[b.id] ? 1 : 0;
      if (oa !== ob) return ob - oa;
      return b.rar - a.rar;
    });

    var html = "";
    list.forEach(function (h) {
      var owned = S.heroes[h.id];
      var inTeam = S.team.indexOf(h.id) >= 0;
      var qc = h.rar >= 5 ? "q-SSS" : h.rar === 4 ? "q-SS" : h.rar === 3 ? "q-S" : "q-A";
      html += '<div class="hero-card' + (owned ? "" : " locked") + (inTeam ? " in-team" : "") + '" data-hero="' + h.id + '">' +
        '<img class="hc-art" src="' + HEADS + h.id + '_h.png" alt="">' +
        '<span class="q-frame ' + qc + '"></span>' +
        '<span class="hc-lv">' + (owned ? "Lv " + owned.lvl : "Terkunci") + "</span>" +
        '<div class="hc-foot"><div class="hc-name">' + esc(h.name) + "</div>" +
        '<div class="stars">' + stars(h.rar) + "</div></div></div>";
    });
    grid.innerHTML = html;
    var cards = grid.querySelectorAll(".hero-card");
    for (var i = 0; i < cards.length; i++) {
      cards[i].addEventListener("click", function () {
        Assets.play("click", 0.4);
        heroModal(this.getAttribute("data-hero"));
      });
    }
  }

  function stars(n) {
    var out = "";
    for (var i = 0; i < n; i++) out += '<img src="' + KIT + 'iicon/point.png" alt="">';
    return out;
  }

  function heroModal(id) {
    S = State.get();
    var h = D.heroById(id);
    var owned = S.heroes[id];
    var lvl = owned ? owned.lvl : 1;
    var st = State.stats(id, lvl);
    var inTeam = S.team.indexOf(id) >= 0;
    var cost = State.upgradeCost(id, lvl);
    var canUp = owned && State.canUpgrade(id);
    var unlock = State.unlockCost(id);
    var needStage = State.unlockStage(id);

    var acts = "";
    if (owned) {
      acts += '<button class="art-btn gold" data-act="upgrade" data-hero="' + id + '"><span>Naikkan · ' + fmt(cost) + "</span></button>";
      acts += '<button class="art-btn primary" style="width:200px" data-act="team" data-hero="' + id + '"><span>' +
        (inTeam ? "Keluarkan dari tim" : "Masukkan ke tim") + "</span></button>";
    } else {
      acts += '<button class="art-btn gold" style="width:190px" data-act="unlock" data-hero="' + id + '"><span>Buka · ' +
        fmt(unlock) + " gold</span></button>";
    }
    acts += '<button class="art-btn gray" data-act="close"><span>Tutup</span></button>';

    var html = '<div class="modal wide">' +
      '<button class="m-close" data-act="close"></button>' +
      '<h3>' + esc(h.name) + '<span style="font-size:14px;color:#c9b795;margin-left:10px">' + h.role + " · " + h.el + "</span></h3>" +
      '<p class="m-sub">' + (owned ? "Level " + lvl + " · kekuatan " + fmt(State.powerOf(id)) : "Belum dimiliki · butuh stage " + needStage) + "</p>" +
      '<div class="hero-sheet">' +
      '<div class="hero-stage"><canvas id="heroPrev" width="248" height="318"></canvas></div>' +
      "<div class=\"hero-info\">" +
      '<div class="hero-head-row"><div class="stars">' + stars(h.rar) + "</div>" +
      '<span class="plate">' + (inTeam ? "Ada di tim" : owned ? "Cadangan" : "Terkunci") + "</span></div>" +
      '<div class="stat-grid">' +
      "<div><span>HP</span><strong>" + fmt(st.hp) + "</strong></div>" +
      "<div><span>Serangan</span><strong>" + fmt(st.atk) + "</strong></div>" +
      "<div><span>Pertahanan</span><strong>" + fmt(st.def) + "</strong></div>" +
      "<div><span>Kecepatan</span><strong>" + fmt(st.spd) + "</strong></div>" +
      "<div><span>Kritis</span><strong>" + Math.round(st.crit * 100) + "%</strong></div>" +
      "<div><span>Kekuatan</span><strong>" + fmt(State.powerOf(id)) + "</strong></div>" +
      "</div>" +
      '<div class="skill-row"><img src="assets/skill/' + h.ult.icon + '.png" alt="">' +
      '<div><div class="sr-tag">ULTIMATE</div><div class="sr-name">' + esc(h.ult.name) + "</div>" +
      '<div class="sr-desc">' + esc(h.ult.desc) + "</div></div></div>" +
      '<div class="skill-row"><img src="' + KIT + 'iicon/quality_xx_5.png" alt="">' +
      '<div><div class="sr-tag">PASIF</div><div class="sr-name">' + esc(h.pas.name) + "</div>" +
      '<div class="sr-desc">' + esc(h.pas.desc) + "</div></div></div>" +
      "</div></div>" +
      '<div class="m-actions">' + acts + "</div></div>";

    openModal(html, true);

    var c = $("heroPrev");
    var sp = Assets.sprite(id);
    if (c && sp) {
      var ctx = c.getContext("2d");
      var b = sp.bounds();
      var sc = Math.min(1.45, 292 / b.h);
      pedestal(ctx, 124, 296, 76);
      sp.draw(ctx, 124, 300, { scale: sc });
    }
    if (owned && !canUp) {
      var btn = document.querySelector('[data-act="upgrade"]');
      if (btn) btn.setAttribute("disabled", "disabled");
    }
  }

  /* ---------------- modal generik ---------------- */
  function openModal(html, wide) {
    var root = $("modalRoot");
    root.innerHTML = html;
    root.classList.remove("hidden");
  }
  function closeModal() {
    var root = $("modalRoot");
    root.classList.add("hidden");
    root.innerHTML = "";
  }

  function toast(msg) {
    var root = $("toastRoot");
    var d = document.createElement("div");
    d.className = "toast";
    d.textContent = msg;
    root.appendChild(d);
    setTimeout(function () { d.remove(); }, 1900);
  }

  /* ---------------- rekrut ---------------- */
  function recruitModal() {
    S = State.get();
    var html = '<div class="modal">' +
      '<button class="m-close" data-act="close"></button>' +
      "<h3>Rekrut Ninja</h3>" +
      '<p class="m-sub">Satu undian memakai 30 permata. Peluang besar untuk ninja 2-3 bintang, kecil untuk 5 bintang.</p>' +
      '<div class="gacha-cards">' +
      gcard("2★ – 3★", "Umum", KIT + "iicon/quality_item_A.png") +
      gcard("4★", "Langka", KIT + "iicon/quality_item_SS.png") +
      gcard("5★", "Legendaris", KIT + "iicon/quality_item_SSS.png") +
      "</div>" +
      '<div class="m-actions"><button class="art-btn primary" data-act="recruit"><span>Undi (30 permata)</span></button>' +
      '<button class="art-btn gray" data-act="close"><span>Nanti</span></button>' +
      '<span class="plate">Permata: ' + fmt(S.gems) + "</span></div></div>";
    openModal(html);
  }

  function gcard(title, sub, frame) {
    return '<div class="gcard"><img class="gc-frame" src="' + frame + '" style="width:74px;height:74px;object-fit:contain" alt="">' +
      '<div class="gc-name">' + title + "</div><div class=\"gc-meta\">" + sub + "</div></div>";
  }

  function doRecruit() {
    var pick = State.recruit();
    if (!pick) { toast("Permata kurang dari 30"); return; }
    if (pick.dup) { toast("Semua ninja terjangkau sudah dimiliki"); return; }
    Assets.play("levelup", 0.5);
    var h = pick;
    var st = State.stats(h.id, S.heroes[h.id].lvl);
    var html = '<div class="modal wide">' +
      '<button class="m-close" data-act="close"></button>' +
      '<div class="gacha-banner"><b>Ninja Baru</b></div>' +
      '<p class="m-sub" style="text-align:center">Ninja ' + h.rar + " bintang bergabung dengan desamu.</p>" +
      '<div class="gacha-cards">' +
      '<div class="gcard"><img class="gc-art" src="' + HEADS + h.id + '_h.png" alt="">' +
      '<div class="gc-name">' + esc(h.name) + "</div>" +
      '<div class="gc-meta">' + h.role + " · " + h.el + " · " + h.rar + "★</div></div>" +
      '<div class="gcard"><div class="gc-name" style="color:#3a2411">Kekuatan ' + fmt(State.powerOf(h.id)) + "</div>" +
      '<div class="gc-meta">HP ' + fmt(st.hp) + " · Serangan " + fmt(st.atk) + "<br>Pertahanan " + fmt(st.def) +
      " · Kecepatan " + fmt(st.spd) + "<br><br>" + esc(h.ult.name) + ": " + esc(h.ult.desc) + "</div></div>" +
      "</div>" +
      '<div class="m-actions"><button class="art-btn primary" data-act="recruit"><span>Undi lagi</span></button>' +
      '<button class="art-btn gray" data-act="home"><span>Ke desa</span></button></div></div>';
    openModal(html, true);
    refreshHud();
  }

  /* ---------------- hadiah / idle ---------------- */
  function dailyModal() {
    S = State.get();
    var pending = State.pendingIdle();
    var html = '<div class="modal">' +
      '<button class="m-close" data-act="close"></button>' +
      "<h3>Hadiah Idle</h3>" +
      '<p class="m-sub">Tim ninja mengumpulkan gold saat kamu tidak bermain, sampai batas 8 jam.</p>' +
      '<div class="gacha-cards">' +
      '<div class="gcard"><img class="gc-art" src="' + KIT + 'iicon/gold.png" alt="" style="width:84px;height:84px">' +
      '<div class="gc-name">' + fmt(pending) + " gold</div><div class=\"gc-meta\">siap diambil</div></div>" +
      '<div class="gcard"><div class="gc-name" style="color:#3a2411">' + fmt(State.idleRate()) + " gold / menit</div>" +
      '<div class="gc-meta">Stage ' + S.stage + " · Gold sekarang " + fmt(S.gold) + "<br><br>" +
      "Semakin tinggi stage, semakin besar hasil idle.</div></div>" +
      "</div>" +
      '<div class="m-actions"><button class="art-btn gold" data-act="claim"><span>Ambil</span></button>' +
      '<button class="art-btn gray" data-act="close"><span>Tutup</span></button></div></div>';
    openModal(html);
  }

  function claimIdle() {
    var g = State.claimIdle();
    if (g <= 0) { toast("Belum ada hasil idle"); return; }
    Assets.play("win", 0.4);
    toast("+" + fmt(g) + " gold dari idle");
    refreshHud();
    if (cur === "home") closeModal();
    if (cur === "stages") closeModal();
  }

  /* ---------------- rail kanan ---------------- */
  function railModal(kind) {
    S = State.get();
    var body = "";
    if (kind === "bag") {
      body = "<h3>Tas Ninja</h3><p class=\"m-sub\">Isi bawaan port lokal. Item dari server asli tidak disalin.</p>" +
        '<div class="stat-grid">' +
        '<div><span>Gold</span><strong>' + fmt(S.gold) + "</strong></div>" +
        '<div><span>Permata</span><strong>' + fmt(S.gems) + "</strong></div>" +
        '<div><span>Kekuatan tim</span><strong>' + fmt(State.teamPower()) + "</strong></div>" +
        '<div><span>Ninja dimiliki</span><strong>' + Object.keys(S.heroes).length + "</strong></div>" +
        '<div><span>Stage terbaik</span><strong>' + S.bestStage + "</strong></div>" +
        '<div><span>Kemenangan</span><strong>' + S.wins + "</strong></div></div>";
    } else if (kind === "clan") {
      body = "<h3>Klan</h3><p class=\"m-sub\">Mode klan aslinya butuh server. Di port lokal ini hanya ringkasan progres.</p>" +
        '<div class="stat-grid"><div><span>Level desa</span><strong>' + S.level + "</strong></div>" +
        '<div><span>Total ninja</span><strong>' + Object.keys(S.heroes).length + "</strong></div>" +
        '<div><span>Stage</span><strong>' + S.stage + "</strong></div></div>";
    } else if (kind === "event") {
      body = "<h3>Event</h3><p class=\"m-sub\">Jadwal event asli jalan di server. Berikut yang tetap bisa dimainkan di sini.</p>" +
        '<div class="skill-row"><img src="' + KIT + "iicon/gold.png" + '" alt=""><div><div class="sr-name">Idle tanpa henti</div>' +
        '<div class="sr-desc">Gold menumpuk selama game ditutup, klaim lewat ikon Hadiah.</div></div></div>' +
        '<div class="skill-row"><img src="' + KIT + 'ichuzhan/zuheji.png" alt=""><div><div class="sr-name">Latihan stage</div>' +
        '<div class="sr-desc">Ulang stage sebelumnya tanpa risiko kehilangan progres.</div></div></div>';
    } else if (kind === "rank") {
      var rows = D.heroes.filter(function (h) { return S.heroes[h.id]; })
        .sort(function (a, b) { return State.powerOf(b.id) - State.powerOf(a.id); }).slice(0, 8);
      body = "<h3>Peringkat Ninja</h3><p class=\"m-sub\">Diurutkan dari kekuatan terbesar di desamu.</p><div style=\"margin-top:6px\">";
      rows.forEach(function (h, i) {
        body += '<div class="skill-row"><img src="' + HEADS + h.id + '_h.png" alt="" style="object-fit:contain">' +
          '<div><div class="sr-name">#' + (i + 1) + " " + esc(h.name) + "</div>" +
          '<div class="sr-desc">Lv ' + S.heroes[h.id].lvl + " · kekuatan " + fmt(State.powerOf(h.id)) + "</div></div></div>";
      });
      body += "</div>";
    } else {
      body = "<h3>Setelan</h3><p class=\"m-sub\">Klien lokal, tanpa koneksi ke server resmi.</p>" +
        '<div class="m-actions">' +
        '<button class="art-btn gold" data-act="mute"><span>' + (Assets.isMuted() ? "Nyalakan suara" : "Matikan suara") + "</span></button>" +
        '<button class="art-btn gray" data-act="reset"><span>Hapus data</span></button></div>' +
        '<p class="m-sub" style="margin-top:14px">Aset seni dan suara milik penerbit asli; dipakai untuk pemakaian pribadi.</p>';
    }
    openModal('<div class="modal"><button class="m-close" data-act="close"></button>' + body + "</div>");
  }

  /* ---------------- pertarungan ---------------- */
  function playStage(stage) {
    stopPoll();
    S = State.get();
    if (stage > S.stage) { toast("Stage ini masih terkunci"); return; }
    selStage = stage;
    Assets.play("start01", 0.45);
    show("battle");
    $("btStage").textContent = "Stage " + stage + (stage % 5 === 0 ? " · Boss" : "");
    Battle.setSpeed(battleSpeed);
    $("btnSpeed").textContent = battleSpeed + "x";
    Battle.start(stage, {
      onEnd: function (res) { setTimeout(function () { battleEnd(res, stage); }, 320); }
    });
    buildBattleHud();
    poll = setInterval(updateBattleHud, 110);
  }

  function stopPoll() { if (poll) { clearInterval(poll); poll = 0; } }

  function headBox(u, side) {
    return '<div class="bt-head' + (u.dead ? " dead" : "") + '" data-u="' + u.char + '">' +
      '<img src="' + HEADS + u.char + '_h.png" alt=""><div class="hpb"><i style="width:' +
      Math.max(0, u.hp / u.maxHp * 100) + '%"></i></div></div>';
  }

  function buildBattleHud() {
    var st = Battle.state();
    if (!st) return;
    var hh = "", fh = "";
    st.heroes.forEach(function (u) { hh += headBox(u, "hero"); });
    st.foes.forEach(function (u) { fh += headBox(u, "foe"); });
    $("btHeadsHero").innerHTML = hh;
    $("btHeadsFoe").innerHTML = fh;
    var boss = st.foes.filter(function (u) { return u.rar >= 5 || u.boss; })[0];
    $("btFoeName").textContent = boss ? boss.name : (st.foes[0] ? st.foes[0].name : "Musuh");
    updateBattleHud();
  }

  function sumHp(list) {
    var hp = 0, mx = 0;
    list.forEach(function (u) { hp += Math.max(0, u.hp); mx += u.maxHp; });
    return { hp: hp, mx: mx || 1 };
  }

  function updateBattleHud() {
    var st = Battle.state();
    if (!st) return;
    var h = sumHp(st.heroes), f = sumHp(st.foes);
    $("btHpHero").style.width = Math.max(0, h.hp / h.mx * 100) + "%";
    $("btHpTextHero").textContent = fmt(h.hp) + " / " + fmt(h.mx);
    $("btHpFoe").style.width = Math.max(0, f.hp / f.mx * 100) + "%";
    $("btHpTextFoe").textContent = fmt(f.hp) + " / " + fmt(f.mx);

    var boxes = $("btHeadsHero").children, foes = $("btHeadsFoe").children;
    st.heroes.forEach(function (u, i) {
      var b = boxes[i]; if (!b) return;
      b.classList.toggle("dead", !!u.dead);
      var bar = b.querySelector(".hpb i");
      if (bar) bar.style.width = Math.max(0, u.hp / u.maxHp * 100) + "%";
    });
    st.foes.forEach(function (u, i) {
      var b = foes[i]; if (!b) return;
      b.classList.toggle("dead", !!u.dead);
      var bar = b.querySelector(".hpb i");
      if (bar) bar.style.width = Math.max(0, u.hp / u.maxHp * 100) + "%";
    });

    var e = 0;
    st.heroes.forEach(function (u) { e += u.energy || 0; });
    var pct = Math.round(e / (st.heroes.length || 1));
    $("btCombo").textContent = pct + "%";
    $("btComboFill").style.width = Math.min(100, pct) + "%";
  }

  function battleEnd(res, stage) {
    stopPoll();
    S = State.get();
    var rw = State.stageRewards(stage);
    var advanced = false, ups = 0;
    if (res === "win") {
      if (stage === S.stage) {
        var got = State.winStage();
        rw = got;
        ups = got.levelUps;
        advanced = true;
      } else {
        State.addGold(Math.round(rw.gold * 0.5));
        rw = { gold: Math.round(rw.gold * 0.5), exp: Math.round(rw.exp * 0.5), gems: 0 };
      }
      Assets.play("win", 0.55);
    } else {
      Assets.play("lose", 0.5);
    }
    refreshHud();

    var title = res === "win" ? "Kemenangan" : "Terluka";
    var sub = res === "win" ? (advanced ? "Stage " + stage + " dituntaskan." : "Latihan stage " + stage + " selesai.")
      : "Tim tumbang di stage " + stage + ". Naikkan level ninja lalu coba lagi.";
    var acts = res === "win"
      ? '<button class="art-btn primary" data-act="next" data-stage="' + S.stage + '"><span>Lanjut</span></button>' +
        '<button class="art-btn gray" data-act="home"><span>Ke desa</span></button>'
      : '<button class="art-btn primary" data-act="heroes"><span>Naikkan ninja</span></button>' +
        '<button class="art-btn gray" data-act="home"><span>Ke desa</span></button>';

    var html = '<div class="modal">' +
      '<div class="gacha-banner" style="' + (res === "win" ? "" : "background:linear-gradient(180deg,#5b5b6b,#2b2b36);border-color:#b9b9c6") + '">' +
      "<b>" + title + "</b></div>" +
      '<p class="m-sub" style="text-align:center">' + sub + "</p>" +
      '<div class="gacha-cards">' +
      '<div class="gcard"><img class="gc-art" src="' + KIT + 'iicon/gold.png" style="width:78px;height:78px" alt="">' +
      '<div class="gc-name">+' + fmt(rw.gold) + " gold</div><div class=\"gc-meta\">hadiah stage</div></div>" +
      '<div class="gcard"><img class="gc-art" src="' + KIT + 'iicon/exp.png" style="width:78px;height:78px" alt="">' +
      '<div class="gc-name">+' + fmt(rw.exp) + " EXP</div><div class=\"gc-meta\">" +
      (ups ? "naik " + ups + " level desa" : "menuju level berikutnya") + "</div></div>" +
      "</div>" +
      '<div class="m-actions">' + acts + "</div></div>";
    openModal(html);
  }

  /* ---------------- aksi modal ---------------- */
  function doAct(act, node) {
    S = State.get();
    if (act === "close") { closeModal(); return; }
    if (act === "home") { closeModal(); show("home"); refreshHud(); return; }
    if (act === "heroes") { closeModal(); show("heroes"); refreshHud(); return; }
    if (act === "next") {
      var st = parseInt(node.getAttribute("data-stage"), 10);
      closeModal();
      if (st > S.stage) { show("home"); refreshHud(); return; }
      playStage(st);
      return;
    }
    if (act === "upgrade") {
      var id = node.getAttribute("data-hero");
      if (State.upgrade(id)) {
        Assets.play("levelup", 0.5);
        refreshHud();
        heroModal(id);
      } else { toast("Gold kurang atau level sudah batas"); }
      return;
    }
    if (act === "team") {
      var hid = node.getAttribute("data-hero");
      var at = S.team.indexOf(hid);
      if (at >= 0) {
        if (S.team.length <= 1) { toast("Tim minimal satu ninja"); return; }
        S.team.splice(at, 1);
        State.save();
      } else {
        if (S.team.length >= 3) { toast("Tim penuh, keluarkan salah satu dulu"); return; }
        S.team.push(hid);
        State.save();
      }
      Assets.play("click", 0.4);
      refreshHud();
      heroModal(hid);
      return;
    }
    if (act === "unlock") {
      var uid = node.getAttribute("data-hero");
      if (State.unlock(uid)) {
        Assets.play("levelup", 0.5);
        refreshHud();
        heroModal(uid);
      } else { toast("Butuh stage lebih tinggi atau gold kurang"); }
      return;
    }
    if (act === "recruit") { doRecruit(); return; }
    if (act === "claim") { claimIdle(); return; }
    if (act === "mute") {
      var m = !Assets.isMuted();
      Assets.setMuted(m);
      S.muted = m;
      State.save();
      refreshHud();
      closeModal();
      toast(m ? "Suara dimatikan" : "Suara dinyalakan");
      return;
    }
    if (act === "reset") {
      State.reset();
      closeModal();
      refreshHud();
      show("title");
      return;
    }
  }

  /* ---------------- ikatan tombol ---------------- */
  function bind() {
    $("btnEnter").addEventListener("click", function () {
      Assets.play("click", 0.5);
      show("home");
      refreshHud();
    });
    $("btnTitleReset").addEventListener("click", function () {
      State.reset();
      refreshHud();
      toast("Data lokal dihapus");
    });

    $("btnAdventure").addEventListener("click", function () { Assets.play("click", 0.4); selStage = S.stage; show("stages"); });
    $("btnAdventure2").addEventListener("click", function () { Assets.play("click", 0.4); selStage = S.stage; show("stages"); });
    $("btnNinja").addEventListener("click", function () { Assets.play("click", 0.4); show("heroes"); });
    $("btnTeam").addEventListener("click", function () {
      Assets.play("click", 0.4);
      tab = "team";
      setTab("team");
      show("heroes");
    });
    $("btnRecruit").addEventListener("click", function () { Assets.play("click", 0.4); recruitModal(); });
    $("btnDaily").addEventListener("click", function () { Assets.play("click", 0.4); dailyModal(); });
    $("idleChip").addEventListener("click", function () { claimIdle(); });

    $("btnStagesBack").addEventListener("click", function () { show("home"); });
    $("btnHeroesBack").addEventListener("click", function () { show("home"); });
    $("btnMapStart").addEventListener("click", function () { playStage(selStage); });
    $("btnMapPractice").addEventListener("click", function () {
      var p = Math.max(1, selStage - 1);
      if (p > S.stage) { toast("Belum ada stage sebelumnya"); return; }
      playStage(p);
    });

    $("btnMute").addEventListener("click", function () {
      var m = !Assets.isMuted();
      Assets.setMuted(m);
      State.get().muted = m;
      State.save();
      refreshHud();
      toast(m ? "Suara mati" : "Suara hidup");
    });

    $("btnSpeed").addEventListener("click", function () {
      battleSpeed = battleSpeed === 1 ? 2 : battleSpeed === 2 ? 3 : 1;
      Battle.setSpeed(battleSpeed);
      $("btnSpeed").textContent = battleSpeed + "x";
    });
    $("btnRetreat").addEventListener("click", function () {
      Battle.stop();
      stopPoll();
      show("home");
      refreshHud();
    });

    var tabs = $("heroTabs").querySelectorAll(".tab");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", function () {
        setTab(this.getAttribute("data-tab"));
        renderGrid();
      });
    }

    var rails = document.querySelectorAll(".rail-btn");
    for (var j = 0; j < rails.length; j++) {
      rails[j].addEventListener("click", function () {
        Assets.play("click", 0.4);
        railModal(this.getAttribute("data-rail"));
      });
    }

    $("modalRoot").addEventListener("click", function (e) {
      if (e.target === this) { closeModal(); return; }
      var t = e.target.closest ? e.target.closest("[data-act]") : null;
      if (t) { e.preventDefault(); doAct(t.getAttribute("data-act"), t); }
    });

    window.addEventListener("resize", resize);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (cur === "battle") { Battle.stop(); stopPoll(); show("home"); }
        else if (!$("modalRoot").classList.contains("hidden")) closeModal();
      }
    });
  }

  function setTab(t) {
    tab = t;
    var tabs = $("heroTabs").querySelectorAll(".tab");
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle("on", tabs[i].getAttribute("data-tab") === t);
  }

  /* ---------------- init ---------------- */
  function init() {
    S = State.get();
    resize();
    bind();
    refreshHud();
    show("title");
    if (idleTimer) clearInterval(idleTimer);
    idleTimer = setInterval(function () { refreshIdleChip(); }, 8000);
  }

  return {
    init: init, refreshHud: refreshHud, toast: toast,
    show: show, playStage: playStage,
    openModal: openModal, closeModal: closeModal
  };
})();
