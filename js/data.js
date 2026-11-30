/* Data game: elemen, roster ninja, tema stage. Semua angka awal buatan sendiri
   (server aslinya menyimpan stat), tapi nama, ikon, dan seni diambil dari APK. */
window.GameData = (function () {
  "use strict";

  var ELEMENTS = {
    Api: { name: "Api", color: "#ff8a4c", strong: "Angin", weak: "Air", sfx: "fire01" },
    Air: { name: "Air", color: "#54b8ea", strong: "Api", weak: "Bumi", sfx: "freez01" },
    Angin: { name: "Angin", color: "#7fd89a", strong: "Petir", weak: "Api", sfx: "wind01" },
    Petir: { name: "Petir", color: "#f5cb55", strong: "Bumi", weak: "Angin", sfx: "lightning01" },
    Bumi: { name: "Bumi", color: "#cfa06a", strong: "Air", weak: "Petir", sfx: "stone01" },
    Kegelapan: { name: "Kegelapan", color: "#b07fe0", strong: null, weak: null, sfx: "ghost02" }
  };

  /* rarity: 2..5 bintang. role: Tank | Petarung | Penyerang | Jarak Jauh | Penyembuh | Pendukung */
  var HEROES = [
    { id: "mingren", name: "Mingren", el: "Api", role: "Petarung", rar: 4,
      ult: { name: "Rasengan", type: "single", mult: 3.0, icon: "skill_001", desc: "Bola chakra berputar menghantam satu musuh (300% serangan)." },
      pas: { name: "Semangat Tak Menyerah", stat: "atk", val: 0.10, desc: "+10% serangan." } },
    { id: "kakaxi", name: "Kakaxi", el: "Petir", role: "Penyerang", rar: 4,
      ult: { name: "Chidori", type: "single", mult: 3.2, icon: "skill_002", desc: "Tusukan petir ke satu musuh (320% serangan)." },
      pas: { name: "Mata Ninja Salinan", stat: "crit", val: 0.08, desc: "+8% peluang kritis." } },
    { id: "xiaoli", name: "Xiaoli", el: "Bumi", role: "Penyembuh", rar: 3,
      ult: { name: "Telapak Sembuh", type: "heal", mult: 1.9, icon: "skill_003", desc: "Memulihkan HP seluruh tim (190% serangan)." },
      pas: { name: "Kontrol Chakra", stat: "hp", val: 0.10, desc: "+10% HP." } },
    { id: "woailuo", name: "Woailuo", el: "Bumi", role: "Tank", rar: 5,
      ult: { name: "Perisai Pasir", type: "buff_def", mult: 0.45, icon: "skill_004", desc: "+45% pertahanan tim selama 8 detik." },
      pas: { name: "Perisai Otomatis", stat: "hp", val: 0.18, desc: "+18% HP." } },
    { id: "zilaiye", name: "Zilaiye", el: "Bumi", role: "Penyerang", rar: 4,
      ult: { name: "Rasengan Raksasa", type: "single", mult: 3.4, icon: "skill_005", desc: "Rasengan besar ke satu musuh (340% serangan)." },
      pas: { name: "Mode Sage", stat: "atk", val: 0.12, desc: "+12% serangan." } },
    { id: "gangshou", name: "Gangshou", el: "Bumi", role: "Penyembuh", rar: 5,
      ult: { name: "Ninjutsu Regenerasi", type: "heal", mult: 2.3, icon: "skill_006", desc: "Memulihkan HP seluruh tim (230% serangan)." },
      pas: { name: "Kekuatan Sannin", stat: "atk", val: 0.10, desc: "+10% serangan." } },
    { id: "afei", name: "Afei", el: "Kegelapan", role: "Penyerang", rar: 5,
      ult: { name: "Kamui", type: "single", mult: 3.6, icon: "skill_007", desc: "Menyeret satu musuh ke dimensi lain (360% serangan)." },
      pas: { name: "Tubuh Bayangan", stat: "spd", val: 0.10, desc: "+10% kecepatan." } },
    { id: "ai", name: "Ai", el: "Petir", role: "Petarung", rar: 4,
      ult: { name: "Lariat Petir", type: "aoe", mult: 1.7, icon: "skill_009", desc: "Menyapu semua musuh (170% serangan)." },
      pas: { name: "Armor Petir", stat: "def", val: 0.15, desc: "+15% pertahanan." } },
    { id: "asima", name: "Asima", el: "Bumi", role: "Penyerang", rar: 3,
      ult: { name: "Pisau Chakra", type: "single", mult: 2.9, icon: "skill_010", desc: "Bilah chakra ke satu musuh (290% serangan)." },
      pas: { name: "Disiplin Jounin", stat: "atk", val: 0.08, desc: "+8% serangan." } },
    { id: "bai", name: "Bai", el: "Air", role: "Penyerang", rar: 3,
      ult: { name: "Cermin Es", type: "single", mult: 2.9, icon: "skill_011", desc: "Serangan jarum es (290% serangan)." },
      pas: { name: "Gerak Cepat", stat: "spd", val: 0.08, desc: "+8% kecepatan." } },
    { id: "banzang", name: "Banzang", el: "Kegelapan", role: "Penyerang", rar: 3,
      ult: { name: "Angin Pemisah", type: "aoe", mult: 1.6, icon: "skill_012", desc: "Bilah angin ke semua musuh (160% serangan)." },
      pas: { name: "Ambisi Akar", stat: "crit", val: 0.06, desc: "+6% peluang kritis." } },
    { id: "kai", name: "Kai", el: "Angin", role: "Penyerang", rar: 4,
      ult: { name: "Lotus Teratai", type: "single", mult: 3.3, icon: "skill_013", desc: "Rangkaian tendangan ke satu musuh (330% serangan)." },
      pas: { name: "Gerbang Kekuatan", stat: "atk", val: 0.11, desc: "+11% serangan." } },
    { id: "dahe", name: "Dahe", el: "Bumi", role: "Pendukung", rar: 3,
      ult: { name: "Elemen Kayu", type: "buff_atk", mult: 0.30, icon: "skill_014", desc: "+30% serangan tim selama 8 detik." },
      pas: { name: "Segel Kayu", stat: "hp", val: 0.08, desc: "+8% HP." } },
    { id: "daitu", name: "Daitu", el: "Bumi", role: "Jarak Jauh", rar: 4,
      ult: { name: "Bom Lempung", type: "aoe", mult: 1.8, icon: "skill_015", desc: "Ledakan lempung ke semua musuh (180% serangan)." },
      pas: { name: "Seni Ledakan", stat: "atk", val: 0.09, desc: "+9% serangan." } },
    { id: "dashewan", name: "Dashewan", el: "Kegelapan", role: "Penyerang", rar: 4,
      ult: { name: "Ular Raksasa", type: "drain", mult: 3.0, icon: "skill_016", desc: "Menyedot HP satu musuh (300%) dan memulihkan diri." },
      pas: { name: "Tubuh Ular", stat: "spd", val: 0.09, desc: "+9% kecepatan." } },
    { id: "feiduan", name: "Feiduan", el: "Kegelapan", role: "Petarung", rar: 3,
      ult: { name: "Ritual Sabit", type: "drain", mult: 2.9, icon: "skill_017", desc: "Tebasan sabit (290%) yang memulihkan sebagian HP." },
      pas: { name: "Kebal Maut", stat: "hp", val: 0.12, desc: "+12% HP." } },
    { id: "jiaodu", name: "Jiaodu", el: "Kegelapan", role: "Penyerang", rar: 4,
      ult: { name: "Empat Hati", type: "aoe", mult: 1.8, icon: "skill_018", desc: "Unsur gabungan ke semua musuh (180% serangan)." },
      pas: { name: "Hati Cadangan", stat: "def", val: 0.12, desc: "+12% pertahanan." } },
    { id: "jiuweimingren", name: "Jiuwei Mingren", el: "Api", role: "Penyerang", rar: 5,
      ult: { name: "Rasenshuriken", type: "aoe", mult: 2.3, icon: "skill_020", desc: "Cakram chakra ke semua musuh (230% serangan)." },
      pas: { name: "Chakra Rubah", stat: "atk", val: 0.15, desc: "+15% serangan." } },
    { id: "luwan", name: "Luwan", el: "Angin", role: "Penyerang", rar: 3,
      ult: { name: "Tendangan Keras", type: "single", mult: 2.8, icon: "skill_021", desc: "Tendangan lurus ke satu musuh (280% serangan)." },
      pas: { name: "Latihan Berat", stat: "spd", val: 0.07, desc: "+7% kecepatan." } },
    { id: "ningci", name: "Ningci", el: "Angin", role: "Penyerang", rar: 3,
      ult: { name: "Delapan Trigram", type: "single", mult: 3.0, icon: "skill_022", desc: "Tutup titik chakra (300% serangan)." },
      pas: { name: "Mata Putih", stat: "crit", val: 0.07, desc: "+7% peluang kritis." } },
    { id: "qilabi", name: "Qilabi", el: "Petir", role: "Petarung", rar: 4,
      ult: { name: "Tujuh Pedang", type: "aoe", mult: 1.7, icon: "skill_023", desc: "Tarian pedang ke semua musuh (170% serangan)." },
      pas: { name: "Hosti Gurita", stat: "hp", val: 0.14, desc: "+14% HP." } },
    { id: "shouju", name: "Shouju", el: "Angin", role: "Jarak Jauh", rar: 3,
      ult: { name: "Kipas Raksasa", type: "aoe", mult: 1.7, icon: "skill_025", desc: "Angin badai ke semua musuh (170% serangan)." },
      pas: { name: "Ahli Strategi", stat: "atk", val: 0.08, desc: "+8% serangan." } },
    { id: "tiantian", name: "Tiantian", el: "Angin", role: "Jarak Jauh", rar: 2,
      ult: { name: "Hujan Senjata", type: "aoe", mult: 1.5, icon: "skill_026", desc: "Senjata dilempar ke semua musuh (150% serangan)." },
      pas: { name: "Gudang Senjata", stat: "spd", val: 0.06, desc: "+6% kecepatan." } },
    { id: "xiaonan", name: "Xiaonan", el: "Angin", role: "Penyerang", rar: 4,
      ult: { name: "Kertas Pelangi", type: "aoe", mult: 1.8, icon: "skill_027", desc: "Serpihan kertas tajam ke semua musuh (180% serangan)." },
      pas: { name: "Sayap Kertas", stat: "spd", val: 0.08, desc: "+8% kecepatan." } },
    { id: "zhinai", name: "Zhinai", el: "Bumi", role: "Pendukung", rar: 2,
      ult: { name: "Serangga Chakra", type: "drain", mult: 2.4, icon: "skill_028", desc: "Serangga penyedot chakra (240%) dan memulihkan diri." },
      pas: { name: "Sarang Serangga", stat: "def", val: 0.08, desc: "+8% pertahanan." } },
    { id: "zhongwu", name: "Zhongwu", el: "Bumi", role: "Tank", rar: 2,
      ult: { name: "Bola Manusia", type: "single", mult: 2.6, icon: "skill_029", desc: "Menggelinding menghantam satu musuh (260% serangan)." },
      pas: { name: "Tubuh Besar", stat: "hp", val: 0.16, desc: "+16% HP." } },
    { id: "sandaileiying", name: "Raikage Ketiga", el: "Petir", role: "Tank", rar: 4,
      ult: { name: "Perisai Petir", type: "buff_def", mult: 0.40, icon: "skill_030", desc: "+40% pertahanan tim selama 8 detik." },
      pas: { name: "Kulit Baja", stat: "def", val: 0.20, desc: "+20% pertahanan." } },
    { id: "qiweirenzhuli", name: "Jinchuriki Tujuh", el: "Air", role: "Petarung", rar: 4,
      ult: { name: "Gelembung Asam", type: "aoe", mult: 1.8, icon: "skill_031", desc: "Gelembung asam ke semua musuh (180% serangan)." },
      pas: { name: "Sayap Kumbang", stat: "hp", val: 0.12, desc: "+12% HP." } },
    { id: "sidaifengying", name: "Kazekage Keempat", el: "Angin", role: "Jarak Jauh", rar: 4,
      ult: { name: "Debu Emas", type: "aoe", mult: 1.9, icon: "skill_033", desc: "Serbuk emas ke semua musuh (190% serangan)." },
      pas: { name: "Magnet Emas", stat: "atk", val: 0.10, desc: "+10% serangan." } }
  ];

  var BASE = {
    5: { hp: 1450, atk: 152, def: 72, spd: 104, crit: 0.12 },
    4: { hp: 1180, atk: 124, def: 60, spd: 100, crit: 0.10 },
    3: { hp: 900, atk: 98, def: 48, spd: 96, crit: 0.08 },
    2: { hp: 700, atk: 78, def: 38, spd: 92, crit: 0.06 }
  };

  var ROLE_MOD = {
    Tank: { hp: 1.38, def: 1.40, atk: 0.80, spd: 0.95 },
    Petarung: { hp: 1.12, def: 1.05, atk: 1.08, spd: 1.00 },
    Penyerang: { hp: 0.88, def: 0.92, atk: 1.28, spd: 1.04 },
    "Jarak Jauh": { hp: 0.86, def: 0.90, atk: 1.20, spd: 1.06 },
    Penyembuh: { hp: 1.05, def: 1.00, atk: 0.78, spd: 1.02 },
    Pendukung: { hp: 1.10, def: 1.05, atk: 0.88, spd: 1.02 }
  };

  var THEMES = [
    { from: 1, bg: "huoyingcun1", name: "Desa Konoha" },
    { from: 5, bg: "shulin1", name: "Hutan Dalam" },
    { from: 10, bg: "jiaowai1", name: "Pinggir Kota" },
    { from: 15, bg: "shamo1", name: "Padang Pasir" },
    { from: 20, bg: "yinghua1", name: "Lembah Sakura" }
  ];

  var ENEMY_POOL = ["anbu1", "anbu2", "wuyinshaobing", "wuyinshouwei", "shayinshaobing",
    "shayinshouwei", "muyeshaobing", "muyeshouwei", "bingzuleitong", "daitu",
    "feiduan", "jiaodu", "dashedou", "cilangfang", "daluyi", "karuyi"];

  var BOSS_POOL = ["banzang", "dashewan", "afei", "jiaodu", "qilabi", "ai",
    "sandaileiying", "sidaifengying", "daitu", "xiaonan"];

  function themeFor(stage) {
    var t = THEMES[0];
    for (var i = 0; i < THEMES.length; i++) if (stage >= THEMES[i].from) t = THEMES[i];
    return t;
  }

  function heroById(id) {
    for (var i = 0; i < HEROES.length; i++) if (HEROES[i].id === id) return HEROES[i];
    return null;
  }

  return {
    elements: ELEMENTS, heroes: HEROES, base: BASE, roleMod: ROLE_MOD,
    themes: THEMES, enemyPool: ENEMY_POOL, bossPool: BOSS_POOL,
    themeFor: themeFor, heroById: heroById,
    starter: ["mingren", "kakaxi", "xiaoli"],
    unlockedFromStart: ["mingren", "kakaxi", "xiaoli"],
    rarityGems: { 2: 3, 3: 5, 4: 8, 5: 12 }
  };
})();
