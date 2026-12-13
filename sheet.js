// Koordinatlar, hocanın verdiği standart form.html dosyasındaki mm değerleriyle birebir eşleştirilir.
const SHEET = { widthMM: 210, heightMM: 297, questions: 25, options: ['A','B','C','D','E'] };
function calculateBubbleCoordinates(width, height) {
  const sx = width / SHEET.widthMM, sy = height / SHEET.heightMM;
  const studentId = [], answers = [];
  for (let digit = 0; digit < 9; digit++) {
    const row = [];
    for (let val = 0; val < 10; val++) row.push({ x: (60 + val * 10) * sx, y: (62 + digit * 8) * sy });
    studentId.push(row);
  }
  const starts = [25, 82.5, 140];
  for (let q = 0; q < 25; q++) {
    const col = Math.floor(q / 10), row = q % 10, opts = [];
    for (let o = 0; o < 5; o++) opts.push({ x: (starts[col] + 6 + o * 9) * sx, y: (145 + row * 13) * sy });
    answers.push(opts);
  }
  return { studentId, answers };
}
function readBubbles(ctx, coords) {
  const result = { studentId: '', answers: [] };
  const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  const data = image.data, width = image.width, height = image.height;
  const scale = width / SHEET.widthMM;
  // Harf/rakam baskısını ve dış çemberi dışarıda bırakıp baloncuğun iç halkasını örnekle.
  function fill(point) {
    const cx = Math.round(point.x), cy = Math.round(point.y);
    const outer = 2.65 * scale, inner = 1.45 * scale, radius = Math.ceil(outer);
    let dark = 0, total = 0;
    for (let y = Math.max(0, cy-radius); y <= Math.min(height-1, cy+radius); y++) {
      for (let x = Math.max(0, cx-radius); x <= Math.min(width-1, cx+radius); x++) {
        const distance = Math.hypot(x-cx, y-cy);
        if (distance < inner || distance > outer) continue;
        const i = (y * width + x) * 4;
        const gray = 0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2];
        if (gray < 135) dark++;
        total++;
      }
    }
    return total ? dark / total : 0;
  }
  for (const row of coords.studentId) {
    const values = row.map(fill), marked = values.map((v,i) => v > 0.22 ? i : null).filter(v => v !== null);
    result.studentId += marked.length === 1 ? String(marked[0]) : marked.length === 0 ? '?' : 'X';
  }
  for (const options of coords.answers) {
    const marked = options.map((p,i) => fill(p) > 0.22 ? SHEET.options[i] : null).filter(Boolean);
    result.answers.push(marked.length === 0 ? null : marked.length === 1 ? marked[0] : marked);
  }
  return result;
}
