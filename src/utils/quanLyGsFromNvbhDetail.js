/**
 * Workaround: gom danh sách GS theo ASM từ get_nvbh_detail (MAGS, TENGS, ASMNAME)
 * khi get_quanly p5=3 chưa trả GS theo ASM.
 *
 * @param {Array<{ supCode, supName, asmName, targetRaw, salesRaw }>} rows - getNvbhDetail()
 * @param {string} asmCode - mã ASM (vd BMT_ASM06)
 */
export function buildGsListFromNvbhDetail(rows, asmCode) {
  if (!asmCode || !Array.isArray(rows)) return [];

  const codeUpper = String(asmCode).trim().toUpperCase();
  const filtered = rows.filter((r) => {
    const asmLabel = (r.asmName || '').toUpperCase();
    return asmLabel.startsWith(`${codeUpper}-`) || asmLabel.startsWith(codeUpper) || asmLabel.includes(codeUpper);
  });

  const byGs = new Map();

  for (const r of filtered) {
    const code = (r.supCode || '').trim();
    const name = (r.supName || '').trim();
    if (!code || !name) continue;

    const key = code;
    const prev = byGs.get(key) || { code, name, target: 0, actual: 0 };
    prev.target += Number(r.targetRaw) || 0;
    prev.actual += Number(r.salesRaw) || 0;
    byGs.set(key, prev);
  }

  return Array.from(byGs.values())
    .map((g) => {
      const progress =
        g.target > 0 ? parseFloat(((g.actual / g.target) * 100).toFixed(1)) : 0;
      return {
        code: g.code,
        name: g.name,
        target: g.target,
        actual: g.actual,
        pct: progress,
        progress,
      };
    })
    .sort((a, b) => b.progress - a.progress);
}
