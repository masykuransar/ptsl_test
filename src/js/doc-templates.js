// Generator 22 Formulir Resmi & Internal PTSL (Audited v5.0)
// Mendukung Cetak PDF (F4/A4) dan Ekspor Microsoft Word (.doc) dengan Canvas PNG Sketch
import { wgs84ToTm3, calcAzimuthAndDist, buildParcelSvgSketch, buildParcelPngSketch, polygonsTrulyOverlap } from './geo-engine.js';
import { addDaysISO, compute7DaftarPuldasik, isAreaUnusual } from './rules-engine.js';

export const DOC_NOTES = {
  LAMPIRAN1_RISIKO: 'Dasar Hukum: ND Dirjen SPPR 38/2025 & Bab II.A Juknis 3/2023 (Telaah Mitigasi Risiko Penlok; berbeda dari Lampiran 1 Juknis 3/2023 yang berupa Daftar Screening BT & SU).',
  DI201: 'Dasar Hukum: Lampiran V Permen ATR/BPN 6/2018 & PMNA/KBPN 3/1997 (Kotak v/x, aturan coret, 2 Saksi, 3 Petugas Pengumpul Data, Surat Kuasa & Pasal 26 Penegasan Konversi/Pengakuan/Pemberian Hak).',
  SPPF: 'Dasar Hukum: Lampiran VI Permen ATR/BPN 6/2018 & Diktum KEEMPAT–KELIMA SKB 3 Menteri 2017 (Pernyataan Penguasaan Fisik bermeterai & 3 Patok Batas).',
  DI201A: 'Dasar Hukum: PMNA/KBPN 3/1997 & Permen ATR/BPN 16/2021 (Asas Contradictoire Delimitatie & Foto Geotagging Patok).',
  IIPPBT: 'Dasar Hukum: Juknis PTSL Terintegrasi 2025 (Inventarisasi Informasi Penggunaan & Pemanfaatan Bidang Tanah oleh MASDASIK/Satgas).',
  DI107: 'Dasar Hukum: PMNA/KBPN 3/1997 & Juknis Pengukuran PTSL (GU 4 Bagian: Identitas, Sketsa Bidang SVG/PNG, Koordinat WGS84 & TM-3°, Foto Patok).',
  SLA_PETA_FOTO: 'Dasar Hukum: KAK Puldasik TA 2026 (SLA Peta Foto & DTM: GSD ≤0,12m, CE90 ≤0,40m, Vertikal <2m, Grid 36 Ha, unggah ke Peta Dasar).',
  BA_SUPLESI: 'Dasar Hukum: Juknis Pengukuran & KAK Puldasik TA 2026 (Pengukuran Suplesi Terestris/GNSS-RTK & pengikatan TDT/CORS).',
  PBT_KLARIFIKASI: 'Dasar Hukum: KAK Puldasik TA 2026 (Peta Bidang Tanah Klarifikasi / Gambar Ukur Kartiran A0 diumumkan 3–7 hari kalender).',
  BA_PENATAAN: 'Dasar Hukum: Lampiran 7 Juknis No. 3/Juknis-HK.02/III/2023 & KAK Puldasik TA 2026 (Penataan bidang K4 tanpa batas toleransi luas 5% + catatan wajib di KKP).',
  BA_BATAS_L7: 'Dasar Hukum: Lampiran 9 Juknis No. 3/Juknis-HK.02/III/2023 hal. 90 (Persetujuan penunjuk batas pasca Gambar Kartir: ubah Putih → Hijau tanpa terbit PBT ulang; ditandatangani Penunjuk Batas, Satgas Yuridis, & Satgas Fisik).',
  DI201B: 'Dasar Hukum: Pasal 24 Permen ATR/BPN 6/2018 & Pasal 88 PP 18/2021 (Pengumuman Data Fisik & Yuridis tepat 14 hari kalender).',
  DI201C: 'Dasar Hukum: Lampiran VII Permen ATR/BPN 6/2018 — Daftar Data Yuridis dan Data Fisik Bidang Tanah (Lampiran DI 201B).',
  DI202: 'Dasar Hukum: Pasal 24 ayat (4), (6), (7) & Pasal 26 Permen ATR/BPN 6/2018 (BA Pengesahan Pengumuman lengkap catatan bidang belum lengkap/berkeberatan & pemberitahuan gugatan Pengadilan).',
  DI309: 'Dasar Hukum: Pasal 24 ayat (8) Permen ATR/BPN 6/2018 (Daftar Keberatan / Sanggahan terhadap Pengumuman DI 201B).',
  DI200: 'Dasar Hukum: PMNA/KBPN 3/1997 (Risalah Penyelesaian Sengketa Batas di hadapan Panitia Ajudikasi / Satgas Fisik).',
  NOMINATIF_BPHTB: 'Dasar Hukum: SEB Integrasi BPHTB & Pemadanan NIB–NOP angka 20–25 (Penyampaian Daftar Nominatif Peserta PTSL ke Bapenda/BPKAD sebelum penyerahan sertipikat).',
  SP_BPHTB_KURANG: 'Dasar Hukum: SEB Integrasi BPHTB angka 10 huruf b (Surat Pernyataan Kesediaan Membayar Kekurangan Bayar BPHTB untuk BPHTB Nihil belum terverifikasi).',
  BA_QC_REKAP: 'Dasar Hukum: Juknis Puldasik Terintegrasi & KAK TA 2026 (Verifikasi Kendali Mutu QC & 7 Daftar Bidang Tanah Terpisah).',
  LAMPIRAN5: 'Dasar Hukum: Lampiran 11 & 12 Juknis No. 3/Juknis-HK.02/III/2023 hal. 92–93 (Daftar Bidang K4 Tidak Dapat Dipetakan & Daftar Bidang Tumpang Tindih / Overlap).',
  BA_SERAH_FISIK: 'Dasar Hukum: Pasal 36–37 Permen ATR/BPN 6/2018 & Juknis PTSL 2025 (Berita Acara Serah Terima Produk Satgas Fisik / Panitia Ajudikasi).',
  SK_MASDASIK: 'Dasar Hukum: KAK Puldasik TA 2026 (Tim MASDASIK minimal 10 orang: 1 Kades/Perangkat, 1 Babinsa/Bhabinkamtibmas, 4 Pembantu Surveyor, 4 Tokoh/RT/Pemuda).'
};

export const COLLECTIVE_TEMPLATES = [
  'LAMPIRAN1_RISIKO', 'DI201B', 'DI201C', 'DI202', 'DI309',
  'NOMINATIF_BPHTB', 'LAMPIRAN5', 'BA_SERAH_FISIK', 'SLA_PETA_FOTO',
  'PBT_KLARIFIKASI', 'BA_QC_REKAP', 'SK_MASDASIK'
];

export function fmtDateIndo(iso) {
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const d = iso ? new Date(iso + 'T00:00:00') : new Date();
  if (isNaN(d.getTime())) return '.................... 2026';
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function chkMark(cond) {
  return cond ? '<strong>[ ✓ ]</strong>' : '[ ✗ ]';
}

function kopSuratHtml(cfg, codeLabel) {
  return `
    <div style="border-bottom: 3px double #000; padding-bottom: 6px; margin-bottom: 10px; position: relative;">
      ${codeLabel ? `<div style="position:absolute; right:0; top:0; border:1px solid #000; padding:2px 6px; font-size:10px; font-weight:bold;">${codeLabel}</div>` : ''}
      <div style="text-align:center;">
        <div style="font-size:12px; font-weight:bold; letter-spacing:0.3px;">KEMENTERIAN AGRARIA DAN TATA RUANG /</div>
        <div style="font-size:12px; font-weight:bold; letter-spacing:0.3px;">BADAN PERTANAHAN NASIONAL</div>
        <div style="font-size:14px; font-weight:bold; margin-top:2px;">${cfg.kantah}</div>
        <div style="font-size:10px;">${cfg.alamat}</div>
      </div>
    </div>`;
}

export function buildDocHtml(tpl, puldadisId, state, docDateIso, forWord = false) {
  const cfg = state.docConfig;
  const isoDate = docDateIso || new Date().toISOString().slice(0, 10);
  const tgl = fmtDateIndo(isoDate);
  const tglSelesai14 = fmtDateIndo(addDaysISO(isoDate, 14));
  const tglSelesaiKartir = fmtDateIndo(addDaysISO(isoDate, 5));
  const r = state.puldadis.find(x => x.id === puldadisId) || state.puldadis[0] || {};
  const p = state.parcels.find(x => x.puldadis_id === r.id) || {};
  const desa = r.desa_kelurahan || state.village.nama_desa || 'Kelurahan Girian';
  const kec = r.kecamatan || state.village.kecamatan || 'Girian';
  const sigImg = r.signature_data_url
    ? `<img src="${r.signature_data_url}" style="height:46px; margin:2px auto; display:block;" />`
    : '<div style="height:44px;"></div>';
  const photoBlock = p.photo_geotag_url
    ? `<div style="margin-top:8px;"><strong>Dokumentasi Foto Geotagging Patok (Permen ATR/BPN 16/2021):</strong><br/><img src="${p.photo_geotag_url}" style="max-height:145px; border:1px solid #000; margin-top:4px;" /></div>`
    : '';

  // 1. LAMPIRAN 1: ANALISIS MITIGASI RISIKO & PENLOK 2026
  if (tpl === 'LAMPIRAN1_RISIKO') {
    const v = state.village;
    return `
      ${kopSuratHtml(cfg, 'LAMPIRAN 1 JUKNIS')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">ANALISIS MITIGASI RISIKO & KELAYAKAN PENETAPAN LOKASI (PENLOK) PTSL</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">Sesuai Lampiran 1 Juknis Puldasik Terintegrasi & ND Dirjen SPPR No. 38/2025 • TA ${cfg.tahun}</div>
      <table style="margin-bottom:10px; font-size:11px;">
        <tr><td style="width:36%;">Lokasi Utama Usulan Penlok</td><td><strong>${desa}, Kecamatan ${kec}</strong> (SK: ${cfg.sk_penlok})</td></tr>
        <tr><td>Lokasi Cadangan Penlok</td><td>${v.lokasi_cadangan || 'Belum ditetapkan'}</td></tr>
        <tr><td>Skala Prioritas 2026 (Belum Penlok 2017–2025)</td><td>${chkMark(v.belum_penlok_2017_2025)} Memenuhi Prioritas Belum Pernah Penlok 2017–2025</td></tr>
        <tr><td>Analisis Spasial Overlay (Peta Pendaftaran, Hutan, PBB, LP2B, PIPPIB)</td><td>${chkMark(v.overlay_spasial_lengkap)} Sudah Dilakukan Overlay & Paket Spasial (MPK) Siap</td></tr>
        <tr><td>Ketersediaan Peta Foto & Satuan Grid 36 Ha</td><td>GSD ${v.gsd_m}m | CE90 ${v.ce90_m}m | DTM ${v.dtm_v_m}m</td></tr>
      </table>
      <div style="font-weight:bold; margin-bottom:4px;">Matriks Identifikasi & Mitigasi Risiko Pelaksanaan:</div>
      <table style="font-size:10.5px; margin-bottom:12px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>Potensi Risiko / Hambatan</th><th>Dampak</th><th>Rencana Mitigasi</th><th>PIC</th></tr></thead>
        <tbody>
          <tr><td style="text-align:center;">1</td><td>Tumpang tindih dengan Kawasan Hutan / LP2B / PIPPIB</td><td>Tinggi</td><td>Overlay awal peta tematik sebelum penetapan blok AOI 36 Ha</td><td>Kasi SP</td></tr>
          <tr><td style="text-align:center;">2</td><td>Batas bidang tertutup vegetasi/atap pada Peta Foto</td><td>Sedang</td><td>Pengukuran suplesi terestris/GNSS-RTK terikat TDT/CORS</td><td>Satgas Fisik</td></tr>
          <tr><td style="text-align:center;">3</td><td>Penunjuk batas tidak hadir / sengketa tetangga</td><td>Tinggi</td><td>Pelibatan Tim MASDASIK (${v.masdasik_count || 10} org) & pengumuman PBT Klarifikasi 3–7 hari</td><td>MASDASIK</td></tr>
          <tr><td style="text-align:center;">4</td><td>Bidang KW 4–6 tidak ditemukan lokasinya di lapangan</td><td>Sedang</td><td>Inventarisasi residu K4.2 pada Lampiran 5 & blokir internal</td><td>Waka Fisik</td></tr>
          <tr><td style="text-align:center;">5</td><td>Kendala BPHTB & pemadanan NOP PBB-P2</td><td>Sedang</td><td>Koordinasi Bapenda via Daftar Nominatif & pernyataan BPHTB terhutang</td><td>Satgas Yuridis</td></tr>
        </tbody>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Disusun oleh,<br/>Kepala Seksi Survei & Pemetaan / Waka Fisik,<div style="height:44px;"></div><strong>${cfg.waka_fisik}</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Menyetujui,<br/>Kepala ${cfg.kantah},<div style="height:44px;"></div><strong>( ____________________________ )</strong></td>
        </tr>
      </table>`;
  }

  // 2. DI 201 — RISALAH PENELITIAN DATA YURIDIS (AUDITED: v/x, coret, 2 saksi, 3 petugas, surat kuasa, Pasal 26)
  if (tpl === 'DI201') {
    const isBersertipikat = r.status_awal_tanah === 'SUDAH_SERTIPIKAT';
    const hasKuasa = r.no_surat_kuasa && r.no_surat_kuasa.trim().length > 0;
    const hasObj = state.objections.some(o => o.parcel_id === p.id);
    return `
      ${kopSuratHtml(cfg, 'D.I. 201')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">RISALAH PENELITIAN DATA YURIDIS DAN PENETAPAN BATAS</div>
      <div style="text-align:center; font-size:10px; margin-bottom:8px;">PTSL Tahun ${cfg.tahun} • SK Penlok: ${cfg.sk_penlok} • Catatan Pengisian: Pilih [✓] yang sesuai, [✗] yang tidak dipilih; coret bagian tidak berlaku.</div>
      <table class="no-border" style="margin-bottom:6px; font-size:11px;">
        <tr><td style="width:24%;">Desa / Kelurahan</td><td style="width:2%;">:</td><td style="width:32%;">${desa}</td><td style="width:16%;">No. Berkas</td><td style="width:2%;">:</td><td>${r.kode_berkas || '-'}</td></tr>
        <tr><td>Kecamatan</td><td>:</td><td>${kec}</td><td>NIB</td><td>:</td><td><strong>${p.nib || '(Belum Terbit)'}</strong></td></tr>
      </table>
      <div style="font-weight:bold; background:#f1f5f9; border:1px solid #000; padding:3px 6px;">I. IDENTIFIKASI BIDANG TANAH DAN YANG BERKEPENTINGAN</div>
      <table style="font-size:11px;">
        <tr><td style="width:32%;">1. Status Sertipikat (Ruang I.a)</td><td>${isBersertipikat ? `<strong>Sudah Bersertipikat: ${r.nomor_hak_lama || '-'}</strong>` : '<span style="text-decoration:line-through; color:#555;">Sudah Bersertipikat (dicoret karena belum bersertipikat)</span>'}</td></tr>
        <tr><td>2. Nama Pemohon / Subjek</td><td><strong>${r.nama_pemohon || '-'}</strong> | NIK: ${r.nik_pemohon || '-'} | Subjek: ${r.jenis_subjek || 'WNI'}</td></tr>
        <tr><td>3. TTL / Alamat Domisili</td><td>${r.tempat_tgl_lahir || '-'} | Alamat: ${r.alamat_domisili || '-'}</td></tr>
        <tr><td>4. Kuasa / Penunjuk Batas</td><td>${r.nama_penunjuk_batas || r.nama_pemohon || '-'} (${r.hubungan_penunjuk_batas || 'Pemohon'}) ${hasKuasa ? '• <strong>Lampiran Surat Kuasa No: ' + r.no_surat_kuasa + '</strong>' : '• Tanpa Surat Kuasa'}</td></tr>
        <tr><td>5. NOP PBB / Pemadanan / BPHTB</td><td>NOP: ${r.nop_pbb || '-'} (${r.status_pemadanan_nop || 'BELUM_PADAN'}) | BPHTB: ${r.status_bphtb || '-'}</td></tr>
        <tr><td>6. Luas Tertulis / Luas Ukur</td><td>Tertulis: ${r.luas_tertulis_m2 || 0} m² | Ukur Puldasik: <strong>${p.luas_ukur_m2 || '-'} m²</strong> (Keliling: ${p.keliling_m || '-'} m)</td></tr>
        <tr><td>7. Penggunaan (IIPPBT) & Batas</td><td>${p.penggunaan_tanah_iippbt || '-'} | U: ${r.batas_utara || '-'}, S: ${r.batas_selatan || '-'}, T: ${r.batas_timur || '-'}, B: ${r.batas_barat || '-'}</td></tr>
      </table>
      <div style="font-weight:bold; background:#f1f5f9; border:1px solid #000; border-top:none; padding:3px 6px;">II. DATA YURIDIS, BUKTI PENGUASAAN & KETERANGAN SAKSI</div>
      <table style="font-size:11px;">
        <tr><td style="width:32%;">1. Bukti Tertulis / Alas Hak</td><td>${r.alas_hak_jenis || '-'} (No: ${r.alas_hak_nomor || '-'}) • Lama Penguasaan: <strong>${r.lama_penguasaan_tahun || 0} tahun</strong></td></tr>
        <tr><td>2. Status Sengketa & Objek</td><td>${chkMark(r.pernyataan_tidak_sengketa)} Tidak ada sengketa &nbsp; ${chkMark(r.pernyataan_bukan_aset_pemerintah)} Bukan aset Pemerintah/Pemda/BUMN/BUMD/Kawasan Hutan &nbsp; (Objek: ${r.status_objek_khusus || 'NORMAL'})</td></tr>
        <tr><td>3. Kelengkapan Berkas</td><td>${chkMark(r.chk_ktp)} KTP &nbsp; ${chkMark(r.chk_kk)} KK &nbsp; ${chkMark(r.chk_sppt)} SPPT &nbsp; ${chkMark(r.chk_alas_hak)} Alas Hak &nbsp; ${chkMark(r.chk_pernyataan_fisik)} SPPF &nbsp; ${chkMark(r.chk_foto_patok)} Foto Patok</td></tr>
        <tr><td>4. Keterangan 2 Orang Saksi</td><td>Saksi 1: ${r.saksi_1 || '............................'} &nbsp;|&nbsp; Saksi 2: ${r.saksi_2 || '............................'}</td></tr>
      </table>
      <div style="font-weight:bold; background:#f1f5f9; border:1px solid #000; border-top:none; padding:3px 6px;">III. KESIMPULAN SATGAS YURIDIS & IV–VI. KEPUTUSAN PANITIA AJUDIKASI (PASAL 25–26)</div>
      <table style="font-size:11px;">
        <tr><td style="width:32%;">Usulan / Penetapan Klaster</td><td>${chkMark(p.klaster_ptsl === 'K1')} K1 &nbsp; ${chkMark(p.klaster_ptsl === 'K2')} K2 &nbsp; ${chkMark((p.klaster_ptsl || '').startsWith('K3'))} K3 (${p.klaster_ptsl}) &nbsp; ${chkMark((p.klaster_ptsl || '').startsWith('K4'))} K4 (${p.klaster_ptsl})</td></tr>
        <tr><td>Tindak Lanjut Pasal 26 (Bila K1)</td><td>${chkMark(r.jenis_penetapan_hak === 'KONVERSI_HM')} Penegasan Konversi HM &nbsp; ${chkMark(r.jenis_penetapan_hak === 'PENGAKUAN_HAK')} Pengakuan Hak (≥20 th) &nbsp; ${chkMark(r.jenis_penetapan_hak === 'PEMBERIAN_HAK')} Usulan Pemberian Hak Tanah Negara</td></tr>
        <tr><td>Status Pembebanan & Pajak (VI)</td><td>Pembebanan: [ ] Sedang diagunkan &nbsp; <strong>[ ✓ ] Tidak diagunkan</strong> | BPHTB: <strong>${r.status_bphtb === 'TERHUTANG' ? 'Terutang (sesuai SP)' : (r.status_bphtb || '-')}</strong></td></tr>
        <tr><td>IV. Sanggahan (DI 309)</td><td>${hasObj ? '<strong>ADA KEBERATAN TERCATAT PADA DI 309</strong>' : 'Tidak ada sanggahan / keberatan.'}</td></tr>
        <tr><td>V–VI. Pengesahan & Keputusan</td><td>${p.di202_disahkan ? 'TELAH DISAHKAN PADA BA DI 202' : 'Dalam proses pengumuman DI 201B (14 hari kalender)'}. ${p.di202_catatan ? 'Catatan: ' + p.di202_catatan : ''} ${['ABSENTE', 'KELEBIHAN_MAKSIMUM'].includes(r.status_objek_khusus) ? '<strong>(Wajib pemberitahuan pengalihan hak — Juknis 3/2023 hal. 55)</strong>' : ''}</td></tr>
      </table>
      <table class="no-border" style="margin-top:10px; text-align:center; font-size:10.5px;">
        <tr>
          <td colspan="3" style="text-align:left; font-weight:bold; padding-bottom:4px;">Petugas Pengumpul Data (3 Orang sesuai Juknis DI 201)** :</td>
        </tr>
        <tr>
          <td style="width:33%;">1. Petugas Yuridis 1,<div style="height:36px;"></div>( ............................ )</td>
          <td style="width:33%;">2. Petugas Yuridis 2 / Puldatis,<div style="height:36px;"></div>( ............................ )</td>
          <td style="width:34%;">3. Petugas Fisik / MASDASIK,<div style="height:36px;"></div>( ............................ )</td>
        </tr>
        <tr>
          <td style="padding-top:10px;">Pemilik Tanah / Kuasa,${sigImg}<strong>${r.nama_pemohon || '....................'}</strong></td>
          <td style="padding-top:10px;">Wakil Ketua Bidang Yuridis,<div style="height:44px;"></div><strong>${cfg.waka_yuridis}</strong></td>
          <td style="padding-top:10px;">${desa}, ${tgl}<br/>Ketua Panitia Ajudikasi PTSL,<div style="height:44px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
        <tr>
          <td colspan="3" style="padding-top:8px; text-align:left; font-size:9.5px;">Anggota Panitia Ajudikasi (Bag. III): 1. (........................) &nbsp;&nbsp; 2. (........................) &nbsp;&nbsp; Sekretaris: (........................)<br/><em>** PTSL PM: Pengumpul Data Yuridis ditandatangani Satgas Yuridis (Surat Dirjen PHPT No. HR.01/1032-400/X/2022).</em></td>
        </tr>
      </table>`;
  }

  // 3. SPPF — SURAT PERNYATAAN PENGUASAAN FISIK (LAMPIRAN VI PERMEN 6/2018 & SKB 3M)
  if (tpl === 'SPPF') {
    return `
      <div style="text-align:center; font-weight:bold; font-size:14px; text-decoration:underline; margin-bottom:4px;">SURAT PERNYATAAN PENGUASAAN FISIK BIDANG TANAH</div>
      <div style="text-align:center; font-size:11px; margin-bottom:12px;">(Lampiran VI Permen ATR/BPN No. 6 Tahun 2018 & Diktum KEEMPAT–KELIMA SKB 3 Menteri 2017)</div>
      <p style="margin-bottom:6px;">Yang bertanda tangan di bawah ini:</p>
      <table class="no-border" style="margin-bottom:8px; font-size:11px;">
        <tr><td style="width:28%;">Nama Lengkap</td><td style="width:2%;">:</td><td><strong>${r.nama_pemohon || '-'}</strong></td></tr>
        <tr><td>NIK</td><td>:</td><td>${r.nik_pemohon || '-'}</td></tr>
        <tr><td>Agama / Usia</td><td>:</td><td>.............................. / .......... tahun</td></tr>
        <tr><td>TTL / Pekerjaan</td><td>:</td><td>${r.tempat_tgl_lahir || '-'}</td></tr>
        <tr><td>Alamat Domisili</td><td>:</td><td>${r.alamat_domisili || (desa + ', Kec. ' + kec)}</td></tr>
      </table>
      <p style="margin-bottom:8px; text-align:justify;">Dengan ini menyatakan dengan sesungguhnya serta dengan itikad baik bahwa saya menguasai/memiliki sebidang tanah yang terletak di ${desa}, Kecamatan ${kec}, NOP PBB: ${r.nop_pbb || '-'}, seluas ± <strong>${p.luas_ukur_m2 || r.luas_tertulis_m2 || 0} m²</strong>, penggunaan tanah: ${p.penggunaan_tanah_iippbt || 'Permukiman'}, dengan batas-batas:</p>
      <table style="margin-bottom:8px; font-size:11px;">
        <tr><td style="width:22%;"><strong>Sebelah Utara</strong></td><td>${r.batas_utara || '-'}</td><td style="width:22%;"><strong>Sebelah Timur</strong></td><td>${r.batas_timur || '-'}</td></tr>
        <tr><td><strong>Sebelah Selatan</strong></td><td>${r.batas_selatan || '-'}</td><td><strong>Sebelah Barat</strong></td><td>${r.batas_barat || '-'}</td></tr>
      </table>
      <p style="margin-bottom:6px; text-align:justify;">Bahwa bidang tanah tersebut pada tahun <strong>1960</strong> dikuasai/dimiliki oleh .............................. dan saya kuasai/miliki berdasarkan <strong>${r.alas_hak_jenis || '-'}</strong> (${r.alas_hak_nomor || '-'}) selama ± <strong>${r.lama_penguasaan_tahun || 0} tahun</strong> terus-menerus, serta menyatakan:</p>
      <ol style="margin-left:18px; margin-bottom:8px; font-size:10.5px; text-align:justify;">
        <li>Saya kuasai/miliki secara fisik dan terus-menerus;</li>
        <li><strong>Tidak dijadikan jaminan sesuatu hutang</strong>;</li>
        <li><strong>Tidak dalam keadaan sengketa</strong> atau keberatan dari pihak manapun;</li>
        <li><strong>Bukan merupakan Aset Pemerintah</strong>/Pemprov/Kab/Kota/Desa/Kelurahan/BUMN/BUMD;</li>
        <li><strong>Tidak berada/tidak termasuk dalam kawasan hutan</strong>;</li>
        <li>BPHTB yang dikenakan menjadi tanggung jawab saya dan merupakan pajak/bea terutang yang wajib dilunasi (NJOP: Rp ..................)*;</li>
        <li>PPh yang dikenakan atas perolehan (jual beli/waris/hibah/wasiat) menjadi tanggung jawab saya*;</li>
        <li>Di atas tanah belum pernah diterbitkan sesuatu hak atas tanah/sertipikat, dan telah dipasang minimal <strong>3 patok batas</strong> permanen;</li>
        <li>Alat bukti yang diajukan adalah benar; apabila di kemudian hari tidak benar, saya bertanggung jawab perdata/pidana dan bersedia sertipikat dibatalkan tanpa melibatkan Kementerian ATR/BPN.</li>
      </ol>
      <table class="no-border" style="text-align:center; font-size:10.5px;">
        <tr>
          <td style="width:50%; text-align:left; vertical-align:top;">Saksi-Saksi (bukan keluarga derajat ke-2, Juknis 3/2023 hal. 42):<br/><br/>1. ${r.saksi_1 || '................................'}<br/><span style="font-size:9.5px;">NIK/Agama/Usia/Pekerjaan: .................... (Ttd: ..........)</span><br/><br/>2. ${r.saksi_2 || '................................'}<br/><span style="font-size:9.5px;">NIK/Agama/Usia/Pekerjaan: .................... (Ttd: ..........)</span></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Yang Membuat Pernyataan,<div style="border:1px dashed #666; width:95px; margin:4px auto; padding:2px; font-size:9px;">Meterai Rp10.000**</div>${sigImg}<strong>${r.nama_pemohon || '....................'}</strong></td>
        </tr>
        <tr>
          <td colspan="2" style="padding-top:10px; text-align:left; font-size:9px;"><em>*Coret yang tidak perlu. **Tanpa meterai apabila: (1) tidak bersedia terutang BPHTB/PPh, (2) objek di areal PIPPIB, (3) tidak bersedia disertipikatkan, atau (4) anggaran hanya sampai Puldadis oleh Puldatan (Juknis 3/2023 hal. 97).</em></td>
        </tr>
        <tr>
          <td colspan="2" style="padding-top:10px;">Mengetahui,<br/>${cfg.lurah_kades}<div style="height:40px;"></div><strong>( ____________________________ )</strong></td>
        </tr>
      </table>`;
  }

  // 4. DI 201A / BAPTB
  if (tpl === 'DI201A') {
    return `
      ${kopSuratHtml(cfg, 'D.I. 201A / BAPTB')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:10px;">BERITA ACARA PEMASANGAN TANDA BATAS & PERSETUJUAN TETANGGA BERBATASAN</div>
      <p style="text-align:justify; margin-bottom:8px;">Pada hari ini, tanggal <strong>${tgl}</strong>, telah dilaksanakan penunjukan dan pemasangan tanda batas secara <em>Contradictoire Delimitatie</em> atas bidang tanah a.n. <strong>${r.nama_pemohon || '-'}</strong> (No. Berkas: ${r.kode_berkas || '-'}, NIB: ${p.nib || '-'}), di ${desa}, Kec. ${kec}, luas ukur: <strong>${p.luas_ukur_m2 || '-'} m²</strong>, penunjuk batas: <strong>${r.nama_penunjuk_batas || r.nama_pemohon || '-'}</strong> (NIK: ${r.nik_penunjuk_batas || r.nik_pemohon || '-'}).</p>
      <table style="margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>Arah Batas</th><th>Nama Pemilik Tanah Berbatasan</th><th>Kondisi Patok</th><th>Tanda Tangan Persetujuan</th></tr></thead>
        <tbody>
          <tr><td>Utara</td><td>${r.batas_utara || '-'}</td><td>Terpasang & Disetujui</td><td style="height:32px;"></td></tr>
          <tr><td>Selatan</td><td>${r.batas_selatan || '-'}</td><td>Terpasang & Disetujui</td><td style="height:32px;"></td></tr>
          <tr><td>Timur</td><td>${r.batas_timur || '-'}</td><td>Terpasang & Disetujui</td><td style="height:32px;"></td></tr>
          <tr><td>Barat</td><td>${r.batas_barat || '-'}</td><td>Terpasang & Disetujui</td><td style="height:32px;"></td></tr>
        </tbody>
      </table>
      ${photoBlock}
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Petugas Ukur / Satgas Fisik / MASDASIK,<div style="height:44px;"></div><strong>( ____________________________ )</strong></td>
          <td style="width:50%;">Pemohon / Penunjuk Batas,${sigImg}<strong>${r.nama_penunjuk_batas || r.nama_pemohon || '....................'}</strong></td>
        </tr>
      </table>`;
  }

  // 5. IIPPBT
  if (tpl === 'IIPPBT') {
    const c0 = (p.coords && p.coords[0]) ? `${p.coords[0][0].toFixed(6)}, ${p.coords[0][1].toFixed(6)}` : '-';
    return `
      ${kopSuratHtml(cfg, 'FORM IIPPBT')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">FORMULIR INVENTARISASI INFORMASI PENGGUNAAN DAN PEMANFAATAN BIDANG TANAH (IIPPBT)</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">Juknis PTSL Terintegrasi TA ${cfg.tahun}</div>
      <table style="margin-bottom:10px;">
        <tr><td style="width:35%;">1. Kode Berkas / NIB</td><td>${r.kode_berkas || '-'} / ${p.nib || '(Belum Terbit)'}</td></tr>
        <tr><td>2. Nama Pemohon / NIK</td><td><strong>${r.nama_pemohon || '-'}</strong> / ${r.nik_pemohon || '-'}</td></tr>
        <tr><td>3. Lokasi (Desa/Kel & Kec)</td><td>${desa}, Kecamatan ${kec}</td></tr>
        <tr><td>4. Koordinat Referensi (WGS84)</td><td>${c0}</td></tr>
        <tr><td>5. Luas Ukur / Keliling</td><td>${p.luas_ukur_m2 || '-'} m² / ${p.keliling_m || '-'} m</td></tr>
        <tr><td>6. Penggunaan Tanah Saat Ini</td><td><strong>${p.penggunaan_tanah_iippbt || '-'}</strong></td></tr>
        <tr><td>7. Pemanfaatan Bidang Tanah</td><td>Digunakan sesuai peruntukan ${p.penggunaan_tanah_iippbt || 'eksisting'}</td></tr>
        <tr><td>8. Warna Batas KKP / KW / Klaster</td><td>${p.boundary_symbol_color || '-'} / ${p.kw_status || '-'} / ${p.klaster_ptsl || '-'}</td></tr>
      </table>
      ${photoBlock}
      <table class="no-border" style="margin-top:16px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Petugas Pengumpul Data (MASDASIK / Satgas Fisik),<div style="height:44px;"></div><strong>( ____________________________ )</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Responden / Pemilik Tanah,${sigImg}<strong>${r.nama_pemohon || '....................'}</strong></td>
        </tr>
      </table>`;
  }

  // 6. DI 107 — GAMBAR UKUR (SVG di browser/PDF, PNG Canvas di MS Word .doc!)
  if (tpl === 'DI107') {
    const pts = p.coords || [];
    const tmZone = pts[0] ? wgs84ToTm3(pts[0][0], pts[0][1]).zone : '51.2';
    let rows = pts.map((pt, i) => {
      const next = pts[(i + 1) % pts.length];
      const seg = pts.length > 1 ? calcAzimuthAndDist(pt, next) : { dist: '-', az: '-' };
      const tm = wgs84ToTm3(pt[0], pt[1]);
      return `<tr><td style="text-align:center;"><strong>P${i + 1}</strong></td><td>${tm.x}</td><td>${tm.y}</td><td style="font-size:10px;">${pt[0].toFixed(6)}, ${pt[1].toFixed(6)}</td><td style="text-align:right;">${seg.dist} m</td><td style="text-align:right;">${seg.az}°</td></tr>`;
    }).join('');
    if (!rows) rows = '<tr><td colspan="6" style="text-align:center;">Belum ada koordinat poligon terpetakan.</td></tr>';

    const batasObj = { utara: r.batas_utara, selatan: r.batas_selatan, timur: r.batas_timur, barat: r.batas_barat };
    let sketchHtml = buildParcelSvgSketch(pts, batasObj);
    if (forWord && pts.length >= 3) {
      const pngUrl = buildParcelPngSketch(pts, batasObj);
      if (pngUrl) sketchHtml = `<img src="${pngUrl}" style="width:100%; max-width:520px; border:1px solid #000;" alt="Sketsa Bidang DI 107" />`;
    }

    return `
      ${kopSuratHtml(cfg, 'D.I. 107 (4 HAL)')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">GAMBAR UKUR (GU) SISTEMATIK PTSL — LENGKAP SKETSA & KOORDINAT TM-3°</div>
      <div style="text-align:center; font-size:10px; margin-bottom:8px;">Sesuai PMNA/KBPN 3/1997 & Juknis Pengukuran PTSL Terintegrasi TA ${cfg.tahun}</div>
      <table style="margin-bottom:8px; font-size:11px;">
        <tr><td style="width:24%;">Desa / Kelurahan</td><td style="width:26%;">${desa}, Kec. ${kec}</td><td style="width:24%;">NIB / Kode Berkas</td><td><strong>${p.nib || r.kode_berkas || '-'}</strong></td></tr>
        <tr><td>Pemohon / Penunjuk Batas</td><td><strong>${r.nama_pemohon || '-'}</strong></td><td>Luas Ukur / Keliling</td><td><strong>${p.luas_ukur_m2 || '-'} m²</strong> / ${p.keliling_m || '-'} m</td></tr>
        <tr><td>Metode & Ikatan TDT</td><td>${p.metode_ukur || 'FOTOGRAMETRIS'} (TDT: ${p.tdt_ref || 'CORS-BTG01'})</td><td>Sistem Proyeksi</td><td><strong>TM-3° DGN95 — Zona ${tmZone}</strong></td></tr>
        <tr><td>Metadata Akurasi Peta Foto</td><td>GSD: ${state.village.gsd_m || 0.08}m | CE90: ${state.village.ce90_m || 0.25}m</td><td>Warna Batas / KW</td><td>${p.boundary_symbol_color || '-'} / ${p.kw_status || '-'} ${p.is_fasos ? '(FASOS/FASUM)' : ''}</td></tr>
      </table>
      <div style="font-weight:bold; margin-bottom:4px;">Sketsa Bidang Tanah & Penunjukan Batas (Hal. 2–3 GU):</div>
      <div style="margin-bottom:8px; text-align:center;">${sketchHtml}</div>
      <div style="font-weight:bold; margin-bottom:4px;">Daftar Koordinat Titik Batas (TM-3° Zona ${tmZone} & WGS84) + Sisi/Azimuth (Hal. 4 GU):</div>
      <table style="margin-bottom:8px; font-size:10.5px;">
        <thead><tr style="background:#f1f5f9;"><th>Titik</th><th>X TM-3° (m)</th><th>Y TM-3° (m)</th><th>WGS84 (Lat, Lng)</th><th>Sisi (m)</th><th>Azimuth</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${photoBlock}
      <table class="no-border" style="margin-top:12px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:33%;">Penunjuk Batas / Pemohon,${sigImg}<strong>${r.nama_pemohon || '....................'}</strong></td>
          <td style="width:33%;">Petugas Ukur / Satgas Fisik,<div style="height:44px;"></div><strong>( ________________________ )</strong></td>
          <td style="width:34%;">${desa}, ${tgl}<br/>Wakil Ketua Bidang Fisik,<div style="height:44px;"></div><strong>${cfg.waka_fisik}</strong></td>
        </tr>
      </table>`;
  }

  // 7. SLA PETA FOTO
  if (tpl === 'SLA_PETA_FOTO') {
    const gsd = state.village.gsd_m ?? 0.08, ce90 = state.village.ce90_m ?? 0.25, dtm = state.village.dtm_v_m ?? 1.2;
    const okAll = gsd <= 0.12 && ce90 <= 0.40 && dtm < 2.0;
    return `
      ${kopSuratHtml(cfg, 'SLA PETA FOTO')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">BERITA ACARA VERIFIKASI SLA & APPROVAL PETA FOTO TEGAK DAN DTM</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">KAK Pengumpulan Data Fisik PTSL Terintegrasi TA ${cfg.tahun} • Satuan Grid 36 Ha (600m × 600m)</div>
      <table style="margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>Parameter Teknis (KAK TA ${cfg.tahun})</th><th>Ambang Batas SLA</th><th>Hasil Uji</th><th>Status</th></tr></thead>
        <tbody>
          <tr><td style="text-align:center;">1</td><td>Resolusi Spasial / GSD</td><td>≤ 0,12 meter</td><td style="text-align:center;"><strong>${gsd} m</strong></td><td style="text-align:center;"><strong>${gsd <= 0.12 ? 'MEMENUHI' : 'GAGAL'}</strong></td></tr>
          <tr><td style="text-align:center;">2</td><td>Ketelitian Horisontal (CE90)</td><td>≤ 0,40 meter</td><td style="text-align:center;"><strong>${ce90} m</strong></td><td style="text-align:center;"><strong>${ce90 <= 0.40 ? 'MEMENUHI' : 'GAGAL'}</strong></td></tr>
          <tr><td style="text-align:center;">3</td><td>Ketelitian Vertikal DTM</td><td>&lt; 2,00 meter</td><td style="text-align:center;"><strong>${dtm} m</strong></td><td style="text-align:center;"><strong>${dtm < 2.0 ? 'MEMENUHI' : 'GAGAL'}</strong></td></tr>
          <tr><td style="text-align:center;">4</td><td>Tiling & Unggah ke Aplikasi Peta Dasar</td><td>Grid 36 Ha</td><td style="text-align:center;">Lengkap</td><td style="text-align:center;"><strong>MEMENUHI</strong></td></tr>
        </tbody>
      </table>
      <p style="text-align:justify; margin-bottom:12px;"><strong>Approval Waka Bidang Fisik:</strong> Peta Foto Tegak dan DTM dinyatakan <strong>${okAll ? 'DISETUJUI (APPROVED)' : 'DITUNDA / PERLU PERBAIKAN'}</strong> sebagai sumber data Pengumpulan Data Fisik Terintegrasi.</p>
      <table class="no-border" style="margin-top:16px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Verifikator / Waka Bidang Fisik,<div style="height:44px;"></div><strong>${cfg.waka_fisik}</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Mengetahui, Kepala ${cfg.kantah},<div style="height:44px;"></div><strong>( ____________________________ )</strong></td>
        </tr>
      </table>`;
  }

  // 8. BA SUPLESI
  if (tpl === 'BA_SUPLESI') {
    const pts = p.coords || [];
    const tm0 = pts[0] ? wgs84ToTm3(pts[0][0], pts[0][1]) : { zone: '51.2', x: '-', y: '-' };
    return `
      ${kopSuratHtml(cfg, 'BA SUPLESI')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:10px;">BERITA ACARA PENGUKURAN SUPLESI & PENGIKATAN TITIK TETAP (TDT / CORS)</div>
      <table style="margin-bottom:10px;">
        <tr><td style="width:34%;">Nama Pemohon / NIB</td><td><strong>${r.nama_pemohon || '-'}</strong> / NIB: ${p.nib || '(Belum Terbit)'}</td></tr>
        <tr><td>Lokasi Bidang Tanah</td><td>${desa}, Kecamatan ${kec}</td></tr>
        <tr><td>Metode & Ikatan TDT</td><td><strong>${p.metode_ukur || 'SUPLESI'}</strong> — Ikatan: <strong>${p.tdt_ref || 'CORS-BTG01'}</strong></td></tr>
        <tr><td>Koordinat TM-3° (P1)</td><td>Zona ${tm0.zone} — X: ${tm0.x} m, Y: ${tm0.y} m</td></tr>
        <tr><td>Luas Ukur / Keliling</td><td><strong>${p.luas_ukur_m2 || '-'} m²</strong> / ${p.keliling_m || '-'} m (${pts.length} titik batas)</td></tr>
      </table>
      ${photoBlock}
      <table class="no-border" style="margin-top:16px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:33%;">Penunjuk Batas,${sigImg}<strong>${r.nama_pemohon || '....................'}</strong></td>
          <td style="width:33%;">Petugas Ukur Lapangan,<div style="height:44px;"></div><strong>( ________________________ )</strong></td>
          <td style="width:34%;">Wakil Ketua Bidang Fisik,<div style="height:44px;"></div><strong>${cfg.waka_fisik}</strong></td>
        </tr>
      </table>`;
  }

  // 9. PBT KLARIFIKASI
  if (tpl === 'PBT_KLARIFIKASI') {
    const rows = state.parcels.map((pc, i) => {
      const pd = state.puldadis.find(x => x.id === pc.puldadis_id) || {};
      return `<tr><td style="text-align:center;">${i + 1}</td><td>${pc.nib || '-'}</td><td><strong>${pd.nama_pemohon || '-'}</strong></td><td style="text-align:right;">${pc.luas_ukur_m2} m²</td><td style="text-align:center;">${pc.boundary_symbol_color}</td><td style="text-align:center;">${pc.kartir_respon_warga || 'MENUNGGU'}</td><td style="height:26px;"></td></tr>`;
    }).join('');
    return `
      ${kopSuratHtml(cfg, 'PBT KLARIFIKASI')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">PETA BIDANG TANAH (PBT) KLARIFIKASI / GAMBAR UKUR KARTIRAN</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">Masa Pengumuman 3–7 Hari Kalender: <strong>${tgl} s.d. ${tglSelesaiKartir}</strong> • ${desa}, Kec. ${kec}</div>
      <p style="font-size:10.5px; margin-bottom:8px;"><em>Catatan Regulasi: Peta Bidang Tanah bukan merupakan tanda bukti/alas hak seseorang, hanya digunakan untuk bahan pengumuman klarifikasi data fisik sebelum pemeriksaan Panitia Ajudikasi.</em></p>
      <table style="font-size:10.5px; margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>NIB</th><th>Pemilik / Penunjuk Batas</th><th>Luas Ukur</th><th>Simbol KKP</th><th>Respon</th><th>Ttd Penunjuk Batas</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;">Belum ada bidang.</td></tr>'}</tbody>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:25%;">Mengetahui,<br/>${cfg.lurah_kades}<div style="height:42px;"></div>( ______________ )</td>
          <td style="width:25%;">Mengetahui,<br/>Tim MASDASIK<div style="height:42px;"></div>( ______________ )</td>
          <td style="width:25%;">Satgas Fisik,<div style="height:42px;"></div>( ______________ )</td>
          <td style="width:25%;">Waka Bidang Fisik,<div style="height:42px;"></div><strong>${cfg.waka_fisik}</strong></td>
        </tr>
      </table>`;
  }

  // 10. BA PENATAAN K4
  if (tpl === 'BA_PENATAAN') {
    const diff = (p.luas_ukur_m2 && r.luas_tertulis_m2) ? (p.luas_ukur_m2 - r.luas_tertulis_m2).toFixed(1) : '-';
    const pct = (p.luas_ukur_m2 && r.luas_tertulis_m2) ? (Math.abs(p.luas_ukur_m2 - r.luas_tertulis_m2) / r.luas_tertulis_m2 * 100).toFixed(1) : '-';
    return `
      ${kopSuratHtml(cfg, 'BA PENATAAN K4')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">BERITA ACARA PENATAAN DAN PERBAIKAN DATA FISIK BIDANG TANAH</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">Nomor: ${p.ba_penataan_fisik_nomor || '......./BA-PULDASIK/' + cfg.tahun} (KAK Puldasik TA ${cfg.tahun})</div>
      <table style="margin-bottom:10px;">
        <tr><td style="width:35%;">Pemegang Hak / No. Hak Lama</td><td><strong>${r.nama_pemohon || '-'}</strong> / ${r.nomor_hak_lama || r.alas_hak_nomor || '-'}</td></tr>
        <tr><td>Indikator Perbaikan Spasial</td><td>${p.perbaikan_alasan || 'NORMAL'}</td></tr>
        <tr><td>Luas Tertulis vs Luas Ukur Baru</td><td>${r.luas_tertulis_m2 || '-'} m² vs <strong>${p.luas_ukur_m2 || '-'} m²</strong> (Selisih: ${diff} m² / ${pct}%)</td></tr>
        <tr><td>Ketentuan Toleransi Luas</td><td><strong>TANPA PEMBATASAN TOLERANSI LUAS 5%</strong> sesuai KAK Puldasik TA ${cfg.tahun}.</td></tr>
        <tr><td>Catatan Wajib di Aplikasi KKP</td><td><em>"${p.catatan_penataan_kkp || 'Penataan dilaksanakan pada Pengumpulan Data Fisik PTSL Tahun ' + cfg.tahun}"</em></td></tr>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:33%;">Pemegang Hak,${sigImg}<strong>${r.nama_pemohon || '....................'}</strong></td>
          <td style="width:33%;">Waka Bidang Fisik,<div style="height:44px;"></div><strong>${cfg.waka_fisik}</strong></td>
          <td style="width:34%;">Ketua Panitia Ajudikasi,<div style="height:44px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 11. BA BATAS LAMPIRAN 9 (Juknis No. 3/2023 hal. 90 — Putih → Hijau)
  if (tpl === 'BA_BATAS_L7') {
    return `
      ${kopSuratHtml(cfg, 'LAMPIRAN 9 JUKNIS')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">BERITA ACARA PERSETUJUAN PENUNJUK BATAS SETELAH PBT KLARIFIKASI SELESAI DIUMUMKAN</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">(Lampiran 9 Juknis No. 3/Juknis-HK.02/III/2023 hal. 90 — Ubah Putih → Hijau Tanpa Terbit PBT Ulang)</div>
      <table style="margin-bottom:10px;">
        <tr><td style="width:35%;">Pemohon / NIK</td><td><strong>${r.nama_pemohon || '-'}</strong> / ${r.nik_pemohon || '-'}</td></tr>
        <tr><td>NIB / Luas Bidang</td><td>${p.nib || '-'} / <strong>${p.luas_ukur_m2 || '-'} m²</strong></td></tr>
        <tr><td>Perubahan Simbol KKP</td><td><strong>PUTIH → HIJAU (Disetujui Penunjuk Batas)</strong> tanpa penerbitan PBT ulang.</td></tr>
      </table>
      <p style="font-size:10.5px;"><em>Catatan: Bidang berwarna MERAH (sengketa/K2) tidak dapat diubah dengan BA ini; wajib melalui mediasi/DI 200 atau putusan pengadilan berkekuatan hukum tetap.</em></p>
      <table class="no-border" style="margin-top:16px; text-align:center; font-size:11px;">
        <tr>
          <td colspan="2" style="padding-bottom:10px;">Penunjuk Batas Bidang Tanah,${sigImg}<strong>${r.nama_penunjuk_batas || r.nama_pemohon || '....................'}</strong><br/>NIK: ${r.nik_penunjuk_batas || r.nik_pemohon || '....................'}</td>
        </tr>
        <tr>
          <td style="width:50%;">Mengetahui, Satgas Yuridis,<div style="height:44px;"></div><strong>( ________________________ )</strong></td>
          <td style="width:50%;">Mengetahui, Satgas Fisik,<div style="height:44px;"></div><strong>( ________________________ )</strong></td>
        </tr>
      </table>`;
  }

  // 12. DI 201B — PENGUMUMAN 14 HARI KALENDER (EXACT START & END DATE)
  if (tpl === 'DI201B') {
    return `
      ${kopSuratHtml(cfg, 'D.I. 201B')}
      <div style="text-align:center; font-weight:bold; font-size:14px; margin-bottom:2px;">PENGUMUMAN DATA FISIK DAN DATA YURIDIS</div>
      <div style="text-align:center; font-size:11px; margin-bottom:12px;">Nomor: ......./PENG-PTSL/${cfg.tahun} • Lokasi: ${desa}, Kecamatan ${kec}</div>
      <p style="text-align:justify; margin-bottom:8px;">Memenuhi asas publisitas sebagaimana Pasal 24 Permen ATR/BPN Nomor 6 Tahun 2018 jo. Pasal 88 ayat (1) huruf a PP Nomor 18 Tahun 2021, dengan ini diumumkan Data Fisik (Peta Bidang Tanah) dan Data Yuridis sebanyak <strong>${state.parcels.length} bidang tanah</strong> di <strong>${desa}, Kecamatan ${kec}</strong> sebagaimana terlampir pada <strong>Daftar Isian 201C</strong>.</p>
      <table style="margin-bottom:10px; font-size:11px;">
        <tr><td style="width:38%;">Jangka Waktu Pengumuman (Sistematik)</td><td><strong>14 (empat belas) hari kalender</strong></td></tr>
        <tr><td>Tanggal Mulai Pengumuman</td><td><strong>${tgl}</strong></td></tr>
        <tr><td>Tanggal Berakhir Pengumuman (+14 Hari Kalender)</td><td><strong>${tglSelesai14}</strong></td></tr>
        <tr><td>Tempat Pengumuman</td><td>Kantor Panitia Ajudikasi PTSL (${cfg.kantah}) dan Kantor ${desa}</td></tr>
      </table>
      <p style="text-align:justify; margin-bottom:12px;">Pihak yang berkepentingan diberi kesempatan mengajukan keberatan secara tertulis beserta bukti pendukungnya kepada Panitia Ajudikasi PTSL (dicatat pada <strong>D.I. 309</strong>) selama jangka waktu pengumuman berlangsung.</p>
      <table class="no-border" style="margin-top:16px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Mengetahui,<br/>${cfg.lurah_kades}<div style="height:46px;"></div><strong>( ____________________________ )</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Ketua Panitia Ajudikasi PTSL,<div style="height:46px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 13. DI 201C
  if (tpl === 'DI201C') {
    const rows = state.puldadis.map((item, idx) => {
      const pc = state.parcels.find(x => x.puldadis_id === item.id);
      const nik = item.nik_pemohon || '';
      const nikMasked = nik.length >= 10 ? `${nik.slice(0, 6)}******${nik.slice(-4)}` : (nik || '-');
      return `<tr><td style="text-align:center;">${idx + 1}</td><td>${pc?.nib || '-'}</td><td><strong>${item.nama_pemohon}</strong><br/><span style="font-size:10px;">NIK: ${nikMasked}</span></td><td>${item.alas_hak_jenis}</td><td style="text-align:right;">${pc ? pc.luas_ukur_m2 : item.luas_tertulis_m2 || '-'}</td><td style="text-align:center;">${pc?.klaster_ptsl || '-'}</td><td style="text-align:center;">${pc?.kw_status || '-'}</td></tr>`;
    }).join('');
    return `
      ${kopSuratHtml(cfg, 'D.I. 201C')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">DAFTAR DATA YURIDIS DAN DATA FISIK BIDANG TANAH</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">Lampiran VII Permen 6/2018 (Lampiran D.I. 201B) • ${desa}, Kec. ${kec}</div>
      <table style="font-size:10.5px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>NIB</th><th>Nama Pemohon & NIK (Masked)</th><th>Alas Hak</th><th>Luas (m²)</th><th>Klaster</th><th>KW</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;">Belum ada data.</td></tr>'}</tbody>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Wakil Ketua Bidang Yuridis,<div style="height:44px;"></div><strong>${cfg.waka_yuridis}</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Ketua Panitia Ajudikasi PTSL,<div style="height:44px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 14. DI 202 — BA PENGESAHAN (AUDITED: PASAL 24 AYAT 6 & 7 CATATAN KEBERATAN / GUGATAN PENGADILAN)
  if (tpl === 'DI202') {
    const total = state.parcels.length;
    const k1Clean = state.parcels.filter(x => x.klaster_ptsl === 'K1' && !state.objections.some(o => o.parcel_id === x.id));
    const noted = state.parcels.filter(x => x.klaster_ptsl !== 'K1' || state.objections.some(o => o.parcel_id === x.id));
    const noteRows = noted.map((x, i) => {
      const pd = state.puldadis.find(d => d.id === x.puldadis_id) || {};
      const hasObj = state.objections.some(o => o.parcel_id === x.id);
      return `<tr><td style="text-align:center;">${i + 1}</td><td>${x.nib || pd.kode_berkas || '-'}</td><td>${pd.nama_pemohon || '-'}</td><td style="text-align:center;"><strong>${x.klaster_ptsl}</strong></td><td>${hasObj ? 'Terdapat keberatan DI 309 (diberi pemberitahuan tertulis gugatan ke Pengadilan)' : (x.di202_catatan || 'Belum memenuhi syarat K1 / penataan K4')}</td></tr>`;
    }).join('');
    return `
      ${kopSuratHtml(cfg, 'D.I. 202')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:10px;">BERITA ACARA PENGESAHAN PENGUMUMAN DATA FISIK DAN DATA YURIDIS</div>
      <p style="text-align:justify; margin-bottom:8px;">Pada hari ini, tanggal <strong>${tgl}</strong>, telah berakhir masa Pengumuman Data Fisik dan Data Yuridis (D.I. 201B) selama 14 (empat belas) hari kalender di ${desa}, Kecamatan ${kec}, untuk kegiatan PTSL Tahun ${cfg.tahun}:</p>
      <table style="margin-bottom:10px; font-size:11px;">
        <tr><td style="width:58%;">1. Total Bidang Tanah Diumumkan (D.I. 201C)</td><td><strong>${total} bidang</strong></td></tr>
        <tr><td>2. Bidang Klaster 1 (K1) Bersih / Siap Penerbitan Sertipikat-el</td><td><strong>${k1Clean.length} bidang</strong></td></tr>
        <tr><td>3. Bidang Disahkan Dengan Catatan (K2 / K3 / K4 / Keberatan DI 309)</td><td><strong>${noted.length} bidang</strong></td></tr>
      </table>
      <div style="font-weight:bold; margin-bottom:4px; font-size:11px;">Catatan Pengesahan (Pasal 24 ayat (6) & (7) Permen ATR/BPN 6/2018):</div>
      <table style="font-size:10.5px; margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>NIB / Berkas</th><th>Nama Pemohon</th><th>Klaster</th><th>Catatan Kekuranglengkapan / Keberatan</th></tr></thead>
        <tbody>${noteRows || '<tr><td colspan="5" style="text-align:center;">NIHIL — Seluruh bidang tanah memenuhi syarat Klaster 1 tanpa keberatan.</td></tr>'}</tbody>
      </table>
      <p style="text-align:justify; font-size:11px; margin-bottom:10px;">Terhadap pihak yang mengajukan keberatan sebagaimana tercatat pada D.I. 309 telah disampaikan pemberitahuan tertulis agar segera mengajukan gugatan ke Pengadilan sesuai Pasal 24 ayat (7) Permen ATR/BPN 6/2018.</p>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Wakil Ketua Bidang Fisik,<div style="height:42px;"></div><strong>${cfg.waka_fisik}</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Ketua Panitia Ajudikasi PTSL,<div style="height:42px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 15. DI 309
  if (tpl === 'DI309') {
    const rows = state.objections.map((o, i) => {
      const pc = state.parcels.find(x => x.id === o.parcel_id);
      const pd = state.puldadis.find(x => x.id === pc?.puldadis_id);
      return `<tr><td style="text-align:center;">${i + 1}</td><td>${o.nama}</td><td>${pc?.nib || '-'} (${pd?.nama_pemohon || '-'})</td><td>${o.uraian}</td><td>Klaster K2 • Pemberitahuan Gugatan Pengadilan</td></tr>`;
    }).join('');
    return `
      ${kopSuratHtml(cfg, 'D.I. 309')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:10px;">DAFTAR KEBERATAN / SANGGAHAN TERHADAP PENGUMUMAN DATA FISIK & YURIDIS</div>
      <table style="font-size:11px; margin-bottom:12px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>Nama Penyangga</th><th>NIB / Pemohon</th><th>Uraian Keberatan</th><th>Tindak Lanjut (Pasal 24 ayat 7)</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" style="text-align:center; padding:12px;">NIHIL — Tidak ada keberatan tercatat hingga ' + tgl + '.</td></tr>'}</tbody>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr><td style="width:50%;"></td><td style="width:50%;">${desa}, ${tgl}<br/>Ketua Panitia Ajudikasi PTSL,<div style="height:42px;"></div><strong>${cfg.ketua_panitia}</strong></td></tr>
      </table>`;
  }

  // 16. DI 200
  if (tpl === 'DI200') {
    const obj = state.objections.find(o => o.parcel_id === p.id);
    return `
      ${kopSuratHtml(cfg, 'D.I. 200')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:10px;">RISALAH PENYELESAIAN SENGKETA BATAS</div>
      <p style="text-align:justify; margin-bottom:8px;">Pada hari ini, tanggal <strong>${tgl}</strong>, di ${desa}, Kec. ${kec}, telah dilaksanakan musyawarah penyelesaian sengketa batas bidang tanah NIB <strong>${p.nib || '-'}</strong> a.n. <strong>${r.nama_pemohon || '-'}</strong> dengan <strong>${obj?.nama || '................................'}</strong>.</p>
      <table style="margin-bottom:10px;">
        <tr><td style="width:30%;">Pokok Sengketa Batas</td><td>${obj?.uraian || 'Perbedaan penunjukan letak tanda batas bidang tanah.'}</td></tr>
        <tr><td>Hasil Musyawarah</td><td style="height:50px;">Status batas KKP saat ini: <strong>${p.boundary_symbol_color || 'MERAH'}</strong>.</td></tr>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:33%;">Pihak Pertama,${sigImg}<strong>${r.nama_pemohon || '....................'}</strong></td>
          <td style="width:33%;">Pihak Kedua,<div style="height:44px;"></div><strong>${obj?.nama || '( .................... )'}</strong></td>
          <td style="width:34%;">Ketua Panitia Ajudikasi,<div style="height:44px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 17. BARU: DAFTAR NOMINATIF PESERTA PTSL KE BAPENDA / BPKAD (SEB BPHTB & PEMADANAN NIB-NOP)
  if (tpl === 'NOMINATIF_BPHTB') {
    const rows = state.puldadis.map((item, i) => {
      const pc = state.parcels.find(x => x.puldadis_id === item.id);
      return `<tr>
        <td style="text-align:center;">${i + 1}</td>
        <td><strong>${item.nama_pemohon}</strong><br/><span style="font-size:9.5px;">NIK: ${item.nik_pemohon}</span></td>
        <td>${pc?.nib || '(Belum NIB)'}</td>
        <td>${item.nop_pbb || '-'}</td>
        <td style="text-align:center;"><strong>${item.status_pemadanan_nop || 'BELUM_PADAN'}</strong></td>
        <td style="text-align:right;">${pc ? pc.luas_ukur_m2 : item.luas_tertulis_m2 || '-'} m²</td>
        <td style="text-align:center;">${item.status_bphtb}</td>
      </tr>`;
    }).join('');
    return `
      ${kopSuratHtml(cfg, 'SEB BPHTB & NIB-NOP')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">DAFTAR NOMINATIF PESERTA PTSL & STATUS PEMADANAN NIB–NOP</div>
      <div style="text-align:center; font-size:10.5px; margin-bottom:10px;">Disampaikan kepada Bapenda / BPKAD sebelum Penyerahan Sertipikat (SEB BPHTB Angka 20–25) • ${desa}, Kec. ${kec}</div>
      <table style="font-size:10px; margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>Nama Wajib Pajak / NIK</th><th>NIB (KKP)</th><th>NOP (PBB-P2)</th><th>Status Padan</th><th>Luas</th><th>Status BPHTB</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="7" style="text-align:center;">Belum ada peserta.</td></tr>'}</tbody>
      </table>
      <p style="font-size:10.5px; text-align:justify;"><em>Catatan SEB Angka 22: Bidang tanah yang NIB/NOP-nya berstatus BELUM_PADAN tetap diproses pendaftaran tanahnya sesuai jangka waktu dengan menyertakan keterangan status pemadanan ini untuk tindak lanjut rekonsiliasi bersama Pemda.</em></p>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Diterima oleh,<br/>Kepala Bapenda / BPKAD,<div style="height:44px;"></div><strong>( ____________________________ )</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Disampaikan oleh,<br/>Ketua Panitia Ajudikasi / Kepala Kantah,<div style="height:44px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 18. BARU: SURAT PERNYATAAN KESEDIAAN MEMBAYAR KEKURANGAN BAYAR BPHTB (SEB ANGKA 10b)
  if (tpl === 'SP_BPHTB_KURANG') {
    return `
      <div style="text-align:center; font-weight:bold; font-size:13px; text-decoration:underline; margin-bottom:4px;">SURAT PERNYATAAN KESEDIAAN MEMBAYAR KEKURANGAN BAYAR BPHTB</div>
      <div style="text-align:center; font-size:10.5px; margin-bottom:12px;">(Sesuai Surat Edaran Bersama Integrasi Data Pertanahan & Perpajakan Angka 10 huruf b)</div>
      <table class="no-border" style="margin-bottom:10px; font-size:11px;">
        <tr><td style="width:30%;">Nama Wajib Pajak / Pemohon</td><td style="width:2%;">:</td><td><strong>${r.nama_pemohon || '-'}</strong></td></tr>
        <tr><td>NIK</td><td>:</td><td>${r.nik_pemohon || '-'}</td></tr>
        <tr><td>Alamat</td><td>:</td><td>${r.alamat_domisili || (desa + ', Kec. ' + kec)}</td></tr>
        <tr><td>Objek Tanah (NIB / NOP)</td><td>:</td><td>NIB: ${p.nib || '-'} / NOP: ${r.nop_pbb || '-'} (Luas: ${p.luas_ukur_m2 || r.luas_tertulis_m2 || '-'} m²)</td></tr>
      </table>
      <p style="text-align:justify; margin-bottom:8px;">Sehubungan dengan pengajuan permohonan pendaftaran tanah melalui program PTSL Tahun ${cfg.tahun} yang status BPHTB-nya <strong>${r.status_bphtb || 'BELUM_VERIFIKASI'}</strong>, dengan ini saya menyatakan dengan sesungguhnya bahwa:</p>
      <ol style="margin-left:18px; margin-bottom:12px; text-align:justify;">
        <li>Saya telah mengajukan permohonan verifikasi/surat keterangan bukan objek BPHTB kepada Pemerintah Daerah setempat;</li>
        <li>Apabila berdasarkan hasil penelitian/verifikasi Pemerintah Daerah terdapat kekurangan pembayaran Bea Perolehan Hak atas Tanah dan Bangunan (BPHTB) yang diterbitkan melalui STPD/SKPDKB, saya <strong>bersedia melunasi seluruh kekurangan bayar BPHTB</strong> sesuai ketentuan peraturan perundang-undangan;</li>
        <li>Saya memahami bahwa apabila kewajiban BPHTB belum diselesaikan, permohonan layanan pertanahan lanjutan dapat dikenai pembekuan sementara sesuai ketentuan yang berlaku.</li>
      </ol>
      <table class="no-border" style="margin-top:16px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;"></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Yang Membuat Pernyataan,<div style="border:1px dashed #666; width:95px; margin:4px auto; padding:2px; font-size:9px;">Meterai Rp10.000</div>${sigImg}<strong>${r.nama_pemohon || '....................'}</strong></td>
        </tr>
      </table>`;
  }

  // 19. BA QC REKAP — 7 DAFTAR BIDANG TANAH TERPISAH (JUKNIS PULDASIK TERINTEGRASI)
  if (tpl === 'BA_QC_REKAP') {
    const d7 = compute7DaftarPuldasik(state.parcels, state.puldadis);
    const sumA = arr => arr.reduce((s, x) => s + (Number(x.luas_ukur_m2) || 0), 0).toFixed(1);
    const pctBang = state.village.total_bangunan_estimasi ? Math.round((state.village.tapak_bangunan_terdeteksi / state.village.total_bangunan_estimasi) * 100) : 0;
    const rows7 = [
      ['1', 'Bidang Tanah Hasil Pengumpulan Data Fisik (Total Keseluruhan)', d7.D1],
      ['2', 'Bidang Tanah KW 1–KW 3 & Terpetakan Belum Terbit Sertipikat (K2, K3, K3.1–K3.4, NIB Tanpa Klaster)', d7.D2],
      ['3', 'Bidang Tanah Pemetaan KW 4–KW 6 (Klaster 4)', d7.D3],
      ['4', 'Bidang Tanah Belum Bersertipikat — Sudah Memiliki TTD Penunjuk Batas Tetangga (Hijau)', d7.D4],
      ['5', 'Bidang Tanah Belum Bersertipikat — Belum Memiliki TTD Penunjuk Batas Tetangga (Putih)', d7.D5],
      ['6', 'Bidang Tanah K4.2 yang Tidak Dapat Dipetakan (Residu Lampiran 5)', d7.D6],
      ['7', 'Bidang Tanah Tumpang Tindih (Overlap)', d7.D7]
    ].map(([no, lbl, arr]) => `<tr><td style="text-align:center;">${no}</td><td>${lbl}</td><td style="text-align:center;"><strong>${arr.length}</strong></td><td style="text-align:right;">${sumA(arr)} m²</td></tr>`).join('');

    return `
      ${kopSuratHtml(cfg, 'BA QC & 7 DAFTAR')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">BERITA ACARA KENDALI MUTU (QC) & 7 DAFTAR BIDANG TANAH TERPISAH</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">Sesuai Juknis Pengumpulan Data Fisik PTSL Terintegrasi & KAK TA ${cfg.tahun} • ${desa}, Kec. ${kec}</div>
      <div style="font-weight:bold; margin-bottom:4px;">A. Rekapitulasi 7 Daftar Bidang Tanah Terpisah:</div>
      <table style="font-size:10.5px; margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>Kategori Daftar Bidang Tanah (Wajib Juknis)</th><th>Jumlah Bidang</th><th>Total Luas</th></tr></thead>
        <tbody>${rows7}</tbody>
      </table>
      <div style="font-weight:bold; margin-bottom:4px;">B. Parameter Kendali Mutu (QC) Spasial & Kelengkapan:</div>
      <table style="font-size:11px; margin-bottom:10px;">
        <tr><td style="width:55%;">1. Deteksi Tapak Bangunan GeoAI / Manual (Target ≥60%)</td><td><strong>${pctBang}% (${state.village.tapak_bangunan_terdeteksi}/${state.village.total_bangunan_estimasi})</strong></td></tr>
        <tr><td>2. SLA Peta Foto & DTM (GSD ≤0,12m, CE90 ≤0,40m, DTM &lt;2m)</td><td><strong>GSD ${state.village.gsd_m}m | CE90 ${state.village.ce90_m}m | DTM ${state.village.dtm_v_m}m</strong></td></tr>
        <tr><td>3. Bidang Fasos/Fasum/Unsur Geografis Terpetakan</td><td><strong>${state.parcels.filter(x => x.is_fasos).length} bidang</strong></td></tr>
        <tr><td>4. Bidang Luas Diluar Kewajaran (&gt;7.000m² kelurahan / &gt;5ha desa)</td><td><strong>${state.parcels.filter(x => { const pd = state.puldadis.find(d => d.id === x.puldadis_id); return pd?.status_awal_tanah !== 'SUDAH_SERTIPIKAT' && isAreaUnusual(x.luas_ukur_m2, pd?.desa_kelurahan || state.village.nama_desa).unusual; }).length} bidang</strong></td></tr>
        <tr><td>5. Validasi Buku Tanah (BT) Selesai di KKP</td><td><strong>${state.parcels.filter(x => x.bt_valid_di_kkp).length}/${state.parcels.length} bidang</strong></td></tr>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Tim Kendali Mutu / Waka Bidang Fisik,<div style="height:42px;"></div><strong>${cfg.waka_fisik}</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Mengetahui, Ketua Panitia Ajudikasi PTSL,<div style="height:42px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 20. LAMPIRAN 11 & 12 (Juknis No. 3/2023 hal. 92–93)
  if (tpl === 'LAMPIRAN5') {
    const overlaps = state.parcels.filter(x => x.is_overlap);
    const residu = state.parcels.filter(x => x.is_residu_lampiran5 || x.klaster_ptsl === 'K4.2');
    const ovRows = overlaps.map((x, i) => {
      const pd = state.puldadis.find(d => d.id === x.puldadis_id);
      const others = state.parcels
        .filter(o => o.id !== x.id && polygonsTrulyOverlap(x.coords, o.coords))
        .map(o => o.nib || state.puldadis.find(d => d.id === o.puldadis_id)?.kode_berkas || o.id);
      const ket = others.length ? `Overlap dengan NIB ${others.join(', ')}` : 'Overlap terdeteksi';
      return `<tr><td style="text-align:center;">${i + 1}</td><td>${pd?.desa_kelurahan || desa}</td><td>${pd?.kecamatan || kec}</td><td>${x.nib || '-'}</td><td>${pd?.nomor_hak_lama || '-'}</td><td style="text-align:right;">${x.luas_ukur_m2} m²</td><td>${ket}</td></tr>`;
    }).join('') || '<tr><td colspan="7" style="text-align:center;">NIHIL — Tidak ditemukan bidang tumpang tindih (overlap).</td></tr>';
    const resRows = residu.map((x, i) => {
      const pd = state.puldadis.find(d => d.id === x.puldadis_id);
      return `<tr><td style="text-align:center;">${i + 1}</td><td>${pd?.desa_kelurahan || desa}</td><td>${pd?.kecamatan || kec}</td><td>${pd?.nomor_hak_lama || '-'}</td><td>${x.nib || '-'}</td><td>${x.kw_status} / ${x.klaster_ptsl} — Tidak dapat dipetakan</td></tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;">NIHIL — Seluruh bidang K4 telah terpetakan.</td></tr>';
    return `
      ${kopSuratHtml(cfg, 'LAMPIRAN 11 & 12')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:10px;">DAFTAR BIDANG K4 TIDAK DAPAT DIPETAKAN (LAMP. 11) & OVERLAP (LAMP. 12)</div>
      <div style="font-weight:bold; margin-bottom:4px;">A. Lampiran 11 — Daftar Bidang Tanah K4 Yang Tidak Dapat Dipetakan:</div>
      <table style="font-size:10px; margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>Desa/Kelurahan</th><th>Kecamatan</th><th>Nomor Hak</th><th>NIB</th><th>Keterangan</th></tr></thead>
        <tbody>${resRows}</tbody>
      </table>
      <div style="font-weight:bold; margin-bottom:4px;">B. Lampiran 12 — Daftar Bidang Tanah Tumpang Tindih (Overlap):</div>
      <table style="font-size:10px; margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>Desa/Kelurahan</th><th>Kecamatan</th><th>NIB</th><th>No. Hak</th><th>Luas (m²)</th><th>Keterangan</th></tr></thead>
        <tbody>${ovRows}</tbody>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Wakil Ketua Bidang Fisik,<div style="height:42px;"></div><strong>${cfg.waka_fisik}</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Ketua Panitia Ajudikasi PTSL,<div style="height:42px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 21. SK MASDASIK
  if (tpl === 'SK_MASDASIK') {
    return `
      ${kopSuratHtml(cfg, 'TIM MASDASIK')}
      <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">DAFTAR & SURAT TUGAS TIM MASYARAKAT PENGUMPUL DATA FISIK (MASDASIK)</div>
      <div style="text-align:center; font-size:11px; margin-bottom:10px;">Komposisi Minimal 10 Orang Sesuai KAK Puldasik TA ${cfg.tahun} • ${desa}, Kec. ${kec}</div>
      <table style="font-size:10.5px; margin-bottom:10px;">
        <thead><tr style="background:#f1f5f9;"><th>No</th><th>Unsur / Peran (Standar KAK)</th><th>Nama Anggota</th><th>Kualifikasi</th><th>Wilayah</th></tr></thead>
        <tbody>
          <tr><td style="text-align:center;">1</td><td>Kepala Desa / Lurah / Perangkat (1 org)</td><td>${cfg.lurah_kades}</td><td>Perangkat Desa/Kel</td><td>Seluruh ${desa}</td></tr>
          <tr><td style="text-align:center;">2</td><td>Babinsa / Bhabinkamtibmas (1 org)</td><td>................................</td><td>TNI / Polri</td><td>Seluruh ${desa}</td></tr>
          <tr><td style="text-align:center;">3</td><td>Pembantu Surveyor 1 (Se-Kabupaten)</td><td>................................</td><td>Min. SMA + Pelatihan</td><td>Sub-Tim 1</td></tr>
          <tr><td style="text-align:center;">4</td><td>Pembantu Surveyor 2 (Se-Kabupaten)</td><td>................................</td><td>Min. SMA + Pelatihan</td><td>Sub-Tim 2</td></tr>
          <tr><td style="text-align:center;">5</td><td>Pembantu Surveyor 3 (Se-Kabupaten)</td><td>................................</td><td>Min. SMA + Pelatihan</td><td>Sub-Tim 3</td></tr>
          <tr><td style="text-align:center;">6</td><td>Pembantu Surveyor 4 (Se-Kabupaten)</td><td>................................</td><td>Min. SMA + Pelatihan</td><td>Sub-Tim 4</td></tr>
          <tr><td style="text-align:center;">7</td><td>Tokoh Pemuda / Karang Taruna</td><td>................................</td><td>Mengenal Wilayah</td><td>Sub-Tim 1</td></tr>
          <tr><td style="text-align:center;">8</td><td>Ketua RT / Tokoh Masyarakat</td><td>................................</td><td>Mengenal Wilayah</td><td>Sub-Tim 2</td></tr>
          <tr><td style="text-align:center;">9</td><td>Tokoh Perempuan / PKK</td><td>................................</td><td>Mengenal Wilayah</td><td>Sub-Tim 3</td></tr>
          <tr><td style="text-align:center;">10</td><td>Tokoh Masyarakat / Pemuda</td><td>................................</td><td>Mengenal Wilayah</td><td>Sub-Tim 4</td></tr>
        </tbody>
      </table>
      <table class="no-border" style="margin-top:14px; text-align:center; font-size:11px;">
        <tr>
          <td style="width:50%;">Supervisi Langsung,<br/>Wakil Ketua Bidang Fisik,<div style="height:42px;"></div><strong>${cfg.waka_fisik}</strong></td>
          <td style="width:50%;">${desa}, ${tgl}<br/>Surat Tugas oleh,<br/>Ketua Panitia Ajudikasi PTSL,<div style="height:42px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        </tr>
      </table>`;
  }

  // 22. BA SERAH TERIMA PRODUK (Pasal 36-37 Permen 6/2018)
  const totalLuas = state.parcels.reduce((s, x) => s + (Number(x.luas_ukur_m2) || 0), 0).toFixed(1);
  const hijauCount = state.parcels.filter(x => x.boundary_symbol_color === 'HIJAU').length;
  const k4Count = state.parcels.filter(x => ['K4', 'K4.2'].includes(x.klaster_ptsl)).length;
  return `
    ${kopSuratHtml(cfg, 'BAST PRODUK PTSL')}
    <div style="text-align:center; font-weight:bold; font-size:13px; margin-bottom:2px;">BERITA ACARA SERAH TERIMA PRODUK & PENDOKUMENTASIAN PTSL</div>
    <div style="text-align:center; font-size:11px; margin-bottom:10px;">Pasal 36–37 Permen ATR/BPN 6/2018 • Nomor: ......./BAST-PTSL/${cfg.tahun} • ${desa}</div>
    <table style="margin-bottom:10px; font-size:11px;">
      <thead><tr style="background:#f1f5f9;"><th>No</th><th>Uraian Dokumen / Produk PTSL</th><th>Volume</th><th>Keterangan</th></tr></thead>
      <tbody>
        <tr><td style="text-align:center;">1</td><td>Dokumen Data Yuridis (Identitas, Alas Hak, DI 201, Bukti Pengumuman DI 201B, BA DI 202, SK Hak)</td><td style="text-align:center;">${state.puldadis.length} berkas</td><td>Termasuk Daftar Nominatif BPHTB</td></tr>
        <tr><td style="text-align:center;">2</td><td>Dokumen Data Fisik (Data Ukur, GU DI 107, PBT, Peta Pendaftaran Desa Lengkap, SU)</td><td style="text-align:center;">${state.parcels.length} bidang</td><td>Luas Total: ${totalLuas} m² • Hijau: ${hijauCount}</td></tr>
        <tr><td style="text-align:center;">3</td><td>Daftar Isian Pendaftaran Tanah (DI 201C, DI 309, Lampiran 5 & 7 Daftar Puldasik)</td><td style="text-align:center;">1 bundel</td><td>Bidang K4/KW 4–6: ${k4Count} bidang</td></tr>
        <tr><td style="text-align:center;">4</td><td>Buku Tanah Elektronik (BT-el) & Sertipikat-el (DSE Siap)</td><td style="text-align:center;">${state.parcels.filter(x => x.dse_siap).length} bidang</td><td>Khusus Klaster 1 (K1) Sah DI 202</td></tr>
      </tbody>
    </table>
    <table class="no-border" style="margin-top:16px; text-align:center; font-size:11px;">
      <tr>
        <td style="width:33%;">Yang Menyerahkan,<br/>Wakil Ketua Bidang Fisik,<div style="height:44px;"></div><strong>${cfg.waka_fisik}</strong></td>
        <td style="width:33%;">Ketua Panitia Ajudikasi PTSL,<div style="height:44px;"></div><strong>${cfg.ketua_panitia}</strong></td>
        <td style="width:34%;">Yang Menerima,<br/>Kepala ${cfg.kantah},<div style="height:44px;"></div><strong>( ________________________ )</strong></td>
      </tr>
    </table>`;
}
