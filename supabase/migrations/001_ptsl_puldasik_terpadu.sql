-- =============================================================================
-- SIM-PTSL Puldasik Terpadu v5.0 (AUDITED) — PostgreSQL + PostGIS (Supabase)
-- Perbaikan Audit:
--   1. Seluruh kolom frontend (metode_ukur, tdt_ref, perbaikan_alasan, is_fasos,
--      photo_geotag_url, signature_data_url, SLA GSD/CE90/DTM, tahap_workflow,
--      jenis_subjek, status_objek_khusus, pemadanan NOP, saksi, penetapan hak)
--      telah disinkronkan 100%.
--   2. Celah Privasi/RLS ditutup: public.puldadis_submissions TIDAK lagi terbuka
--      ke publik (mencegah kebocoran NIK/HP/Alamat sesuai UU PDP 27/2022).
--      Akses publik diarahkan ke View aman `v_public_pengumuman_di201b` (NIK masked).
--   3. Trigger PostGIS otomatis menghitung Luas/Keliling Geodesic, deteksi
--      True Spatial Overlap (ST_Intersects & NOT ST_Touches), Auto-Klaster
--      (K1/K2/K3.1/K3.2/K4/K4.2), dan Upgrade KW 2-6 -> KW 1.
-- =============================================================================

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- 1. Tabel Desa / Kelurahan (Lokasi Penlok PTSL & Perencanaan TA 2026)
create table if not exists public.villages (
  id uuid primary key default gen_random_uuid(),
  kode_wilayah varchar(15) unique not null,
  nama_desa varchar(120) not null,
  kecamatan varchar(120) not null,
  kabupaten_kota varchar(120) not null,
  provinsi varchar(120) not null,
  kategori_skb_biaya int not null check (kategori_skb_biaya between 1 and 5),
  tahun_penlok int not null default 2026,
  sk_penlok_nomor varchar(80),
  belum_penlok_2017_2025 boolean not null default true, -- ND Dirjen SPPR 38/2025
  is_lokasi_cadangan boolean not null default false,
  overlay_spasial_lengkap boolean not null default false, -- Hutan, PBB, LP2B, PIPPIB
  spmk_date date,
  kkp_partner_registered_date date, -- wajib <= 7 hari kalender sejak SPMK
  total_bangunan_estimasi int not null default 0 check (total_bangunan_estimasi >= 0),
  tapak_bangunan_terdeteksi int not null default 0 check (tapak_bangunan_terdeteksi >= 0), -- target >= 60%
  gsd_m numeric(6,3) default 0.08 check (gsd_m > 0),
  ce90_m numeric(6,3) default 0.25 check (ce90_m > 0),
  dtm_v_m numeric(6,3) default 1.20 check (dtm_v_m > 0),
  peta_foto_dtm_approved boolean not null default false,
  penyuluhan_materi_done int not null default 0 check (penyuluhan_materi_done between 0 and 10),
  masdasik_count int not null default 10 check (masdasik_count >= 0), -- minimal 10 orang (KAK 2026)
  status_desa_lengkap varchar(30) not null default 'PROSES'
    check (status_desa_lengkap in ('PROSES', 'SIAP_DEKLARASI', 'LENGKAP')),
  boundary geometry(MultiPolygon, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabel Berkas Puldadis Digital (DI 201, SPPF SKB 3M, Subjek/Objek Pasal 30 & BPHTB)
create table if not exists public.puldadis_submissions (
  id uuid primary key default gen_random_uuid(),
  village_id uuid references public.villages(id) on delete set null,
  kode_berkas varchar(30) unique not null,
  mode_input varchar(20) not null default 'WAWANCARA'
    check (mode_input in ('MANDIRI_WARGA', 'WAWANCARA')),
  nama_pemohon varchar(150) not null,
  nik_pemohon varchar(16) not null check (nik_pemohon ~ '^[0-9]{16}$'),
  jenis_subjek varchar(30) not null default 'WNI'
    check (jenis_subjek in ('WNI', 'WNA', 'BUMN_BUMD_BHMN', 'BADAN_HUKUM_SWASTA', 'TIDAK_DIKETAHUI', 'MENOLAK_PTSL')),
  tempat_tgl_lahir varchar(100),
  pekerjaan varchar(80),
  no_hp varchar(25),
  alamat_domisili text,
  nama_penunjuk_batas varchar(150),
  nik_penunjuk_batas varchar(16),
  hubungan_penunjuk_batas varchar(60),
  no_surat_kuasa varchar(80), -- wajib bila diwakilkan pada DI 201
  desa_kelurahan varchar(120) not null,
  kecamatan varchar(120),
  rt_rw varchar(20),
  nop_pbb varchar(35),
  status_pemadanan_nop varchar(20) not null default 'BELUM_PADAN'
    check (status_pemadanan_nop in ('PADAN', 'BELUM_PADAN', 'TIDAK_ADA_NOP')),
  luas_tertulis_m2 numeric(12,2) check (luas_tertulis_m2 is null or luas_tertulis_m2 >= 0),
  status_bphtb varchar(30) not null default 'BELUM_VERIFIKASI'
    check (status_bphtb in ('BELUM_VERIFIKASI', 'NIHIL', 'NIHIL_BELUM_VERIFIKASI', 'TERHUTANG', 'LUNAS', 'BEBAS_PAJAK')),
  bersedia_ttd_bphtb_terhutang boolean not null default true,
  status_awal_tanah varchar(30) not null default 'BELUM_TERDAFTAR'
    check (status_awal_tanah in ('BELUM_TERDAFTAR', 'SUDAH_SERTIPIKAT')),
  status_objek_khusus varchar(30) not null default 'NORMAL'
    check (status_objek_khusus in (
      'NORMAL', 'PIPPIB', 'P3MB', 'PRK5', 'ABMAT', 'RUMAH_GOL_III',
      'TANAH_ULAYAT', 'NASIONALISASI', 'TANAH_KOTAPRAJA', 'KONSOLIDASI_TANAH',
      'ABSENTE', 'KELEBIHAN_MAKSIMUM', 'KAWASAN_HUTAN', 'ASET_PEMERINTAH'
    )),
  nomor_hak_lama varchar(50),
  alas_hak_jenis varchar(100) not null,
  alas_hak_nomor varchar(80),
  asal_perolehan varchar(60) not null default 'Jual Beli',
  tahun_kuasa int,
  lama_penguasaan_tahun int default 0 check (lama_penguasaan_tahun >= 0),
  jenis_penetapan_hak varchar(30) not null default 'KONVERSI_HM'
    check (jenis_penetapan_hak in ('KONVERSI_HM', 'PENGAKUAN_HAK', 'PEMBERIAN_HAK', 'TIDAK_DITETAPKAN')),
  riwayat_singkat text,
  batas_utara varchar(120),
  batas_selatan varchar(120),
  batas_timur varchar(120),
  batas_barat varchar(120),
  saksi_1 varchar(120),
  saksi_2 varchar(120),
  chk_ktp boolean not null default false,
  chk_kk boolean not null default false,
  chk_sppt boolean not null default false,
  chk_alas_hak boolean not null default false,
  chk_pernyataan_fisik boolean not null default false,
  chk_foto_patok boolean not null default false,
  pernyataan_tidak_sengketa boolean not null default false,
  pernyataan_bukan_aset_pemerintah boolean not null default false,
  signature_data_url text,
  status_puldadis varchar(20) not null default 'DRAFT'
    check (status_puldadis in ('DRAFT', 'LENGKAP', 'TERVERIFIKASI')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Tabel Utama Poligon Puldasik (Fisik, 13 Tahap, KW 1–6, Klaster, Kartir & DI 201B)
create table if not exists public.puldasik_parcels (
  id uuid primary key default gen_random_uuid(),
  village_id uuid references public.villages(id) on delete set null,
  puldadis_id uuid references public.puldadis_submissions(id) on delete set null,
  nib varchar(30),
  tahap_workflow varchar(30) not null default 'PULDADIS_PULDASIK'
    check (tahap_workflow in (
      'PERENCANAAN','PENETAPAN_LOKASI','PERSIAPAN','PEMBENTUKAN_PANITIA','PENYULUHAN',
      'PULDADIS_PULDASIK','PENELITIAN_YURIDIS','PENGUMUMAN_DI201B',
      'PENETAPAN_HAK','PEMBUKUAN_HAK','PENERBITAN_SHAT','PENDOKUMENTASIAN','PELAPORAN'
    )),
  luas_ukur_m2 numeric(12,2) not null default 0 check (luas_ukur_m2 >= 0),
  keliling_m numeric(12,2) not null default 0 check (keliling_m >= 0),
  penggunaan_tanah_iippbt varchar(100) not null default 'Permukiman',
  pemanfaatan_tanah_iippbt varchar(100),
  metode_ukur varchar(25) not null default 'FOTOGRAMETRIS'
    check (metode_ukur in ('FOTOGRAMETRIS', 'SUPLESI', 'GNSS_RTK', 'KOMBINASI')),
  tdt_ref varchar(80),
  perbaikan_alasan varchar(30) not null default 'NORMAL'
    check (perbaikan_alasan in ('NORMAL', 'TOPOGRAFI', 'TIDAK_SESUAI_SU', 'BIDANG_SERAGAM', 'OVERLAP', 'LOKALISIR', 'LUAR_DESA')),
  is_fasos boolean not null default false,
  photo_geotag_url text,
  -- Simbolisasi 4 Warna Batas KKP & KW
  boundary_symbol_color varchar(10) not null default 'PUTIH'
    check (boundary_symbol_color in ('UNGU', 'HIJAU', 'PUTIH', 'MERAH')),
  kw_status varchar(10) not null default 'BARU'
    check (kw_status in ('KW1', 'KW2', 'KW3', 'KW4', 'KW5', 'KW6', 'BARU')),
  klaster_ptsl varchar(10) not null default 'NONE'
    check (klaster_ptsl in ('K1', 'K2', 'K3.1', 'K3.2', 'K3.3', 'K3.4', 'K4', 'K4.2', 'NONE')),
  -- Validasi KKP untuk upgrade KW 2-6 -> KW 1 (termasuk Validasi BT - Juknis 3/2023 hal. 2 & 73)
  peta_pendaftaran_valid boolean not null default false,
  su_spasial_di_kkp boolean not null default false,
  su_tekstual_di_kkp boolean not null default false,
  bt_valid_di_kkp boolean not null default false,
  tanpa_anggaran_shat boolean not null default false,
  dse_siap boolean not null default false,
  -- Penataan Tanpa Toleransi Luas 5% (KAK 2026)
  ba_penataan_fisik_nomor varchar(80),
  ba_persetujuan_batas_uploaded boolean not null default false,
  catatan_penataan_kkp text,
  is_overlap boolean not null default false,
  is_residu_lampiran5 boolean not null default false,
  -- Pengumuman Gambar Kartir (3-7 hari) & DI 201B (14 hari)
  kartir_respon_warga varchar(20) not null default 'MENUNGGU'
    check (kartir_respon_warga in ('MENUNGGU', 'SETUJU', 'TIDAK_SETUJU')),
  klarifikasi_kartir_mulai date,
  klarifikasi_kartir_selesai date,
  pengumuman_mulai date,
  pengumuman_selesai date,
  di202_disahkan boolean not null default false,
  di202_catatan text, -- Pasal 24 ayat (6) Permen 6/2018
  geom geometry(Polygon, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_kartir_3_7 check (
    klarifikasi_kartir_mulai is null or klarifikasi_kartir_selesai is null
    or (klarifikasi_kartir_selesai - klarifikasi_kartir_mulai between 3 and 7)
  ),
  constraint chk_di201b_14 check (
    pengumuman_mulai is null or pengumuman_selesai is null
    or (pengumuman_selesai - pengumuman_mulai >= 14)
  )
);

-- 4. Tabel Keberatan (Gambar Kartir Tidak Setuju & DI 309)
create table if not exists public.objections_di309 (
  id uuid primary key default gen_random_uuid(),
  parcel_id uuid not null references public.puldasik_parcels(id) on delete cascade,
  jenis_pengajuan varchar(30) not null default 'DI_309'
    check (jenis_pengajuan in ('KARTIR_TIDAK_SETUJU', 'DI_309')),
  nama_penggugat varchar(150) not null,
  uraian_keberatan text not null,
  surat_pemberitahuan_pengadilan boolean not null default false, -- Pasal 24 ayat (7)
  status varchar(30) not null default 'TERCATAT'
    check (status in ('TERCATAT', 'MEDIASI', 'SELESAI', 'BERLANJUT_K2')),
  created_at timestamptz not null default now()
);

-- Indeks Spasial & Query
create index if not exists idx_puldasik_geom on public.puldasik_parcels using gist (geom);
create index if not exists idx_puldasik_kw on public.puldasik_parcels (kw_status);
create index if not exists idx_puldasik_klaster on public.puldasik_parcels (klaster_ptsl);
create index if not exists idx_puldasik_color on public.puldasik_parcels (boundary_symbol_color);
create index if not exists idx_puldasik_stage on public.puldasik_parcels (tahap_workflow);
create index if not exists idx_puldadis_kode on public.puldadis_submissions (kode_berkas);
create index if not exists idx_puldadis_nop on public.puldadis_submissions (nop_pbb);

-- Trigger Otomatis Aturan Bisnis Puldasik, PostGIS Overlap & Auto-Klaster
create or replace function public.fn_enforce_puldasik_terpadu()
returns trigger language plpgsql as $$
declare
  v_pd record;
  v_has_overlap boolean := false;
begin
  new.updated_at := now();

  -- 1. PUTIH -> HIJAU via BA Persetujuan Penunjuk Batas (Lamp. 9 Juknis 2023) tanpa PBT ulang;
  --    MERAH (sengketa/K2) wajib melalui mediasi DI 200 / putusan inkracht.
  if new.ba_persetujuan_batas_uploaded = true and new.boundary_symbol_color = 'PUTIH' then
    new.boundary_symbol_color := 'HIJAU';
  end if;

  -- 2. Auto-catatan penataan wajib KKP (tanpa batas toleransi luas 5%)
  if new.ba_penataan_fisik_nomor is not null
     and length(trim(new.ba_penataan_fisik_nomor)) > 0
     and (new.catatan_penataan_kkp is null or length(trim(new.catatan_penataan_kkp)) = 0) then
    new.catatan_penataan_kkp := 'Penataan dilaksanakan pada Pengumpulan Data Fisik PTSL Tahun ' || extract(year from now())::int;
  end if;

  -- 3. Auto-upgrade KW 2-6 -> KW 1 bila Peta + SU Spasial + SU Tekstual + Validasi BT lengkap
  if new.kw_status in ('KW2','KW3','KW4','KW5','KW6')
     and new.peta_pendaftaran_valid = true
     and new.su_spasial_di_kkp = true
     and new.su_tekstual_di_kkp = true
     and new.bt_valid_di_kkp = true then
    new.kw_status := 'KW1';
    new.is_residu_lampiran5 := false;
  end if;

  -- 4. Auto-hitung luas, keliling geodesic & True PostGIS Overlap (bukan sekadar BBOX)
  if new.geom is not null then
    new.luas_ukur_m2 := round(ST_Area(new.geom::geography)::numeric, 2);
    new.keliling_m := round(ST_Perimeter(new.geom::geography)::numeric, 2);

    select exists(
      select 1 from public.puldasik_parcels p
      where p.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
        and p.geom is not null
        and ST_Intersects(p.geom, new.geom)
        and not ST_Touches(p.geom, new.geom)
        and ST_Area(ST_Intersection(p.geom, new.geom)::geography) > 0.25
    ) into v_has_overlap;
    new.is_overlap := v_has_overlap;
  end if;

  -- 5. Validasi Auto-Klaster berbasis Puldadis (Pasal 25 & 30 Permen 6/2018)
  if new.puldadis_id is not null then
    select * into v_pd from public.puldadis_submissions where id = new.puldadis_id;
    if found then
      if v_pd.status_awal_tanah = 'SUDAH_SERTIPIKAT' then
        new.klaster_ptsl := case when new.is_residu_lampiran5 then 'K4.2' else 'K4' end;
        new.boundary_symbol_color := 'UNGU';
      elsif new.is_overlap or new.boundary_symbol_color = 'MERAH' or v_pd.pernyataan_tidak_sengketa = false then
        new.klaster_ptsl := 'K2';
      elsif v_pd.jenis_subjek = 'MENOLAK_PTSL' then
        new.klaster_ptsl := 'K3.4';
      elsif new.tanpa_anggaran_shat = true then
        new.klaster_ptsl := 'K3.3';
      elsif v_pd.jenis_subjek <> 'WNI'
            or v_pd.status_objek_khusus in ('P3MB','PRK5','ABMAT','RUMAH_GOL_III','TANAH_ULAYAT','NASIONALISASI','TANAH_KOTAPRAJA','KONSOLIDASI_TANAH','KAWASAN_HUTAN','ASET_PEMERINTAH')
            or v_pd.pernyataan_bukan_aset_pemerintah = false
            or v_pd.status_puldadis = 'DRAFT' then
        new.klaster_ptsl := 'K3.2';
      elsif v_pd.status_objek_khusus = 'PIPPIB' or v_pd.bersedia_ttd_bphtb_terhutang = false then
        new.klaster_ptsl := 'K3.1';
      elsif new.boundary_symbol_color = 'PUTIH' then
        new.klaster_ptsl := 'NONE';
      else
        new.klaster_ptsl := 'K1';
      end if;
    end if;
  end if;

  -- 6. Guard DSE/Sertipikat-el: hanya boleh siap bila K1, bukan Putih & DI 202 sudah disahkan
  if new.klaster_ptsl <> 'K1' or new.di202_disahkan = false or new.boundary_symbol_color = 'PUTIH' then
    new.dse_siap := false;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_puldasik_terpadu on public.puldasik_parcels;
create trigger trg_enforce_puldasik_terpadu
before insert or update on public.puldasik_parcels
for each row execute function public.fn_enforce_puldasik_terpadu();

-- View Aman untuk Pengumuman Publik (Masyarakat) — NIK di-masking sesuai UU PDP 27/2022
create or replace view public.v_public_pengumuman_di201b as
select
  f.id as parcel_id,
  p.kode_berkas,
  f.nib,
  p.nama_pemohon,
  left(p.nik_pemohon, 6) || '******' || right(p.nik_pemohon, 4) as nik_masked,
  p.desa_kelurahan,
  p.kecamatan,
  f.luas_ukur_m2,
  f.penggunaan_tanah_iippbt,
  f.boundary_symbol_color,
  f.kw_status,
  f.klaster_ptsl,
  f.tahap_workflow,
  f.kartir_respon_warga,
  f.klarifikasi_kartir_mulai,
  f.klarifikasi_kartir_selesai,
  f.pengumuman_mulai,
  f.pengumuman_selesai,
  f.di202_disahkan,
  f.geom
from public.puldasik_parcels f
left join public.puldadis_submissions p on p.id = f.puldadis_id;

-- View Ringkasan Kesiapan Desa Lengkap (7 Daftar Puldasik & KPI)
create or replace view public.v_desa_lengkap_summary as
select
  v.id as village_id,
  v.nama_desa,
  v.kabupaten_kota,
  case when v.total_bangunan_estimasi > 0
    then round((v.tapak_bangunan_terdeteksi::numeric / v.total_bangunan_estimasi::numeric) * 100, 1)
    else 0 end as persentase_tapak_bangunan,
  count(f.id) as d1_total_poligon,
  count(f.id) filter (where f.kw_status in ('KW1','KW2','KW3') or f.klaster_ptsl in ('K2','K3.1','K3.2','K3.3','K3.4')) as d2_kw13_k2k3,
  count(f.id) filter (where f.kw_status in ('KW4','KW5','KW6')) as d3_kw456_k4,
  count(f.id) filter (where f.kw_status = 'BARU' and f.boundary_symbol_color = 'HIJAU') as d4_baru_hijau,
  count(f.id) filter (where f.kw_status = 'BARU' and f.boundary_symbol_color = 'PUTIH') as d5_baru_putih,
  count(f.id) filter (where f.klaster_ptsl = 'K4.2' or f.is_residu_lampiran5 = true) as d6_residu_k42,
  count(f.id) filter (where f.is_overlap = true) as d7_jumlah_overlap,
  count(f.id) filter (where f.dse_siap = true) as jumlah_dse_siap
from public.villages v
left join public.puldasik_parcels f on f.village_id = v.id
group by v.id;

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) — KETAT & SESUAI UU PDP 27/2022
-- =============================================================================
alter table public.villages enable row level security;
alter table public.puldadis_submissions enable row level security;
alter table public.puldasik_parcels enable row level security;
alter table public.objections_di309 enable row level security;

-- Villages: Publik boleh baca daftar desa Penlok, hanya petugas login boleh ubah
drop policy if exists "Public read villages" on public.villages;
create policy "Public read villages" on public.villages for select using (true);
drop policy if exists "Staff manage villages" on public.villages;
create policy "Staff manage villages" on public.villages for all using (auth.role() = 'authenticated');

-- Puldadis: Masyarakat boleh INSERT pengajuan mandiri; SELECT/UPDATE/DELETE HANYA petugas terautentikasi!
-- (Masyarakat melihat pengumuman melalui view `v_public_pengumuman_di201b` dengan NIK ter-masking)
drop policy if exists "Public read puldadis" on public.puldadis_submissions;
drop policy if exists "Public insert puldadis" on public.puldadis_submissions;
create policy "Public insert puldadis" on public.puldadis_submissions for insert with check (mode_input = 'MANDIRI_WARGA');
drop policy if exists "Staff manage puldadis" on public.puldadis_submissions;
create policy "Staff manage puldadis" on public.puldadis_submissions for all using (auth.role() = 'authenticated');

-- Puldasik: Publik boleh baca peta bidang/status, hanya petugas login boleh kelola
drop policy if exists "Public read puldasik" on public.puldasik_parcels;
create policy "Public read puldasik" on public.puldasik_parcels for select using (true);
drop policy if exists "Staff manage puldasik" on public.puldasik_parcels;
create policy "Staff manage puldasik" on public.puldasik_parcels for all using (auth.role() = 'authenticated');

-- Objections DI 309: Publik boleh mengajukan keberatan; Petugas login boleh membaca & memproses
drop policy if exists "Public insert objections" on public.objections_di309;
create policy "Public insert objections" on public.objections_di309 for insert with check (true);
drop policy if exists "Staff manage objections" on public.objections_di309;
create policy "Staff manage objections" on public.objections_di309 for all using (auth.role() = 'authenticated');
