/* Mesin pertarungan: 3v3 auto-battle di atas canvas 1020x720.
   Semua sprite dari DragonBones APK, digerakkan secara prosedural. */
window.Battle = (function () {
  "use strict";
  var D = window.GameData;
  var W = 1020, H = 720, GROUND = 566;

  var cv, ctx, raf = 0, last = 0, running = false;
  var st = null;                 /* status pertarungan */
  var speed = 1;
  var onEnd = null, onWave = null;
  var shake = 0, flash = 0, banner = null;

  var HERO_SLOTS = [{ x: 372, y: 0 }, { x: 232, y: 22 }, { x: 92, y: 38 }];
  var FOE_SLOTS = [{ x: 648, y: 0 }, { x: 788, y: 22 }, { x: 928, y: 38 }];

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function elementMod(a, b) {
    var ea = D.elements[a], eb = D.elements[b];
    if (!ea || !eb) return 1;
    if (ea.strong === b) return 1.2;
    if (ea.weak === b) return 0.86;
    return 1;
  }

  function makeUnit(def) {
    var sp = Assets.sprite(def.char);
    var boundsH = sp ? sp.bounds().h : 190;
    return {
      char: def.char,
      name: def.name,
      side: def.side,
      el: def.el,
      role: def.role,
      rar: def.rar,
      lvl: def.lvl || 1,
      sprite: Assets.sprite(def.char),
      hp: def.hp, maxHp: def.hp,
      atk: def.atk, def: def.def, spd: def.spd, crit: def.crit,
      energy: 0, ct: Math.random() * 0.35,
      x: def.x, y: def.y, baseX: def.x, baseY: def.y,
      h: boundsH,
      offX: 0, offY: 0, alpha: 1, dead: false, dying: 0,
      hitT: 0, actT: 0, actType: "",
      buffAtk: 0, buffAtkT: 0, buffDef: 0, buffDefT: 0,
      isBoss: !!def.isBoss,
      ult: def.ult || null,
      swingDir: def.side === "hero" ? 1 : -1
    };
  }

  function heroUnit(id, slot) {
    var h = D.heroById(id);
    var s = State.get();
    var lvl = s.heroes[id] ? s.heroes[id].lvl : 1;
    var stats = State.stats(id, lvl);
    var sl = HERO_SLOTS[slot % 3];
    return makeUnit({
      char: id, name: h.name, side: "hero", el: h.el, role: h.role, rar: h.rar,
      lvl: lvl, hp: Math.round(stats.hp), atk: stats.atk, def: stats.def,
      spd: stats.spd, crit: stats.crit, x: sl.x, y: sl.y, ult: h.ult
    });
  }

  function enemyUnit(stage, wave, idx, isBoss) {
    var pool = isBoss ? D.bossPool : D.enemyPool;
    var char = pool[Math.floor(Math.random() * pool.length)];
    var h = D.heroById(char);
    var rar = h ? h.rar : 3;
    var el = h ? h.el : "Kegelapan";
    /* skala musuh: dasar level 1, tumbuh 9% per stage; boss lebih tebal dan lebih sakit */
    var grow = Math.pow(1.09, stage - 1);
    var scale = grow * (isBoss ? 1.5 : 0.7);
    var lvl = stage + (isBoss ? 2 : 0);
    var st2 = State.stats(char, 1) || null;
    var hp, atk, defv, spd, crit;
    if (st2) {
      hp = st2.hp; atk = st2.atk; defv = st2.def; spd = st2.spd; crit = st2.crit;
    } else {
      var b = D.base[rar];
      hp = b.hp; atk = b.atk; defv = b.def; spd = b.spd; crit = b.crit;
    }
    var sl = FOE_SLOTS[idx % 3];
    return makeUnit({
      char: char,
      name: (isBoss ? "Boss " : "") + (h ? h.name : "Ninja Liar"),
      side: "enemy", el: el, role: h ? h.role : "Penyerang", rar: rar, lvl: lvl,
      hp: Math.round(hp * scale), atk: atk * grow * (isBoss ? 1.12 : 0.72),
      def: defv * Math.pow(1.06, stage - 1), spd: spd, crit: crit,
      x: sl.x, y: sl.y, isBoss: isBoss,
      ult: h && h.ult ? h.ult : null
    });
  }

  function buildWave(stage, wave) {
    var team = State.get().team.filter(function (id) { return !!id; });
    var heroes = team.map(function (id, i) { return heroUnit(id, i); });
    var boss = stage % 5 === 0;
    var foes = [];
    var n = 3;
    for (var i = 0; i < n; i++) {
      foes.push(enemyUnit(stage, wave, i, boss && i === 0));
    }
    return {
      heroes: heroes, foes: foes,
      stage: stage, wave: wave,
      waves: 1,
      time: 0, over: false,
      floats: [], pending: [], result: null
    };
  }

  function startBattle(stage, cfg) {
    cfg = cfg || {};
    onEnd = cfg.onEnd || null;
    onWave = cfg.onWave || null;
    cv = document.getElementById("battleCv");
    ctx = cv.getContext("2d");
    st = buildWave(stage, 1);
    banner = { text: st.wave === 1 ? "Pertarungan Dimulai" : "Gelombang Berikutnya", t: 1.6, sub: "Stage " + stage };
    shake = 0; flash = 0;
    running = true;
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    return st;
  }

  function stop() { running = false; cancelAnimationFrame(raf); }

  function setSpeed(v) { speed = v; }
  function getSpeed() { return speed; }
  function snapshot() { return st; }

  /* ---------- logika ---------- */
  function alive(list) { return list.filter(function (u) { return !u.dead; }); }

  function closestTo(attackerSide, list) {
    var a = alive(list);
    if (!a.length) return null;
    if (attackerSide === "hero") a.sort(function (p, q) { return p.x - q.x; });
    else a.sort(function (p, q) { return q.x - p.x; });
    return a[0];
  }

  function addFloat(u, text, color, big) {
    st.floats.push({
      x: u.x + rnd(-14, 14), y: GROUND - u.h * 0.8 + u.y + rnd(-16, 4),
      text: text, color: color || "#fff", big: !!big, t: 0,
      vx: rnd(-18, 18), vy: big ? -86 : -64
    });
  }

  function dealDamage(src, tgt, mult, opts) {
    opts = opts || {};
    if (!tgt || tgt.dead) return 0;
    var atk = src.atk * (1 + (src.buffAtk || 0));
    var def = tgt.def * (1 + (tgt.buffDef || 0));
    var raw = atk * mult * rnd(0.92, 1.08);
    var mit = 240 / (240 + def);
    var dmg = raw * mit * elementMod(src.el, tgt.el);
    var crit = Math.random() < (src.crit || 0.05);
    if (crit) dmg *= 1.9;
    dmg = Math.max(1, Math.round(dmg));
    if (opts.noCrit) crit = false;

    tgt.hp -= dmg;
    tgt.hitT = 0.3;
    tgt.energy = Math.min(100, tgt.energy + 7);
    if (opts.healBack) {
      var heal = Math.round(dmg * 0.45);
      src.hp = Math.min(src.maxHp, src.hp + heal);
      addFloat(src, "+" + heal, "#7ee08a");
    }
    addFloat(tgt, (crit ? "KRITIS " : "") + dmg, crit ? "#ffd75e" : "#ffffff", crit);
    if (crit) { shake = Math.min(14, shake + 7); Assets.play("hit_strong01", 0.5); }
    else Assets.play(Math.random() < 0.5 ? "hit03" : "hit05", 0.35);
    if (tgt.hp <= 0) {
      tgt.hp = 0;
      tgt.dead = true;
      tgt.dying = 0.001;
      Assets.play("hit05", 0.45);
    }
    return dmg;
  }

  function healUnit(src, tgt, amount) {
    if (!tgt || tgt.dead) return;
    var h = Math.round(amount);
    tgt.hp = Math.min(tgt.maxHp, tgt.hp + h);
    addFloat(tgt, "+" + h, "#7ee08a");
  }

  function applyBuff(u, kind, val, dur) {
    if (kind === "atk") { u.buffAtk = val; u.buffAtkT = dur; }
    if (kind === "def") { u.buffDef = val; u.buffDefT = dur; }
  }

  function castUlt(u, foes, allies) {
    var ult = u.ult;
    u.energy = 0;
    u.actType = "cast";
    u.actT = 0.01;
    flash = 0.55;
    shake = Math.min(18, shake + 8);
    Assets.play(D.elements[u.el] ? D.elements[u.el].sfx : "bomb01", 0.55);
    st.bannerSmall = { text: u.name + " — " + (ult ? ult.name : "Jurus Rahasia"), t: 1.2 };

    if (!ult) {
      var t0 = closestTo(u.side, foes);
      st.pending.push({ at: st.time + 0.25, fn: function () { dealDamage(u, t0, 2.4); } });
      return;
    }
    var type = ult.type, mult = ult.mult;
    st.pending.push({
      at: st.time + 0.28, fn: function () {
        if (type === "single") {
          var t = closestTo(u.side, foes);
          if (t) { dealDamage(u, t, mult); }
        } else if (type === "aoe") {
          alive(foes).forEach(function (f) { dealDamage(u, f, mult); });
        } else if (type === "drain") {
          var t2 = closestTo(u.side, foes);
          if (t2) dealDamage(u, t2, mult, { healBack: true });
        } else if (type === "heal") {
          alive(allies).forEach(function (a) {
            healUnit(u, a, u.atk * mult);
            addFloat(a, "SEMBUH", "#8ff0a0");
          });
          Assets.play("cure01", 0.5);
        } else if (type === "buff_atk") {
          alive(allies).forEach(function (a) {
            applyBuff(a, "atk", mult, 8);
            addFloat(a, "ATK+", "#ffcf6b");
          });
          Assets.play("start01", 0.45);
        } else if (type === "buff_def") {
          alive(allies).forEach(function (a) {
            applyBuff(a, "def", mult, 8);
            addFloat(a, "DEF+", "#8fd4ff");
          });
          Assets.play("bomb_long03", 0.4);
        }
      }
    });
  }

  function basicAttack(u, foes) {
    var t = closestTo(u.side, foes);
    if (!t) return;
    u.actType = "attack";
    u.actT = 0.001;
    u.target = t;
    st.pending.push({
      at: st.time + 0.19, fn: function () {
        if (!t.dead) dealDamage(u, t, 1.0);
        else {
          var alt = closestTo(u.side, foes);
          if (alt) dealDamage(u, alt, 1.0);
        }
      }
    });
    u.energy = Math.min(100, u.energy + 13);
  }

  function act(u) {
    u.ct = 0;
    var foes = u.side === "hero" ? st.foes : st.heroes;
    var allies = u.side === "hero" ? st.heroes : st.foes;
    if (u.energy >= 100) castUlt(u, foes, allies);
    else basicAttack(u, foes);
  }

  function update(dt) {
    st.time += dt;
    /* event tertunda */
    for (var i = st.pending.length - 1; i >= 0; i--) {
      if (st.pending[i].at <= st.time) {
        var ev = st.pending.splice(i, 1)[0];
        ev.fn();
      }
    }
    var all = st.heroes.concat(st.foes);
    all.forEach(function (u) {
      /* buff timer */
      if (u.buffAtkT > 0) { u.buffAtkT -= dt; if (u.buffAtkT <= 0) u.buffAtk = 0; }
      if (u.buffDefT > 0) { u.buffDefT -= dt; if (u.buffDefT <= 0) u.buffDef = 0; }
      if (u.hitT > 0) u.hitT -= dt;
      if (u.actT > 0) {
        u.actT += dt;
        var dur = u.actType === "cast" ? 0.7 : 0.42;
        var k = Math.min(1, u.actT / dur);
        if (u.actType === "attack") {
          var reach = u.side === "hero" ? 46 : -46;
          u.offX = Math.sin(Math.PI * k) * reach;
        } else {
          u.offY = -Math.sin(Math.PI * k) * 14;
        }
        if (k >= 1) { u.actT = 0; u.actType = ""; u.offX = 0; u.offY = 0; }
      }
      if (u.dead) {
        u.dying = Math.min(1, (u.dying || 0) + dt * 1.6);
        u.alpha = 1 - u.dying * 0.85;
        u.offY = u.dying * 16;
        return;
      }
      /* isi gauge aksi */
      u.ct += dt * (u.spd / 100) * 0.9;
      if (u.ct >= 1) act(u);
    });

    /* floaters */
    st.floats.forEach(function (f) {
      f.t += dt;
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      f.vy += 90 * dt;
    });
    st.floats = st.floats.filter(function (f) { return f.t < 1.15; });

    if (shake > 0) shake = Math.max(0, shake - dt * 34);
    if (flash > 0) flash = Math.max(0, flash - dt * 1.9);
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
    if (st.bannerSmall) { st.bannerSmall.t -= dt; if (st.bannerSmall.t <= 0) st.bannerSmall = null; }

    /* kondisi akhir */
    if (!st.over) {
      if (!alive(st.foes).length) {
        if (st.wave < st.waves) {
          st.pending.push({
            at: st.time + 0.7, fn: function () { nextWave(); }
          });
          st.over = true;
        } else {
          st.over = true;
          st.result = "win";
          st.pending.push({ at: st.time + 0.9, fn: function () { running = false; if (onEnd) onEnd("win"); } });
        }
      } else if (!alive(st.heroes).length) {
        st.over = true;
        st.result = "lose";
        st.pending.push({ at: st.time + 0.9, fn: function () { running = false; if (onEnd) onEnd("lose"); } });
      }
    }
  }

  function nextWave() {
    var stageSt = st.stage;   /* HP ninja dibawa ke gelombang berikutnya */
    var boss = stageSt % 5 === 0;
    var foes = [];
    for (var i = 0; i < 3; i++) foes.push(enemyUnit(stageSt, 2, i, boss && i === 0));
    st.foes = foes;
    st.wave = 2;
    st.over = false;
    banner = { text: "Gelombang 2", t: 1.4, sub: "Stage " + stageSt };
    if (onWave) onWave(st.wave, st.waves);
  }

  /* ---------- render ---------- */
  function drawUnit(u) {
    if (!u.sprite) return;
    var scale = u.isBoss ? 1.08 : 0.94;
    var groundY = GROUND + u.y;
    var flip = u.side === "enemy";
    /* bayangan */
    ctx.save();
    ctx.globalAlpha = 0.28 * u.alpha;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(u.x + u.offX, groundY - 2, 34 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    /* goyangan napas */
    var bob = Math.sin(st.time * 2.4 + u.x * 0.01) * 2.4 + (u.isBoss ? 0 : 0);
    var tilt = u.hitT > 0 ? Math.sin(st.time * 60) * 0.06 : 0;
    var tint = null;
    if (u.hitT > 0) tint = "brightness(1.75) saturate(0.4)";
    else if (u.actType === "cast") tint = "brightness(1.35) saturate(1.3)";

    ctx.save();
    ctx.translate(u.x + u.offX, groundY + u.offY + bob);
    if (tilt) ctx.rotate(tilt);
    ctx.translate(-u.x - u.offX, -(groundY + u.offY + bob));
    u.sprite.draw(ctx, u.x + u.offX, groundY + u.offY + bob, {
      scale: scale, flip: flip, alpha: u.alpha, tint: tint,
      swap: u.hitT > 0 && u.sprite.frames[u.char + "_s-head_hurt"] ? (function () {
        var o = {}; o.head = u.char + "_s-head_hurt"; return o;
      })() : null
    });
    ctx.restore();

    if (!u.dead) bar(u, groundY);
  }

  function bar(u, groundY) {
    var w = u.isBoss ? 108 : 88;
    var h = 7;
    var x = u.x + u.offX - w / 2;
    var y = groundY - (u.h * (u.isBoss ? 1.08 : 0.94)) + u.offY - 26;
    ctx.save();
    /* nama */
    ctx.font = "600 12px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillRect(x - 1, y - 17, w + 2, 15);
    ctx.fillStyle = u.side === "hero" ? "#ffe9b0" : "#ffb4a4";
    ctx.fillText((u.isBoss ? "★ " : "") + u.name + " Lv" + u.lvl, u.x + u.offX, y - 5);
    /* hp */
    ctx.fillStyle = "rgba(12,8,14,.82)";
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    var pct = Math.max(0, u.hp / u.maxHp);
    var grad = ctx.createLinearGradient(x, y, x + w, y);
    if (u.side === "hero") { grad.addColorStop(0, "#ff6b57"); grad.addColorStop(1, "#ffbe5c"); }
    else { grad.addColorStop(0, "#b23c5a"); grad.addColorStop(1, "#e0653f"); }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w * pct, h);
    ctx.strokeStyle = "rgba(255,226,170,.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    /* energi */
    var ey = y + h + 2;
    ctx.fillStyle = "rgba(12,8,14,.75)";
    ctx.fillRect(x - 1, ey - 1, w + 2, 5);
    ctx.fillStyle = u.energy >= 100 ? "#ffe066" : "#6fd3ff";
    ctx.fillRect(x, ey, w * Math.min(1, u.energy / 100), 3);
    if (u.buffAtk > 0) {
      ctx.fillStyle = "#ffb347";
      ctx.font = "700 10px Verdana, sans-serif";
      ctx.fillText("ATK+", x + w + 20, y + 8);
    }
    if (u.buffDef > 0) {
      ctx.fillStyle = "#7fbfff";
      ctx.font = "700 10px Verdana, sans-serif";
      ctx.fillText("DEF+", x + w + 20, y + 20);
    }
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (shake > 0) ctx.translate(rnd(-shake, shake) * 0.5, rnd(-shake, shake) * 0.5);

    var theme = D.themeFor(st.stage);
    var bg = Assets.bg(theme.bg);
    if (bg) {
      /* gambar menutupi canvas 1020x720 */
      ctx.drawImage(bg, 0, 0, bg.width, bg.height, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#1a1420";
      ctx.fillRect(0, 0, W, H);
    }
    /* gelapkan sedikit agar teks terbaca */
    var vg = ctx.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, "rgba(12,8,20,.55)");
    vg.addColorStop(0.45, "rgba(12,8,20,.05)");
    vg.addColorStop(1, "rgba(12,8,20,.45)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    /* unit: urutkan pakai x supaya tidak salah tumpuk */
    var units = st.heroes.concat(st.foes);
    units.sort(function (a, b) { return (a.side === b.side ? a.y - b.y : a.side === "hero" ? -1 : 1); });
    units.forEach(drawUnit);

    /* damage floaters */
    st.floats.forEach(function (f) {
      var a = 1 - f.t / 1.15;
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.textAlign = "center";
      ctx.font = (f.big ? "800 30px" : "700 21px") + " 'Trebuchet MS', Verdana, sans-serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(20,10,20,.85)";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    });

    /* kilatan jurus */
    if (flash > 0) {
      ctx.fillStyle = "rgba(255,248,225," + (flash * 0.5) + ")";
      ctx.fillRect(0, 0, W, H);
    }

    /* banner gelombang */
    if (banner) {
      var ba = Math.min(1, banner.t / 0.4);
      ctx.save();
      ctx.globalAlpha = ba;
      ctx.textAlign = "center";
      ctx.font = "800 46px Georgia, 'Times New Roman', serif";
      ctx.lineWidth = 8;
      ctx.strokeStyle = "rgba(20,10,10,.8)";
      ctx.strokeText(banner.text, W / 2, 178);
      var g2 = ctx.createLinearGradient(0, 150, 0, 190);
      g2.addColorStop(0, "#ffe9b0");
      g2.addColorStop(1, "#f0a63c");
      ctx.fillStyle = g2;
      ctx.fillText(banner.text, W / 2, 178);
      ctx.font = "600 20px Verdana, sans-serif";
      ctx.fillStyle = "#f4e0c0";
      ctx.fillText(banner.sub, W / 2, 208);
      ctx.restore();
    }

    if (st.bannerSmall) {
      var sa = Math.min(1, st.bannerSmall.t / 0.3);
      ctx.save();
      ctx.globalAlpha = sa;
      ctx.textAlign = "center";
      ctx.font = "700 26px Georgia, serif";
      ctx.fillStyle = "rgba(16,10,16,.6)";
      ctx.fillRect(W / 2 - 230, 78, 460, 40);
      ctx.fillStyle = "#ffd98a";
      ctx.fillText(st.bannerSmall.text, W / 2, 105);
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(now) {
    if (!running) { render(); return; }
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var steps = Math.max(1, Math.min(4, Math.round(speed)));
    for (var i = 0; i < steps; i++) update(dt);
    render();
    raf = requestAnimationFrame(loop);
  }

  return {
    start: startBattle, stop: stop, setSpeed: setSpeed, getSpeed: getSpeed,
    state: snapshot
  };
})();
