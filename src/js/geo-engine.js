// Geodesic, TM-3° (DGN95), COGO, Snapping, True Polygon Overlap, and Sketch Engines

export function areaM2(pts) {
  if (!pts || pts.length < 3) return 0;
  const R = 6378137;
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [la1, ln1] = pts[i];
    const [la2, ln2] = pts[(i + 1) % pts.length];
    a += ((ln2 - ln1) * Math.PI / 180) * (2 + Math.sin(la1 * Math.PI / 180) + Math.sin(la2 * Math.PI / 180));
  }
  return Math.abs(a * R * R / 2);
}

export function haversineM(c1, c2) {
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(c2[0] - c1[0]);
  const dLng = toRad(c2[1] - c1[1]);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(c1[0])) * Math.cos(toRad(c2[0])) * Math.sin(dLng / 2) ** 2;
  return 6378137 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function perimM(pts) {
  if (!pts || pts.length < 2) return 0;
  let t = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i < pts.length - 1 || pts.length >= 3) {
      t += haversineM(pts[i], pts[(i + 1) % pts.length]);
    }
  }
  return t;
}

export function calcAzimuthAndDist(c1, c2) {
  const toRad = d => d * Math.PI / 180;
  const toDeg = r => r * 180 / Math.PI;
  const dist = haversineM(c1, c2);
  const dLng = toRad(c2[1] - c1[1]);
  const y = Math.sin(dLng) * Math.cos(toRad(c2[0]));
  const x = Math.cos(toRad(c1[0])) * Math.sin(toRad(c2[0])) - Math.sin(toRad(c1[0])) * Math.cos(toRad(c2[0])) * Math.cos(dLng);
  const az = (toDeg(Math.atan2(y, x)) + 360) % 360;
  return { dist: dist.toFixed(2), az: az.toFixed(1) };
}

export function destPoint(lat, lng, distM, bearingDeg) {
  const R = 6378137;
  const brng = bearingDeg * Math.PI / 180;
  const d = distM / R;
  const lat1 = lat * Math.PI / 180;
  const lng1 = lng * Math.PI / 180;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brng));
  const lng2 = lng1 + Math.atan2(Math.sin(brng) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
  return [lat2 * 180 / Math.PI, lng2 * 180 / Math.PI];
}

export function snapVertex(lat, lng, parcels, enabled, thresholdM = 6.0) {
  if (!enabled) return { pt: [lat, lng], snapped: false };
  let best = null;
  let minD = thresholdM;
  for (const p of parcels) {
    for (const c of (p.coords || [])) {
      const d = haversineM([lat, lng], c);
      if (d < minD) {
        minD = d;
        best = [c[0], c[1]];
      }
    }
  }
  return best ? { pt: best, snapped: true } : { pt: [lat, lng], snapped: false };
}

// ---------- TRUE POLYGON OVERLAP (NOT JUST BBOX!) ----------
function bbox(c) {
  const la = c.map(x => x[0]);
  const ln = c.map(x => x[1]);
  return { a: Math.min(...la), b: Math.max(...la), c: Math.min(...ln), d: Math.max(...ln) };
}

function pointOnSegment(p, a, b, eps = 1e-7) {
  const cross = (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]);
  if (Math.abs(cross) > eps) return false;
  const dot = (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]);
  if (dot < -eps) return false;
  const sqLen = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  return dot <= sqLen + eps;
}

function pointStrictlyInsidePolygon(pt, poly) {
  // Returns true only if pt is strictly inside poly (ignoring boundary touches)
  for (let i = 0; i < poly.length; i++) {
    if (pointOnSegment(pt, poly[i], poly[(i + 1) % poly.length])) return false;
  }
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][1], yi = poly[i][0];
    const xj = poly[j][1], yj = poly[j][0];
    const intersect = ((yi > pt[0]) !== (yj > pt[0])) &&
      (pt[1] < (xj - xi) * (pt[0] - yi) / ((yj - yi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function properSegmentsCross(a, b, c, d, eps = 1e-10) {
  const orient = (p, q, r) => (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
  const o1 = orient(a, b, c), o2 = orient(a, b, d);
  const o3 = orient(c, d, a), o4 = orient(c, d, b);
  return ((o1 > eps && o2 < -eps) || (o1 < -eps && o2 > eps)) &&
         ((o3 > eps && o4 < -eps) || (o3 < -eps && o4 > eps));
}

function centroid(poly) {
  let lat = 0, lng = 0;
  for (const p of poly) { lat += p[0]; lng += p[1]; }
  return [lat / poly.length, lng / poly.length];
}

export function polygonsTrulyOverlap(polyA, polyB) {
  if (!polyA || polyA.length < 3 || !polyB || polyB.length < 3) return false;
  const x = bbox(polyA), y = bbox(polyB);
  if (!(x.a < y.b && x.b > y.a && x.c < y.d && x.d > y.c)) return false;

  // 1. Check strict crossing edges
  for (let i = 0; i < polyA.length; i++) {
    const a1 = polyA[i], a2 = polyA[(i + 1) % polyA.length];
    for (let j = 0; j < polyB.length; j++) {
      const b1 = polyB[j], b2 = polyB[(j + 1) % polyB.length];
      if (properSegmentsCross(a1, a2, b1, b2)) return true;
    }
  }
  // 2. Check vertices or edge midpoints or centroid strictly inside the other polygon
  for (const p of polyA) if (pointStrictlyInsidePolygon(p, polyB)) return true;
  for (const p of polyB) if (pointStrictlyInsidePolygon(p, polyA)) return true;
  for (let i = 0; i < polyA.length; i++) {
    const m = [(polyA[i][0] + polyA[(i + 1) % polyA.length][0]) / 2, (polyA[i][1] + polyA[(i + 1) % polyA.length][1]) / 2];
    if (pointStrictlyInsidePolygon(m, polyB)) return true;
  }
  if (pointStrictlyInsidePolygon(centroid(polyA), polyB)) return true;
  if (pointStrictlyInsidePolygon(centroid(polyB), polyA)) return true;
  return false;
}

export function isOverlapCheck(coords, parcels, ignorePuldadisId) {
  if (!coords || coords.length < 3) return false;
  return parcels.some(p => {
    if (p.puldadis_id === ignorePuldadisId || !p.coords || p.coords.length < 3) return false;
    return polygonsTrulyOverlap(coords, p.coords);
  });
}

// ---------- PROYEKSI RESMI BPN: WGS84 -> TM-3° (DGN95) ----------
export function wgs84ToTm3(latDeg, lngDeg) {
  const a = 6378137.0, f = 1 / 298.257223563, e2 = 2 * f - f * f, ep2 = e2 / (1 - e2), k0 = 0.9999;
  const utmZone = Math.floor((lngDeg + 180) / 6) + 1;
  const utmStart = (utmZone - 1) * 6 - 180;
  const sub = (lngDeg - utmStart) < 3 ? 1 : 2;
  const lon0Deg = utmStart + (sub === 1 ? 1.5 : 4.5);
  const phi = latDeg * Math.PI / 180, lam = lngDeg * Math.PI / 180, lam0 = lon0Deg * Math.PI / 180;
  const N = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
  const T = Math.tan(phi) ** 2, C = ep2 * Math.cos(phi) ** 2, A = Math.cos(phi) * (lam - lam0);
  const M = a * (
    (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * phi
    - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * phi)
    + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * phi)
    - (35 * e2 ** 3 / 3072) * Math.sin(6 * phi)
  );
  const x = 200000 + k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5 / 120);
  const y = 1500000 + k0 * (M + N * Math.tan(phi) * (A ** 2 / 2 + (5 - T + 9 * C + 4 * C ** 2) * A ** 4 / 24 + (61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6 / 720));
  return { zone: `${utmZone}.${sub}`, lon0: lon0Deg, x: x.toFixed(2), y: y.toFixed(2) };
}

// ---------- SKETSA BIDANG: SVG (Browser/PDF) + PNG Canvas (MS Word .doc) ----------
export function buildParcelSvgSketch(coords, batas) {
  if (!coords || coords.length < 3) {
    return '<div style="border:1px dashed #999; padding:24px; text-align:center; color:#666;">Belum ada geometri poligon untuk digambar sketsa.</div>';
  }
  const lats = coords.map(c => c[0]), lngs = coords.map(c => c[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const spanLat = Math.max(maxLat - minLat, 0.00005), spanLng = Math.max(maxLng - minLng, 0.00005);
  const W = 460, H = 220, pad = 42;
  const scale = Math.min((W - 2 * pad) / spanLng, (H - 2 * pad) / spanLat);
  const pts = coords.map(([la, ln]) => [
    pad + (ln - minLng) * scale + ((W - 2 * pad) - spanLng * scale) / 2,
    H - pad - (la - minLat) * scale - ((H - 2 * pad) - spanLat * scale) / 2
  ]);
  const polyStr = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  let labels = '';
  pts.forEach((p, i) => {
    const nxt = pts[(i + 1) % pts.length];
    const seg = calcAzimuthAndDist(coords[i], coords[(i + 1) % coords.length]);
    const mx = (p[0] + nxt[0]) / 2, my = (p[1] + nxt[1]) / 2;
    labels += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="#0F2942" />`;
    labels += `<text x="${(p[0] + 6).toFixed(1)}" y="${(p[1] - 5).toFixed(1)}" font-size="9.5" font-weight="bold" fill="#0F2942">P${i + 1}</text>`;
    labels += `<text x="${mx.toFixed(1)}" y="${(my - 4).toFixed(1)}" font-size="8.5" text-anchor="middle" fill="#B91C1C" font-weight="bold">${seg.dist}m</text>`;
  });
  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:220px; border:1px solid #000; background:#fff;">
      <text x="${W - 22}" y="20" font-size="11" font-weight="bold" text-anchor="middle">U</text>
      <line x1="${W - 22}" y1="24" x2="${W - 22}" y2="48" stroke="#000" stroke-width="1.5" />
      <polygon points="${W - 22},22 ${W - 26},30 ${W - 18},30" fill="#000" />
      <text x="${W / 2}" y="14" font-size="9.5" text-anchor="middle" fill="#222">Utara: ${batas.utara || '-'}</text>
      <text x="${W / 2}" y="${H - 7}" font-size="9.5" text-anchor="middle" fill="#222">Selatan: ${batas.selatan || '-'}</text>
      <text x="8" y="${H / 2}" font-size="9.5" fill="#222">Barat: ${batas.barat || '-'}</text>
      <text x="${W - 8}" y="${H / 2}" font-size="9.5" text-anchor="end" fill="#222">Timur: ${batas.timur || '-'}</text>
      <polygon points="${polyStr}" fill="rgba(22,163,74,0.12)" stroke="#0F2942" stroke-width="2" />
      ${labels}
    </svg>`;
}

export function buildParcelPngSketch(coords, batas) {
  if (!coords || coords.length < 3 || typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  const W = 540, H = 250, pad = 48;
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  const lats = coords.map(pt => pt[0]), lngs = coords.map(pt => pt[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const spanLat = Math.max(maxLat - minLat, 0.00005), spanLng = Math.max(maxLng - minLng, 0.00005);
  const scale = Math.min((W - 2 * pad) / spanLng, (H - 2 * pad) / spanLat);
  const pts = coords.map(([la, ln]) => [
    pad + (ln - minLng) * scale + ((W - 2 * pad) - spanLng * scale) / 2,
    H - pad - (la - minLat) * scale - ((H - 2 * pad) - spanLat * scale) / 2
  ]);

  // North arrow
  ctx.fillStyle = '#000';
  ctx.font = 'bold 12px serif';
  ctx.textAlign = 'center';
  ctx.fillText('U', W - 24, 22);
  ctx.beginPath(); ctx.moveTo(W - 24, 26); ctx.lineTo(W - 24, 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W - 24, 24); ctx.lineTo(W - 29, 34); ctx.lineTo(W - 19, 34); ctx.closePath(); ctx.fill();

  // Borders text
  ctx.font = '11px serif';
  ctx.fillStyle = '#222';
  ctx.textAlign = 'center';
  ctx.fillText(`Utara: ${batas.utara || '-'}`, W / 2, 16);
  ctx.fillText(`Selatan: ${batas.selatan || '-'}`, W / 2, H - 8);
  ctx.textAlign = 'left';
  ctx.fillText(`Barat: ${batas.barat || '-'}`, 8, H / 2);
  ctx.textAlign = 'right';
  ctx.fillText(`Timur: ${batas.timur || '-'}`, W - 8, H / 2);

  // Polygon
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
  ctx.closePath();
  ctx.fillStyle = 'rgba(22, 163, 74, 0.14)';
  ctx.fill();
  ctx.strokeStyle = '#0F2942';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Vertices & side distances
  pts.forEach((p, i) => {
    const nxt = pts[(i + 1) % pts.length];
    const seg = calcAzimuthAndDist(coords[i], coords[(i + 1) % coords.length]);
    ctx.fillStyle = '#0F2942';
    ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`P${i + 1}`, p[0] + 6, p[1] - 5);
    ctx.fillStyle = '#B91C1C';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${seg.dist}m`, (p[0] + nxt[0]) / 2, (p[1] + nxt[1]) / 2 - 4);
  });
  return c.toDataURL('image/png');
}
