// Formatter + logic thuần cho chart (tách từ chartHelpers.jsx — file đó chỉ còn component
// để React Fast Refresh hoạt động; phần thuần ở đây unit-test được, không đụng JSX/DOM).
import { getAllStaff, getExecutiveState, normalizeAchievementPercent } from '../../utils/helpers.js';

export const allStaffList = getAllStaff();
export const executiveState = getExecutiveState(allStaffList);
export const NO_DATA_LABEL = 'Không có dữ liệu vui lòng chọn tháng khác hoặc liên hệ admin.';

/** Locale số: phần ngàn `,` — thập phân `.` (vd 1,391.5) */
export const CHART_NUMBER_LOCALE = 'en-US';

/** Cột «Thực đạt» — mặc định + màu ô Legend (Recharts lấy từ `fill` của `<Bar>`) */
export const PERF_THUC_DAT_BAR_DEFAULT = '#3b82f6';
/** ASM/GS: cột đang chọn — vàng/cam dịu, tương phản với xanh, tránh xanh đậm gần màu mặc định */
export const PERF_THUC_DAT_BAR_SELECTED = '#c4956a';

/** THUCHIEN Sell-out — hiển thị trên cột.
 *  KHÔNG được làm tròn xuống "0 tr" khi value > 0 (vd 400k → 0.4 tr, không phải 0 tr).
 *  • value = 0 → "0 tr"
 *  • 0 < v < 1k → "X đ" (vài trăm đồng giữ nguyên)
 *  • 1k ≤ v < 100k → "X k" (vd 60k → "60 k")
 *  • 100k ≤ v < 1M → "0.XX tr" (2 chữ số thập phân, ko round về 0)
 *  • v ≥ 1M → "X.X tr" (1 chữ số thập phân như cũ)
 */
export function formatThucHienTrDong(value) {
  const v = Number(value) || 0;
  if (v === 0) return '0 tr';
  if (v < 1000) {
    return `${Math.round(v).toLocaleString(CHART_NUMBER_LOCALE)} đ`;
  }
  if (v < 100_000) {
    const k = Math.round(v / 1000);
    return `${k.toLocaleString(CHART_NUMBER_LOCALE)} k`;
  }
  const tr = v / 1_000_000;
  const decimals = tr < 1 ? 2 : 1;
  return `${tr.toLocaleString(CHART_NUMBER_LOCALE, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} tr`;
}

/** Trục Y / tooltip VNĐ — đơn vị "tr" (triệu) viết tắt, KHÔNG dùng "tỉ" hay "triệu" đầy đủ.
 *  Vd: 2,000,000,000 → "2,000 tr" ; 500,000,000 → "500 tr" ; 1,400,000 → "1.4 tr". */
export function formatVndShortAxis(value) {
  const v = Number(value) || 0;
  if (v <= 0) return '0';
  const trieu = v / 1_000_000;
  const decimals = trieu >= 10 ? 0 : 1;
  return `${trieu.toLocaleString(CHART_NUMBER_LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} tr`;
}

/**
 * Tính trục Y với tick TRÒN ĐẸP cho chart (Việt Nam exec dashboard).
 * Approach: snap STEP (khoảng cách tick) lên 1, 1.2, 1.5, 2, 2.5, 4, 5, 10 × 10^n, rồi max = step × intervalCount.
 * Vd raw_max=1,400.9M, 4 intervals → step=400M, max=1,600M, ticks=[0,400M,800M,1200M,1600M].
 * Trả { max, ticks } để pass vào <YAxis domain={[0,max]} ticks={ticks} />.
 */
export function computeNiceYAxis(rawMax, intervalCount = 4) {
  if (!Number.isFinite(rawMax) || rawMax <= 0) {
    return { max: 1, ticks: [0, 1] };
  }
  const rawStep = rawMax / intervalCount;
  const log10 = Math.floor(Math.log10(rawStep));
  const pow = Math.pow(10, log10);
  const fraction = rawStep / pow;
  const niceFractions = [1, 1.2, 1.5, 2, 2.5, 4, 5, 10];
  const niceFraction = niceFractions.find((f) => f >= fraction - 1e-9) ?? 10;
  const step = niceFraction * pow;
  const max = step * intervalCount;
  const ticks = Array.from({ length: intervalCount + 1 }, (_, i) => step * i);
  return { max, ticks };
}

/** Sắp xếp cột từ cao → thấp (THUCHIEN, rồi % tiến độ) */
export function sortQuanLyHighToLow(list) {
  return [...(Array.isArray(list) ? list : [])].sort((a, b) => {
    const byActual = (Number(b.actual) || 0) - (Number(a.actual) || 0);
    if (byActual !== 0) return byActual;
    return (Number(b.progress) || 0) - (Number(a.progress) || 0);
  });
}

/** % thực đạt — 1 số thập phân, dấu chấm (.) */
export function formatPctThucDat(value) {
  const n = Number(value) || 0;
  return `${n.toFixed(1)}%`;
}

export function calcThucDatPct(actual, target) {
  const t = Number(target) || 0;
  const a = Number(actual) || 0;
  if (t <= 0) return 0;
  return (a / t) * 100;
}

/** % thực đạt — ưu tiên PHANTRAM API, không thì tính từ actual/target */
export function resolveThucDatPct(row) {
  const fromApi = Number(row?.pct) || Number(row?.progress) || 0;
  if (fromApi > 0) return normalizeAchievementPercent(fromApi);
  return calcThucDatPct(row?.actual, row?.target);
}

/**
 * Ẩn dot/label khi cột (actual) gần hoặc vượt chỉ tiêu (target) → đè lên label.
 * Ngưỡng: actual ≥ target × 0.92 (chừa 8% slack ở đỉnh cột).
 */
export function isLineCoveredByBar(row) {
  const actual = Number(row?.actual) || 0;
  const target = Number(row?.target) || 0;
  if (target <= 0) return false;
  return actual >= target * 0.92;
}

/** Phiên bản check theo % (≥92%) — dùng cho LabelList vì payload không có actual/target */
export function isLineCoveredByPct(pct) {
  return Number(pct) >= 92;
}

/** Ước lượng chiều rộng chữ SVG (font 10px) */
export function estimateSvgTextWidth(text, fontSize = 10) {
  return (String(text || '').length || 0) * fontSize * 0.58;
}
