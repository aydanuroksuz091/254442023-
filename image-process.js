/* Gerçek kamera görüntüsünden form köşelerini bulur, perspektifi düzeltir ve baloncukları okur. */
function grayAt(data, index) {
  return 0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2];
}

function detectMarkers(sourceCanvas) {
  // İşleme boyutunu sınırlamak mobil cihazlarda akıcı tarama sağlar.
  const scale = Math.min(1, 700 / sourceCanvas.width);
  const w = Math.max(1, Math.round(sourceCanvas.width * scale));
  const h = Math.max(1, Math.round(sourceCanvas.height * scale));
  const small = document.createElement('canvas');
  small.width = w; small.height = h;
  const sctx = small.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(sourceCanvas, 0, 0, w, h);
  const pixels = sctx.getImageData(0, 0, w, h).data;
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const candidates = [];
  const minSide = Math.max(8, w * 0.025);
  const maxSide = w * 0.14;

  // Siyah kare/daire çerçevelerini bağlı bileşen olarak bul.
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const start = y * w + x;
      if (seen[start] || grayAt(pixels, start * 4) > 125) continue;
      let head = 0, tail = 0;
      queue[tail++] = start; seen[start] = 1;
      let minX = x, maxX = x, minY = y, maxY = y, count = 0;
      while (head < tail) {
        const p = queue[head++], px = p % w, py = (p / w) | 0;
        count++;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = px + dx, ny = py + dy;
          if (nx <= 0 || ny <= 0 || nx >= w - 1 || ny >= h - 1) continue;
          const np = ny * w + nx;
          if (!seen[np] && grayAt(pixels, np * 4) <= 125) {
            seen[np] = 1;
            if (tail < queue.length) queue[tail++] = np;
          }
        }
      }
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      const ratio = bw / Math.max(1, bh);
      const boxArea = bw * bh;
      if (count < 35 || bw < minSide || bh < minSide || bw > maxSide || bh > maxSide) continue;
      if (ratio < 0.72 || ratio > 1.38 || boxArea < 70) continue;
      candidates.push({
        x: ((minX + maxX) / 2) / scale,
        y: ((minY + maxY) / 2) / scale,
        bw: bw / scale, bh: bh / scale,
        density: count / boxArea,
        area: boxArea
      });
    }
  }
  if (candidates.length < 4) return null;

  // En büyük ve kareye yakın bileşenlerden, görüntünün dört köşesini oluşturan grubu seç.
  candidates.sort((a, b) => b.area - a.area);
  const pool = candidates.slice(0, 24);
  let best = null, bestScore = -Infinity;
  for (let a = 0; a < pool.length - 3; a++)
    for (let b = a + 1; b < pool.length - 2; b++)
      for (let c = b + 1; c < pool.length - 1; c++)
        for (let d = c + 1; d < pool.length; d++) {
          const pts = [pool[a], pool[b], pool[c], pool[d]];
          const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
          const spanX = Math.max(...xs) - Math.min(...xs);
          const spanY = Math.max(...ys) - Math.min(...ys);
          if (spanX < sourceCanvas.width * 0.28 || spanY < sourceCanvas.height * 0.28) continue;
          const center = { x: xs.reduce((s, v) => s + v, 0) / 4, y: ys.reduce((s, v) => s + v, 0) / 4 };
          pts.sort((p1, p2) => Math.atan2(p1.y - center.y, p1.x - center.x) - Math.atan2(p2.y - center.y, p2.x - center.x));
          const polygonArea = Math.abs(pts.reduce((sum, p, i) => {
            const n = pts[(i + 1) % 4]; return sum + p.x * n.y - n.x * p.y;
          }, 0)) / 2;
          const sizePenalty = pts.reduce((sum, p) => sum + Math.abs(p.bw - p.bh) * 4, 0);
          const score = polygonArea - sizePenalty;
          if (score > bestScore) { bestScore = score; best = pts.slice(); }
        }
  if (!best) return null;

  // Kare işaretlerin dört köşesi dolu siyah; daire işaretin köşeleri beyazdır.
  // Önceki sürüm merkeze yakın pikselleri örneklediği için kare/daire ayrımı
  // güvenilir değildi ve perspektif düzeltme yanlış yönde yapılabiliyordu.
  function cornerInk(point) {
    const cx = Math.round(point.x * scale), cy = Math.round(point.y * scale);
    const hx = point.bw * scale / 2, hy = point.bh * scale / 2;
    const offsets = [0.70, 0.76, 0.82, 0.88];
    let dark = 0, total = 0;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      for (const ox of offsets) for (const oy of offsets) {
        const px = Math.round(cx + sx * hx * ox);
        const py = Math.round(cy + sy * hy * oy);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        total++;
        if (grayAt(pixels, (py * w + px) * 4) < 135) dark++;
      }
    }
    return total ? dark / total : 1;
  }
  const cornerScores = best.map(cornerInk);
  let circleIndex = 0;
  for (let i = 1; i < 4; i++) if (cornerScores[i] < cornerScores[circleIndex]) circleIndex = i;
  // Daire ile karelerin ayrımı net değilse yanlış yönlü okuma yapma.
  const sortedScores = cornerScores.slice().sort((a,b)=>a-b);
  if (sortedScores[1] - sortedScores[0] < 0.12) {
    window.lastScanMessage = 'Yön işareti ayırt edilemedi. Sağ alttaki daire ve üç kare tamamen görünür olsun.';
    return null;
  }
  return { ordered: best, circleIndex };
}

function solveLinear(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let max = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[max][i])) max = r;
    [A[i], A[max]] = [A[max], A[i]]; [b[i], b[max]] = [b[max], b[i]];
    const div = A[i][i]; if (Math.abs(div) < 1e-10) return null;
    for (let j = i; j < n; j++) A[i][j] /= div; b[i] /= div;
    for (let r = 0; r < n; r++) if (r !== i) {
      const f = A[r][i];
      for (let j = i; j < n; j++) A[r][j] -= f * A[i][j];
      b[r] -= f * b[i];
    }
  }
  return b;
}
function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i], { x: u, y: v } = dst[i];
    A.push([x,y,1,0,0,0,-u*x,-u*y]); b.push(u);
    A.push([0,0,0,x,y,1,-v*x,-v*y]); b.push(v);
  }
  const h = solveLinear(A, b); return h && [...h, 1];
}
function warpPerspective(source, markers) {
  const W = 700, H = 990;
  const output = document.createElement('canvas'); output.width = W; output.height = H;
  const out = output.getContext('2d', { willReadFrequently: true });
  const ring = markers.ordered, ci = markers.circleIndex;
  const circle = ring[ci], previous = ring[(ci + 3) % 4], next = ring[(ci + 1) % 4], opposite = ring[(ci + 2) % 4];
  // Daire standart formun sağ-alt köşesidir; diğer köşeler bu bilgiyle yönlendirilir.
  const src = [opposite, previous, circle, next];
  const dst = [
    { x: W * 17.5 / 210, y: H * 17.5 / 297 },
    { x: W * 192.5 / 210, y: H * 17.5 / 297 },
    { x: W * 192.5 / 210, y: H * 279.5 / 297 },
    { x: W * 17.5 / 210, y: H * 279.5 / 297 }
  ];
  const inverse = homography(dst, src); if (!inverse) return null;
  const srcData = source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, source.width, source.height).data;
  const outData = out.createImageData(W, H), od = outData.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const den = inverse[6] * x + inverse[7] * y + 1;
    if (Math.abs(den) < 1e-8) continue;
    const sx = (inverse[0] * x + inverse[1] * y + inverse[2]) / den;
    const sy = (inverse[3] * x + inverse[4] * y + inverse[5]) / den;
    if (sx < 0 || sy < 0 || sx >= source.width - 1 || sy >= source.height - 1) continue;
    const ix = Math.floor(sx), iy = Math.floor(sy), fx = sx - ix, fy = sy - iy;
    const i = (iy * source.width + ix) * 4, j = (y * W + x) * 4;
    for (let k = 0; k < 3; k++) {
      const top = srcData[i+k] * (1-fx) + srcData[i+4+k] * fx;
      const bottom = srcData[i+source.width*4+k] * (1-fx) + srcData[i+source.width*4+4+k] * fx;
      od[j+k] = top * (1-fy) + bottom * fy;
    }
    od[j+3] = 255;
  }
  out.putImageData(outData, 0, 0); return output;
}

function simulateFormRead(ctx) {
  const markers = detectMarkers(ctx.canvas);
  if (!markers) { window.lastScanMessage = window.lastScanMessage || 'Köşe işaretleri bulunamadı. Üç kare ve daire kadrajda olsun; formun üst kenarını kameranın soluna çevirin.'; return null; }
  const rectified = warpPerspective(ctx.canvas, markers);
  if (!rectified) { window.lastScanMessage = 'Formun perspektifi düzeltilemedi. Sayfayı düz tutun.'; return null; }
  const rctx = rectified.getContext('2d', { willReadFrequently: true });
  const result = readBubbles(rctx, calculateBubbleCoordinates(rectified.width, rectified.height));
  result.rectifiedCanvas = rectified;
  if (result.studentId.includes('X') || result.studentId.includes('?')) {
    window.lastScanMessage = 'Öğrenci numarası net okunamadı. Her hanede tek rakam işaretli olmalı.'; return null;
  }
  window.lastScanMessage = 'Form bulundu, işaretler okunuyor…';
  return result;
}
