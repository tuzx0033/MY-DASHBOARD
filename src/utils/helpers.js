import { distributorData, managementHierarchy, GAP, MONTHLY_ACTUAL, MONTHLY_TARGET } from '../data/constants.js';

/**
 * Ngày làm việc còn lại trong tháng đang xem (tab Điều hành).
 * API get_targer_days đôi khi trả CONLAINGAY theo tháng hệ thống, không theo tháng chọn trên UI → chỉnh theo lịch.
 * - Tháng đã qua (so với tháng/năm hiện tại): 0
 * - Đúng tháng hiện tại: số ngày trong tháng − ngày hiện tại (vd tháng 5 có 31 ngày, hôm nay ngày 6 → 25)
 * - Tháng tương lai: giữ số từ API
 */
export const resolveExecutiveRemainingDays = (selectedMonthStr, apiRemainingDays) => {
  const parts = (selectedMonthStr || '').split('/');
  const calMonth = parseInt(parts[0], 10);
  const year = parseInt(parts[1], 10);
  const apiNum = Number(apiRemainingDays);
  if (!calMonth || !year || Number.isNaN(apiNum)) return apiRemainingDays;

  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;

  if (year < curY || (year === curY && calMonth < curM)) {
    return 0;
  }
  if (year === curY && calMonth === curM) {
    const daysInMonth = new Date(year, calMonth, 0).getDate();
    return Math.max(0, daysInMonth - now.getDate());
  }
  return apiNum;
};

// Helper function to flatten staff data from hierarchy
export const getAllStaff = () => {
  let staff = [];
  managementHierarchy.forEach(rsm => {
    rsm.subordinates?.forEach(asm => {
      asm.subordinates?.forEach(sup => {
        sup.subordinates?.forEach(nv => {
          staff.push({
            ...nv,
            rsmName: rsm.name.split('(')[0],
            asmName: asm.name.split('(')[0],
            supName: sup.name,
            status: nv.progress >= .90 ? 'Excellent' : (nv.progress >= 70 ? 'Good' : (nv.progress >= 50 ? 'Warning' : 'Critical')),
            activityStatus: nv.visits >= 24 ? 'Active' : (nv.visits >= 20 ? 'Warning' : 'Inactive')
          });
        });
      });
    });
  });
  return staff;
};

// Generate alerts from data
export const generateAlerts = () => {
  const alerts = [];
  distributorData.forEach(npp => {
    // Thêm người chịu trách nhiệm (Owner) vào cảnh báo
    if (npp.stockDays > 45) alerts.push({ type: 'inventory', level: 'warning', message: `NPP ${npp.name}: Tồn kho cao (${npp.stockDays} ngày)`, id: npp.phone, targetName: npp.name, data: npp, category: 'NPP', owner: npp.owner });
    if (npp.stockDays < 15) alerts.push({ type: 'inventory', level: 'critical', message: `NPP ${npp.name}: Nguy cơ đứt hàng (${npp.stockDays} ngày)`, id: npp.phone, targetName: npp.name, data: npp, category: 'NPP', owner: npp.owner });
    if (npp.progress < 50) alerts.push({ type: 'sales', level: 'critical', message: `NPP ${npp.name}: Doanh số thấp (${npp.progress || 0}%)`, id: npp.phone, targetName: npp.name, data: npp, category: 'NPP', owner: npp.owner });
  });
  managementHierarchy.forEach(rsm => rsm.subordinates?.forEach(asm => asm.subordinates?.forEach(sup => sup.subordinates?.forEach(nv => {
    if (nv.progress < 50) alerts.push({ type: 'staff', level: 'critical', message: `NVBH ${nv.name}: DS thấp (${nv.progress}%)`, id: nv.phone, targetName: nv.name, data: nv, category: 'STAFF', owner: sup.name });
    if (nv.aso < 30) alerts.push({ type: 'staff', level: 'warning', message: `NVBH ${nv.name}: ASO thấp (${nv.aso}%)`, id: nv.phone, targetName: nv.name, data: nv, category: 'STAFF', owner: sup.name });
  }))));
  return alerts;
};

// Calculate executive state
export const getExecutiveState = (allStaffList) => {
  return {
    status: GAP > 0 ? "CHƯA ĐẠT" : "ĐẠT", 
    score: Math.round((MONTHLY_ACTUAL / MONTHLY_TARGET) * 100),
    color: GAP > 0 ? "bg-rose-500" : "bg-emerald-500",
    hotspots: {
      npp: distributorData.filter(n => n.progress < 70 || n.stockDays > 45 || n.stockDays < 15),
      staff: allStaffList.filter(s => s.progress < 60 || s.aso < 40)
    }
  };
};

/**
 * PHANTRAM / PTMUCTIEU từ DMS: thập phân 0–1 (vd 0.3719 = 37.19%)
 * hoặc đã là % 0–100 (vd 37.19). Trả về % 0–100 để hiển thị chart.
 */
export const normalizeAchievementPercent = (value) => {
  const n =
    typeof value === 'number'
      ? value
      : parseFloat(String(value ?? '').trim().replace(/%/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return 0;
  if (n === 0) return 0;
  const pct = n > 1 ? n : n * 100;
  return Math.round((pct + Number.EPSILON) * 100) / 100;
};

/**
 * Chuẩn hóa SĐT cho tel: — web (Mac FaceTime/Phone), iOS, Android.
 * Ưu tiên E.164 (+84…) để trình duyệt mở đúng app gọi.
 */
export const normalizePhoneForTel = (raw) => {
  if (raw == null || raw === '') return '';
  const s = String(raw).trim();
  if (!s || /^n\/?a$/i.test(s)) return '';

  let digits = s.replace(/[^\d+]/g, '');
  if (!digits) return '';

  if (digits.startsWith('+')) {
    digits = digits.slice(1);
  }

  // 84xxxxxxxxx hoặc 0xxxxxxxxx → +84xxxxxxxxx
  if (digits.startsWith('84') && digits.length >= 10) {
    return `+${digits}`;
  }
  if (digits.startsWith('0') && digits.length >= 9) {
    return `+84${digits.slice(1)}`;
  }
  if (digits.length >= 9 && digits.length <= 11) {
    return digits.startsWith('84') ? `+${digits}` : `+84${digits}`;
  }
  return '';
};

// Format currency for chart axexecutiveis
export const formatCurrencyAxis = (value) => {
  if (value >= 1000000000) return `${(value / 1000000000).toFixed(1)} Tỷ`;
  if (value >= 1000000) return `${(value / 1000000).toFixed(0)} Tr`;
  return value;
};

/** Tính domain/ticks "đẹp" cho trục Y: bước tròn (1/2/2.5/5 × 10^n) + headroom
 *  để label trên đỉnh cột không đè lên gridline trên cùng.
 *  Giữ memory rule: ticks luôn là số tròn. */
export const computeNiceAxisDomain = (dataMax, { headroom = 0.18, maxTicks = 6 } = {}) => {
  if (!Number.isFinite(dataMax) || dataMax <= 0) return { domain: [0, 'auto'], ticks: undefined };
  const target = dataMax * (1 + headroom);
  const mag = Math.pow(10, Math.floor(Math.log10(target)));
  const candidates = [1, 2, 2.5, 5, 10];
  let step = mag;
  for (const c of candidates) {
    const s = c * mag;
    if (target / s <= maxTicks - 1) { step = s; break; }
  }
  const niceMax = Math.ceil(target / step) * step;
  const tickCount = Math.round(niceMax / step) + 1;
  const ticks = Array.from({ length: tickCount }, (_, i) => i * step);
  return { domain: [0, niceMax], ticks };
};

