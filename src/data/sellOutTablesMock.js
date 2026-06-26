/**
 * Cấu hình bảng Sell out / lũy tiến (không còn dữ liệu mẫu).
 */

/** Tháng 1…12 trong năm hiện tại (API cột 1…12 → T1/yyyy … T12/yyyy) */
export const SELL_OUT_YEAR_MONTH_KEYS = Array.from({ length: 12 }, (_, i) => String(i + 1));

/** @deprecated dùng SELL_OUT_YEAR_MONTH_KEYS */
export const SELL_OUT_DATA_MONTH_KEYS = SELL_OUT_YEAR_MONTH_KEYS;

/** Năm hiển thị header cột — năm hiện tại (runtime) */
export function getSellOutDisplayYear() {
  return new Date().getFullYear();
}

// ——— Dữ liệu mẫu Excel (đã bỏ) ———
// import { EXCEL_* } from './sellOutExcelData.js';
// export const REGION_REVENUE_ROWS, REGION_GROWTH_ROWS, …
