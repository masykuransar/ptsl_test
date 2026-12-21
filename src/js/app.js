import { loadSchemaConfig, SYMBOL_HEX, KW_HEX, CLUSTER_HEX } from './config.js';
import { areaM2, perimM, destPoint, snapVertex, isOverlapCheck, wgs84ToTm3 } from './geo-engine.js';
import { ROLE_PERMISSIONS, applyRegulatoryRules, compute7DaftarPuldasik, isAreaUnusual, addDaysISO, diffDaysISO } from './rules-engine.js';
import { loadLocalState, saveLocalState, getSupabaseConfig, saveSupabaseConfig, syncStateToSupabase } from './storage.js';
import { DOC_NOTES, COLLECTIVE_TEMPLATES, buildDocHtml, fmtDateIndo } from './doc-templates.js';

let schema = null;
let state = loadLocalState();
let inputMode = 'WAWANCARA', wizStep = 1;
let map = null, baseTile = null, savedLayer = null, drawLayer = null, refLayer = null, grid36Layer = null;
let isDrawing = false, draftCoords = [], activeObjId = null, kwChartInst = null, colorChartInst = null, currentPhotoUrl = '';

const $ = id => document.getElementById(id);

function save() {
  saveLocalState(state);
  $('badgeCount').textContent = state.puldadis.length;
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window._tt);
  window._tt = setTimeout(() => el.classList.add('hidden'), 3400);
}

function maskNik(n) {
  return (!n || n.length < 10) ? (n || '-') : n.slice(0, 6) + '******' + n.slice(-4);
}

function colorBadge(c) {
  const cls = c === 'PUTIH' ? 'text-slate-700 border-slate-400 bg-slate-100'
    : c === 'UNGU' ? 'text-purple-700 border-purple-400 bg-purple-50'
    : c === 'HIJAU' ? 'text-emerald-700 border-emerald-400 bg-emerald-50'
    : 'text-red-700 border-red-400 bg-red-50';
  return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${cls}"><span class="w-2 h-2 rounded-full" style="background:${SYMBOL_HEX[c] || '#94A3B8'}"></span>${c}</span>`;
}

function clusterBadge(k) {
  const c = CLUSTER_HEX[k] || '#94A3B8';
  return `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold text-white" style="background:${c}">${k || 'NONE'}</span>`;
}

function dl(name, content, mime) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = name;
  a.click();
  toast(`${name} berhasil diunduh.`);
}

// ---------- ONLINE / OFFLINE BADGE ----------
function updateNetBadge() {
  const b = $('netStatusBadge');
  const sb = getSupabaseConfig();
  const hasCloud = sb.url && sb.anonKey && !sb.url.includes('YOUR_PROJECT');
  if (navigator.onLine) {
    b.textContent = hasCloud ? 'Online • Cloud Siap' : 'Online • Lokal (Offline-First)';
    b.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40';
  } else {
    b.textContent = 'Mode Offline Aktif';
    b.className = 'text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/30 text-amber-100 border border-amber-400/50';
  }
}
window.addEventListener('online', updateNetBadge);
window.addEventListener('offline', updateNetBadge);

// ---------- ROLE-BASED ACCESS CONTROL (RBAC) ----------
function applyRoleAccess(role) {
  state.role = role;
  save();
  const perm = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.SATGAS_FISIK;
  $('roleBanner').textContent = `Mode Aktif: ${perm.label}`;

  // Filter navigation tabs
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const allowed = perm.allowedTabs.includes(btn.dataset.tab);
    btn.classList.toggle('role-hidden', !allowed);
  });

  // Hide internal BPN actions when MASYARAKAT
  const isPublic = role === 'MASYARAKAT';
  $('btnCloudSyncOpen').classList.toggle('role-hidden', isPublic);
  $('docConfigCard').classList.toggle('role-hidden', !perm.canEditDocConfig);
  $('btnDocExportBundle').classList.toggle('role-hidden', isPublic);

  // Filter document options by role
  const docSel = $('docTemplateSelect');
  Array.from(docSel.options).forEach(opt => {
    const ok = perm.allowedDocs === 'ALL' || perm.allowedDocs.includes(opt.value);
    opt.disabled = !ok;
    opt.hidden = !ok;
  });
  if (docSel.selectedOptions[0]?.disabled) {
    const firstValid = Array.from(docSel.options).find(o => !o.disabled);
    if (firstValid) docSel.value = firstValid.value;
  }

  // If MASYARAKAT, auto-switch Puldadis to Mode Warga Wizard
  if (isPublic) {
    inputMode = 'MANDIRI_WARGA';
    wizStep = 1;
    updateModeUI();
  }

  // Ensure active tab is permitted
  const activeBtn = document.querySelector('.nav-btn.active');
  if (!activeBtn || !perm.allowedTabs.includes(activeBtn.dataset.tab)) {
    switchTab(perm.defaultTab);
  } else {
    switchTab(activeBtn.dataset.tab);
  }
  toast(`Peran diubah ke ${perm.label}.`);
}
$('roleSelect').onchange = e => applyRoleAccess(e.target.value);

// ---------- TABS ----------
function switchTab(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
  const panel = $(`tab-${tab}`);
  if (panel) panel.classList.remove('hidden');
  if (tab === 'puldasik') { initMap(); renderLinkOpts(); renderSavedParcels(); }
  if (tab === 'rekap') renderRekap();
  if (tab === 'dashboard') renderDashboard();
  if (tab === 'pengumuman') renderPengumuman();
  if (tab === 'dokumen') initDocTab();
  if (window.lucide) window.lucide.createIcons();
}
document.querySelectorAll('.nav-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

// ---------- PULDASIK MAP ----------
function initMap() {
  if (map) { setTimeout(() => map.invalidateSize(), 150); return; }
  map = L.map('digitizeMap').setView([1.44085, 125.1279], 18);
  refLayer = L.layerGroup().addTo(map);
  grid36Layer = L.layerGroup().addTo(map);
  savedLayer = L.layerGroup().addTo(map);
  drawLayer = L.layerGroup().addTo(map);
  applyBasemap();
  map.on('click', e => {
    updateTm3Display(e.latlng.lat, e.latlng.lng);
    if (!isDrawing) return;
    const res = snapVertex(e.latlng.lat, e.latlng.lng, state.parcels, $('chkSnap').checked, 6.0);
    draftCoords.push(res.pt);
    renderDraft();
    if (res.snapped) toast('Snap otomatis ke sudut bidang tetangga (≤6m).');
  });
}

function applyBasemap() {
  if (!map) return;
  if (baseTile) map.removeLayer(baseTile);
  const url = $('basemapSelect').value === 'street'
    ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'
    : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  baseTile = L.tileLayer(url, { attribution: 'Tiles &copy; Esri', maxZoom: 20 }).addTo(map);
}
$('basemapSelect').onchange = applyBasemap;

document.querySelectorAll('.map-mode-btn').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('.map-mode-btn').forEach(x => x.className = 'map-mode-btn text-slate-600 px-2.5 py-1 rounded-md');
    b.className = 'map-mode-btn bg-white text-[#0F2942] shadow-sm px-2.5 py-1 rounded-md';
    state.mapMode = b.dataset.mode;
    renderSavedParcels();
  };
});

function toggleDraw(on) {
  isDrawing = typeof on === 'boolean' ? on : !isDrawing;
  $('digitizeMap').classList.toggle('drawing-cursor', isDrawing);
  $('btnDrawToggle').innerHTML = isDrawing
    ? '<i data-lucide="square" class="w-4 h-4 text-red-400"></i> Stop Gambar'
    : '<i data-lucide="pentagon" class="w-4 h-4 gold-text"></i> Gambar Bidang';
  $('drawHint').textContent = isDrawing
    ? 'Klik sudut patok (Snap ≤6m aktif), atau gunakan COGO / +Titik GPS.'
    : 'Klik "Gambar Bidang" lalu klik patok di peta, atau pakai COGO / +Titik GPS.';
  if (window.lucide) window.lucide.createIcons();
}
$('btnDrawToggle').onclick = () => toggleDraw();
$('btnToggleCogo').onclick = () => $('cogoPanel').classList.toggle('hidden');

$('btnAddCogo').onclick = () => {
  const dist = parseFloat($('cogoDist').value);
  const az = parseFloat($('cogoAzimuth').value);
  if (isNaN(dist) || dist <= 0 || isNaN(az)) return toast('Isi Jarak (m) dan Azimut (0–360°).');
  const origin = draftCoords.length > 0 ? draftCoords[draftCoords.length - 1] : [map.getCenter().lat, map.getCenter().lng];
  if (draftCoords.length === 0) draftCoords.push(origin);
  const next = destPoint(origin[0], origin[1], dist, az);
  draftCoords.push(next);
  renderDraft();
  map.panTo(next);
  toast(`Titik COGO ditambahkan (${dist}m, ${az}°).`);
};

$('btnAddLatLng').onclick = () => {
  const parts = ($('cogoLatLng').value || '').split(',').map(s => parseFloat(s.trim()));
  if (parts.length !== 2 || isNaN(parts[0]) || isNaN(parts[1])) return toast('Format: Lat, Lng (cth. 1.4409, 125.1280)');
  draftCoords.push(parts);
  renderDraft();
  map.panTo(parts);
  toast('Titik koordinat manual ditambahkan.');
};

$('btnGpsPoint').onclick = () => {
  if (!navigator.geolocation) return toast('GPS tidak didukung di browser ini.');
  navigator.geolocation.getCurrentPosition(pos => {
    const acc = pos.coords.accuracy;
    const badge = $('gpsAccBadge');
    badge.textContent = `GPS: ±${acc.toFixed(1)}m`;
    badge.className = acc <= 5 ? 'text-emerald-700 font-bold' : 'text-amber-600 font-bold';
    const pt = [pos.coords.latitude, pos.coords.longitude];
    draftCoords.push(pt);
    renderDraft();
    map.setView(pt, 19);
    toast(acc <= 5 ? `Titik GPS akurat (±${acc.toFixed(1)}m).` : `Titik GPS direkam (±${acc.toFixed(1)}m — cek akurasi).`);
  }, () => toast('Izin GPS tidak tersedia; gunakan klik peta atau COGO.'), { enableHighAccuracy: true, timeout: 8000 });
};

$('fileImportLayer').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const text = ev.target.result;
      refLayer.clearLayers();
      if (file.name.toLowerCase().endsWith('.kml')) {
        const doc = new DOMParser().parseFromString(text, 'text/xml');
        const coordNodes = doc.getElementsByTagName('coordinates');
        let count = 0;
        for (const n of coordNodes) {
          const pts = n.textContent.trim().split(/\s+/).map(s => {
            const p = s.split(',');
            return [parseFloat(p[1]), parseFloat(p[0])];
          }).filter(p => !isNaN(p[0]) && !isNaN(p[1]));
          if (pts.length >= 3) {
            L.polygon(pts, { color: '#06B6D4', weight: 2, dashArray: '4,4', fillOpacity: 0.08 }).addTo(refLayer);
            count++;
          }
        }
        if (count > 0) { map.fitBounds(refLayer.getBounds()); toast(`KML dimuat: ${count} poligon referensi.`); }
        else toast('Tidak ditemukan poligon pada file KML.');
      } else {
        const gj = JSON.parse(text);
        const layer = L.geoJSON(gj, { style: { color: '#06B6D4', weight: 2, dashArray: '4,4', fillOpacity: 0.1 } }).addTo(refLayer);
        if (layer.getBounds().isValid()) map.fitBounds(layer.getBounds());
        toast(`Peta kerja GeoJSON "${file.name}" dimuat sebagai layer referensi.`);
      }
    } catch (_) { toast('Gagal membaca file GeoJSON/KML.'); }
  };
  reader.readAsText(file);
};

$('p_photo_input').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const scale = Math.min(1, 640 / img.width);
      c.width = img.width * scale;
      c.height = img.height * scale;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const refPt = draftCoords[0] || [1.44085, 125.12790];
      const stamp = `GEOTAG PATOK • ${refPt[0].toFixed(5)}, ${refPt[1].toFixed(5)} • ${new Date().toLocaleString('id-ID')}`;
      ctx.fillStyle = 'rgba(15,41,66,0.78)';
      ctx.fillRect(0, c.height - 26, c.width, 26);
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(stamp, 8, c.height - 9);
      currentPhotoUrl = c.toDataURL('image/jpeg', 0.72);
      $('photoPreviewImg').src = currentPhotoUrl;
      $('photoPreviewWrap').classList.remove('hidden');
      toast('Foto patok diberi stamp koordinat & waktu.');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
};

function updateTm3Display(lat, lng) {
  const el = $('tm3Readout'), zb = $('tm3ZoneBadge');
  if (!el || !zb) return;
  const tm = wgs84ToTm3(lat, lng);
  zb.textContent = `Zona ${tm.zone} (CM ${tm.lon0}°)`;
  el.innerHTML = `X (Easting): <strong>${tm.x} m</strong><br/>Y (Northing): <strong>${tm.y} m</strong>`;
}

function renderGrid36() {
  if (!grid36Layer || !map) return;
  grid36Layer.clearLayers();
  if (!$('chkGrid36')?.checked) return;
  const c = map.getCenter();
  const dLat = 600 / 111320;
  const dLng = 600 / (111320 * Math.cos(c.lat * Math.PI / 180));
  const baseLat = Math.floor(c.lat / dLat) * dLat;
  const baseLng = Math.floor(c.lng / dLng) * dLng;
  let idx = 1;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const lat1 = baseLat + i * dLat, lng1 = baseLng + j * dLng;
      L.rectangle([[lat1, lng1], [lat1 + dLat, lng1 + dLng]], { color: '#D97706', weight: 1.5, dashArray: '6,4', fillOpacity: 0.02, interactive: false }).addTo(grid36Layer);
      L.marker([lat1 + dLat * 0.92, lng1 + dLng * 0.08], {
        interactive: false,
        icon: L.divIcon({ className: 'bg-amber-600/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap', html: `GRID-36Ha #${idx++}`, iconSize: [78, 16] })
      }).addTo(grid36Layer);
    }
  }
  toast('Grid Peta Kerja 36 Ha (600m × 600m) ditampilkan.');
}
$('chkGrid36').onchange = renderGrid36;

$('btnToggleQc').onclick = () => {
  $('qcPanel').classList.toggle('hidden');
  updateSlaBadge();
  const pt = draftCoords[draftCoords.length - 1] || state.parcels[0]?.coords?.[0] || [1.44085, 125.1279];
  updateTm3Display(pt[0], pt[1]);
};

function updateSlaBadge() {
  const gsd = parseFloat($('slaGsd').value) || 0;
  const ce90 = parseFloat($('slaCe90').value) || 0;
  const dtm = parseFloat($('slaDtm').value) || 0;
  state.village.gsd_m = gsd;
  state.village.ce90_m = ce90;
  state.village.dtm_v_m = dtm;
  save();
  const ok = gsd > 0 && gsd <= 0.12 && ce90 > 0 && ce90 <= 0.40 && dtm > 0 && dtm < 2.0;
  const b = $('slaStatusBadge');
  b.textContent = ok ? 'LULUS SLA' : 'GAGAL SLA';
  b.className = ok ? 'px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]' : 'px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold text-[10px]';
}
['slaGsd', 'slaCe90', 'slaDtm'].forEach(id => { $(id).oninput = updateSlaBadge; });

$('btnRunQcAudit').onclick = () => {
  // Re-run true polygon intersection across all saved parcels
  state.parcels.forEach(p => {
    p.is_overlap = isOverlapCheck(p.coords, state.parcels, p.puldadis_id);
    const pd = state.puldadis.find(d => d.id === p.puldadis_id);
    Object.assign(p, applyRegulatoryRules(p, pd, state.objections, Number(state.docConfig.tahun) || 2026));
  });
  save();
  renderSavedParcels();
  const d7 = compute7DaftarPuldasik(state.parcels, state.puldadis);
  const noPhoto = state.parcels.filter(x => !x.photo_geotag_url).length;
  const unusualAreas = state.parcels.filter(x => {
    const pd = state.puldadis.find(d => d.id === x.puldadis_id);
    return pd?.status_awal_tanah !== 'SUDAH_SERTIPIKAT' && isAreaUnusual(x.luas_ukur_m2, pd?.desa_kelurahan || state.village.nama_desa).unusual;
  }).length;
  const slaOk = (state.village.gsd_m || 0.08) <= 0.12 && (state.village.ce90_m || 0.25) <= 0.40 && (state.village.dtm_v_m || 1.2) < 2.0;
  $('qcAuditResult').innerHTML = `
    <div class="space-y-0.5">
      <div>• SLA Peta Foto/DTM: <strong class="${slaOk ? 'text-emerald-700' : 'text-red-600'}">${slaOk ? 'MEMENUHI' : 'PERLU PERBAIKAN'}</strong></div>
      <div>• True Polygon Overlap: <strong class="${d7.D7.length === 0 ? 'text-emerald-700' : 'text-red-600'}">${d7.D7.length} bidang</strong> dari ${d7.D1.length}</div>
      <div>• Hijau: <strong>${d7.D4.length}</strong> | Putih: <strong>${d7.D5.length}</strong> | KW 4–6: <strong>${d7.D3.length}</strong> | Foto Kurang: <strong>${noPhoto}</strong></div>
      <div>• Luas Diluar Kewajaran (&gt;7.000m²/&gt;5ha): <strong class="${unusualAreas === 0 ? 'text-emerald-700' : 'text-amber-700'}">${unusualAreas} bidang</strong></div>
    </div>`;
  toast('Audit QC Topologi (True Polygon Intersection) selesai.');
};

function renderDraft() {
  drawLayer.clearLayers();
  draftCoords.forEach((pt, i) => {
    L.circleMarker(pt, { radius: 5, color: '#0F2942', fillColor: '#FACC15', fillOpacity: 1, weight: 2 })
      .bindTooltip(`${i + 1}`, { permanent: true, direction: 'top', offset: [0, -6] }).addTo(drawLayer);
  });
  if (draftCoords.length === 2) L.polyline(draftCoords, { color: '#FACC15', weight: 2.5, dashArray: '5,5' }).addTo(drawLayer);
  if (draftCoords.length >= 3) L.polygon(draftCoords, { color: '#FACC15', weight: 3, fillColor: '#FACC15', fillOpacity: 0.3 }).addTo(drawLayer);
  const a = areaM2(draftCoords), pm = perimM(draftCoords);
  $('statPts').textContent = draftCoords.length;
  $('statArea').textContent = `${a.toFixed(1)} m²`;
  $('statPerim').textContent = `${pm.toFixed(1)} m`;
  $('p_luas_ukur').value = a.toFixed(2);
  $('p_keliling').value = pm.toFixed(2);
  $('btnUndoPt').disabled = !draftCoords.length;
  $('btnFinishDraw').disabled = draftCoords.length < 3;
  $('overlapBadge').classList.toggle('hidden', !isOverlapCheck(draftCoords, state.parcels, $('p_link_puldadis').value));
  if (draftCoords.length) updateTm3Display(draftCoords[draftCoords.length - 1][0], draftCoords[draftCoords.length - 1][1]);
  updateDiff();
}
$('btnUndoPt').onclick = () => { draftCoords.pop(); renderDraft(); };
$('btnFinishDraw').onclick = () => { toggleDraw(false); toast('Poligon selesai. Klik Simpan Poligon Puldasik.'); };
$('btnClearDraw').onclick = () => { draftCoords = []; renderDraft(); toggleDraw(false); };

function renderSavedParcels() {
  if (!savedLayer) return;
  savedLayer.clearLayers();
  state.parcels.forEach(p => {
    const owner = state.puldadis.find(x => x.id === p.puldadis_id);
    const fill = state.mapMode === 'kw' ? (KW_HEX[p.kw_status] || '#64748B')
      : state.mapMode === 'cluster' ? (CLUSTER_HEX[p.klaster_ptsl] || '#94A3B8')
      : (SYMBOL_HEX[p.boundary_symbol_color] || '#16A34A');
    const poly = L.polygon(p.coords, {
      color: p.is_overlap ? '#EF4444' : (p.boundary_symbol_color === 'PUTIH' && state.mapMode === 'symbol' ? '#475569' : '#FFFFFF'),
      weight: p.is_overlap ? 3.5 : 2,
      dashArray: p.is_overlap ? '5,5' : null,
      fillColor: fill,
      fillOpacity: 0.6
    }).addTo(savedLayer);
    poly.bindPopup(`<div style="font-size:12px"><strong>${owner ? owner.nama_pemohon : 'Bidang'}</strong><br/>NIB: ${p.nib || '-'}<br/>Luas: ${p.luas_ukur_m2} m²<br/>${p.kw_status} • Klaster <strong>${p.klaster_ptsl}</strong> • ${p.boundary_symbol_color}</div>`);
    poly.on('click', () => { $('p_link_puldadis').value = p.puldadis_id; loadLinkForm(); });
  });
  const leg = $('mapLegend');
  leg.innerHTML = state.mapMode === 'symbol'
    ? [['#7C3AED', 'Ungu: Sertipikat'], ['#16A34A', 'Hijau: Setuju'], ['#E2E8F0', 'Putih: Belum TTD'], ['#DC2626', 'Merah: Sengketa/Overlap'], ['#06B6D4', 'Cyan Putus: Peta Kerja Import']].map(([c, t]) => `<span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm border border-slate-500" style="background:${c}"></span>${t}</span>`).join('')
    : state.mapMode === 'kw'
    ? Object.entries(KW_HEX).map(([k, c]) => `<span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm" style="background:${c}"></span>${k}</span>`).join('')
    : Object.entries(CLUSTER_HEX).map(([k, c]) => `<span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm" style="background:${c}"></span>${k}</span>`).join('');
}

function renderLinkOpts() {
  const sel = $('p_link_puldadis');
  const prev = sel.value;
  sel.innerHTML = state.puldadis.map(r => `<option value="${r.id}">${r.kode_berkas} — ${r.nama_pemohon}</option>`).join('');
  if (prev && state.puldadis.some(r => r.id === prev)) sel.value = prev;
  loadLinkForm();
}

function loadLinkForm() {
  const id = $('p_link_puldadis').value;
  const r = state.puldadis.find(x => x.id === id);
  if (!r) return;
  $('linkInfo').textContent = `${r.alas_hak_jenis} (${r.status_awal_tanah === 'SUDAH_SERTIPIKAT' ? 'Sudah Sertipikat' : 'Belum Terdaftar'}) • Luas tertulis: ${r.luas_tertulis_m2 || 0} m²`;
  const ex = state.parcels.find(p => p.puldadis_id === id);
  currentPhotoUrl = ex?.photo_geotag_url || '';
  $('photoPreviewWrap').classList.toggle('hidden', !currentPhotoUrl);
  if (currentPhotoUrl) $('photoPreviewImg').src = currentPhotoUrl;
  $('p_nib').value = ex?.nib || '';
  $('p_iippbt').value = ex?.penggunaan_tanah_iippbt || 'Permukiman';
  $('p_luas_ukur').value = ex?.luas_ukur_m2 || 0;
  $('p_keliling').value = ex?.keliling_m || 0;
  $('p_kw').value = ex?.kw_status || (r.status_awal_tanah === 'SUDAH_SERTIPIKAT' ? 'KW6' : 'BARU');
  $('p_color').value = ex?.boundary_symbol_color || (r.status_awal_tanah === 'SUDAH_SERTIPIKAT' ? 'UNGU' : 'HIJAU');
  $('p_chk_peta').checked = !!ex?.peta_pendaftaran_valid;
  $('p_chk_sus').checked = !!ex?.su_spasial_di_kkp;
  $('p_chk_sut').checked = !!ex?.su_tekstual_di_kkp;
  $('p_chk_bt').checked = !!ex?.bt_valid_di_kkp;
  $('p_ba_penataan').value = ex?.ba_penataan_fisik_nomor || '';
  $('p_metode_ukur').value = ex?.metode_ukur || 'FOTOGRAMETRIS';
  $('p_tdt_ref').value = ex?.tdt_ref || 'CORS-BTG01';
  $('p_perbaikan_alasan').value = ex?.perbaikan_alasan || 'NORMAL';
  $('p_is_fasos').checked = !!ex?.is_fasos;
  $('p_is_residu').checked = !!ex?.is_residu_lampiran5;
  $('p_tanpa_anggaran_shat').checked = !!ex?.tanpa_anggaran_shat;
  $('p_ba_batas').checked = !!ex?.ba_persetujuan_batas_uploaded;
  updateDiff();
}
$('p_link_puldadis').onchange = loadLinkForm;

function updateDiff() {
  const r = state.puldadis.find(x => x.id === $('p_link_puldadis').value);
  const u = parseFloat($('p_luas_ukur').value) || 0;
  const box = $('areaDiffBox');
  const chk = r?.status_awal_tanah !== 'SUDAH_SERTIPIKAT' ? isAreaUnusual(u, r?.desa_kelurahan || state.village.nama_desa) : { unusual: false };
  const msgs = [];
  if (r && r.luas_tertulis_m2 > 0 && u > 0) {
    const diff = (((u - r.luas_tertulis_m2) / r.luas_tertulis_m2) * 100).toFixed(1);
    msgs.push(`Selisih luas: ${diff}% (tertulis ${r.luas_tertulis_m2} m²). Valid tanpa batas toleransi 5% (KAK 2026).`);
  }
  if (chk.unusual) {
    msgs.push(`⚠ Luas diluar kewajaran (> ${chk.limitM2.toLocaleString('id-ID')} m²) — wajib verifikasi lapangan Kasi SP (Juknis 3/2023 hal. 38 & 40).`);
  }
  if (msgs.length) {
    box.textContent = msgs.join(' ');
    box.className = chk.unusual
      ? 'p-2 rounded-lg bg-amber-50 border border-amber-300 text-[11px] text-amber-900 font-semibold'
      : 'p-2 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-800';
  } else {
    box.className = 'hidden p-2 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-800';
  }
}

$('btnSaveParcel').onclick = () => {
  const pid = $('p_link_puldadis').value;
  const pd = state.puldadis.find(x => x.id === pid);
  const ex = state.parcels.find(p => p.puldadis_id === pid);
  const coords = draftCoords.length >= 3 ? [...draftCoords] : ex?.coords;
  if (!coords) return toast('Gambar minimal 3 titik batas pada peta terlebih dahulu.');

  const today = new Date().toISOString().slice(0, 10);
  const raw = {
    id: ex ? ex.id : ('pl-' + Date.now()),
    puldadis_id: pid,
    nib: $('p_nib').value.trim(),
    tahap_workflow: ex?.tahap_workflow || 'PULDADIS_PULDASIK',
    luas_ukur_m2: parseFloat(areaM2(coords).toFixed(2)),
    keliling_m: parseFloat(perimM(coords).toFixed(2)),
    penggunaan_tanah_iippbt: $('p_iippbt').value.trim() || 'Permukiman',
    boundary_symbol_color: $('p_color').value,
    kw_status: $('p_kw').value,
    klaster_ptsl: ex?.klaster_ptsl || 'NONE',
    peta_pendaftaran_valid: $('p_chk_peta').checked,
    su_spasial_di_kkp: $('p_chk_sus').checked,
    su_tekstual_di_kkp: $('p_chk_sut').checked,
    bt_valid_di_kkp: $('p_chk_bt').checked,
    tanpa_anggaran_shat: $('p_tanpa_anggaran_shat').checked,
    dse_siap: ex?.dse_siap || false,
    ba_penataan_fisik_nomor: $('p_ba_penataan').value.trim(),
    metode_ukur: $('p_metode_ukur').value,
    tdt_ref: $('p_tdt_ref').value.trim() || 'CORS-BTG01',
    perbaikan_alasan: $('p_perbaikan_alasan').value,
    is_fasos: $('p_is_fasos').checked,
    is_residu_lampiran5: $('p_is_residu').checked,
    ba_persetujuan_batas_uploaded: $('p_ba_batas').checked,
    catatan_penataan_kkp: ex?.catatan_penataan_kkp || '',
    is_overlap: isOverlapCheck(coords, state.parcels, pid),
    kartir_respon_warga: ex?.kartir_respon_warga || 'MENUNGGU',
    klarifikasi_kartir_mulai: ex?.klarifikasi_kartir_mulai || today,
    klarifikasi_kartir_selesai: ex?.klarifikasi_kartir_selesai || addDaysISO(today, 5),
    pengumuman_mulai: ex?.pengumuman_mulai || today,
    pengumuman_selesai: ex?.pengumuman_selesai || addDaysISO(today, 14),
    di202_disahkan: ex?.di202_disahkan || false,
    di202_catatan: ex?.di202_catatan || '',
    photo_geotag_url: currentPhotoUrl,
    coords
  };
  const rec = applyRegulatoryRules(raw, pd, state.objections, Number(state.docConfig.tahun) || 2026);
  const idx = state.parcels.findIndex(p => p.puldadis_id === pid);
  if (idx >= 0) state.parcels[idx] = rec; else state.parcels.push(rec);
  draftCoords = [];
  renderDraft();
  toggleDraw(false);
  renderSavedParcels();
  save();
  toast(`Tersimpan: ${rec.luas_ukur_m2} m² • Auto-Klaster ${rec.klaster_ptsl} • ${rec.kw_status} • ${rec.boundary_symbol_color}`);
};

// ---------- SIGNATURE PAD ----------
const sigCanvas = $('sigCanvas');
const sigCtx = sigCanvas.getContext('2d');
sigCtx.lineWidth = 2; sigCtx.lineCap = 'round'; sigCtx.strokeStyle = '#0F2942';
let sigDrawing = false, sigHasInk = false;
function sigPos(e) {
  const rect = sigCanvas.getBoundingClientRect();
  const pt = e.touches ? e.touches[0] : e;
  return [(pt.clientX - rect.left) * (sigCanvas.width / rect.width), (pt.clientY - rect.top) * (sigCanvas.height / rect.height)];
}
const startSig = e => { sigDrawing = true; sigHasInk = true; const [x, y] = sigPos(e); sigCtx.beginPath(); sigCtx.moveTo(x, y); };
const moveSig = e => { if (!sigDrawing) return; e.preventDefault(); const [x, y] = sigPos(e); sigCtx.lineTo(x, y); sigCtx.stroke(); };
const endSig = () => { sigDrawing = false; };
sigCanvas.addEventListener('mousedown', startSig);
sigCanvas.addEventListener('mousemove', moveSig);
window.addEventListener('mouseup', endSig);
sigCanvas.addEventListener('touchstart', startSig, { passive: false });
sigCanvas.addEventListener('touchmove', moveSig, { passive: false });
sigCanvas.addEventListener('touchend', endSig);
$('btnClearSig').onclick = () => { sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height); sigHasInk = false; };

// ---------- PULDADIS FORM (FIXED: ALL FIELDS SAVED + EDITABLE) ----------
function updateModeUI() {
  const wiz = inputMode === 'MANDIRI_WARGA';
  $('modeWawancaraBtn').className = !wiz ? 'px-3 py-1 rounded-md bg-white text-[#0F2942] shadow-sm' : 'px-3 py-1 rounded-md text-slate-600';
  $('modeWargaBtn').className = wiz ? 'px-3 py-1 rounded-md bg-white text-[#0F2942] shadow-sm' : 'px-3 py-1 rounded-md text-slate-600';
  $('wizardBar').classList.toggle('hidden', !wiz);
  $('wizardNavBtns').classList.toggle('hidden', !wiz);
  document.querySelectorAll('.form-section').forEach(s => s.classList.toggle('hidden', wiz && Number(s.dataset.formStep) !== wizStep));
  document.querySelectorAll('.wiz-step').forEach(b => {
    const n = Number(b.dataset.step);
    b.className = n === wizStep ? 'wiz-step py-1.5 rounded-lg bg-[#0F2942] text-white' : (n < wizStep ? 'wiz-step py-1.5 rounded-lg bg-emerald-100 text-emerald-800' : 'wiz-step py-1.5 rounded-lg bg-slate-100 text-slate-500');
  });
}
$('modeWawancaraBtn').onclick = () => { inputMode = 'WAWANCARA'; updateModeUI(); };
$('modeWargaBtn').onclick = () => { inputMode = 'MANDIRI_WARGA'; wizStep = 1; updateModeUI(); };
document.querySelectorAll('.wiz-step').forEach(b => b.onclick = () => { wizStep = Number(b.dataset.step); updateModeUI(); });
$('btnPrevStep').onclick = () => { if (wizStep > 1) { wizStep--; updateModeUI(); } };
$('btnNextStep').onclick = () => { if (wizStep < 4) { wizStep++; updateModeUI(); } };

function resetPuldadisForm() {
  $('puldadisForm').reset();
  $('f_id').value = '';
  sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
  sigHasInk = false;
  $('kodePreview').textContent = 'Kode: otomatis (Baru)';
  wizStep = 1;
  updateModeUI();
}
$('btnNewForm').onclick = resetPuldadisForm;

window.editPuldadis = id => {
  const r = state.puldadis.find(x => x.id === id);
  if (!r) return;
  switchTab('puldadis');
  $('f_id').value = r.id;
  $('kodePreview').textContent = `Edit: ${r.kode_berkas}`;
  $('f_nama').value = r.nama_pemohon || '';
  $('f_nik').value = r.nik_pemohon || '';
  $('f_jenis_subjek').value = r.jenis_subjek || 'WNI';
  $('f_hp').value = r.no_hp || '';
  $('f_ttl').value = r.tempat_tgl_lahir || '';
  $('f_alamat').value = r.alamat_domisili || '';
  $('f_penunjuk_nama').value = r.nama_penunjuk_batas || '';
  $('f_penunjuk_nik').value = r.nik_penunjuk_batas || '';
  $('f_penunjuk_hub').value = r.hubungan_penunjuk_batas || '';
  $('f_surat_kuasa').value = r.no_surat_kuasa || '';
  $('f_desa').value = r.desa_kelurahan || '';
  $('f_kec').value = r.kecamatan || '';
  $('f_luas_tertulis').value = r.luas_tertulis_m2 || '';
  $('f_bphtb').value = r.status_bphtb || 'BELUM_VERIFIKASI';
  $('f_nop').value = r.nop_pbb || '';
  $('f_padan_nop').value = r.status_pemadanan_nop || 'BELUM_PADAN';
  $('f_status_awal').value = r.status_awal_tanah || 'BELUM_TERDAFTAR';
  $('f_objek_khusus').value = r.status_objek_khusus || 'NORMAL';
  $('f_nomor_hak').value = r.nomor_hak_lama || '';
  $('f_alas_jenis').value = r.alas_hak_jenis || 'Akta Jual Beli (AJB)';
  $('f_alas_nomor').value = r.alas_hak_nomor || '';
  $('f_lama_kuasa').value = r.lama_penguasaan_tahun || 0;
  $('f_penetapan_hak').value = r.jenis_penetapan_hak || 'KONVERSI_HM';
  $('f_b_utara').value = r.batas_utara || '';
  $('f_b_selatan').value = r.batas_selatan || '';
  $('f_b_timur').value = r.batas_timur || '';
  $('f_b_barat').value = r.batas_barat || '';
  $('f_saksi1').value = r.saksi_1 || '';
  $('f_saksi2').value = r.saksi_2 || '';
  $('c_ktp').checked = !!r.chk_ktp;
  $('c_kk').checked = !!r.chk_kk;
  $('c_sppt').checked = !!r.chk_sppt;
  $('c_alas').checked = !!r.chk_alas_hak;
  $('c_pernyataan').checked = !!r.chk_pernyataan_fisik;
  $('c_patok').checked = !!r.chk_foto_patok;
  $('p_no_sengketa').checked = !!r.pernyataan_tidak_sengketa;
  $('p_bukan_aset').checked = !!r.pernyataan_bukan_aset_pemerintah;
  $('p_sedia_bphtb').checked = r.bersedia_ttd_bphtb_terhutang !== false;
  toast(`Memuat berkas ${r.kode_berkas} untuk diedit.`);
};

function savePuldadis(goMap) {
  const nama = $('f_nama').value.trim();
  const nik = $('f_nik').value.trim();
  if (!nama || !/^\d{16}$/.test(nik)) return toast('Isi Nama Pemohon dan NIK tepat 16 digit angka.');
  const id = $('f_id').value || ('pd-' + Date.now());
  const existing = state.puldadis.find(x => x.id === id);

  // Mode Warga does not block completeness on surveyor patok photo, but checks required citizen docs
  const coreDocsOk = ['c_ktp', 'c_kk', 'c_alas', 'c_pernyataan'].every(x => $(x).checked)
    && $('p_no_sengketa').checked && $('p_bukan_aset').checked;

  const rec = {
    id,
    kode_berkas: existing?.kode_berkas || `PLD-${state.docConfig.tahun || 2026}-${String(state.puldadis.length + 1).padStart(3, '0')}`,
    mode_input: inputMode,
    nama_pemohon: nama,
    nik_pemohon: nik,
    jenis_subjek: $('f_jenis_subjek').value,
    no_hp: $('f_hp').value.trim(),
    tempat_tgl_lahir: $('f_ttl').value.trim(),
    alamat_domisili: $('f_alamat').value.trim(),
    nama_penunjuk_batas: $('f_penunjuk_nama').value.trim() || nama,
    nik_penunjuk_batas: $('f_penunjuk_nik').value.trim() || nik,
    hubungan_penunjuk_batas: $('f_penunjuk_hub').value.trim() || 'Pemohon Sendiri',
    no_surat_kuasa: $('f_surat_kuasa').value.trim(),
    desa_kelurahan: $('f_desa').value.trim() || state.village.nama_desa,
    kecamatan: $('f_kec').value.trim() || state.village.kecamatan,
    nop_pbb: $('f_nop').value.trim(),
    status_pemadanan_nop: $('f_padan_nop').value,
    luas_tertulis_m2: parseFloat($('f_luas_tertulis').value) || 0,
    status_bphtb: $('f_bphtb').value,
    bersedia_ttd_bphtb_terhutang: $('p_sedia_bphtb').checked,
    status_awal_tanah: $('f_status_awal').value,
    status_objek_khusus: $('f_objek_khusus').value,
    nomor_hak_lama: $('f_nomor_hak').value.trim(),
    alas_hak_jenis: $('f_alas_jenis').value,
    alas_hak_nomor: $('f_alas_nomor').value.trim(),
    lama_penguasaan_tahun: parseInt($('f_lama_kuasa').value, 10) || 0,
    jenis_penetapan_hak: $('f_penetapan_hak').value,
    batas_utara: $('f_b_utara').value.trim(),
    batas_selatan: $('f_b_selatan').value.trim(),
    batas_timur: $('f_b_timur').value.trim(),
    batas_barat: $('f_b_barat').value.trim(),
    saksi_1: $('f_saksi1').value.trim(),
    saksi_2: $('f_saksi2').value.trim(),
    chk_ktp: $('c_ktp').checked,
    chk_kk: $('c_kk').checked,
    chk_sppt: $('c_sppt').checked,
    chk_alas_hak: $('c_alas').checked,
    chk_pernyataan_fisik: $('c_pernyataan').checked,
    chk_foto_patok: $('c_patok').checked,
    pernyataan_tidak_sengketa: $('p_no_sengketa').checked,
    pernyataan_bukan_aset_pemerintah: $('p_bukan_aset').checked,
    signature_data_url: sigHasInk ? sigCanvas.toDataURL('image/png') : (existing?.signature_data_url || ''),
    status_puldadis: coreDocsOk ? 'LENGKAP' : 'DRAFT'
  };

  const i = state.puldadis.findIndex(x => x.id === id);
  if (i >= 0) state.puldadis[i] = rec; else state.puldadis.unshift(rec);

  // Re-evaluate linked parcel cluster automatically!
  const linked = state.parcels.find(p => p.puldadis_id === rec.id);
  if (linked) {
    Object.assign(linked, applyRegulatoryRules(linked, rec, state.objections, Number(state.docConfig.tahun) || 2026));
  }

  save();
  toast(`Berkas ${rec.kode_berkas} tersimpan (${rec.status_puldadis}).`);
  if (goMap && ROLE_PERMISSIONS[state.role]?.canDigitize) {
    switchTab('puldasik');
    $('p_link_puldadis').value = rec.id;
    loadLinkForm();
    toggleDraw(true);
  }
}
$('btnSaveOnly').onclick = () => savePuldadis(false);
$('btnSaveAndMap').onclick = () => savePuldadis(true);

// ---------- REKAP & 7 DAFTAR PULDASIK ----------
function renderRekap() {
  const q = ($('searchRekap').value || '').toLowerCase();
  const f = $('filterRekap').value;
  const d7 = compute7DaftarPuldasik(state.parcels, state.puldadis);
  const perm = ROLE_PERMISSIONS[state.role] || ROLE_PERMISSIONS.SATGAS_FISIK;

  $('daftar7Summary').innerHTML = [
    ['D1 Total Fisik', d7.D1.length, 'bg-slate-100 text-slate-800'],
    ['D2 KW1–3 & K2/K3', d7.D2.length, 'bg-sky-50 text-sky-800'],
    ['D3 KW4–6 (K4)', d7.D3.length, 'bg-amber-50 text-amber-800'],
    ['D4 Baru Hijau', d7.D4.length, 'bg-emerald-50 text-emerald-800'],
    ['D5 Baru Putih', d7.D5.length, 'bg-slate-200 text-slate-800'],
    ['D6 Residu K4.2', d7.D6.length, 'bg-purple-50 text-purple-800'],
    ['D7 Overlap', d7.D7.length, 'bg-red-50 text-red-700']
  ].map(([l, v, c]) => `<div class="px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${c}">${l}: ${v}</div>`).join('');

  const rows = state.puldadis.filter(r => {
    const p = state.parcels.find(x => x.puldadis_id === r.id);
    if (q && ![r.nama_pemohon, r.kode_berkas, r.nop_pbb, p?.nib, p?.klaster_ptsl].some(v => (v || '').toLowerCase().includes(q))) return false;
    if (f === 'UNMAPPED') return !p;
    if (f === 'D2') return p && d7.D2.includes(p);
    if (f === 'KW456') return p && d7.D3.includes(p);
    if (f === 'D4') return p && d7.D4.includes(p);
    if (f === 'D5') return p && d7.D5.includes(p);
    if (f === 'K42') return p && d7.D6.includes(p);
    if (f === 'OVERLAP') return p && d7.D7.includes(p);
    if (f === 'NOP_BELUM') return r.status_pemadanan_nop !== 'PADAN';
    return true;
  });

  $('rekapTableBody').innerHTML = rows.map(r => {
    const p = state.parcels.find(x => x.puldadis_id === r.id);
    return `<tr class="hover:bg-slate-50/70">
      <td class="p-2.5">
        <div class="font-bold text-[#0F2942]">${r.nama_pemohon}</div>
        <div class="text-[10px] text-slate-500 font-mono">${r.kode_berkas} • ${maskNik(r.nik_pemohon)}</div>
        <div class="text-[10px] text-slate-500">NOP: ${r.nop_pbb || '-'} <span class="font-semibold ${r.status_pemadanan_nop === 'PADAN' ? 'text-emerald-700' : 'text-amber-700'}">(${r.status_pemadanan_nop})</span></div>
      </td>
      <td class="p-2.5">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status_puldadis === 'LENGKAP' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}">${r.status_puldadis}</span>
        <div class="text-[10px] text-slate-500 mt-0.5">${p ? p.tahap_workflow : 'BELUM_PETA'}</div>
      </td>
      <td class="p-2.5 font-semibold space-y-1">
        <div>${p ? `${p.kw_status} ` : 'Belum Peta'} ${p ? clusterBadge(p.klaster_ptsl) : ''}</div>
      </td>
      <td class="p-2.5">${p ? colorBadge(p.boundary_symbol_color) : '-'}</td>
      <td class="p-2.5">${r.luas_tertulis_m2 || 0} / <strong>${p ? p.luas_ukur_m2 : '-'}</strong> m²</td>
      <td class="p-2.5 text-right whitespace-nowrap space-x-1">
        <button onclick="editPuldadis('${r.id}')" class="px-2 py-1 rounded border border-slate-300 text-slate-700 font-semibold text-[10px] hover:bg-slate-100">Edit</button>
        ${perm.canDigitize ? `<button onclick="goMap('${r.id}')" class="px-2 py-1 rounded bg-[#C59B27]/20 text-[#0F2942] font-bold text-[10px]">Petakan</button>` : ''}
        ${perm.canQuickKw1 && p && ['KW2', 'KW3', 'KW4', 'KW5', 'KW6'].includes(p.kw_status) ? `<button onclick="quickKw1('${p.id}')" class="px-2 py-1 rounded bg-emerald-600 text-white font-semibold text-[10px]">→ KW1</button>` : ''}
        <button onclick="openPrint('${r.id}')" class="px-2 py-1 rounded navy-bg text-white font-semibold text-[10px]">Dokumen</button>
      </td>
    </tr>`;
  }).join('');
}
$('searchRekap').oninput = renderRekap;
$('filterRekap').onchange = renderRekap;

window.goMap = id => {
  switchTab('puldasik');
  $('p_link_puldadis').value = id;
  loadLinkForm();
  const ex = state.parcels.find(x => x.puldadis_id === id);
  if (ex && map) map.fitBounds(L.polygon(ex.coords).getBounds(), { maxZoom: 19 });
};

window.quickKw1 = pid => {
  const p = state.parcels.find(x => x.id === pid);
  if (!p) return;
  const pd = state.puldadis.find(x => x.id === p.puldadis_id);
  p.peta_pendaftaran_valid = p.su_spasial_di_kkp = p.su_tekstual_di_kkp = p.bt_valid_di_kkp = true;
  p.ba_penataan_fisik_nomor = `BA-PENATAAN/${state.docConfig.tahun || 2026}`;
  Object.assign(p, applyRegulatoryRules(p, pd, state.objections, Number(state.docConfig.tahun) || 2026));
  save();
  renderRekap();
  toast('Bidang K4 ditingkatkan ke KW1 dengan catatan wajib KKP.');
};

// ---------- DASHBOARD DESA LENGKAP + 13 TAHAP WORKFLOW & PENLOK 2026 ----------
function renderDashboard() {
  const ps = state.parcels, t = ps.length;
  const d7 = compute7DaftarPuldasik(ps, state.puldadis);
  const mapped = ps.filter(p => ['KW1', 'KW2', 'KW3'].includes(p.kw_status) || p.peta_pendaftaran_valid).length;
  const dse = ps.filter(p => p.dse_siap).length;
  const nopPadan = state.puldadis.filter(x => x.status_pemadanan_nop === 'PADAN').length;

  $('kpiGrid').innerHTML = [
    ['Total Puldadis', state.puldadis.length, 'text-[#0F2942]'],
    ['Indeks Pemetaan', `${t ? Math.round(mapped / t * 100) : 0}%`, 'text-emerald-700'],
    ['Sisa KW 4–6 (D3)', d7.D3.length, 'text-amber-600'],
    ['Overlap (D7)', d7.D7.length, 'text-red-600'],
    ['Pemadanan NIB–NOP', `${state.puldadis.length ? Math.round(nopPadan / state.puldadis.length * 100) : 0}%`, 'text-indigo-700'],
    ['DSE Siap (K1 Sah)', `${t ? Math.round(dse / t * 100) : 0}%`, 'text-blue-700']
  ].map(([l, v, c]) => `<div class="bg-white rounded-xl p-3 shadow-sm border"><div class="text-[10px] text-slate-500">${l}</div><div class="text-xl font-extrabold ${c}">${v}</div></div>`).join('');

  const fp = Math.round(state.village.tapak_bangunan_terdeteksi / Math.max(1, state.village.total_bangunan_estimasi) * 100);
  $('footprintLabel').textContent = `${fp}% (${state.village.tapak_bangunan_terdeteksi}/${state.village.total_bangunan_estimasi})`;
  $('footprintSlider').value = state.village.tapak_bangunan_terdeteksi;
  const bar = $('footprintBar');
  bar.style.width = `${Math.min(100, fp)}%`;
  bar.className = `h-3 rounded-full ${fp >= 60 ? 'bg-emerald-600' : 'bg-red-500'}`;

  const d = state.village.spmk_days;
  $('spmkDayInput').value = d;
  const sb = $('spmkBadge');
  sb.className = `text-xs font-semibold px-2.5 py-1 rounded-full border ${d <= 7 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`;
  sb.textContent = d <= 7 ? `Mitra KKP Tepat Waktu (${d}/7 hr)` : `Terlambat Mitra KKP (${d}/7 hr)`;

  // 13-Stage Workflow Stepper (Permen 6/2018 Pasal 4 ayat 4)
  const stages = schema?.ptsl_workflow_stages || [];
  const doneStage = state.village.workflow_stage_done || 6;
  $('workflow13Grid').innerHTML = stages.map(st => {
    const done = st.order <= doneStage;
    return `<button onclick="setVillageStage(${st.order})" class="text-left p-2 rounded-lg border text-[11px] transition ${done ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}">
      <div class="flex items-center justify-between"><span class="font-bold">Tahap ${st.order}</span><span>${done ? '✓' : '○'}</span></div>
      <div class="text-[10px] leading-tight mt-0.5">${st.label.replace(/^\d+\.\s*/, '')}</div>
    </button>`;
  }).join('');

  // Penlok 2026 & 10 Materi Penyuluhan
  $('chkPrioritas2026').checked = !!state.village.belum_penlok_2017_2025;
  $('chkOverlaySpasial').checked = !!state.village.overlay_spasial_lengkap;
  $('inpLokasiCadangan').value = state.village.lokasi_cadangan || '';
  const materi = schema?.penyuluhan_10_materi || [];
  const checkedSet = new Set(state.village.penyuluhan_checked || []);
  $('penyuluhanCountBadge').textContent = `${checkedSet.size}/10 Materi`;
  $('penyuluhanList').innerHTML = materi.map((m, idx) => `
    <label class="flex items-start gap-1.5 text-[11px] cursor-pointer">
      <input type="checkbox" ${checkedSet.has(idx) ? 'checked' : ''} onchange="toggleMateri(${idx}, this.checked)" class="mt-0.5 accent-emerald-600" />
      <span>${idx + 1}. ${m}</span>
    </label>`).join('');

  const cc = ['UNGU', 'HIJAU', 'PUTIH', 'MERAH'].map(c => ps.filter(p => p.boundary_symbol_color === c).length);
  if (colorChartInst) { colorChartInst.data.datasets[0].data = cc; colorChartInst.update(); }
  else colorChartInst = new Chart($('colorChart'), { type: 'doughnut', data: { labels: ['Ungu', 'Hijau', 'Putih', 'Merah'], datasets: [{ data: cc, backgroundColor: ['#7C3AED', '#16A34A', '#CBD5E1', '#DC2626'] }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } } });

  const kk = ['KW1', 'KW2', 'KW3', 'KW4', 'KW5', 'KW6', 'BARU'];
  const kc = kk.map(k => ps.filter(p => p.kw_status === k).length);
  if (kwChartInst) { kwChartInst.data.datasets[0].data = kc; kwChartInst.update(); }
  else kwChartInst = new Chart($('kwChart'), { type: 'bar', data: { labels: kk, datasets: [{ data: kc, backgroundColor: kk.map(k => KW_HEX[k]), borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } } });
}

window.setVillageStage = order => {
  state.village.workflow_stage_done = order;
  save();
  renderDashboard();
  toast(`Progres desa diperbarui hingga Tahap ${order}/13.`);
};
window.toggleMateri = (idx, on) => {
  const s = new Set(state.village.penyuluhan_checked || []);
  if (on) s.add(idx); else s.delete(idx);
  state.village.penyuluhan_checked = Array.from(s);
  save();
  $('penyuluhanCountBadge').textContent = `${s.size}/10 Materi`;
};
$('chkPrioritas2026').onchange = e => { state.village.belum_penlok_2017_2025 = e.target.checked; save(); };
$('chkOverlaySpasial').onchange = e => { state.village.overlay_spasial_lengkap = e.target.checked; save(); };
$('inpLokasiCadangan').oninput = e => { state.village.lokasi_cadangan = e.target.value; save(); };
$('footprintSlider').oninput = e => { state.village.tapak_bangunan_terdeteksi = Number(e.target.value); save(); renderDashboard(); };
$('spmkDayInput').oninput = e => { state.village.spmk_days = Number(e.target.value); save(); renderDashboard(); };

// ---------- KARTIR (3-7 HARI) & DI 201B (14 HARI KALENDER) ----------
function renderPengumuman() {
  const perm = ROLE_PERMISSIONS[state.role] || ROLE_PERMISSIONS.SATGAS_FISIK;
  $('objBadge').textContent = `${state.objections.length} Keberatan DI 309`;

  $('kartirList').innerHTML = state.parcels.map(p => {
    const o = state.puldadis.find(x => x.id === p.puldadis_id);
    const dur = diffDaysISO(p.klarifikasi_kartir_mulai, p.klarifikasi_kartir_selesai);
    const validDur = dur !== null && dur >= 3 && dur <= 7;
    return `<div class="p-3 rounded-lg border bg-slate-50 space-y-2 text-xs">
      <div class="flex flex-wrap justify-between items-center gap-2">
        <div>
          <strong>${o?.nama_pemohon || 'Bidang'}</strong> (${maskNik(o?.nik_pemohon)})
          <div class="text-[11px] text-slate-500">NIB: ${p.nib || '-'} • Respon: <strong>${p.kartir_respon_warga}</strong> • ${colorBadge(p.boundary_symbol_color)}</div>
          <div class="text-[10px] ${validDur ? 'text-emerald-700' : 'text-red-600'} mt-0.5">Jadwal Kartir: ${p.klarifikasi_kartir_mulai || '-'} s.d. ${p.klarifikasi_kartir_selesai || '-'} (${dur ?? '-'} hr kalender; wajib 3–7 hr)</div>
        </div>
        <div class="flex gap-1.5">
          <button onclick="kartirResp('${p.id}',true)" class="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold">Setuju Batas</button>
          <button onclick="kartirResp('${p.id}',false)" class="px-2.5 py-1 rounded bg-red-600 text-white font-semibold">Tidak Setuju</button>
        </div>
      </div>
    </div>`;
  }).join('');

  $('di201bList').innerHTML = state.parcels.map(p => {
    const o = state.puldadis.find(x => x.id === p.puldadis_id);
    const dur = diffDaysISO(p.pengumuman_mulai, p.pengumuman_selesai);
    const hasObj = state.objections.some(x => x.parcel_id === p.id);
    return `<div class="p-3 rounded-lg border bg-slate-50 space-y-2 text-xs">
      <div class="flex flex-wrap justify-between items-center gap-2">
        <div>
          <strong>${o?.nama_pemohon || 'Bidang'}</strong> (${maskNik(o?.nik_pemohon)}) ${clusterBadge(p.klaster_ptsl)}
          <div class="text-[11px] text-slate-500">${p.di202_disahkan ? (p.dse_siap ? 'Sah DI 202 • Siap Sertipikat-el (K1)' : 'Sah DI 202 dengan Catatan (Pasal 24 ayat 6)') : 'Masa Pengumuman DI 201B'}</div>
          <div class="text-[10px] ${(dur ?? 0) >= 14 ? 'text-emerald-700' : 'text-red-600'} mt-0.5">DI 201B: ${p.pengumuman_mulai || '-'} s.d. ${p.pengumuman_selesai || '-'} (${dur ?? '-'} hr kalender; wajib 14 hr)</div>
          ${hasObj ? '<div class="text-[10px] text-red-700 font-bold">⚠ Ada Keberatan DI 309 (Pemberitahuan Gugatan Pengadilan)</div>' : ''}
        </div>
        <div class="flex gap-1.5">
          <button onclick="openObj('${p.id}')" class="px-2.5 py-1 rounded bg-red-50 text-red-700 border border-red-200 font-semibold">Ajukan DI 309</button>
          ${perm.canApproveDI202 ? `<button onclick="sahDI202('${p.id}')" class="px-2.5 py-1 rounded navy-bg text-white font-semibold">Sahkan DI 202</button>` : ''}
        </div>
      </div>
    </div>`;
  }).join('');
}

window.kartirResp = (pid, ok) => {
  const p = state.parcels.find(x => x.id === pid);
  if (!p) return;
  const pd = state.puldadis.find(x => x.id === p.puldadis_id);
  p.kartir_respon_warga = ok ? 'SETUJU' : 'TIDAK_SETUJU';
  if (ok && p.boundary_symbol_color === 'MERAH') {
    return toast('Batas MERAH (sengketa/K2) wajib diselesaikan lewat mediasi DI 200 atau putusan pengadilan sebelum menjadi HIJAU.');
  }
  if (ok && p.boundary_symbol_color === 'PUTIH') {
    p.ba_persetujuan_batas_uploaded = true;
    p.boundary_symbol_color = 'HIJAU';
  }
  if (!ok) {
    p.ba_persetujuan_batas_uploaded = false;
    p.boundary_symbol_color = 'MERAH';
  }
  Object.assign(p, applyRegulatoryRules(p, pd, state.objections, Number(state.docConfig.tahun) || 2026));
  save();
  renderPengumuman();
  toast(ok ? `Setuju batas tercatat (Klaster ${p.klaster_ptsl}).` : 'Tidak setuju: warna batas MERAH & Klaster K2.');
};

window.openObj = pid => {
  activeObjId = pid;
  $('objModal').classList.remove('hidden');
  $('objModal').classList.add('flex');
};

window.sahDI202 = pid => {
  const p = state.parcels.find(x => x.id === pid);
  if (!p) return;
  const pd = state.puldadis.find(x => x.id === p.puldadis_id);
  const hasObj = state.objections.some(o => o.parcel_id === p.id);
  p.di202_disahkan = true;
  Object.assign(p, applyRegulatoryRules(p, pd, state.objections, Number(state.docConfig.tahun) || 2026));
  if (p.klaster_ptsl === 'K1' && !hasObj) {
    p.dse_siap = true;
    const notes = ['Memenuhi syarat Klaster 1 — siap Penetapan Hak & Sertipikat-el.'];
    if (pd?.status_bphtb === 'TERHUTANG') notes.push('Catat "Terutang BPHTB sesuai SP" pada BT & SHAT (Juknis 3/2023 hal. 51–52).');
    if (['ABSENTE', 'KELEBIHAN_MAKSIMUM'].includes(pd?.status_objek_khusus)) notes.push('Wajib pemberitahuan pengalihan hak absentee/kelebihan maksimum (hal. 55).');
    p.di202_catatan = notes.join(' ');
    toast('DI 202 disahkan (Klaster 1 — Siap Sertipikat-el).');
  } else {
    p.dse_siap = false;
    p.di202_catatan = hasObj
      ? 'Disahkan dengan catatan keberatan DI 309 — pemberitahuan gugatan ke Pengadilan (Pasal 24 ayat 6–7).'
      : `Disahkan dengan catatan (Klaster ${p.klaster_ptsl}) — belum memenuhi syarat penerbitan Sertipikat-el.`;
    toast(`DI 202 disahkan dengan CATATAN (Klaster ${p.klaster_ptsl}, bukan DSE Siap).`);
  }
  save();
  renderPengumuman();
};

$('cancelObjModal').onclick = () => { $('objModal').classList.add('hidden'); $('objModal').classList.remove('flex'); };
$('saveObjModal').onclick = () => {
  const n = $('objName').value.trim() || 'Warga';
  const u = $('objText').value.trim();
  if (!u) return toast('Isi uraian keberatan.');
  state.objections.unshift({ parcel_id: activeObjId, nama: n, uraian: u, status: 'TERCATAT', tanggal: new Date().toISOString().slice(0, 10) });
  const p = state.parcels.find(x => x.id === activeObjId);
  if (p) {
    const pd = state.puldadis.find(x => x.id === p.puldadis_id);
    p.boundary_symbol_color = 'MERAH';
    Object.assign(p, applyRegulatoryRules(p, pd, state.objections, Number(state.docConfig.tahun) || 2026));
  }
  save();
  renderPengumuman();
  $('objModal').classList.add('hidden');
  $('objModal').classList.remove('flex');
  toast('Keberatan DI 309 tercatat → otomatis Klaster K2 & batas MERAH.');
};

// ---------- SKB 3M & REGULASI (LOADED FROM ptsl-config-schema.json) ----------
function initRegulasiUI() {
  const cats = schema.skb_3_menteri_fee_categories || [];
  const skbSel = $('skbSelect');
  skbSel.innerHTML = cats.map(c => `<option value="${c.category}" ${c.category === 2 ? 'selected' : ''}>${c.label} — ${c.provinces.join(', ')}</option>`).join('');
  const updSkb = () => {
    const c = cats.find(x => x.category === Number(skbSel.value)) || cats[0];
    if (!c) return;
    $('skbResult').innerHTML = `<div class="text-slate-500">Plafon Maksimal (${c.label})</div><div class="text-2xl font-extrabold text-[#0F2942]">Rp${c.max_amount_idr.toLocaleString('id-ID')}</div><p>Termasuk surat pernyataan (Diktum KEEMPAT), <strong>3 patok + 1 meterai</strong> (Diktum KELIMA), operasional petugas desa (Diktum KEENAM). <strong>Tidak termasuk</strong> akta, BPHTB, dan PPh (Diktum KEDELAPAN).</p>`;
  };
  skbSel.onchange = updSkb;
  updSkb();

  const regs = schema.regulations || [];
  const renderRegSearch = () => {
    const q = ($('regQuery').value || '').toLowerCase();
    const h = regs.filter(x => x.t.toLowerCase().includes(q) || x.r.toLowerCase().includes(q));
    $('regAnswer').innerHTML = h.length
      ? h.map(x => `<div class="mb-2.5 pb-2 border-b last:border-b-0"><strong>${x.t}</strong><br/>${x.r}</div>`).join('')
      : 'Tidak ditemukan. Coba kata kunci: kartir, 5%, BPHTB, NOP, K3, 14 hari, MASDASIK, Penlok.';
  };
  $('btnAskReg').onclick = renderRegSearch;
  renderRegSearch();
}

// ---------- DOKUMEN & CETAK (22 FORMULIR + WORD PNG CANVAS SKETCH) ----------
function renderDocPreview() {
  const tpl = $('docTemplateSelect').value;
  const pid = $('docParcelSelect').value;
  const collective = COLLECTIVE_TEMPLATES.includes(tpl);
  $('docParcelSelectWrap').classList.toggle('opacity-50', collective);
  $('docRegNote').textContent = DOC_NOTES[tpl] || '';
  $('docPaper').innerHTML = buildDocHtml(tpl, pid, state, $('docDate').value, false);
}

function initDocTab(preselectPuldadisId) {
  const cfg = state.docConfig;
  $('cfgKantah').value = cfg.kantah;
  $('cfgAlamat').value = cfg.alamat;
  $('cfgSkPenlok').value = cfg.sk_penlok;
  $('cfgTahun').value = cfg.tahun;
  $('cfgKetua').value = cfg.ketua_panitia;
  $('cfgWakaFisik').value = cfg.waka_fisik;
  $('cfgWakaYuridis').value = cfg.waka_yuridis;
  $('cfgLurah').value = cfg.lurah_kades;
  if (!$('docDate').value) $('docDate').value = new Date().toISOString().slice(0, 10);

  const sel = $('docParcelSelect');
  const prev = preselectPuldadisId || sel.value;
  sel.innerHTML = state.puldadis.map(r => {
    const pc = state.parcels.find(x => x.puldadis_id === r.id);
    return `<option value="${r.id}">${r.kode_berkas} — ${r.nama_pemohon} (${pc?.nib || 'Belum NIB'})</option>`;
  }).join('');
  if (prev && state.puldadis.some(x => x.id === prev)) sel.value = prev;
  renderDocPreview();
}

function exportWordHtml(filename, innerHtml) {
  const paper = $('docPaperSize')?.value === 'A4' ? '210mm 297mm' : '215mm 330mm';
  const wordDoc = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><title>${filename}</title>
    <style>
      @page WordSection1 { size: ${paper}; margin: 18mm 18mm 18mm 20mm; }
      div.WordSection1 { page: WordSection1; font-family: 'Times New Roman', serif; font-size: 11pt; line-height: 1.4; color: #000; }
      table { border-collapse: collapse; width: 100%; }
      th, td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
      .no-border td, .no-border th { border: none !important; padding: 2px 4px; }
    </style></head>
    <body><div class="WordSection1">${innerHtml}</div></body></html>`;
  dl(filename, '\uFEFF' + wordDoc, 'application/msword;charset=utf-8');
}

$('docTemplateSelect').onchange = renderDocPreview;
$('docParcelSelect').onchange = renderDocPreview;
$('docDate').onchange = renderDocPreview;
$('btnSaveDocCfg').onclick = () => {
  state.docConfig = {
    kantah: $('cfgKantah').value.trim() || 'KANTOR PERTANAHAN',
    alamat: $('cfgAlamat').value.trim(),
    sk_penlok: $('cfgSkPenlok').value.trim(),
    tahun: $('cfgTahun').value.trim() || '2026',
    ketua_panitia: $('cfgKetua').value.trim(),
    waka_fisik: $('cfgWakaFisik').value.trim(),
    waka_yuridis: $('cfgWakaYuridis').value.trim(),
    lurah_kades: $('cfgLurah').value.trim()
  };
  save();
  renderDocPreview();
  toast('Pengaturan Kop Surat & Pejabat Panitia tersimpan.');
};
$('btnDocPrintPdf').onclick = () => window.print();
$('btnDocExportWord').onclick = () => {
  const tpl = $('docTemplateSelect').value;
  const pid = $('docParcelSelect').value;
  const r = state.puldadis.find(x => x.id === pid);
  const slug = (r?.kode_berkas || 'PTSL').replace(/[^a-zA-Z0-9_-]/g, '');
  exportWordHtml(`${tpl}_${slug}.doc`, buildDocHtml(tpl, pid, state, $('docDate').value, true));
};
$('btnDocExportBundle').onclick = () => {
  const pid = $('docParcelSelect').value;
  const r = state.puldadis.find(x => x.id === pid);
  const slug = (r?.kode_berkas || 'PTSL').replace(/[^a-zA-Z0-9_-]/g, '');
  const forms = ['DI201', 'SPPF', 'DI201A', 'IIPPBT', 'DI107', 'SP_BPHTB_KURANG'];
  const combined = forms.map(f => buildDocHtml(f, pid, state, $('docDate').value, true)).join('<br clear="all" style="page-break-before:always;" />');
  exportWordHtml(`BUNDEL_LENGKAP_${slug}.doc`, combined);
};

window.openPrint = id => {
  switchTab('dokumen');
  initDocTab(id);
  toast('Dokumen bidang siap dicetak PDF atau diekspor Word (.doc).');
};

// ---------- EXPORTS ----------
$('btnExpGeoJson').onclick = () => dl('sim-ptsl-puldasik.geojson', JSON.stringify({
  type: 'FeatureCollection',
  features: state.parcels.map(p => {
    const pd = state.puldadis.find(d => d.id === p.puldadis_id);
    return {
      type: 'Feature',
      properties: {
        kode_berkas: pd?.kode_berkas || '', nib: p.nib, nop_pbb: pd?.nop_pbb || '',
        padan_nop: pd?.status_pemadanan_nop || '', kw: p.kw_status, klaster: p.klaster_ptsl,
        warna: p.boundary_symbol_color, luas_ukur: p.luas_ukur_m2, iippbt: p.penggunaan_tanah_iippbt,
        metode_ukur: p.metode_ukur, overlap: p.is_overlap, tahap: p.tahap_workflow
      },
      geometry: { type: 'Polygon', coordinates: [p.coords.map(([a, b]) => [b, a]).concat([[p.coords[0][1], p.coords[0][0]]])] }
    };
  })
}, null, 2), 'application/geo+json');

$('btnExpCsv').onclick = () => dl('sim-ptsl-rekap-nominatif.csv',
  'kode,nama,nik,subjek,nop,status_padan_nop,bphtb,status_puldadis,nib,kw,klaster,warna,tahap,luas_tertulis,luas_ukur\n' +
  state.puldadis.map(r => {
    const p = state.parcels.find(x => x.puldadis_id === r.id);
    return [r.kode_berkas, `"${r.nama_pemohon}"`, r.nik_pemohon, r.jenis_subjek, r.nop_pbb, r.status_pemadanan_nop, r.status_bphtb, r.status_puldadis, p?.nib || '', p?.kw_status || '', p?.klaster_ptsl || '', p?.boundary_symbol_color || '', p?.tahap_workflow || '', r.luas_tertulis_m2, p?.luas_ukur_m2 || ''].join(',');
  }).join('\n'),
  'text/csv'
);

$('btnExpJson').onclick = () => dl('sim-ptsl-terpadu-v5.json', JSON.stringify(state, null, 2), 'application/json');

// ---------- SUPABASE CLOUD SYNC MODAL ----------
$('btnCloudSyncOpen').onclick = () => {
  const cfg = getSupabaseConfig();
  $('sbUrlInput').value = cfg.url;
  $('sbKeyInput').value = cfg.anonKey;
  $('cloudSyncStatus').textContent = '';
  $('cloudModal').classList.remove('hidden');
  $('cloudModal').classList.add('flex');
};
$('closeCloudModal').onclick = () => { $('cloudModal').classList.add('hidden'); $('cloudModal').classList.remove('flex'); };
$('btnRunCloudSync').onclick = async () => {
  saveSupabaseConfig($('sbUrlInput').value, $('sbKeyInput').value);
  updateNetBadge();
  $('cloudSyncStatus').textContent = 'Menyinkronkan data ke Supabase...';
  const res = await syncStateToSupabase(state);
  $('cloudSyncStatus').textContent = res.message;
  $('cloudSyncStatus').className = res.ok ? 'text-xs font-semibold text-emerald-700' : 'text-xs font-semibold text-red-600';
  toast(res.message);
};

// ---------- BOOTSTRAP ----------
async function init() {
  schema = await loadSchemaConfig();
  initRegulasiUI();
  updateNetBadge();
  $('slaGsd').value = state.village.gsd_m ?? 0.08;
  $('slaCe90').value = state.village.ce90_m ?? 0.25;
  $('slaDtm').value = state.village.dtm_v_m ?? 1.2;
  $('roleSelect').value = state.role || 'SATGAS_FISIK';
  save();
  updateModeUI();
  initMap();
  renderLinkOpts();
  renderSavedParcels();
  applyRoleAccess(state.role || 'SATGAS_FISIK');
  if (window.lucide) window.lucide.createIcons();
}

init();
