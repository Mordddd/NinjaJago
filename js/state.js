/* Status pemain: simpan/muat localStorage, stat ninja, ekonomi, idle reward. */
window.State = (function () {
  "use strict";
  var KEY = "nhx_web_save_v1";
  var D = window.GameData;
  var s = null;

  function defaults() {
    var heroes = {};
    D.starter.forEach(function (id) { heroes[id] = { lvl: 1 }; });
    return {
      v: 1,
      gold: 2400,
      gems: 120,
      level: 1,
      exp: 0,
      stage: 1,
      bestStage: 1,
      wins: 0,
      heroes: heroes,
      team: D.starter.slice(),
      ts: Date.now(),
      idleTs: Date.now(),
      muted: false,
      seen: false
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        s = JSON.parse(raw);
        if (!s.heroes || !s.team) s = defaults();
        if (!s.idleTs) s.idleTs = s.ts || Date.now();
      } else {
        s = defaults();
      }
    } catch (e) { s = defaults(); }
    return s;
  }

  function save() {
    if (!s) return;
    s.ts = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  function reset() { s = defaults(); save(); }

  function get() { return s; }

  /* ---------- stat ---------- */
  function statsBase(id) {
    var h = D.heroById(id);
    if (!h) return null;
    var b = D.base[h.rar], m = D.roleMod[h.role];
    return {
      hp: b.hp * m.hp,
      atk: b.atk * m.atk,
      def: b.def * m.def,
      spd: b.spd * m.spd,
      crit: b.crit
    };
  }

  function stats(id, lvl) {
    var h = D.heroById(id);
    var st = statsBase(id);
    if (!h || !st) return null;
    lvl = lvl || 1;
    var g = 1 + 0.088 * (lvl - 1);
    var out = {
      hp: st.hp * g, atk: st.atk * g, def: st.def * g,
      spd: st.spd * (1 + 0.004 * (lvl - 1)), crit: st.crit
    };
    if (h.pas) {
      var v = h.pas.val;
      if (h.pas.stat === "atk") out.atk *= 1 + v;
      if (h.pas.stat === "hp") out.hp *= 1 + v;
      if (h.pas.stat === "def") out.def *= 1 + v;
      if (h.pas.stat === "spd") out.spd *= 1 + v;
      if (h.pas.stat === "crit") out.crit += v;
    }
    return out;
  }

  function powerOf(id) {
    var h = s.heroes[id];
    if (!h) return 0;
    var st = stats(id, h.lvl);
    return Math.round(st.hp / 8 + st.atk * 2.4 + st.def * 1.4 + st.spd * 1.6 + st.crit * 400);
  }

  function teamPower() {
    var t = 0;
    s.team.forEach(function (id) { t += powerOf(id); });
    return t;
  }

  /* ---------- ekonomi ---------- */
  function upgradeCost(id, lvl) {
    var h = D.heroById(id);
    if (lvl == null) lvl = s.heroes[id].lvl;
    var base = 55 + h.rar * 18;
    return Math.floor(base * Math.pow(1.115, lvl - 1));
  }

  function heroLevelCap() { return 12 + s.level * 4; }

  function canUpgrade(id) {
    var h = s.heroes[id];
    if (!h) return false;
    return h.lvl < heroLevelCap() && s.gold >= upgradeCost(id, h.lvl);
  }

  function upgrade(id) {
    var h = s.heroes[id];
    if (!h) return false;
    if (h.lvl >= heroLevelCap()) return false;
    var c = upgradeCost(id, h.lvl);
    if (s.gold < c) return false;
    s.gold -= c;
    h.lvl++;
    save();
    return true;
  }

  function unlockCost(id) {
    var h = D.heroById(id);
    return { 2: 600, 3: 1800, 4: 5200, 5: 12000 }[h.rar];
  }

  function unlockStage(id) {
    var h = D.heroById(id);
    return { 2: 1, 3: 2, 4: 6, 5: 12 }[h.rar];
  }

  function canUnlock(id) {
    if (s.heroes[id]) return false;
    return s.stage >= unlockStage(id) && s.gold >= unlockCost(id);
  }

  function unlock(id) {
    if (!canUnlock(id)) return false;
    s.gold -= unlockCost(id);
    s.heroes[id] = { lvl: 1 };
    save();
    return true;
  }

  function recruit() {
    if (s.gems < 30) return null;
    var locked = D.heroes.filter(function (h) { return !s.heroes[h.id] && s.stage >= unlockStage(h.id) - 1; });
    if (!locked.length) return { dup: true };
    var weights = { 2: 40, 3: 38, 4: 18, 5: 4 };
    var pool = [];
    locked.forEach(function (h) { for (var i = 0; i < weights[h.rar]; i++) pool.push(h); });
    var pick = pool[Math.floor(Math.random() * pool.length)];
    s.gems -= 30;
    s.heroes[pick.id] = { lvl: Math.max(1, Math.min(heroLevelCap(), s.level)) };
    if (s.team.length < 3 && s.team.indexOf(pick.id) < 0) s.team.push(pick.id);
    save();
    return pick;
  }

  function setTeamSlot(slot, id) {
    if (!s.heroes[id]) return false;
    var cur = s.team.indexOf(id);
    if (cur >= 0 && cur !== slot) s.team[cur] = s.team[slot];
    s.team[slot] = id;
    s.team = s.team.filter(function (x) { return x; });
    if (s.team.length > 3) s.team.length = 3;
    save();
    return true;
  }

  /* ---------- progres ---------- */
  function expNeed(lvl) { return 80 + (lvl - 1) * 55; }

  function addExp(n) {
    s.exp += n;
    var ups = 0;
    while (s.exp >= expNeed(s.level)) {
      s.exp -= expNeed(s.level);
      s.level++;
      s.gems += 3;
      ups++;
    }
    if (ups) save();
    return ups;
  }

  function addGold(n) { s.gold = Math.max(0, Math.round(s.gold + n)); save(); }
  function addGems(n) { s.gems = Math.max(0, s.gems + n); save(); }

  function winStage() {
    var rewards = stageRewards(s.stage);
    s.wins++;
    s.stage++;
    s.bestStage = Math.max(s.bestStage || 1, s.stage);
    s.gold += rewards.gold;
    var ups = addExp(rewards.exp);
    if (rewards.gems) s.gems += rewards.gems;
    save();
    return { gold: rewards.gold, exp: rewards.exp, gems: rewards.gems || 0, levelUps: ups };
  }

  function stageRewards(stage) {
    var boss = stage % 5 === 0;
    return {
      gold: Math.round(48 * Math.pow(1.16, stage - 1) + (boss ? 90 * Math.pow(1.1, stage - 1) : 0)),
      exp: Math.round(16 * Math.pow(1.13, stage - 1)),
      gems: boss ? 5 : 0
    };
  }

  /* ---------- idle ---------- */
  function idleRate() { return 3 + s.stage * 2.5; } /* gold / menit */

  function pendingIdle() {
    /* dihitung dari klaim terakhir, bukan dari setiap simpan */
    var mins = Math.min((Date.now() - (s.idleTs || Date.now())) / 60000, 480);
    if (mins < 1) return 0;
    return Math.floor(mins * idleRate());
  }

  function claimIdle() {
    var g = pendingIdle();
    if (g > 0) { s.gold += g; s.idleTs = Date.now(); save(); }
    return g;
  }

  return {
    load: load, save: save, reset: reset, get: get,
    stats: stats, powerOf: powerOf, teamPower: teamPower,
    upgradeCost: upgradeCost, canUpgrade: canUpgrade, upgrade: upgrade,
    unlockCost: unlockCost, unlockStage: unlockStage, canUnlock: canUnlock, unlock: unlock,
    recruit: recruit, setTeamSlot: setTeamSlot, heroLevelCap: heroLevelCap,
    expNeed: expNeed, addExp: addExp, addGold: addGold, addGems: addGems,
    winStage: winStage, stageRewards: stageRewards,
    idleRate: idleRate, pendingIdle: pendingIdle, claimIdle: claimIdle
  };
})();
