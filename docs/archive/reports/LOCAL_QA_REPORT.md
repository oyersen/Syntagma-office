# SYNTAGMA Office — Yerel Kurulum ve Kullanıcı Kabul Raporu (Windows)

- **Tarih:** 2026-12-02
- **Depo / Dal:** `release/v1-beta-local-only` (`HEAD`: `95a91738fb1a9f6b922862ff560f0ad77d8c26b1`)
- **Ortamlar:**
  - Sistem Node.js: `v26.12.1` (npm `11.20.0`), Git `2.56.0.windows.3`
  - İzole Proje Runtime: `.local-runtime\node-v24.23.0-win-x64` (`v24.23.0`, npm `11.21.3` — yalnızca oturum içi `PATH` ile izole edildi; sistem Node.js 26 ve diğer projeler değiştirilmedi)
- **Mod:** Yerel Demo (`ENABLE_LIVE=0`, `SYNTAGMA_EXEC_ENABLED=0`, `SYNTAGMA_MCP_ENDPOINTS=[]`)

---

## 1. Özet Sonuç

- Mevcut `.env` ve `data/beta.sqlite` dosyaları korunarak uygulama hem Node 26 hem izole Node `v24.23.0` ile `npm.cmd run start:beta` üzerinden `http://127.0.0.1:4180` adresinde sorunsuz çalıştırıldı.
- Node `v24.23.0` altında `beta-launch.test.mjs` (5/5) ve `ci-beta-smoke.mjs` geçti; ancak **Windows 8.3 kısa yol uyuşmazlığı** nedeniyle `test/local-qa.test.mjs` içindeki 3 test başarısız olduğu için `beta:prepare` ve `beta:launch` çekirdek kabul adımında durdu.
- 3D ofis kamera presetleri, performans HUD'u, demo görev yürütme, ajanın masaya oturma hareketi, olay zaman çizelgesi ve SQLite kalıcılığı tarayıcıda doğrulandı.

---

## 2. Node.js Sürüm Karşılaştırması ve Test Sonuçları

| Komut / Bileşen | Node `v26.12.1` | İzole Node `v24.23.0` | Kanıt / Not |
|---|---|---|---|
| `npm.cmd run check` | Geçti (`139` dosya) | Geçti (`139` dosya) | Sözdizimi hatası yok. |
| `npm.cmd run doctor` | Geçti | Geçti | Tüm canlı sağlayıcılar `disabled`. |
| `npm.cmd run beta:prepare` | Hata (`ensureRuntime` reddi) | Kısmi (exit `1`) | Node 24'te `beta-launch.test.mjs` geçti; `local-qa.test.mjs` 3 hatası nedeniyle durdu (`qa-reports/run-U4E3yl`). |
| `npm.cmd run beta:launch` | Hata (`ensureRuntime` reddi) | Kısmi (exit `1`) | Aynı 3 `local-qa.test.mjs` hatası nedeniyle `local core acceptance` adımında durdu (`qa-reports/run-WsJ7jo`). |
| `node --test` (QA içinde) | `213/229` geçti (`8` fail, `8` skip) | `218/229` geçti (`3` fail, `8` skip) | Node 24 ile `beta-launch.test.mjs` (5 test) düzeldi; kalan 3 hata yalnızca `local-qa.test.mjs`. |
| `tools/ci-beta-smoke.mjs` | Geçti | Geçti | 7 kapı doğrulandı (`qa-reports/run-OUxjV4`, `run-U4E3yl`, `run-WsJ7jo`). |
| `npm.cmd run start:beta` | Geçti (`4180`) | Geçti (`4180`) | `.env` ve `data/beta.sqlite` korunarak çalıştı. |

---

## 3. Windows 8.3 Kısa Yol Uyuşmazlığı — Kök Neden ve Tekrar Üretme

### Kök Neden
- **Dosya:** `tools/local-qa.mjs` (satır 15–18, `snapshot` fonksiyonu):
  ```js
  root = realpathSync(root);
  ...
  if (realpathSync(git(root, ['rev-parse', '--show-toplevel']).trim()) !== root)
    throw Error('Git depo kökü gerekli.');
  ```
- Windows'ta `os.tmpdir()` kullanıcı profil dizinini 8.3 kısa yol formatında döndürebilir (`C:\Users\OKAN~1.YER\AppData\Local\Temp`).
- Node.js `fs.realpathSync(dir)` çağrısı 8.3 kısa yolu uzun yola **çözümlemez** (`C:\Users\OKAN~1.YER\...` kalır).
- Buna karşın `git rev-parse --show-toplevel` uzun yol döndürür (`C:/Users/okan.yersen/...`) ve `fs.realpathSync(top)` bu uzun yolu korur (`C:\Users\okan.yersen\...`).
- İki yol aynı dizini göstermesine rağmen string eşitliği (`!==`) `false` döner ve `Error: Git depo kökü gerekli.` fırlatılır. (`fs.realpathSync.native` her ikisini de `C:\Users\okan.yersen\...` olarak çözümler ve eşleşir.)

### Tekrar Üretme Adımları (Repro)
1. Windows'ta `TEMP`/`TMP` dizini 8.3 kısa yol içeren bir kullanıcı oturumunda izole Node 24'ü `PATH` başına ekleyin:
   ```powershell
   $env:PATH = "$PWD\.local-runtime\node-v24.23.0-win-x64;$env:PATH"
   ```
2. Aşağıdaki minimal doğrulama betiğini çalıştırın:
   ```powershell
   @'
   import {mkdtempSync, realpathSync, rmSync} from 'node:fs';
   import {tmpdir} from 'node:os';
   import {join} from 'node:path';
   import {spawnSync} from 'node:child_process';
   const dir = mkdtempSync(join(tmpdir(), 'qa-repro-'));
   spawnSync('git', ['init'], {cwd: dir});
   const top = spawnSync('git', ['rev-parse', '--show-toplevel'], {cwd: dir, encoding: 'utf8'}).stdout.trim();
   console.log({
     realpathDir: realpathSync(dir),
     realpathTop: realpathSync(top),
     equal: realpathSync(top) === realpathSync(dir),
     nativeEqual: realpathSync.native(top).toLowerCase() === realpathSync.native(dir).toLowerCase()
   });
   rmSync(dir, {recursive: true, force: true});
   '@ | node --input-type=module
   ```
3. **Gözlenen Çıktı:** `realpathDir` `C:\Users\OKAN~1.YER\...`, `realpathTop` `C:\Users\okan.yersen\...` döner; `equal: false`, `nativeEqual: true`.
4. Aynı nedenle `node --test test/local-qa.test.mjs` içinde 5., 7. ve 8. testler başarısız olur.

---

## 4. 3D Sahne, Kamera, Görev Yürütme ve Arayüz Doğrulaması

| Alan | Test Edilen Etkileşim | Gözlenen Sonuç |
|---|---|---|
| Kamera Presetleri | `Genel` → `Üstten` → `Ajan odak` (`Atlas` seçili) | Kamera açısı ve hedefi sorunsuz güncellendi; ajan seçilmeden `Ajan odak` pasif (`disabled`), seçim sonrası aktif. |
| Performans HUD | `Performans` butonu açma | Yerel ölçüm paneli görüntülendi: `29,9–36 FPS` (hedef `30`), `Ort. CPU kare: 1,6–1,7 ms`, `Tepe: 2,9–3,3 ms`, `Draw call: 65–164`, `Üçgen: 6.240–18.372`. |
| Görev Yürütme & Ajan Hareketi | `Görevler` → `"Lokal QA demo gorevi: kisa durum ozeti hazirla"` + `Atlas · planner` → `Görevi başlat` | Görev tamamlandı (`completed`). Koridorda ayakta bekleyen `Atlas` masasına geçip koltukta bilgisayar başında çalışma pozuna geçti. |
| Olay Zaman Çizelgesi | `AGENT INSPECTOR` + `Canlı olay akışı` | 5 olay sırayla aktı: `Yeni görev` → `Görev atandı` → `Çalışıyor` → `Ajan çıktısı ([SİMÜLASYON — LLM çağrısı yok])` → `Tamamlandı`. |
| SQLite Kalıcılığı | `data/beta.sqlite` sorgusu | `jobs`: `1` (`completed`), `events`: `5`, `usage_log (provider != 'demo')`: `0` (sıfır canlı çağrı). |
| Responsive & Sağlayıcılar | `1440x900`, `2560px`, `390x844`; `Model sağlayıcıları` | Yatay taşma yok (`overflowX: false`); tüm canlı sağlayıcılar `Kapalı`. |

---

## 5. Açık Kalan Düşük Öncelikli Bulgular

1. **[Yüksek — Araç/Ortam]** `tools/beta-launch.mjs` (`ensureRuntime`) Node 26'yı reddediyor; Node 24 LTS gerektiriyor.
2. **[Düşük — Konsol]** Giriş öncesi `GET /api/me` (`401`) ve eksik `GET /favicon.ico` (`404`) konsol hataları; Three.js `PCFSoftShadowMap` deprecation uyarısı.
3. **[Bilgi]** `BETA CANDIDATE` etiketi giriş ekranında değil, oturum açıldıktan sonra sol menüde yer alıyor.
