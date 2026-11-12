// So sánh "trước/sau" dạng JSON theo từng dòng (LCS), ghép các dòng bị thay đổi nằm cạnh nhau

// Giá trị bất kỳ -> mảng dòng đã định dạng; không có dữ liệu -> null
export function toPrettyLines(value) {
  if (value === null || value === undefined || value === '') return null;
  let v = value;
  if (typeof v === 'string') {
    try {
      v = JSON.parse(v);
    } catch {
      return v.split('\n'); // không phải JSON: giữ nguyên chuỗi
    }
  }
  return JSON.stringify(v, null, 2).split('\n');
}

function lcsOps(a, b) {
  const n = a.length;
  const m = b.length;
  // Quá lớn thì so sánh theo vị trí cho nhẹ
  if (n * m > 400000) {
    const ops = [];
    for (let i = 0; i < Math.max(n, m); i++) {
      if (i < n && i < m && a[i] === b[i]) ops.push({ t: 'eq', a: a[i], b: b[i] });
      else {
        if (i < n) ops.push({ t: 'del', a: a[i] });
        if (i < m) ops.push({ t: 'add', b: b[i] });
      }
    }
    return ops;
  }
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { ops.push({ t: 'eq', a: a[i], b: b[j] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ t: 'del', a: a[i] }); i++; }
    else { ops.push({ t: 'add', b: b[j] }); j++; }
  }
  while (i < n) ops.push({ t: 'del', a: a[i++] });
  while (j < m) ops.push({ t: 'add', b: b[j++] });
  return ops;
}

// -> [{ left: {text, type} | null, right: {text, type} | null }], type: 'eq' | 'del' | 'add'
export function buildDiffRows(before, after) {
  const rows = [];
  let dels = [];
  let adds = [];
  const flush = () => {
    const k = Math.max(dels.length, adds.length);
    for (let x = 0; x < k; x++) {
      rows.push({
        left: x < dels.length ? { text: dels[x], type: 'del' } : null,
        right: x < adds.length ? { text: adds[x], type: 'add' } : null,
      });
    }
    dels = [];
    adds = [];
  };
  for (const op of lcsOps(before || [], after || [])) {
    if (op.t === 'eq') {
      flush();
      rows.push({ left: { text: op.a, type: 'eq' }, right: { text: op.b, type: 'eq' } });
    } else if (op.t === 'del') dels.push(op.a);
    else adds.push(op.b);
  }
  flush();
  return rows;
}
