// Regulatory Rules Engine: Permen 6/2018, PP 18/2021, Permen 3/2023, Juknis 2025, KAK 2026, SEB BPHTB

export const ROLE_PERMISSIONS = {
  MASYARAKAT: {
    label: 'Portal Masyarakat (Pemohon / Warga)',
    allowedTabs: ['puldadis', 'pengumuman', 'dokumen', 'regulasi'],
    defaultTab: 'puldadis',
    canDigitize: false,
    canApproveDI202: false,
    canQuickKw1: false,
    canEditDocConfig: false,
    canManageWorkflow: false,
    allowedDocs: ['SPPF', 'DI201A', 'DI201B', 'DI201C', 'SP_BPHTB_KURANG']
  },
  MASDASIK: {
    label: 'MASDASIK / Perangkat Desa',
    allowedTabs: ['puldasik', 'puldadis', 'rekap', 'pengumuman', 'dokumen', 'regulasi'],
    defaultTab: 'puldasik',
    canDigitize: true,
    canApproveDI202: false,
    canQuickKw1: false,
    canEditDocConfig: false,
    canManageWorkflow: false,
    allowedDocs: ['SPPF', 'DI201A', 'IIPPBT', 'PBT_KLARIFIKASI', 'BA_BATAS_L7', 'DI201B', 'DI201C', 'SK_MASDASIK']
  },
  SATGAS_FISIK: {
    label: 'Satgas Fisik / Surveyor',
    allowedTabs: ['puldasik', 'puldadis', 'rekap', 'dashboard', 'pengumuman', 'dokumen', 'regulasi'],
    defaultTab: 'puldasik',
    canDigitize: true,
    canApproveDI202: false,
    canQuickKw1: true,
    canEditDocConfig: true,
    canManageWorkflow: true,
    allowedDocs: 'ALL'
  },
  SATGAS_YURIDIS: {
    label: 'Satgas Yuridis / Puldatis',
    allowedTabs: ['puldadis', 'rekap', 'pengumuman', 'dashboard', 'dokumen', 'regulasi', 'puldasik'],
    defaultTab: 'puldadis',
    canDigitize: false,
    canApproveDI202: true,
    canQuickKw1: false,
    canEditDocConfig: true,
    canManageWorkflow: true,
    allowedDocs: 'ALL'
  },
  ADMIN_KANTAH: {
    label: 'Admin Kantah / Panitia Ajudikasi',
    allowedTabs: ['puldasik', 'puldadis', 'rekap', 'dashboard', 'pengumuman', 'dokumen', 'regulasi'],
    defaultTab: 'dashboard',
    canDigitize: true,
    canApproveDI202: true,
    canQuickKw1: true,
    canEditDocConfig: true,
    canManageWorkflow: true,
    allowedDocs: 'ALL'
  }
};

export function addDaysISO(isoDate, days) {
  if (!isoDate) return '';
  const d = new Date(isoDate + 'T00:00:00');
  if (isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + Number(days));
  return d.toISOString().slice(0, 10);
}

export function diffDaysISO(startIso, endIso) {
  if (!startIso || !endIso) return null;
  const a = new Date(startIso + 'T00:00:00');
  const b = new Date(endIso + 'T00:00:00');
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
  return Math.round((b - a) / 86400000);
}

const K32_OBJEK = [
  'P3MB', 'PRK5', 'ABMAT', 'RUMAH_GOL_III', 'TANAH_ULAYAT',
  'NASIONALISASI', 'TANAH_KOTAPRAJA', 'KONSOLIDASI_TANAH',
  'KAWASAN_HUTAN', 'ASET_PEMERINTAH'
];

// Bab II.F.1.i.6 & II.F.1.l.1 Juknis 3/2023: >7.000 m² (Jawa-Bali & kelurahan) atau >5 ha (desa luar Jawa-Bali)
export function isAreaUnusual(luasM2, desaName = '') {
  const area = Number(luasM2) || 0;
  if (area <= 0) return { unusual: false, limitM2: 7000 };
  const isKel = /\b(kel\.?|kelurahan)\b/i.test(desaName || '');
  const limitM2 = isKel ? 7000 : 50000;
  return { unusual: area > limitM2, limitM2 };
}

export function computeAutoCluster(parcel, pd, objections = []) {
  const hasObj = objections.some(o => o.parcel_id === parcel.id && o.status !== 'SELESAI');
  if (!pd) return parcel.klaster_ptsl || 'NONE';

  // 1. Sudah bersertipikat -> Klaster 4 / K4.2
  if (pd.status_awal_tanah === 'SUDAH_SERTIPIKAT') {
    return parcel.is_residu_lampiran5 ? 'K4.2' : 'K4';
  }
  // 2. Sengketa / Overlap / Keberatan DI 309 / Batas Merah -> Klaster 2
  if (hasObj || parcel.is_overlap || parcel.boundary_symbol_color === 'MERAH' || !pd.pernyataan_tidak_sengketa) {
    return 'K2';
  }
  // 3. Subjek menolak / tidak bersedia disertipikatkan -> Klaster 3.4 (Juknis 3/2023 hal. 48 & 111)
  if (pd.jenis_subjek === 'MENOLAK_PTSL') {
    return 'K3.4';
  }
  // 4. Tidak tersedia anggaran SHAT tahun berjalan -> Klaster 3.3 (Juknis 3/2023 hal. 48 & 110)
  if (parcel.tanpa_anggaran_shat) {
    return 'K3.3';
  }
  // 5. Subjek/objek K3.2 (ABSENTE & KELEBIHAN_MAKSIMUM dapat K1 per hal. 47 & 55)
  const invalidSubjek = pd.jenis_subjek && pd.jenis_subjek !== 'WNI';
  const isK32Objek = K32_OBJEK.includes(pd.status_objek_khusus);
  if (invalidSubjek || isK32Objek || !pd.pernyataan_bukan_aset_pemerintah || pd.status_puldadis === 'DRAFT') {
    return 'K3.2';
  }
  // 6. PIPPIB atau tidak bersedia buat SP terutang BPHTB/PPh -> Klaster 3.1 (hal. 48, 51-52, 107)
  if (pd.status_objek_khusus === 'PIPPIB' || pd.bersedia_ttd_bphtb_terhutang === false) {
    return 'K3.1';
  }
  // 7. Batas Putih (belum TTD penunjuk batas) belum berklaster K1 sampai Lamp. 9 mengubahnya ke Hijau
  if (parcel.boundary_symbol_color === 'PUTIH') {
    return 'NONE';
  }
  // 8. Memenuhi syarat fisik & yuridis -> Klaster 1 (termasuk BPHTB terhutang dgn SP & Absentee/Kelebihan Maks.)
  return 'K1';
}

export function applyRegulatoryRules(parcel, pd, objections = [], year = 2026) {
  const p = { ...parcel };

  // 1. Jika sudah bersertipikat -> Warna KKP UNGU, KW bukan BARU
  if (pd && pd.status_awal_tanah === 'SUDAH_SERTIPIKAT') {
    p.boundary_symbol_color = 'UNGU';
    if (p.kw_status === 'BARU') p.kw_status = 'KW6';
  } else if (pd && pd.status_awal_tanah === 'BELUM_TERDAFTAR') {
    // Bidang belum terdaftar tidak menggunakan KW 1-6 (KW hanya utk terdaftar)
    p.kw_status = 'BARU';
  }

  // 2. Ubah PUTIH -> HIJAU via BA Persetujuan Penunjuk Batas (Lamp. 9 Juknis 2023) tanpa PBT ulang;
  //    MERAH (sengketa/K2) wajib melalui mediasi DI 200 / putusan inkracht.
  if (p.ba_persetujuan_batas_uploaded && p.boundary_symbol_color === 'PUTIH') {
    p.boundary_symbol_color = 'HIJAU';
  }

  // 3. Catatan wajib KKP bila ada BA Penataan (tanpa batas toleransi luas 5% - KAK 2026)
  if (p.ba_penataan_fisik_nomor && p.ba_penataan_fisik_nomor.trim()) {
    p.catatan_penataan_kkp = `Penataan dilaksanakan pada Pengumpulan Data Fisik PTSL Tahun ${year}`;
  }

  // 4. Upgrade KW 2-6 -> KW 1 bila Peta + SU Spasial + SU Tekstual + Validasi BT lengkap (hal. 2 & 73)
  if (['KW2', 'KW3', 'KW4', 'KW5', 'KW6'].includes(p.kw_status) &&
      p.peta_pendaftaran_valid && p.su_spasial_di_kkp && p.su_tekstual_di_kkp && p.bt_valid_di_kkp === true) {
    p.kw_status = 'KW1';
    p.is_residu_lampiran5 = false;
  }

  // 5. Auto-Klaster berdasarkan Juknis 3/2023 & Permen 6/2018
  p.klaster_ptsl = computeAutoCluster(p, pd, objections);

  // 6. Guard DSE / Sertipikat-el: HANYA boleh siap bila Klaster 1, batas bukan Putih, & DI 202 disahkan
  if (p.klaster_ptsl !== 'K1' || !p.di202_disahkan || p.boundary_symbol_color === 'PUTIH') {
    p.dse_siap = false;
  }

  // 7. Auto-progress tahap_workflow yang konsisten (Gambar 1 Juknis 3/2023)
  if (!p.tahap_workflow) p.tahap_workflow = 'PULDADIS_PULDASIK';
  if (p.di202_disahkan && ['PULDADIS_PULDASIK', 'PENELITIAN_YURIDIS', 'PENGUMUMAN_DI201B'].includes(p.tahap_workflow)) {
    p.tahap_workflow = p.klaster_ptsl === 'K1' ? 'PENETAPAN_HAK' : 'PENGUMUMAN_DI201B';
  }

  return p;
}

// Memisahkan 7 Daftar Bidang Tanah Terpisah sesuai Juknis Puldasik Terintegrasi
export function compute7DaftarPuldasik(parcels, puldadis) {
  const getPd = id => puldadis.find(x => x.id === id);
  return {
    D1: parcels,
    D2: parcels.filter(p => ['KW1', 'KW2', 'KW3'].includes(p.kw_status) || ['K2', 'K3.1', 'K3.2', 'K3.3', 'K3.4', 'NONE'].includes(p.klaster_ptsl)),
    D3: parcels.filter(p => (['KW4', 'KW5', 'KW6'].includes(p.kw_status) || p.klaster_ptsl === 'K4') && p.klaster_ptsl !== 'K4.2' && !p.is_residu_lampiran5),
    D4: parcels.filter(p => (getPd(p.puldadis_id)?.status_awal_tanah !== 'SUDAH_SERTIPIKAT') && p.boundary_symbol_color === 'HIJAU'),
    D5: parcels.filter(p => (getPd(p.puldadis_id)?.status_awal_tanah !== 'SUDAH_SERTIPIKAT') && p.boundary_symbol_color === 'PUTIH'),
    D6: parcels.filter(p => p.klaster_ptsl === 'K4.2' || p.is_residu_lampiran5),
    D7: parcels.filter(p => p.is_overlap)
  };
}
