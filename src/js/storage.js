// Offline-First State Persistence (LocalStorage) + Optional Supabase Cloud Connector
import { LS_KEY } from './config.js';
import { applyRegulatoryRules } from './rules-engine.js';

const CLOUD_CFG_KEY = 'sim_ptsl_supabase_cfg_v50';

export function createSeedState() {
  const today = new Date().toISOString().slice(0, 10);
  const d14 = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const d5 = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

  const puldadis = [
    {
      id: 'pd-001', kode_berkas: 'PLD-2026-001', mode_input: 'WAWANCARA',
      nama_pemohon: 'Warga Contoh A', nik_pemohon: '7172010101850001', jenis_subjek: 'WNI',
      tempat_tgl_lahir: 'Bitung, 01-01-1985 / Wiraswasta', no_hp: '081234560001',
      alamat_domisili: 'Lingkungan II, Kel. Girian',
      nama_penunjuk_batas: 'Warga Contoh A', nik_penunjuk_batas: '7172010101850001',
      hubungan_penunjuk_batas: 'Pemohon Sendiri', no_surat_kuasa: '',
      desa_kelurahan: 'Kelurahan Girian', kecamatan: 'Girian',
      nop_pbb: '71.72.010.001.001-0101.0', status_pemadanan_nop: 'PADAN',
      luas_tertulis_m2: 240, status_bphtb: 'NIHIL', bersedia_ttd_bphtb_terhutang: true,
      status_awal_tanah: 'BELUM_TERDAFTAR', status_objek_khusus: 'NORMAL', nomor_hak_lama: '',
      alas_hak_jenis: 'Akta Jual Beli (AJB)', alas_hak_nomor: 'AJB 14/2019',
      lama_penguasaan_tahun: 7, jenis_penetapan_hak: 'KONVERSI_HM',
      batas_utara: 'Jalan', batas_selatan: 'Bpk. Hendra', batas_timur: 'Ibu Santi', batas_barat: 'Saluran',
      saksi_1: 'Bpk. Hendra (Ketua RT 02)', saksi_2: 'Ibu Santi (Tetangga Timur)',
      chk_ktp: true, chk_kk: true, chk_sppt: true, chk_alas_hak: true, chk_pernyataan_fisik: true, chk_foto_patok: true,
      pernyataan_tidak_sengketa: true, pernyataan_bukan_aset_pemerintah: true,
      signature_data_url: '', status_puldadis: 'LENGKAP'
    },
    {
      id: 'pd-002', kode_berkas: 'PLD-2026-002', mode_input: 'WAWANCARA',
      nama_pemohon: 'Warga Contoh B', nik_pemohon: '7172010202820002', jenis_subjek: 'WNI',
      tempat_tgl_lahir: 'Manado, 02-02-1982 / Petani', no_hp: '081234560002',
      alamat_domisili: 'Lingkungan III, Kel. Girian',
      nama_penunjuk_batas: 'Bpk. Yusuf', nik_penunjuk_batas: '7172010505780009',
      hubungan_penunjuk_batas: 'Keluarga', no_surat_kuasa: 'SK-02/2026',
      desa_kelurahan: 'Kelurahan Girian', kecamatan: 'Girian',
      nop_pbb: '71.72.010.001.002-0045.0', status_pemadanan_nop: 'BELUM_PADAN',
      luas_tertulis_m2: 300, status_bphtb: 'BELUM_VERIFIKASI', bersedia_ttd_bphtb_terhutang: true,
      status_awal_tanah: 'SUDAH_SERTIPIKAT', status_objek_khusus: 'NORMAL', nomor_hak_lama: 'HM 00045',
      alas_hak_jenis: 'Sertipikat Analog / Lama', alas_hak_nomor: 'HM 00045/1996',
      lama_penguasaan_tahun: 30, jenis_penetapan_hak: 'TIDAK_DITETAPKAN',
      batas_utara: 'Kebun', batas_selatan: 'Jalan', batas_timur: 'Bpk. Yusuf', batas_barat: 'Warga A',
      saksi_1: 'Bpk. Yusuf', saksi_2: 'Bpk. Arman',
      chk_ktp: true, chk_kk: true, chk_sppt: false, chk_alas_hak: true, chk_pernyataan_fisik: true, chk_foto_patok: false,
      pernyataan_tidak_sengketa: true, pernyataan_bukan_aset_pemerintah: true,
      signature_data_url: '', status_puldadis: 'DRAFT'
    },
    {
      id: 'pd-003', kode_berkas: 'PLD-2026-003', mode_input: 'MANDIRI_WARGA',
      nama_pemohon: 'Warga Contoh C', nik_pemohon: '7172010303900003', jenis_subjek: 'WNI',
      tempat_tgl_lahir: 'Bitung, 03-03-1990 / Karyawan', no_hp: '081234560003',
      alamat_domisili: 'Lingkungan I, Kel. Girian',
      nama_penunjuk_batas: 'Warga Contoh C', nik_penunjuk_batas: '7172010303900003',
      hubungan_penunjuk_batas: 'Pemohon Sendiri', no_surat_kuasa: '',
      desa_kelurahan: 'Kelurahan Girian', kecamatan: 'Girian',
      nop_pbb: '71.72.010.002.003-0215.0', status_pemadanan_nop: 'PADAN',
      luas_tertulis_m2: 185, status_bphtb: 'TERHUTANG', bersedia_ttd_bphtb_terhutang: true,
      status_awal_tanah: 'BELUM_TERDAFTAR', status_objek_khusus: 'NORMAL', nomor_hak_lama: '',
      alas_hak_jenis: 'Surat Keterangan Tanah (SKT)', alas_hak_nomor: 'SKT 09/2020',
      lama_penguasaan_tahun: 22, jenis_penetapan_hak: 'PENGAKUAN_HAK',
      batas_utara: 'Warga B', batas_selatan: 'Jalan', batas_timur: 'Warga D', batas_barat: 'Jalan',
      saksi_1: 'Kepala Lingkungan I', saksi_2: 'Bpk. Daud',
      chk_ktp: true, chk_kk: true, chk_sppt: true, chk_alas_hak: true, chk_pernyataan_fisik: true, chk_foto_patok: true,
      pernyataan_tidak_sengketa: true, pernyataan_bukan_aset_pemerintah: true,
      signature_data_url: '', status_puldadis: 'LENGKAP'
    }
  ];

  const rawParcels = [
    {
      id: 'pl-001', puldadis_id: 'pd-001', nib: '23.07.01.02.00101', tahap_workflow: 'PENETAPAN_HAK',
      luas_ukur_m2: 245.5, keliling_m: 64.2, penggunaan_tanah_iippbt: 'Permukiman',
      metode_ukur: 'FOTOGRAMETRIS', tdt_ref: 'CORS-BTG01', perbaikan_alasan: 'NORMAL', is_fasos: false,
      boundary_symbol_color: 'HIJAU', kw_status: 'BARU', klaster_ptsl: 'K1',
      peta_pendaftaran_valid: true, su_spasial_di_kkp: true, su_tekstual_di_kkp: true, bt_valid_di_kkp: true, tanpa_anggaran_shat: false, dse_siap: true,
      ba_penataan_fisik_nomor: '', ba_persetujuan_batas_uploaded: true, catatan_penataan_kkp: '',
      is_overlap: false, is_residu_lampiran5: false, kartir_respon_warga: 'SETUJU',
      klarifikasi_kartir_mulai: today, klarifikasi_kartir_selesai: d5,
      pengumuman_mulai: today, pengumuman_selesai: d14, di202_disahkan: true, di202_catatan: '',
      photo_geotag_url: '',
      coords: [[1.44085, 125.12755], [1.44110, 125.12755], [1.44110, 125.12785], [1.44085, 125.12785]]
    },
    {
      id: 'pl-002', puldadis_id: 'pd-002', nib: '', tahap_workflow: 'PULDADIS_PULDASIK',
      luas_ukur_m2: 318.0, keliling_m: 72.1, penggunaan_tanah_iippbt: 'Kebun Campuran',
      metode_ukur: 'KOMBINASI', tdt_ref: 'TDT-03', perbaikan_alasan: 'TIDAK_SESUAI_SU', is_fasos: false,
      boundary_symbol_color: 'UNGU', kw_status: 'KW6', klaster_ptsl: 'K4',
      peta_pendaftaran_valid: false, su_spasial_di_kkp: false, su_tekstual_di_kkp: false, bt_valid_di_kkp: false, tanpa_anggaran_shat: false, dse_siap: false,
      ba_penataan_fisik_nomor: '', ba_persetujuan_batas_uploaded: false, catatan_penataan_kkp: '',
      is_overlap: false, is_residu_lampiran5: false, kartir_respon_warga: 'MENUNGGU',
      klarifikasi_kartir_mulai: today, klarifikasi_kartir_selesai: d5,
      pengumuman_mulai: today, pengumuman_selesai: d14, di202_disahkan: false, di202_catatan: '',
      photo_geotag_url: '',
      coords: [[1.44085, 125.12795], [1.44110, 125.12795], [1.44110, 125.12828], [1.44085, 125.12828]]
    },
    {
      id: 'pl-003', puldadis_id: 'pd-003', nib: '23.07.01.02.00215', tahap_workflow: 'PULDADIS_PULDASIK',
      luas_ukur_m2: 192.4, keliling_m: 56.0, penggunaan_tanah_iippbt: 'Rumah Tinggal',
      metode_ukur: 'FOTOGRAMETRIS', tdt_ref: 'CORS-BTG01', perbaikan_alasan: 'NORMAL', is_fasos: false,
      boundary_symbol_color: 'PUTIH', kw_status: 'BARU', klaster_ptsl: 'NONE',
      peta_pendaftaran_valid: true, su_spasial_di_kkp: true, su_tekstual_di_kkp: true, bt_valid_di_kkp: true, tanpa_anggaran_shat: false, dse_siap: false,
      ba_penataan_fisik_nomor: '', ba_persetujuan_batas_uploaded: false, catatan_penataan_kkp: '',
      is_overlap: false, is_residu_lampiran5: false, kartir_respon_warga: 'MENUNGGU',
      klarifikasi_kartir_mulai: today, klarifikasi_kartir_selesai: d5,
      pengumuman_mulai: today, pengumuman_selesai: d14, di202_disahkan: false, di202_catatan: '',
      photo_geotag_url: '',
      coords: [[1.44052, 125.12755], [1.44078, 125.12755], [1.44078, 125.12785], [1.44052, 125.12785]]
    }
  ];

  const parcels = rawParcels.map(p => applyRegulatoryRules(p, puldadis.find(d => d.id === p.puldadis_id), [], 2026));

  return {
    mapMode: 'symbol',
    role: 'SATGAS_FISIK',
    village: {
      nama_desa: 'Kelurahan Girian',
      kecamatan: 'Girian',
      total_bangunan_estimasi: 120,
      tapak_bangunan_terdeteksi: 78,
      spmk_days: 5,
      gsd_m: 0.08,
      ce90_m: 0.25,
      dtm_v_m: 1.2,
      belum_penlok_2017_2025: true,
      overlay_spasial_lengkap: true,
      lokasi_cadangan: 'Kelurahan Girian Permai (Cadangan)',
      masdasik_count: 10,
      penyuluhan_checked: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
      workflow_stage_done: 6
    },
    docConfig: {
      kantah: 'KANTOR PERTANAHAN KOTA BITUNG',
      alamat: 'Jl. Sam Ratulangi, Kota Bitung, Sulawesi Utara',
      sk_penlok: 'No. 01/SK-71.72/I/2026',
      tahun: '2026',
      ketua_panitia: 'Ketua Panitia Ajudikasi PTSL (NIP. ........................)',
      waka_fisik: 'Wakil Ketua Bidang Fisik (NIP. ........................)',
      waka_yuridis: 'Wakil Ketua Bidang Yuridis (NIP. ........................)',
      lurah_kades: 'Lurah Kelurahan Girian'
    },
    puldadis,
    parcels,
    objections: []
  };
}

export function loadLocalState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const seed = createSeedState();
      return {
        ...seed,
        ...parsed,
        village: { ...seed.village, ...(parsed.village || {}) },
        docConfig: { ...seed.docConfig, ...(parsed.docConfig || {}) }
      };
    }
  } catch (_) {}
  return createSeedState();
}

export function saveLocalState(state) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
    return true;
  } catch (_) {
    return false;
  }
}

export function getSupabaseConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(CLOUD_CFG_KEY) || '{}');
    const envUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) || '';
    const envKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) || '';
    return {
      url: saved.url || envUrl || '',
      anonKey: saved.anonKey || envKey || ''
    };
  } catch (_) {
    return { url: '', anonKey: '' };
  }
}

export function saveSupabaseConfig(url, anonKey) {
  localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify({ url: (url || '').trim(), anonKey: (anonKey || '').trim() }));
}

export async function syncStateToSupabase(state) {
  const cfg = getSupabaseConfig();
  if (!cfg.url || !cfg.anonKey || cfg.url.includes('YOUR_PROJECT')) {
    return { ok: false, message: 'Konfigurasi VITE_SUPABASE_URL & ANON_KEY belum diisi.' };
  }
  try {
    const headers = {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${cfg.anonKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal'
    };
    const payload = state.puldadis.map(r => ({
      kode_berkas: r.kode_berkas,
      mode_input: r.mode_input || 'WAWANCARA',
      nama_pemohon: r.nama_pemohon,
      nik_pemohon: r.nik_pemohon,
      jenis_subjek: r.jenis_subjek || 'WNI',
      tempat_tgl_lahir: r.tempat_tgl_lahir || null,
      no_hp: r.no_hp || null,
      alamat_domisili: r.alamat_domisili || null,
      nama_penunjuk_batas: r.nama_penunjuk_batas || null,
      nik_penunjuk_batas: r.nik_penunjuk_batas || null,
      hubungan_penunjuk_batas: r.hubungan_penunjuk_batas || null,
      no_surat_kuasa: r.no_surat_kuasa || null,
      desa_kelurahan: r.desa_kelurahan,
      kecamatan: r.kecamatan || null,
      nop_pbb: r.nop_pbb || null,
      status_pemadanan_nop: r.status_pemadanan_nop || 'BELUM_PADAN',
      luas_tertulis_m2: r.luas_tertulis_m2 || 0,
      status_bphtb: r.status_bphtb || 'BELUM_VERIFIKASI',
      bersedia_ttd_bphtb_terhutang: r.bersedia_ttd_bphtb_terhutang !== false,
      status_awal_tanah: r.status_awal_tanah || 'BELUM_TERDAFTAR',
      status_objek_khusus: r.status_objek_khusus || 'NORMAL',
      nomor_hak_lama: r.nomor_hak_lama || null,
      alas_hak_jenis: r.alas_hak_jenis,
      alas_hak_nomor: r.alas_hak_nomor || null,
      lama_penguasaan_tahun: r.lama_penguasaan_tahun || 0,
      jenis_penetapan_hak: r.jenis_penetapan_hak || 'KONVERSI_HM',
      batas_utara: r.batas_utara || null,
      batas_selatan: r.batas_selatan || null,
      batas_timur: r.batas_timur || null,
      batas_barat: r.batas_barat || null,
      saksi_1: r.saksi_1 || null,
      saksi_2: r.saksi_2 || null,
      chk_ktp: !!r.chk_ktp,
      chk_kk: !!r.chk_kk,
      chk_sppt: !!r.chk_sppt,
      chk_alas_hak: !!r.chk_alas_hak,
      chk_pernyataan_fisik: !!r.chk_pernyataan_fisik,
      chk_foto_patok: !!r.chk_foto_patok,
      pernyataan_tidak_sengketa: !!r.pernyataan_tidak_sengketa,
      pernyataan_bukan_aset_pemerintah: !!r.pernyataan_bukan_aset_pemerintah,
      status_puldadis: r.status_puldadis || 'DRAFT'
    }));

    const res = await fetch(`${cfg.url.replace(/\/$/, '')}/rest/v1/puldadis_submissions?on_conflict=kode_berkas`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, message: `Supabase HTTP ${res.status}: ${txt.slice(0, 140)}` };
    }
    return { ok: true, message: `${payload.length} berkas Puldadis berhasil disinkronkan ke Supabase Cloud.` };
  } catch (err) {
    return { ok: false, message: `Gagal terhubung ke Supabase: ${err.message}` };
  }
}
