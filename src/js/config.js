// Single Source of Truth loader for public/data/ptsl-config-schema.json
export const LS_KEY = 'sim_ptsl_puldasik_pro_v50';

export const SYMBOL_HEX = {
  UNGU: '#7C3AED',
  HIJAU: '#16A34A',
  PUTIH: '#E2E8F0',
  MERAH: '#DC2626'
};

export const KW_HEX = {
  KW1: '#16A34A',
  KW2: '#2563EB',
  KW3: '#0EA5E9',
  KW4: '#F59E0B',
  KW5: '#EA580C',
  KW6: '#DC2626',
  BARU: '#64748B'
};

export const CLUSTER_HEX = {
  K1: '#16A34A',
  K2: '#EAB308',
  'K3.1': '#F97316',
  'K3.2': '#EA580C',
  'K3.3': '#FB923C',
  'K3.4': '#FDBA74',
  K4: '#2563EB',
  'K4.2': '#7C3AED',
  NONE: '#94A3B8'
};

export const FALLBACK_SCHEMA = {
  schema_version: '3.0.0',
  technical_parameters: {
    kartir_announcement_min_days: 3,
    kartir_announcement_max_days: 7,
    di201b_announcement_days: 14,
    sporadik_announcement_days: 30,
    kkp_mitra_registration_deadline_days_from_spmk: 7,
    building_footprint_min_percent: 60,
    grid_peta_kerja_ha: 36,
    gsd_max_m: 0.12,
    ce90_max_m: 0.40,
    dtm_vertical_max_m: 2.0,
    masdasik_min_members: 10,
    pengakuan_hak_min_years: 20,
    enforce_5_percent_area_tolerance_on_ptsl_realignment: false,
    kkp_realignment_note_template: 'Penataan dilaksanakan pada Pengumpulan Data Fisik PTSL Tahun {year}',
    allow_white_to_green_without_reissuing_pbt: true,
    skb_patok_count: 3,
    skb_meterai_count: 1
  },
  skb_3_menteri_fee_categories: [
    { category: 1, label: 'Kategori I', max_amount_idr: 450000, provinces: ['Papua', 'Papua Barat', 'Maluku', 'Maluku Utara', 'NTT'] },
    { category: 2, label: 'Kategori II', max_amount_idr: 350000, provinces: ['Kepulauan Riau', 'Bangka Belitung', 'Sulawesi Tengah', 'Sulawesi Utara', 'Sulawesi Tenggara', 'NTB'] },
    { category: 3, label: 'Kategori III', max_amount_idr: 250000, provinces: ['Gorontalo', 'Sulawesi Barat', 'Sulawesi Selatan', 'Kalimantan Tengah', 'Kalimantan Barat', 'Sumatera Utara', 'Aceh', 'Sumatera Barat', 'Kalimantan Timur'] },
    { category: 4, label: 'Kategori IV', max_amount_idr: 200000, provinces: ['Riau', 'Jambi', 'Sumatera Selatan', 'Lampung', 'Bengkulu', 'Kalimantan Selatan'] },
    { category: 5, label: 'Kategori V', max_amount_idr: 150000, provinces: ['Jawa (seluruh provinsi)', 'Bali'] }
  ],
  ptsl_workflow_stages: [
    { order: 1, code: 'PERENCANAAN', label: '1. Perencanaan, Peta Telaah & Mitigasi Risiko', owner_role: 'ADMIN_KANTAH' },
    { order: 2, code: 'PENETAPAN_LOKASI', label: '2. Penetapan Lokasi (Penlok Grid 36 Ha, Prioritas 2026 & Cadangan)', owner_role: 'ADMIN_KANTAH' },
    { order: 3, code: 'PERSIAPAN', label: '3. Persiapan Peta Foto/DTM (SLA), Peta Kerja & Mitra KKP (≤7 Hr SPMK)', owner_role: 'SATGAS_FISIK' },
    { order: 4, code: 'PEMBENTUKAN_PANITIA', label: '4. Pembentukan Panitia Ajudikasi, Satgas & Tim MASDASIK (Min. 10 Org)', owner_role: 'ADMIN_KANTAH' },
    { order: 5, code: 'PENYULUHAN', label: '5. Penyuluhan (10 Materi Wajib), GEMAPATAS (3 Patok) & GEMADADIS', owner_role: 'MASDASIK' },
    { order: 6, code: 'PULDADIS_PULDASIK', label: '6. Pengumpulan Data Fisik (termasuk PBT Klarifikasi 3–7 Hr KAK 2026) & Yuridis', owner_role: 'SATGAS_FISIK', min_days: 3, max_days: 7 },
    { order: 7, code: 'PENELITIAN_YURIDIS', label: '7. Penelitian Data Yuridis untuk Pembuktian Hak (DI 201) & Pemadanan NIB–NOP', owner_role: 'SATGAS_YURIDIS' },
    { order: 8, code: 'PENGUMUMAN_DI201B', label: '8. Pengumuman DI 201B (14 Hr Kalender), DI 309 & Pengesahan DI 202', owner_role: 'SATGAS_YURIDIS', duration_calendar_days: 14 },
    { order: 9, code: 'PENETAPAN_HAK', label: '9. Penegasan Konversi, Pengakuan Hak (≥20 Th) & Pemberian Hak (DI 310)', owner_role: 'SATGAS_YURIDIS' },
    { order: 10, code: 'PEMBUKUAN_HAK', label: '10. Pembukuan Hak (BT / BT-el & Daftar Tanah DI 203) + Validasi BT', owner_role: 'ADMIN_KANTAH' },
    { order: 11, code: 'PENERBITAN_SHAT', label: '11. Penerbitan Sertipikat / SHAT-el (TTE) untuk Klaster 1', owner_role: 'ADMIN_KANTAH' },
    { order: 12, code: 'PENDOKUMENTASIAN', label: '12. Pendokumentasian & Penyerahan Hasil Kegiatan (BAST ke Kakan)', owner_role: 'ADMIN_KANTAH' },
    { order: 13, code: 'PELAPORAN', label: '13. Pelaporan Berkala, Laporan Akhir & Desa/Kelurahan Lengkap', owner_role: 'ADMIN_KANTAH' }
  ],
  penyuluhan_10_materi: [
    'Manfaat & tujuan PTSL bagi kepastian hukum hak atas tanah',
    'Tahapan pelaksanaan PTSL (13 tahap) & jadwal kegiatan',
    'Kewajiban pemasangan tanda batas (3 patok) secara Contradictoire Delimitatie',
    'Persyaratan dokumen yuridis (KTP, KK, Alas Hak, SPPT PBB, SPPF)',
    'Peran aktif masyarakat, Penunjuk Batas & Tim MASDASIK',
    'Pengumuman Gambar Kartir (3–7 hari) & DI 201B (14 hari kalender)',
    'Hak mengajukan sanggahan/keberatan (DI 309) & penyelesaiannya',
    'Hasil akhir PTSL (Klaster K1, K2, K3, K4 & Sertipikat-el)',
    'Pembiayaan persiapan SKB 3 Menteri (batas plafon per kategori wilayah)',
    'Kewajiban perpajakan (BPHTB, PPh) & pemadanan NIB–NOP'
  ],
  regulations: [
    { t: 'Permen ATR/BPN No. 6 Tahun 2018', r: '13 tahapan PTSL (Pasal 4 ayat 4), pengumpulan data fisik & yuridis (DI 201), pengumuman DI 201B 14 hari kalender, pengesahan DI 202 (termasuk catatan jika belum lengkap/ada keberatan & surat pemberitahuan gugatan Pengadilan), DI 309, Klaster 1–4 (Pasal 25 & 30), serta Penegasan Konversi/Pengakuan/Pemberian Hak (Pasal 26).' },
    { t: 'PP No. 18 Tahun 2021 & Permen ATR/BPN 3/2023', r: 'Pengumuman sistematik 14 hari kalender vs sporadik 30 hari kalender (Pasal 88 PP 18/2021); pembukuan BT-el dan penerbitan Sertipikat-el sah dengan TTE (Permen 3/2023).' },
    { t: 'Juknis No. 3/Juknis-HK.02/III/2023 & KAK Puldasik TA 2026', r: '13 tahapan (Gambar 1), 7 Daftar Bidang Tanah terpisah, 4 warna batas KKP (Ungu/Hijau/Putih/Merah; Putih→Hijau via BA Lamp. 9), cek luas diluar kewajaran (>7.000 m² di Jawa–Bali & kelurahan luar Jawa–Bali; >5 ha di desa luar Jawa–Bali), validasi BT untuk KW1, serta parameter KAK 2026 (Grid 36 Ha, GSD ≤0,12m, CE90 ≤0,40m, DTM <2m, PBT Klarifikasi 3–7 hari, MASDASIK min. 10 org, tanpa toleransi luas 5%).' },
    { t: 'ND Dirjen SPPR 38/2025 (Penlok TA 2026)', r: 'Prioritas Penlok 2026 pada desa/kelurahan belum pernah Penlok 2017–2025, wajib analisis spasial (overlay hutan/LP2B/PIPPIB/PBB), ketersediaan peta foto, lokasi cadangan, dan paket Map Package (MPK).' },
    { t: 'SEB Integrasi BPHTB & Pemadanan NIB–NOP', r: 'Pemadanan NIB (KKP) dengan NOP (PBB-P2); jika belum padan tetap diproses dengan flag status pemadanan. Kantah menyampaikan Daftar Nominatif peserta PTSL ke Bapenda/BPKAD sebelum penyerahan sertipikat untuk BPHTB terutang, serta Surat Pernyataan Kesediaan Membayar Kekurangan Bayar BPHTB jika BPHTB Nihil belum terverifikasi.' },
    { t: 'SKB 3 Menteri Tahun 2017', r: 'Plafon biaya persiapan Kategori I–V (Rp150.000–Rp450.000): surat pernyataan (Diktum KEEMPAT), 3 patok + 1 meterai (Diktum KELIMA), operasional desa (Diktum KEENAM). Tidak termasuk akta, BPHTB, dan PPh (Diktum KEDELAPAN).' }
  ]
};

export async function loadSchemaConfig() {
  const paths = ['./data/ptsl-config-schema.json', './public/data/ptsl-config-schema.json'];
  for (const p of paths) {
    try {
      const res = await fetch(p);
      if (res.ok) {
        const data = await res.json();
        return { ...FALLBACK_SCHEMA, ...data };
      }
    } catch (_) {}
  }
  return FALLBACK_SCHEMA;
}
