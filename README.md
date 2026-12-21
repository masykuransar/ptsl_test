# SIM-PTSL Puldasik Terpadu v5.0 (Audited & Automated)

Versi v5.0 merupakan hasil audit menyeluruh dan pemecahan arsitektur modular dari repositori SIM-PTSL Puldasik Terpadu agar patuh penuh terhadap **Permen ATR/BPN No. 6 Tahun 2018**, **PP No. 18 Tahun 2021**, **Permen ATR/BPN No. 3 Tahun 2023**, **SKB 3 Menteri 2017**, **Juknis PTSL Terintegrasi 2025**, **KAK Puldasik TA 2026**, **ND Dirjen SPPR 38/2025**, serta **SEB Integrasi BPHTB & Pemadanan NIB–NOP**.

## Ringkasan Perbaikan Audit (v4.5 → v5.0)
1. **Arsitektur Modular:** `index.html` monolitik 175 KB dipecah menjadi aset statis terpisah (`src/css/styles.css`, `src/js/config.js`, `src/js/geo-engine.js`, `src/js/rules-engine.js`, `src/js/storage.js`, `src/js/doc-templates.js`, `src/js/app.js`) dan memuat `public/data/ptsl-config-schema.json` secara dinamis.
2. **RBAC Aktif (Petugas vs. Masyarakat):** Dropdown peran (`roleSelect`) kini membatasi tab, aksi sensitif (Sahkan DI 202, Quick KW1, Sync Cloud), dan daftar template dokumen sesuai peran (Portal Masyarakat otomatis masuk Mode Warga Wizard dengan NIK ter-masking).
3. **Auto-Klaster K1–K4.2 (Pasal 25 & 30 Permen 6/2018):** Penetapan klaster berjalan otomatis dari status sertipikat, jenis subjek (WNI/WNA/BUMN/BH), objek khusus (P3MB, Prk 5, Rumah Gol III, Ulayat, Absente, Kelebihan Maksimum, Kawasan Hutan, Aset), status BPHTB, sengketa/overlap, dan warna batas KKP.
4. **True Polygon Intersection Overlap:** Uji tumpang tindih tidak lagi memakai *bounding box* (yang sering *false positive* pada bidang miring/bersebelahan), melainkan uji perpotongan segmen & titik dalam poligon (JS) serta `ST_Intersects` + `NOT ST_Touches` (PostGIS).
5. **Perbaikan Bug Puldadis & Edit Berkas:** Seluruh field (`TTL`, `Alamat`, `Penunjuk Batas`, `NIK Penunjuk`, `Hubungan`, `No. Surat Kuasa`, `2 Saksi`, `Lama Penguasaan`, `Jenis Penetapan Hak`, `Pemadanan NOP`) kini tersimpan dan bisa di-edit ulang dari Tab Rekap.
6. **Keamanan RLS Supabase (UU PDP 27/2022):** Policy publik `SELECT` pada tabel mentah `puldadis_submissions` dihapus dan diganti dengan View aman `v_public_pengumuman_di201b` (NIK di-masking). Seluruh kolom frontend dan trigger otomatis sudah disinkronkan di SQL.
7. **22 Template Dokumen + PNG Canvas untuk Word:** Ditambahkan **Lampiran 1 Mitigasi Risiko Penlok 2026**, **Daftar Nominatif BPHTB ke Bapenda**, dan **Surat Pernyataan Kekurangan Bayar BPHTB**. DI 201 kini mendukung kotak `[✓]/[✗]`, aturan coret, 2 saksi, dan 3 petugas; DI 201B otomatis menghitung tanggal akhir +14 hari kalender; DI 202 mencatat catatan keberatan/gugatan Pengadilan (Pasal 24 ayat 6–7); BA QC merinci **7 Daftar Bidang Tanah Terpisah**; dan sketsa DI 107 dirender ke PNG `<canvas>` saat ekspor Word (`.doc`).

## Menjalankan & Deploy
```bash
npm install
npm run dev
```
Untuk mengaktifkan database cloud, jalankan `supabase/migrations/001_ptsl_puldasik_terpadu.sql` di SQL Editor Supabase, lalu isi `.env` (atau gunakan tombol **Sync Supabase** di header).
