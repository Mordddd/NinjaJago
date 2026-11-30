# Ninja Heroes New Era — port web lokal

Klon yang bisa dimainkan di browser laptop, tanpa internet dan tanpa server game.
Seluruh aset klien Android resmi (`NinjaHeroesNewEraRelease.apk`) disalin apa adanya
lewat skrip di folder induk: 2.329 berkas / 67 MB — UI, rig DragonBones, layout
CocosBuilder, dan efek suara.

## Cara menjalankan

1. Dobel-klik `run.bat`.
2. Browser terbuka otomatis di `http://localhost:8123/index.html`.
3. Manual:

   ```
   cd ninja-heroes-web-app
   python -m http.server 8123
   ```

   lalu buka `http://localhost:8123/index.html`.

Server lokal wajib hidup karena game memuat JSON dan PNG lewat `fetch`;
membuka `index.html` langsung dengan `file://` akan gagal.

## Layar

- **Judul** — tautan ke galeri aset dan tombol hapus data.
- **Desa** — latar desa asli, tiga ninja berdiri di panggung dengan pelat nama/level,
  HUD profil + level + exp, gold/permata/kekuatan, panel misi, rail kanan
  (tas, klan, event, peringkat, setelan), dan dock lima menu bergambar asli.
- **Peta Petualangan** — 12 node berjendela mengikuti stage aktif, jalur putus-putus,
  dekorasi peta (awan, gapura, panah, topeng), penanda boss tiap kelipatan 5,
  tombol Mulai dan Latihan.
- **Daftar Ninja** — 29 ninja, kartu 7 kolom dengan bingkai kualitas (A/S/SS/SSS),
  bintang, level, filter Semua/Dimiliki/Tim.
- **Detail Ninja** — pratinjau rig asli di kanvas, statistik, jurus ultimat, pasif,
  tombol naikkan level / masukkan ke tim / buka dengan gold.
- **Rekrut** — undian 30 permata dengan kartu hasil bergaya banner merah.
- **Hadiah** — klaim gold idle (maksimal 8 jam).
- **Pertarungan** — auto-battle 3v3: potret tim + HP bar per ninja di HUD atas,
  lambang VS, combo gauge, tombol kecepatan 1x–3x, modal hasil kemenangan/kalah.
- **Galeri aset** (`galeri.html`) — penjelajah 2.329 berkas hasil kloning dengan
  pencarian, filter kelompok, pratinjau gambar, dan pemutar audio.

## Aset hasil kloning

| Kelompok | Berkas | Isi |
| --- | --- | --- |
| `assets/raw/ui` | 1.196 | atlas UI terpotong (`UI/image/**`), 184 layout CocosBuilder `.ccbi` |
| `assets/raw/armatures` | 778 | rig DragonBones (`resXML-*`), atlas karakter/efek, skrip animasi |
| `assets/raw/sound` | 171 | semua mp3 klien |
| `assets/ui/kit` | ~1.100 | hasil potong atlas UI per nama frame (`iicon`, `ibutton`, `iadventure`, …) |

`data/assetindex.json` mencatat path, ukuran, dan jenis setiap berkas
(dibuat oleh `../prep_index.py`). `prep_ui.py` memotong atlas UI, `prep_clone_all.py`
menyalin seluruh sisa aset mentah.

## Kendali

| Aksi | Cara |
| --- | --- |
| Buka peta stage | ikon **Leave Village** di dock atau tombol di panel misi |
| Mulai stage | tombol **Mulai** di peta |
| Farming | tombol **Latihan** (50% hadiah, progres tidak naik) |
| Percepat pertarungan | tombol kecepatan 1x → 2x → 3x |
| Keluar pertarungan | tombol **Keluar** atau Esc |
| Matikan suara | tombol **SFX** di HUD kanan atas |
| Tutup modal | tombol X, klik latar, atau Esc |

## Simpanan

Progres disimpan di `localStorage` dengan kunci `nhx_web_save_v1` (gold, permata,
level, stage, level tiap ninja, susunan tim, waktu klaim idle). **Hapus data** di
layar judul atau panel Setelan mengembalikan ke kondisi awal.

## Struktur

```
ninja-heroes-web-app/
  index.html          layar judul, desa, peta, daftar ninja, pertarungan
  galeri.html         penjelajah aset hasil kloning
  run.bat             launcher server lokal
  css/kit.css         komponen (tombol, kapsul, bingkai, bar) dari potongan atlas
  css/app.css         tata letak layar
  js/data.js          elemen, roster, statistik dasar, tema stage
  js/assets.js        pemuat gambar/JSON/audio + cache sprite
  js/skeleton.js      perakit rig DragonBones jadi satu karakter
  js/state.js         simpanan, ekonomi, level, idle
  js/battle.js        mesin auto-battle + render canvas
  js/ui.js            router layar, HUD, peta, modal, HUD pertarungan
  js/main.js          bootstrap
  data/characters.json  kerangka + frame atlas per karakter (108 karakter)
  data/uikit.json     daftar frame atlas UI (w/h/offset)
  data/assetindex.json  indeks 2.329 berkas hasil kloning
  assets/chars|heads|skill|bg|sfx   aset siap pakai hasil potong
  assets/ui/kit/<atlas>/<frame>.png potongan UI asli
  assets/raw/**       seluruh aset mentah klien (UI, ccb, armatures, sound)
```

## Catatan teknis

- Rig dari APK adalah ekspor DragonBones 2.2 (Cocos2d-JS) dengan `<animations>`
  kosong, jadi karakter adalah susunan bagian statis. Gerakan (napas, langkah saat
  menyerang, goyangan saat kena pukulan) dibuat prosedural di JS.
- Atlas `.plist` dipotong sekali saat build (`prep_assets.py`, `prep_ui.py`) menjadi
  PNG terpisah, jadi runtime web tidak butuh decoder atlas.
- Ikon dock dan rail memakai gambar asli yang sudah membawa teks Inggris bawaan
  penerbit; label Indonesia ada di tooltip, panel, dan modal.
- Skala musuh memakai basis bintang tiga level 1 lalu tumbuh 9% per stage; boss
  dapat tambahan HP ×1.5 dan serangan ×1.12 supaya tiap kelipatan 5 terasa beda.
- Angka ekonomi dan statistik disusun ulang (server aslinya menyimpan data sungguhan),
  jadi kurva sulitnya milik port ini, bukan angka resmi.

## Catatan legal

Port penggemar untuk pemakaian pribadi di laptop sendiri. Seni, suara, dan nama
karakter milik penerbit aslinya. Jangan disebarkan atau dipakai komersial.
