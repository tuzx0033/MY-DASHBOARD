/**
 * API Service - Xử lý tất cả các request đến backend sử dụng axios
 */

import axios from 'axios';
import { normalizeAchievementPercent } from '../utils/helpers.js';
import { parseTongQuanNganhHangRows } from '../utils/nganhHangApi.js';

// Cấu hình base URL cho API
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

// Tạo axios instance với cấu hình mặc định
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 giây
});

// Cấu hình DMS API client
// Dev: Vite proxy → DMS trực tiếp.
// Production: CHỈ gọi dist/dms-call-api.php (cùng thư mục index.html sau build).
//   POST ./dms-call-api.php
//   Body: { action: 'callAPI', message: 'DMS.PKG_DASHBOARD.*', param: { p1, p2, ... } }
//   PHP proxy forward → http://lifesfood.thienhaisoft.com:3580/webresources/ios
const DMS_PHP_PROXY = './dms-call-api.php';

// Toggle package cho API quản lý: false → DMS.PKG_DASHBOARD (cũ),
// true → DMS.PKG_TEST (bản thử nghiệm có thêm p6 = p_staff_code để filter
// GS theo ASM khi click). Đổi sang true để bật API mới, tắt khi rollback.
const USE_PKG_TEST_QUANLY = true;
const QUANLY_PKG = USE_PKG_TEST_QUANLY ? 'DMS.PKG_TEST' : 'DMS.PKG_DASHBOARD';

// ============================================================================
// THAM SỐ TEST LOCALHOST — sửa TẠI ĐÂY khi cần test user/shop khác.
// Chỉ áp dụng khi chạy localhost/127.0.0.1 và URL KHÔNG truyền param;
// truyền ?shopid=...&staffid=...&role=... trên URL vẫn override được.
// ============================================================================
const LOCAL_TEST_PARAMS = {
  shopid: '4042',
  staffid: '7667',
  userid: '7834', // giữ = staffid (code đọc staffid trước, userid là fallback)
  role: 'RSM',
};

const getDmsApiBaseURL = () => {
  if (import.meta.env.DEV) {
    return '/api/dms';
  }
  // baseURL rỗng + DMS_PHP_PROXY relative → luôn trỏ đúng .../dist/dms-call-api.php
  return '';
};

const dmsApiBaseURL = getDmsApiBaseURL();

const dmsApiClient = axios.create({
  baseURL: dmsApiBaseURL,
  timeout: 30000, // 30 giây
});

/**
 * Parse số từ string có dấu phẩy và khoảng trắng
 */
const parseNumber = (value) => {
  if (!value) return 0;
  return parseFloat(value.toString().trim().replace(/[\s,]/g, '')) || 0;
};

/**
 * Parse phần trăm từ string (có thể có %, dấu phẩy thập phân kiểu "0,8745")
 * Ví dụ: "38.1%" → 38.1 ; "0,8745" → 0.8745 (get_targer_month: nhân 100 + normalize ở getTargetMonth)
 */
const parsePercentage = (value) => {
  if (value == null || value === '') return 0;
  const s = String(value)
    .trim()
    .replace(/%/g, '')
    .replace(/\s/g, '')
    .replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
};

/**
 * PTMUCTIEU (get_targer_month): API trả tỷ lệ đạt dạng thập phân 0–1
 * (vd "0.8745" = 87,45%). Nếu giá trị > 1 thì coi là đã là phần trăm 0–100.
 * Làm tròn 2 chữ số thập phân để tránh lỗi float (0.8745 * 100).
 */
const normalizeMonthTargetPercent = (n) => normalizeAchievementPercent(n);

const isLocalhost = () =>
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

/**
 * Lấy giá trị từ URL parameters.
 * Trên localhost, nếu URL không có param thì fallback về LOCAL_TEST_PARAMS.
 * @param {string} key - Tên tham số cần lấy
 * @returns {string|null} Giá trị từ URL hoặc null nếu không tìm thấy
 */
const getFromURL = (key) => {
  const params = new URLSearchParams(window.location.search);
  const value =
    params.get(key) || params.get(key.toLowerCase()) || params.get(key.toUpperCase()) || null;
  if (value !== null) return value;
  return isLocalhost() ? LOCAL_TEST_PARAMS[key.toLowerCase()] ?? null : null;
};

/**
 * Role đăng nhập lấy từ URL (?role=GS/ASM/...), chuẩn hoá về chữ hoa.
 * @returns {string|null} 'GS', 'ASM', ... hoặc null nếu URL không có role
 */
export const getUserRole = () => {
  const role = getFromURL('role');
  return role ? role.trim().toUpperCase() : null;
};

/**
 * Lấy dữ liệu target tháng từ DMS API
 * POST /webresources/ios
 * 
 * @param {string} p1 - Tham số p1 - shopid (mặc định: lấy từ URL hoặc "1")
 * @param {string} p2 - Tham số p2 - user_id (mặc định: lấy từ URL hoặc "1")
 * @param {string} p3 - Tham số p3 - role_user (mặc định: lấy từ URL hoặc "1")
 * @param {string} p4 - Tham số p4 - Ngày tháng định dạng "dd/MM/yyyy" (ví dụ: "01/12/2025")
 * @returns {Promise<Object>} Dữ liệu đã được parse:
 *   - target: Mục tiêu (số) - từ CHITIEU
 *   - actual: Thực đạt (số) - từ THUCHIEN
 *   - percentage: Phần trăm đạt (0–100, vd 87.45) - từ PTMUCTIEU (API trả dạng 0–1 hoặc 0–100)
 *   - gap: Chênh lệch (số) - từ CONLAI
 *   - pendingApproval: Thực hiện chưa duyệt (số) - từ THCHODUYET (PKG_TEST)
 *   - rawData: Dữ liệu gốc từ API
 */
export const getTargetMonth = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    // Tự động lấy từ URL nếu không truyền vào
    if (p1 === null) {
      p1 = getFromURL('shopid') || "1";
    }
    if (p2 === null) {
      p2 = getFromURL('staffid') || getFromURL('userid') || "1";
    }
    if (p3 === null) {
      p3 = getFromURL('role') || "1";
    }

    // Nếu không có p4, sử dụng ngày 1 của tháng hiện tại (format: 1/MM/yyyy - KHÔNG có số 0 ở đầu ngày)
    // API yêu cầu format: "1/12/2025" chứ không phải "01/12/2025"
    if (!p4) {
      const now = new Date();
      const day = '1'; // Luôn dùng ngày 1, KHÔNG có số 0
      const month = String(now.getMonth() + 1); // Không padStart cho tháng
      const year = now.getFullYear();
      p4 = `${day}/${month}/${year}`;
    }

    // API yêu cầu format: "1/12/2025" (không có số 0 ở đầu ngày và tháng)
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4: p4
    };
    console.log('getTargetMonth request params:', params);

    // Gọi API qua PHP proxy trong production, hoặc trực tiếp trong development
    let response;
    if (import.meta.env.DEV) {
      // Development: gọi qua Vite proxy (format gốc)
      const requestBody = {
        // PKG_TEST: bản thử nghiệm có thêm cột THCHODUYET (Thực hiện chưa duyệt) — chờ BE port về PKG_DASHBOARD chính thức.
        MESSAGE: "DMS.PKG_TEST.get_targer_month",
        PARAMS: [params]
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      });
    } else {
      // Production: dist/dms-call-api.php — { action, message, param }
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_TEST.get_targer_month',
        param: params
      }, {
        headers: {
          'Content-Type': 'application/json',
        }
      });
    }

    const responseData = response.data || response;
    console.log('getTargetMonth response:', responseData);
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];
    console.log('getTargetMonth rows:', rows);

    if (rows.length > 0 && rows[0].length >= 4) {
      const data = rows[0];
      console.log('getTargetMonth parsed data:', data);

      if (!data[0] || data[0].trim() === '') {
        return {
          target: 0,
          actual: 0,
          percentage: 0,
          gap: 0,
          pendingApproval: 0,
          rawData: rows
        };
      }

      return {
        target: parseNumber(data[0]),      // CHITIEU - Mục tiêu
        actual: parseNumber(data[1]),      // THUCHIEN - Thực đạt
        percentage: normalizeMonthTargetPercent(parsePercentage(data[2])), // PTMUCTIEU
        gap: parseNumber(data[3]),         // CONLAI - Còn lại
        pendingApproval: parseNumber(data[4]), // THCHODUYET - Thực hiện chưa duyệt (PKG_TEST)
        rawData: rows
      };
    }

    // Nếu format không đúng, trả về raw data rỗng
    return {
      target: 0,
      actual: 0,
      percentage: 0,
      gap: 0,
      pendingApproval: 0,
      rawData: rows
    };
  } catch (error) {
    console.error('Error calling getTargetMonth:', error);
    throw error;
  }
};

/**
 * Lấy dữ liệu target ngày từ DMS API
 * POST /webresources/ios
 * 
 * @param {string} p1 - Tham số p1 - shopid (mặc định: lấy từ URL hoặc "1")
 * @param {string} p2 - Tham số p2 - user_id (mặc định: lấy từ URL hoặc "1")
 * @param {string} p3 - Tham số p3 - role_user (mặc định: lấy từ URL hoặc "1")
 * @param {string} p4 - Tham số p4 - Ngày tháng định dạng "d/M/yyyy" (ví dụ: "1/12/2025")
 * @returns {Promise<Object>} Dữ liệu đã được parse:
 *   - remainingDays: Số ngày còn lại (CONLAINGAY)
 *   - targetPerDay: Chỉ tiêu ngày (CHITIEUNGAY)
 *   - shopCount: Số shop (CSHOP)
 *   - staffCount: Số staff (CSTAFF)
 */
export const getTargetDays = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    // Tự động lấy từ URL nếu không truyền vào
    if (p1 === null) {
      p1 = getFromURL('shopid') || "1";
    }
    if (p2 === null) {
      p2 = getFromURL('staffid') || getFromURL('userid') || "1";
    }
    if (p3 === null) {
      p3 = getFromURL('role') || "1";
    }

    // Nếu không có p4, sử dụng ngày 1 của tháng hiện tại
    if (!p4) {
      const now = new Date();
      const day = '1';
      const month = String(now.getMonth() + 1);
      const year = now.getFullYear();
      p4 = `${day}/${month}/${year}`;
    }

    // API yêu cầu format: "1/12/2025" (không có số 0 ở đầu ngày và tháng)
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4: p4
    };

    // Gọi API qua PHP proxy trong production, hoặc trực tiếp trong development
    let response;
    if (import.meta.env.DEV) {
      // Development: gọi qua Vite proxy (format gốc)
      const requestBody = {
        MESSAGE: "DMS.PKG_DASHBOARD.get_targer_days",
        PARAMS: [params]
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      });
    } else {
      // Production: dist/dms-call-api.php — { action, message, param }
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_targer_days',
        param: params
      }, {
        headers: {
          'Content-Type': 'application/json',
        }
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    if (rows.length > 0 && rows[0].length >= 4) {
      const data = rows[0];

      return {
        remainingDays: parseInt(data[0]) || 0,           // CONLAINGAY - Số ngày còn lại
        targetPerDay: parseNumber(data[1]),              // CHITIEUNGAY - Chỉ tiêu ngày
        shopCount: parseInt(data[2]) || 0,               // CSHOP - Số shop
        staffCount: parseInt(data[3]) || 0,              // CSTAFF - Số staff
        rawData: rows
      };
    }

    return {
      remainingDays: 0,
      targetPerDay: 0,
      shopCount: 0,
      staffCount: 0,
      rawData: rows
    };
  } catch (error) {
    console.error('Error calling getTargetDays:', error);
    throw error;
  }
};

/**
 * Lấy danh sách NPP nguy cơ từ DMS API
 * POST /webresources/ios
 *
 * RESULT_DATA columns:
 * 0 TENNPP, 1 MANHANVIEN, 2 TENNHANVIEN, 3 PROVINCE_NAME,
 * 4 NVPHONE, 5 DIENTHOAINPP, 6 % (string), 7 SOTONKHO
 */
export const getTargetNpp = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }

    // API yêu cầu format: "1/12/2025" (không có số 0 ở đầu ngày và tháng)
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    // Gọi API qua PHP proxy trong production, hoặc trực tiếp trong development
    let response;
    if (import.meta.env.DEV) {
      // Development: gọi qua Vite proxy (format gốc)
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_targer_npp',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      // Production: dist/dms-call-api.php — { action, message, param }
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_targer_npp',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    // Dedupe vì API có thể trả trùng dòng
    const byKey = new Map();
    for (const row of rows) {
      const name = (row?.[0] || '').toString().trim();
      const staffCode = (row?.[1] || '').toString().trim();
      const staffName = (row?.[2] || '').toString().trim();
      const province = (row?.[3] || '').toString().trim();
      const staffPhone = (row?.[4] || '').toString().trim();
      const nppPhone = (row?.[5] || '').toString().trim();
      const progress = parsePercentage(row?.[6]);
      const stock = parseNumber(row?.[7]);

      if (!name && !province && !staffName) continue;

      const key = `${name}__${province}__${staffCode}`; // đủ ổn để unique
      if (!byKey.has(key)) {
        byKey.set(key, {
          name,
          region: province,
          owner: staffName || staffCode,
          ownerCode: staffCode,
          ownerPhone: staffPhone,
          phone: nppPhone,
          progress,
          stock,
        });
      }
    }

    return Array.from(byKey.values());
  } catch (error) {
    console.error('Error calling getTargetNpp:', error);
    throw error;
  }
};

/**
 * Lấy danh sách nhân viên yếu kém từ DMS API
 * POST /webresources/ios
 *
 * RESULT_DATA columns:
 * 0 MANHANVIEN, 1 TENNHANVIEN, 2 MAGS, 3 TENGS,
 * 4 PTDS (phần trăm doanh số), 5 PTASO (phần trăm ASO), 6 VIENGTHAM
 */
export const getTargetNv = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }

    // API yêu cầu format: "1/12/2025" (không có số 0 ở đầu ngày và tháng)
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    // Gọi API qua PHP proxy trong production, hoặc trực tiếp trong development
    let response;
    if (import.meta.env.DEV) {
      // Development: gọi qua Vite proxy (format gốc)
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_targer_nv',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      // Production: dist/dms-call-api.php — { action, message, param }
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_targer_nv',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    // Parse và format dữ liệu
    const byKey = new Map(); // Dedupe nếu có trùng

    for (const row of rows) {
      const code = (row?.[0] || '').toString().trim();        // MANHANVIEN
      const name = (row?.[1] || '').toString().trim();       // TENNHANVIEN
      const supCode = (row?.[2] || '').toString().trim();    // MAGS
      const supName = (row?.[3] || '').toString().trim();    // TENGS
      const progress = parsePercentage(row?.[4]);            // PTDS
      const aso = parsePercentage(row?.[5]);                // PTASO
      const visits = (row?.[6] || '').toString().trim();    // VIENGTHAM
      const phone = (row?.[7] || '').toString().trim();     // DIENTHOAI (nếu API bổ sung)
      const supPhone = (row?.[8] || '').toString().trim();   // DIENTHOAI GS (nếu có)

      if (!code && !name) continue;

      const key = `${code}__${name}`;
      if (!byKey.has(key)) {
        byKey.set(key, {
          code,
          name,
          supCode,
          supName,
          progress,
          aso,
          visits,
          phone,
          supPhone,
        });
      }
    }

    return Array.from(byKey.values());
  } catch (error) {
    console.error('Error calling getTargetNv:', error);
    throw error;
  }
};

/**
 * Lấy dữ liệu KPI chính từ DMS API
 * POST /webresources/ios
 * 
 * RESULT_DATA columns:
 * THUCHIENIN, PTIN, PTTANGIN, THUCHIENOUT, PTOUT, PTTANGOUT, 
 * NPPACTIVE, PTNPPACTIVE, PTTHUCHIEN, PTTARGET, PTASOTARGET, NHANSU, PTNHANSU
 */
export const getTargetMain = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '4085';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '7834';
    if (p3 === null) p3 = getFromURL('role') || 'GS';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }

    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_targer_main',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_targer_main',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    if (rows.length > 0 && rows[0].length >= 13) {
      const data = rows[0];
      return {
        sellIn: {
          value: data[0], // THUCHIENIN
          pct: data[1], // PTIN
          growth: data[2] // PTTANGIN
        },
        sellOut: {
          value: data[3], // THUCHIENOUT
          pct: data[4], // PTOUT
          growth: data[5] // PTTANGOUT
        },
        npp: {
          active: data[6], // NPPACTIVE
          pct: data[7] // PTNPPACTIVE
        },
        aso: {
          target: data[10] // PTASOTARGET
        },
        staff: {
          active: data[11], // NHANSU
          pct: data[12] // PTNHANSU
        },
        rawData: rows
      };
    }

    return null;
  } catch (error) {
    console.error('Error calling getTargetMain:', error);
    throw error;
  }
};

/**
 * Lấy chi tiết đội ngũ NVBH từ DMS API
 * POST /webresources/ios
 * 
 * RESULT_DATA columns:
 * 0: TENNHANVIEN, 1: DIENTHOAI, 2: STATUS, 3: MAGS, 4: TENGS, 5: ASMNAME,
 * 6: CHITIEU, 7: THUCHIEN, 8: PTDS, 9: PTASO, 10: VIENGTHAM
 */
export const getNvbhDetail = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }

    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_nvbh_detail',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_nvbh_detail',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    // Dedupe
    const byKey = new Map();

    for (const row of rows) {
      const name = (row?.[0] || '').toString().trim();
      const phone = (row?.[1] || '').toString().trim();
      const status = (row?.[2] || '').toString().trim();
      const supCode = (row?.[3] || '').toString().trim();
      const supName = (row?.[4] || '').toString().trim();
      const asmName = (row?.[5] || '').toString().trim();
      const target = parseNumber(row?.[6]); // CHITIEU
      const sales = parseNumber(row?.[7]); // THUCHIEN
      const progress = parsePercentage(row?.[8]); // PTDS
      const aso = parsePercentage(row?.[9]); // PTASO
      const visits = parseNumber(row?.[10]); // VIENGTHAM

      if (!name) continue;

      // Key unique
      const key = `${name}__${supCode}__${phone}`;

      const record = {
        name,
        phone: phone || '',
        status,
        supCode,
        supName,
        asmName,
        target: (target / 1000000).toFixed(1), // Convert to Millions for display if needed, or keep raw
        sales: (sales / 1000000).toFixed(1),
        targetRaw: target,
        salesRaw: sales,
        progress,
        aso,
        visits
      };

      // API đôi khi trả 1 NV thành 2 dòng: 1 dòng RỖNG (chỉ tiêu/thực hiện = 0) + 1 dòng THẬT (> 0).
      // Cũ: "giữ dòng đầu" → nếu dòng rỗng đứng trước, NV bị giữ ở trạng thái 0 rồi bị lọc khỏi
      // bảng/scatter → đếm hụt so với thẻ tổng (get_nvbh_tonghop). Sửa: ưu tiên giữ dòng CÓ số liệu.
      const existing = byKey.get(key);
      const recordHasValue = target > 0 || sales > 0;
      const existingHasValue = existing && (existing.targetRaw > 0 || existing.salesRaw > 0);
      if (!existing || (recordHasValue && !existingHasValue)) {
        byKey.set(key, record);
      }
    }

    return Array.from(byKey.values());

  } catch (error) {
    console.error('Error calling getNvbhDetail:', error);
    throw error;
  }
};

/**
 * Xếp loại NVBH (đồng bộ spec get_nvbh_tonghop): chỉ tính NV có chỉ tiêu sell (targetRaw) &gt; 0;
 * % thực hiện chuẩn hoá 0–100: Top ≥90%, Warning [50%, 90%), Critical &lt;50%.
 * Dùng khi API tonghop thiếu / format cũ / cần đối chiếu.
 */
export function computeNvbhPerformanceSummary(staffRows) {
  const list = Array.isArray(staffRows) ? staffRows : [];
  const withTarget = list.filter((s) => (Number(s.targetRaw) || 0) > 0);
  const totalWithTarget = withTarget.length;
  let countTop = 0;
  let countWarn = 0;
  let countCrit = 0;
  for (const s of withTarget) {
    const p = normalizeAchievementPercent(s.progress);
    if (p >= 90) countTop++;
    else if (p >= 50) countWarn++;
    else countCrit++;
  }
  const round1 = (x) => Math.round(Math.max(0, Math.min(100, x)) * 10) / 10;
  const pctTop = totalWithTarget > 0 ? round1((countTop / totalWithTarget) * 100) : 0;
  const pctWarn = totalWithTarget > 0 ? round1((countWarn / totalWithTarget) * 100) : 0;
  const pctCrit =
    totalWithTarget > 0 ? Math.max(0, Math.round((100 - pctTop - pctWarn) * 10) / 10) : 0;
  return {
    countTop,
    countWarn,
    countCrit,
    totalWithTarget,
    ge90Count: countTop,
    pctTop,
    pctWarn,
    pctCrit,
    excellent: countTop,
    warning: countWarn,
    critical: countCrit,
    source: 'detail',
  };
}

/** MESSAGE tổng hợp NVBH — PKG_TEST (cột TONG_NV, TONG_DAT, TOP/WARN/CRIT tỷ lệ). */
const NVBH_TONGHOP_MESSAGE = 'DMS.PKG_TEST.get_nvbh_tonghop';

/**
 * Parse một dòng RESULT_DATA từ get_nvbh_tonghop.
 *
 * **PKG_TEST** (5 cột): `TONG_NV`, `TONG_DAT`, `TOP`, `WARN`, `CRIT`
 * — TOP/WARN/CRIT là tỷ lệ trên TONG_NV (0–1, vd 0.2531).
 * — `TONG_DAT` = số NV đạt ≥90% (dùng làm count Top).
 *
 * **Legacy DASHBOARD** (3–5 cột số nguyên): SL từng nhóm + (optional) tổng + ge90.
 */
function parseNvbhTongHopResultRow(row) {
  if (!Array.isArray(row) || row.length < 3) return null;
  const n0 = parseNumber(row[0]);
  const n1 = parseNumber(row[1]);
  const n2 = parseNumber(row[2]);
  const n3 = row.length >= 4 ? parseNumber(row[3]) : NaN;
  const n4 = row.length >= 5 ? parseNumber(row[4]) : NaN;

  const round1 = (x) => Math.round(Math.max(0, Math.min(100, x)) * 10) / 10;

  const isPkgTestShape =
    row.length >= 5 &&
    n0 >= 1 &&
    n1 >= 0 &&
    n1 <= n0 &&
    n2 >= 0 &&
    n2 <= 1 &&
    n3 >= 0 &&
    n3 <= 1 &&
    n4 >= 0 &&
    n4 <= 1 &&
    Math.abs(n2 + n3 + n4 - 1) <= 0.02;

  if (isPkgTestShape) {
    const totalWithTarget = Math.round(Math.max(0, n0));
    const ge90Count = Math.round(Math.max(0, Math.min(totalWithTarget, n1)));
    const fWarn = n3;
    const countTop = ge90Count;
    let countWarn = Math.round(totalWithTarget * fWarn);
    let countCrit = totalWithTarget - countTop - countWarn;
    if (countCrit < 0) {
      countCrit = 0;
      countWarn = Math.max(0, totalWithTarget - countTop);
    }

    const pctTop = totalWithTarget > 0 ? round1((countTop / totalWithTarget) * 100) : 0;
    const pctWarn = totalWithTarget > 0 ? round1((countWarn / totalWithTarget) * 100) : 0;
    const pctCrit = Math.max(0, Math.round((100 - pctTop - pctWarn) * 10) / 10);

    return {
      countTop,
      countWarn,
      countCrit,
      totalWithTarget,
      ge90Count,
      pctTop,
      pctWarn,
      pctCrit,
      excellent: countTop,
      warning: countWarn,
      critical: countCrit,
      source: 'tonghop_pkg_test',
    };
  }

  // --- Legacy: số lượng từng bucket (số nguyên) + tổng / ge90 tùy chọn ---
  let countTop = Math.round(Math.max(0, n0));
  let countWarn = Math.round(Math.max(0, n1));
  let countCrit = Math.round(Math.max(0, n2));
  let totalWithTarget = Number.isFinite(n3) ? Math.round(Math.max(0, n3)) : countTop + countWarn + countCrit;

  const sumBuckets = countTop + countWarn + countCrit;
  if (!Number.isFinite(n3) || n3 <= 0) {
    totalWithTarget = sumBuckets;
  } else if (sumBuckets !== totalWithTarget) {
    totalWithTarget = sumBuckets;
  }

  if (totalWithTarget <= 0) return null;

  const ge90Count =
    Number.isFinite(n4) && n4 >= 0 ? Math.round(Math.max(0, n4)) : countTop;

  const pctTop = round1((countTop / totalWithTarget) * 100);
  const pctWarn = round1((countWarn / totalWithTarget) * 100);
  const pctCrit = Math.max(0, Math.round((100 - pctTop - pctWarn) * 10) / 10);

  return {
    countTop,
    countWarn,
    countCrit,
    totalWithTarget,
    ge90Count,
    pctTop,
    pctWarn,
    pctCrit,
    excellent: countTop,
    warning: countWarn,
    critical: countCrit,
    source: 'tonghop_legacy',
  };
}

/**
 * Lấy tổng hợp đội ngũ NVBH từ DMS API
 * POST /webresources/ios
 * MESSAGE: `DMS.PKG_TEST.get_nvbh_tonghop` (const `NVBH_TONGHOP_MESSAGE`).
 *
 * RESULT_DATA (1 dòng, PKG_TEST):
 * `TONG_NV`, `TONG_DAT`, `TOP`, `WARN`, `CRIT` — TOP/WARN/CRIT là tỷ lệ 0–1 trên TONG_NV;
 * TONG_DAT = số NV đạt ≥90%.
 *
 * Cũ: `DMS.PKG_DASHBOARD.get_nvbh_tonghop` (số lượng bucket) — vẫn parse được nhánh legacy.
 */
export const getNvbhTongHop = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }

    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: NVBH_TONGHOP_MESSAGE,
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: NVBH_TONGHOP_MESSAGE,
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    if (rows.length > 0) {
      const parsed = parseNvbhTongHopResultRow(rows[0]);
      if (parsed) return parsed;
    }

    return null;

  } catch (error) {
    console.error('Error calling getNvbhTongHop:', error);
    throw error;
  }
};

/**
 * Lấy Top NPP theo hiệu suất (tab Tổng quan - Hiệu suất Nhà Phân Phối Top 8)
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_DASHBOARD.get_tongquan_top_npp
 *
 * RESULT_DATA columns:
 * 0: MANPP, 1: TENNPP, 2: CHITIEU, 3: THUCHIEN, 4: PHANTRAM
 */
export const getTongQuanTopNpp = async (p1 = null, p2 = null, p3 = null, p4 = null, p5 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    // p5: số lượng NPP top, mặc định 8
    const topCount = (p5 != null && p5 !== '') ? p5.toString() : '8';

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
      p5: topCount,
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_tongquan_top_npp',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_tongquan_top_npp',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    const list = rows.map(row => ({
      code: (row?.[0] || '').toString().trim(),       // MANPP
      name: (row?.[1] || '').toString().trim(),       // TENNPP
      target: parseNumber(row?.[2]),                  // CHITIEU
      actual: parseNumber(row?.[3]),                  // THUCHIEN
      pct: normalizeAchievementPercent(parsePercentage(row?.[4])), // PHANTRAM 0.7 hoặc 70
    })).filter(item => item.name);

    return list;
  } catch (error) {
    console.error('Error calling getTongQuanTopNpp:', error);
    throw error;
  }
};

/**
 * Lấy cơ cấu ngành hàng tổng quan
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_DASHBOARD.get_tongquan_nganhhang
 *
 * RESULT_DATA: backend 07/2026 đổi từ 4 cột gộp sẵn (NGANHHANG, CHITIEU, THUCHIEN, PHANTRAM)
 * sang 5 cột per-NPP (SHOP_CODE, NGANHHANG, CHITIEU, THUCHIEN, PHANTRAM — trùng bản PKG_TEST).
 * parseTongQuanNganhHangRows nhận cả hai layout, per-NPP thì gộp theo ngành + tính lại pct.
 */
export const getTongQuanNganhHang = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_tongquan_nganhhang',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_tongquan_nganhhang',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    return parseTongQuanNganhHangRows(rows);
  } catch (error) {
    console.error('Error calling getTongQuanNganhHang:', error);
    throw error;
  }
};

/**
 * Cơ cấu ngành hàng CHI TIẾT THEO NPP (PKG_TEST) — cho phép lọc theo từng NPP.
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_TEST.get_tongquan_nganhhang
 *
 * RESULT_DATA columns (5): 0 SHOP_CODE (mã NPP), 1 NGANHHANG, 2 CHITIEU, 3 THUCHIEN, 4 PHANTRAM
 * Khác get_tongquan_nganhhang (PKG_DASHBOARD, 4 cột, đã gộp): bản này trả từng dòng NPP × ngành,
 * nên danh sách NPP cho dropdown gom được trực tiếp từ response (distinct SHOP_CODE).
 */
export const getTongQuanNganhHangNpp = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = { p1: p1.toString(), p2: p2.toString(), p3: p3.toString(), p4 };
    const MESSAGE = 'DMS.PKG_TEST.get_tongquan_nganhhang';

    let response;
    if (import.meta.env.DEV) {
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify({ MESSAGE, PARAMS: [params] }), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      response = await dmsApiClient.post(DMS_PHP_PROXY, {
        action: 'callAPI',
        message: MESSAGE,
        param: params,
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const rows = responseData?.DATA?.[0]?.RESULT_DATA || [];

    // Layout thực tế (theo docs/SPEC_BACKEND_SELLINOUT_NPP.md) — KHÔNG có cột SHOP_NAME:
    // 0: SHOP_CODE, 1: NGANHHANG, 2: CHITIEU, 3: THUCHIEN, 4: PHANTRAM,
    // 5: THUCHIENIN_NPP, 6: CHITIEUIN_NPP, 7: THUCHIENOUT_NPP, 8: CHITIEUOUT_NPP
    // (trước đây map nhầm như có SHOP_NAME ở index 1 → name lấy phải CHITIEU=0,
    //  gộp toàn bộ ngành hàng thành 1 bar "0" 100%).
    return rows.map((row) => ({
      npp: (row?.[0] || '').toString().trim(),       // SHOP_CODE (mã NPP)
      nppName: (row?.[0] || '').toString().trim(),   // không có tên NPP riêng → dùng mã
      name: (row?.[1] || '').toString().trim(),      // NGANHHANG
      target: parseNumber(row?.[2]),                 // CHITIEU
      actual: parseNumber(row?.[3]),                 // THUCHIEN
      pct: parsePercentage(row?.[4]),                // PHANTRAM (phân số nhỏ từng mảnh — không dùng trực tiếp)
    })).filter((item) => item.name);
  } catch (error) {
    console.error('Error calling getTongQuanNganhHangNpp:', error);
    throw error;
  }
};

/**
 * Lấy diễn biến sản phẩm trọng tâm từ DMS API
 * POST /webresources/ios
 *
 * RESULT_DATA columns:
 * 0: RUN_DATE (dd/MM/yyyy), 1: CHITIEU, 2: THUCHIEN
 */
export const getSpTrongTam = async (p1 = null, p2 = null, p3 = null, p4 = null, p5 = "1727") => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }

    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
      p5: p5.toString()
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_sp_trongtam',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_sp_trongtam',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    if (rows.length > 0) {
      // p4 = "1/M/YYYY" → tháng/năm filter; backend đôi khi trả lẫn ngày tháng kế
      // (vd chọn T4 nhưng trả thêm 07/05, 08/05). Lọc cứng phía FE để chỉ giữ tháng đang xem.
      const [, filterMonthStr, filterYearStr] = (p4 || '').split('/');
      const filterMonth = parseInt(filterMonthStr, 10);
      const filterYear = parseInt(filterYearStr, 10);

      const rawData = rows
        .map(row => {
          const dateStr = (row[0] || '').toString().trim(); // "02/01/2026"
          const target = parseNumber(row[1]);
          const actual = parseNumber(row[2]);
          const parts = dateStr.split('/');
          const day = parts[0] || '';
          const month = parseInt(parts[1], 10);
          const year = parseInt(parts[2], 10);
          return {
            day,
            fullDate: dateStr,
            month,
            year,
            target,
            actual,
          };
        })
        .filter(item => {
          if (!Number.isFinite(filterMonth) || !Number.isFinite(filterYear)) return true;
          return item.month === filterMonth && item.year === filterYear;
        })
        .map(({ month, year, ...rest }) => rest);

      return rawData;
    }

    return [];

  } catch (error) {
    console.error('Error calling getSpTrongTam:', error);
    throw error;
  }
};

/**
 * Lấy danh sách cảnh báo từ DMS API
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_DASHBOARD.get_canhbao
 *
 * RESULT_DATA columns:
 * 0: MA_CODE, 1: TENNPP, 2: STRSTATUS, 3: STATUS, 4: PHANTRAM, 5: DIENTHOAI
 */
export const getCanhBao = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }

    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_canhbao',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_canhbao',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    const list = rows.map(row => ({
      maCode: (row?.[0] || '').toString().trim(),
      tenNpp: (row?.[1] || '').toString().trim(),
      strStatus: (row?.[2] || '').toString().trim(),
      status: parseInt(row?.[3]) || 0,
      phanTram: parseInt(row?.[4]) || 0,
      dienThoai: (row?.[5] || '').toString().trim(),
    })).filter(item => item.maCode || item.tenNpp);

    return list;
  } catch (error) {
    console.error('Error calling getCanhBao:', error);
    throw error;
  }
};

/**
 * Lấy dữ liệu xu hướng theo quý (Phân tích Tăng trưởng theo quý) từ DMS API
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_DASHBOARD.get_xuhuong_year
 *
 * RESULT_DATA columns (TABLE1): 0: SELLIN, 1: SELLOUT, 2: PT (%), 3: QUY
 * @param {string} p1 - shopid (mặc định từ URL hoặc "1")
 * @param {string} p2 - user_id (mặc định từ URL hoặc "1")
 * @param {string} p3 - role_user (mặc định từ URL hoặc "ASM")
 * @param {string} p4 - Ngày định dạng "d/M/yyyy" (ví dụ: "1/02/2026")
 * @returns {Promise<Array<{ name: string, sellIn: number, sellOut: number, growth: number }>>}
 */
export const getXuhuongYear = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || 'ASM';

    if (!p4) {
      const now = new Date();
      const day = '1';
      const month = String(now.getMonth() + 1);
      const year = now.getFullYear();
      p4 = `${day}/${month}/${year}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_xuhuong_year',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_xuhuong_year',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    const list = rows.map(row => {
      const sellIn = parseNumber(row?.[0]);
      const sellOut = parseNumber(row?.[1]);
      const growth = parsePercentage(row?.[2]);
      const quy = parseInt(row?.[3], 10) || 0;
      return {
        name: quy ? `Quý ${quy}` : '',
        sortKey: quy,
        sellIn,
        sellOut,
        growth,
      };
    }).filter(item => item.name);

    list.sort((a, b) => a.sortKey - b.sortKey);
    return list;
  } catch (error) {
    console.error('Error calling getXuhuongYear:', error);
    throw error;
  }
};

/**
 * Lấy dữ liệu xu hướng theo tháng (Phân tích Tăng trưởng theo tháng) từ DMS API
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_DASHBOARD.get_xuhuong_month
 *
 * RESULT_DATA columns (TABLE1): 0: RUN_MONTH, 1: SELLIN, 2: SELLOUT
 * @param {string} p1 - shopid (mặc định từ URL hoặc "1")
 * @param {string} p2 - user_id (mặc định từ URL hoặc "1")
 * @param {string} p3 - role_user (mặc định từ URL hoặc "ASM")
 * @param {string} p4 - Ngày định dạng "d/M/yyyy" (ví dụ: "1/02/2026")
 * @returns {Promise<Array<{ name: string, sellIn: number, sellOut: number }>>}
 */
export const getXuhuongMonth = async (p1 = null, p2 = null, p3 = null, p4 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || 'ASM';

    if (!p4) {
      const now = new Date();
      const day = '1';
      const month = String(now.getMonth() + 1);
      const year = now.getFullYear();
      p4 = `${day}/${month}/${year}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_xuhuong_month',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_xuhuong_month',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    const list = rows.map(row => {
      const runMonth = (row?.[0] || '').toString().trim();
      const monthNum = parseInt(runMonth.replace(/^0+/, '') || runMonth, 10) || 0;
      const sellIn = parseNumber(row?.[1]);
      const sellOut = parseNumber(row?.[2]);
      return {
        name: monthNum ? `Tháng ${String(monthNum).padStart(2, '0')}` : '',
        sortKey: monthNum,
        sellIn,
        sellOut,
      };
    }).filter(item => item.name);

    list.sort((a, b) => a.sortKey - b.sortKey);
    return list;
  } catch (error) {
    console.error('Error calling getXuhuongMonth:', error);
    throw error;
  }
};

/**
 * Lấy chi tiết cảnh báo NPP từ DMS API
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_DASHBOARD.get_canhbao_detail_npp
 * p5 = status (từ get_canhbao), p6 = maCode (từ get_canhbao)
 *
 * RESULT_DATA columns:
 * 0: MANPP, 1: TENNPP, 2: CHITIEU, 3: THUCHIEN, 4: PHANTRAM, 5: DIENTHOAINPP, 6: GIATRITON, 7: SONGAY, 8: CANHBAO
 */
export const getCanhBaoDetailNpp = async (p1 = null, p2 = null, p3 = null, p4 = null, p5 = null, p6 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
      p5: (p5 != null && p5 !== '') ? p5.toString() : '1',
      p6: (p6 != null && p6 !== '') ? p6.toString() : '',
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_canhbao_detail_npp',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_canhbao_detail_npp',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    if (rows.length > 0 && rows[0].length >= 9) {
      const row = rows[0];
      return {
        manpp: (row[0] || '').toString().trim(),
        tennpp: (row[1] || '').toString().trim(),
        chitieu: parseNumber(row[2]),
        thuchien: parseNumber(row[3]),
        phantram: parsePercentage(row[4]),
        dienthoainpp: (row[5] || '').toString().trim(),
        giatriton: parseNumber(row[6]),
        songay: parseInt(row[7]) || 0,
        canhbao: (row[8] || '').toString().trim(),
      };
    }
    return null;
  } catch (error) {
    console.error('Error calling getCanhBaoDetailNpp:', error);
    throw error;
  }
};

/**
 * Lấy chi tiết cảnh báo NV (NVBH) từ DMS API
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_DASHBOARD.get_canhbao_detail_nv
 * p5 = status (từ get_canhbao: 4 hoặc 5), p6 = maCode (MANHANVIEN từ get_canhbao)
 *
 * RESULT_DATA columns:
 * 0: MANHANVIEN, 1: TENNHANVIEN, 2: CHITIEU, 3: THUCHIEN, 4: PHANTRAM, 5: DIENTHOAI, 6: NHANSU
 */
export const getCanhBaoDetailNv = async (p1 = null, p2 = null, p3 = null, p4 = null, p5 = null, p6 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
      p5: (p5 != null && p5 !== '') ? p5.toString() : '5',
      p6: (p6 != null && p6 !== '') ? p6.toString() : '',
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_canhbao_detail_nv',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_canhbao_detail_nv',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    if (rows.length > 0 && rows[0].length >= 6) {
      const row = rows[0];
      return {
        manhanvien: (row[0] || '').toString().trim(),
        tennhanvien: (row[1] || '').toString().trim(),
        chitieu: parseNumber(row[2]),
        thuchien: parseNumber(row[3]),
        phantram: parsePercentage(row[4]),
        dienthoai: (row[5] || '').toString().trim(),
        nhansu: (row[6] || '').toString().trim(),
      };
    }
    return null;
  } catch (error) {
    console.error('Error calling getCanhBaoDetailNv:', error);
    throw error;
  }
};

/**
 * Lấy danh sách cảnh báo trong detail (dùng chung NPP và NVBH)
 * POST /webresources/ios
 * MESSAGE: DMS.PKG_DASHBOARD.get_canhbao_detail_all
 * p5 = status (từ get_canhbao: 1,3,4,5), p6 = maCode hoặc mã nhóm (từ get_canhbao)
 *
 * RESULT_DATA columns: 0 MA_CODE, 1 TENNPP, 2 STRSTATUS, 3 STATUS, 4 PHANTRAM, 5 DIENTHOAI
 */
export const getCanhBaoDetailAll = async (p1 = null, p2 = null, p3 = null, p4 = null, p5 = null, p6 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
      p5: (p5 != null && p5 !== '') ? p5.toString() : '1',
      p6: (p6 != null && p6 !== '') ? p6.toString() : '',
    };

    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: 'DMS.PKG_DASHBOARD.get_canhbao_detail_all',
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: 'DMS.PKG_DASHBOARD.get_canhbao_detail_all',
        param: params
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    const list = rows.map(row => ({
      maCode: (row?.[0] || '').toString().trim(),
      tenNpp: (row?.[1] || '').toString().trim(),
      strStatus: (row?.[2] || '').toString().trim(),
      status: parseInt(row?.[3]) || 0,
      phanTram: parsePercentage(row?.[4]) || parseInt(row?.[4]) || 0,
      dienThoai: (row?.[5] || '').toString().trim(),
    })).filter(item => item.maCode || item.tenNpp);

    return list;
  } catch (error) {
    console.error('Error calling getCanhBaoDetailAll:', error);
    throw error;
  }
};

/**
 * Lấy danh sách quản lý (RSM / ASM / GS) từ DMS API
 * POST /webresources/ios
 * MESSAGE: <QUANLY_PKG>.get_quanly  (PKG_DASHBOARD cũ | PKG_TEST có p6)
 *
 * RESULT_DATA columns:
 * 0: MANV, 1: TENNV, 2: CHITIEU, 3: THUCHIEN, 4: PHANTRAM
 *
 * Tham số:
 * p1 shop_id, p2 user_id, p3 role_user, p4 p_date,
 * p5 p_type ("1" RSM | "2" ASM | "3" GS),
 * p6 p_staff_code (PKG_TEST): mã cha để filter — VD click ASM 'BMT_ASM06' → p5='3', p6='BMT_ASM06'
 *
 * @param {string} p5 - p_type: "1" = RSM, "2" = ASM, "3" = GS
 * @param {string} p6 - p_staff_code: rỗng = không filter
 */

export const getQuanLy = async (p1 = null, p2 = null, p3 = null, p4 = null, p5 = '3', p6 = '') => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
      p5: p5.toString(),
    };
    // PKG_TEST có thêm p6; PKG_DASHBOARD bỏ qua p6 (giữ tương thích cũ).
    if (USE_PKG_TEST_QUANLY) {
      params.p6 = (p6 ?? '').toString();
    }

    const messageName = `${QUANLY_PKG}.get_quanly`;
    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: messageName,
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: messageName,
        param: params,
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    // Map: [MANV, TENNV, CHITIEU, THUCHIEN, PHANTRAM]
    const list = rows.map((row) => {
      const code = (row?.[0] || '').toString().trim();
      const name = (row?.[1] || '').toString().trim();
      const target = parseNumber(row?.[2]);
      const actual = parseNumber(row?.[3]);
      // PHANTRAM PKG_TEST/PKG_DASHBOARD: dạng thập phân (0.9342 = 93.42%, 1.0384 = 103.84%).
      // KHÔNG dùng normalizeAchievementPercent vì heuristic "n>1 = đã là %" hiểu sai
      // trường hợp vượt chỉ tiêu (vd 1.0384 bị giữ thành 1.04% thay vì 103.84%).
      // Khi target > 0 → tính trực tiếp actual/target × 100 (chính xác nhất).
      // Khi target = 0 → dùng PHANTRAM thô × 100 (giả định API trả fraction).
      const rawPct = parsePercentage(row?.[4]);
      let pct;
      if (target > 0) {
        pct = (actual / target) * 100;
      } else {
        pct = rawPct * 100;
      }
      pct = Math.round((pct + Number.EPSILON) * 100) / 100;
      return { code, name, target, actual, pct, progress: pct };
    }).filter((item) => item.code || item.name);

    return list;
  } catch (error) {
    console.error('Error calling getQuanLy:', error);
    throw error;
  }
};

/**
 * Lấy danh sách NVBH dưới một GS/Supervisor từ DMS API
 * POST /webresources/ios
 * MESSAGE: <QUANLY_PKG>.get_quanly_nv
 *
 * RESULT_DATA columns (PKG_TEST mới):
 * 0: NVCODE, 1: NVNAME, 2: CHITIEU, 3: THUCHIEN, 4: PHANTRAM (vd 0.6083 = 60.83%)
 * 5–6 (tùy PKG): có thể là ASO%, Viếng thăm — map tùy chọn khi có.
 * Dòng cuối có thể là Total (NVCODE = "Total") — tách riêng ra trường `total`.
 * Status (Excellent/Warning/...) không còn từ API → tự derive theo progressPct.
 *
 * @param {string} p5 - Mã quản lý đã chọn từ get_quanly (ví dụ: "73-3_GS0001")
 */
export const getQuanLyNv = async (p1 = null, p2 = null, p3 = null, p4 = null, p5 = '') => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(),
      p2: p2.toString(),
      p3: p3.toString(),
      p4,
      p5: p5.toString(),
    };

    const messageName = `${QUANLY_PKG}.get_quanly_nv`;
    let response;
    if (import.meta.env.DEV) {
      const requestBody = {
        MESSAGE: messageName,
        PARAMS: [params],
      };
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      const phpProxyPath = DMS_PHP_PROXY;
      response = await dmsApiClient.post(phpProxyPath, {
        action: 'callAPI',
        message: messageName,
        param: params,
      }, {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = response.data || response;
    const table = responseData?.DATA?.[0];
    const rows = table?.RESULT_DATA || [];

    // Map cột mới (PKG_TEST): [NVCODE, NVNAME, CHITIEU, THUCHIEN, PHANTRAM]
    // Một số bản PKG có thêm cột 5 (ASO%), 6 (Viếng thăm) — gắn vào item khi có.
    // PHANTRAM dạng fraction (0.6083 = 60.83%) — nhân 100, làm tròn 2 chữ số.
    // Dòng cuối có thể là Total (NVCODE === 'Total') → tách ra, không hiển thị như NV thường.
    const list = [];
    let total = null;
    for (const row of rows) {
      const nvCode = (row?.[0] || '').toString().trim();
      const nvName = (row?.[1] || '').toString().trim();
      if (!nvCode && !nvName) continue;
      const target = parseNumber(row?.[2]);
      const actual = parseNumber(row?.[3]);
      const rawPct = parsePercentage(row?.[4]);
      // target > 0 → tính trực tiếp; target = 0 → giả định rawPct là fraction × 100
      const progressPct = target > 0
        ? Math.round(((actual / target) * 100 + Number.EPSILON) * 100) / 100
        : Math.round((rawPct * 100 + Number.EPSILON) * 100) / 100;
      // Status derive theo ngưỡng spec get_nvbh_tonghop:
      //   Top (Excellent) : > 90%
      //   Warning         : ≥ 50% và < 90%   (gộp khoảng giữa, spec 50-70 + đoạn 70-90 chưa định)
      //   Critical        : < 50%
      let status;
      if (target <= 0 && actual <= 0) status = 'Chưa có chỉ tiêu';
      else if (progressPct > 90) status = 'Excellent';
      else if (progressPct >= 50) status = 'Warning';
      else status = 'Critical';

      const asoRaw = row?.[5];
      const visitsRaw = row?.[6];

      const item = {
        nvCode,
        nvName,
        target,
        actual,
        progressPct,
        status,
        ...(asoRaw != null && String(asoRaw).trim() !== ''
          ? { asoPct: String(asoRaw).trim() }
          : {}),
        ...(visitsRaw != null && String(visitsRaw).trim() !== ''
          ? { visits: String(visitsRaw).trim() }
          : {}),
      };
      if (nvCode.toLowerCase() === 'total') {
        total = item;
      } else if (target === 0 && actual === 0) {
        // Loại NV có chỉ tiêu = 0 VÀ thực hiện = 0 — không có gì để hiển thị.
        // Giữ lại nếu chỉ 1 trong 2 = 0 (vẫn có thông tin để xem).
        continue;
      } else {
        list.push(item);
      }
    }

    // Gắn total vào list để consumer dễ dùng (list.total)
    list.total = total;
    return list;
  } catch (error) {
    console.error('Error calling getQuanLyNv:', error);
    throw error;
  }
};

/**
 * Gọi procedure DMS dashboard (PARAMS: p1 shopid, p2 staffid, p3 role — có thể rỗng).
 */
async function callDmsDashboardProcedure(message, p1 = null, p2 = null, p3 = null) {
  if (p1 === null) p1 = getFromURL('shopid') || '4042';
  if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '7667';
  if (p3 === null) p3 = getFromURL('role') ?? '';

  const params = {
    p1: p1.toString(),
    p2: p2.toString(),
    p3: p3 == null ? '' : p3.toString(),
  };

  let response;
  if (import.meta.env.DEV) {
    const requestBody = { MESSAGE: message, PARAMS: [params] };
    response = await dmsApiClient.post('/webresources/ios', JSON.stringify(requestBody), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  } else {
    const phpProxyPath = DMS_PHP_PROXY;
    response = await dmsApiClient.post(
      phpProxyPath,
      { action: 'callAPI', message, param: params },
      { headers: { 'Content-Type': 'application/json' } }
    );
  }

  const responseData = response.data || response;
  return responseData?.DATA?.[0]?.RESULT_DATA || [];
}

/** Doanh số sell out lũy tiến theo khu vực */
export const getLuytienDs = (p1, p2, p3) =>
  callDmsDashboardProcedure('DMS.PKG_DASHBOARD.get_luytien_ds', p1, p2, p3);

/** Tăng trưởng sell out lũy tiến theo khu vực */
export const getLuytienTangtruong = (p1, p2, p3) =>
  callDmsDashboardProcedure('DMS.PKG_DASHBOARD.get_luytien_tangtruong', p1, p2, p3);

/** Doanh số sell out lũy tiến theo ngành hàng */
export const getLuytienDsNganhhang = (p1, p2, p3) =>
  callDmsDashboardProcedure('DMS.PKG_DASHBOARD.get_luytien_ds_nganhhang', p1, p2, p3);

/** Tăng trưởng sell out lũy tiến theo ngành hàng */
export const getLuytienTangtruongNganhhang = (p1, p2, p3) =>
  callDmsDashboardProcedure('DMS.PKG_DASHBOARD.get_luytien_tangtruong_nganhhang', p1, p2, p3);

/**
 * Cây đơn vị / NPP — DMS.PKG_TEST.tree_shop_list
 * Phân quyền theo role đăng nhập (p3). Dùng để đổ dropdown cây lọc theo vùng/NPP.
 *
 * RESULT_DATA columns:
 *   0: shop_id          — id node (vd 4046)
 *   1: shop_name        — "shop_code - shop_name" (vd "DH - DH", "1001301153 - THANH HÀ")
 *   2: parent_shop_id   — id node cha (rỗng nếu gốc)
 *
 * @returns {Promise<Array<{shopId:string,label:string,shopCode:string,name:string,parentShopId:string}>>}
 */
export const getTreeShopList = async (p1 = null, p2 = null, p3 = null) => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    const params = { p1: p1.toString(), p2: p2.toString(), p3: p3.toString() };
    const MESSAGE = 'DMS.PKG_TEST.tree_shop_list';

    let response;
    if (import.meta.env.DEV) {
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify({ MESSAGE, PARAMS: [params] }), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      response = await dmsApiClient.post(DMS_PHP_PROXY, {
        action: 'callAPI', message: MESSAGE, param: params,
      }, { headers: { 'Content-Type': 'application/json' } });
    }

    const rows = (response.data || response)?.DATA?.[0]?.RESULT_DATA || [];
    return rows.map((row) => {
      const shopId = (row?.[0] ?? '').toString().trim();
      const label = (row?.[1] ?? '').toString().trim();
      const parentShopId = (row?.[2] ?? '').toString().trim();
      // label = "code - name" → tách lấy code (phần trước " - " đầu tiên)
      const sepIndex = label.indexOf(' - ');
      const shopCode = sepIndex >= 0 ? label.slice(0, sepIndex).trim() : label;
      const name = sepIndex >= 0 ? label.slice(sepIndex + 3).trim() : label;
      return { shopId, label, shopCode, name, parentShopId };
    }).filter((node) => node.shopId);
  } catch (error) {
    console.error('Error calling getTreeShopList:', error);
    throw error;
  }
};

/**
 * Tổng quan Sell-in / Sell-out — DMS.PKG_TEST.get_tongquan_ds
 * Lọc theo NPP qua p5 (mã NPP / shop_code); để rỗng = toàn bộ phạm vi.
 *
 * RESULT_DATA (1 dòng) columns:
 *   0: sell_in_ct   1: sell_in_th   2: pt_sell_in (fraction, 1.041 = 104.1%)
 *   3: sell_out_ct  4: sell_out_th  5: pt_sell_out (fraction, 0.9 = 90%)
 *   6: pttangin     7: pttangout    (đã là %, vd -1.58 = -1.58%)
 *
 * @param {string} [p5] - mã NPP cần lọc; rỗng/null = tất cả
 * @returns {Promise<{sellIn:{target:number,actual:number,pct:number,growth:number},
 *                    sellOut:{target:number,actual:number,pct:number,growth:number},rawData:Array}|null>}
 */
export const getTongQuanDs = async (p1 = null, p2 = null, p3 = null, p4 = null, p5 = '') => {
  try {
    if (p1 === null) p1 = getFromURL('shopid') || '1';
    if (p2 === null) p2 = getFromURL('staffid') || getFromURL('userid') || '1';
    if (p3 === null) p3 = getFromURL('role') || '1';

    if (!p4) {
      const now = new Date();
      p4 = `1/${String(now.getMonth() + 1)}/${now.getFullYear()}`;
    }
    if (p4) {
      const parts = p4.split('/');
      if (parts.length === 3) {
        const day = parts[0].replace(/^0+/, '') || '1';
        const month = parts[1].replace(/^0+/, '') || parts[1];
        p4 = `${day}/${month}/${parts[2]}`;
      }
    }

    const params = {
      p1: p1.toString(), p2: p2.toString(), p3: p3.toString(), p4,
      p5: (p5 ?? '').toString(),
    };
    const MESSAGE = 'DMS.PKG_TEST.get_tongquan_ds';

    let response;
    if (import.meta.env.DEV) {
      response = await dmsApiClient.post('/webresources/ios', JSON.stringify({ MESSAGE, PARAMS: [params] }), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } else {
      response = await dmsApiClient.post(DMS_PHP_PROXY, {
        action: 'callAPI', message: MESSAGE, param: params,
      }, { headers: { 'Content-Type': 'application/json' } });
    }

    const rows = (response.data || response)?.DATA?.[0]?.RESULT_DATA || [];
    const r = rows[0];
    if (!r) return null;

    return {
      sellIn: {
        target: parseNumber(r[0]),
        actual: parseNumber(r[1]),
        pct: parseNumber(r[2]) * 100, // fraction → %
        growth: parseNumber(r[6]),    // đã là %
      },
      sellOut: {
        target: parseNumber(r[3]),
        actual: parseNumber(r[4]),
        pct: parseNumber(r[5]) * 100, // fraction → %
        growth: parseNumber(r[7]),    // đã là %
      },
      rawData: rows,
    };
  } catch (error) {
    console.error('Error calling getTongQuanDs:', error);
    throw error;
  }
};

/* ============================================================================
 * BÁO CÁO ĐỘ PHỦ KHÁCH HÀNG (tab "Độ phủ") — DMS.PKG_TEST.rpt_*
 *
 * 4 procedure, input p1=shop_id, p2=user_id, p3=role_user (KHÔNG có p4 ngày —
 * trả nguyên năm 12 tháng):
 *   - rpt_dophu_thang     : Độ phủ theo Khu vực × Tháng
 *   - rpt_dophu_luyke     : Độ phủ LŨY TIẾN theo Khu vực × Tháng
 *   - rpt_nganhhang_thang : Độ phủ theo Ngành hàng × Tháng
 *   - rpt_nganhhang_luyke : Độ phủ LŨY TIẾN theo Ngành hàng × Tháng
 *
 * RESULT_DATA mỗi dòng = [CODE, T01, T02, ..., T12] (13 cột). CODE là kvcode
 * (khu vực) hoặc PRODUCT_INFO_CODE (ngành hàng). Ô rỗng = tháng chưa có dữ liệu.
 * ========================================================================== */

const COVERAGE_MONTH_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

/**
 * Gọi 1 procedure báo cáo độ phủ và map RESULT_DATA thành mảng dòng chuẩn.
 * @param {string} message - tên procedure đầy đủ (DMS.PKG_TEST.rpt_*)
 * @param {{p1:string,p2:string,p3:string}} params
 * @returns {Promise<Array<{ name: string, values: Record<string, number> }>>}
 *   values chỉ chứa các tháng CÓ dữ liệu (ô rỗng bị bỏ qua).
 */
const fetchCoverageReport = async (message, params) => {
  let response;
  if (import.meta.env.DEV) {
    response = await dmsApiClient.post('/webresources/ios', JSON.stringify({ MESSAGE: message, PARAMS: [params] }), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  } else {
    response = await dmsApiClient.post(DMS_PHP_PROXY, {
      action: 'callAPI',
      message,
      param: params,
    }, {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const rows = (response.data || response)?.DATA?.[0]?.RESULT_DATA || [];

  return rows
    .map((row) => {
      const name = (row?.[0] || '').toString().trim();
      const values = {};
      COVERAGE_MONTH_KEYS.forEach((mk, i) => {
        const cell = row?.[i + 1];
        if (cell === undefined || cell === null || cell.toString().trim() === '') return;
        values[mk] = parseNumber(cell);
      });
      return { name, values };
    })
    .filter((r) => r.name);
};

/** Lấy chung 3 tham số shop/user/role (auto đọc URL khi không truyền). */
const resolveCoverageParams = (p1, p2, p3) => ({
  p1: (p1 ?? getFromURL('shopid') ?? '1').toString(),
  p2: (p2 ?? getFromURL('staffid') ?? getFromURL('userid') ?? '1').toString(),
  p3: (p3 ?? getFromURL('role') ?? '1').toString(),
});

/** Độ phủ theo Khu vực × Tháng — DMS.PKG_TEST.rpt_dophu_thang */
export const getDoPhuThang = async (p1 = null, p2 = null, p3 = null) => {
  try {
    return await fetchCoverageReport('DMS.PKG_TEST.rpt_dophu_thang', resolveCoverageParams(p1, p2, p3));
  } catch (error) {
    console.error('Error calling getDoPhuThang:', error);
    throw error;
  }
};

/** Độ phủ LŨY TIẾN theo Khu vực × Tháng — DMS.PKG_TEST.rpt_dophu_luyke */
export const getDoPhuLuyke = async (p1 = null, p2 = null, p3 = null) => {
  try {
    return await fetchCoverageReport('DMS.PKG_TEST.rpt_dophu_luyke', resolveCoverageParams(p1, p2, p3));
  } catch (error) {
    console.error('Error calling getDoPhuLuyke:', error);
    throw error;
  }
};

/** Độ phủ theo Ngành hàng × Tháng — DMS.PKG_TEST.rpt_nganhhang_thang */
export const getNganhHangThang = async (p1 = null, p2 = null, p3 = null) => {
  try {
    return await fetchCoverageReport('DMS.PKG_TEST.rpt_nganhhang_thang', resolveCoverageParams(p1, p2, p3));
  } catch (error) {
    console.error('Error calling getNganhHangThang:', error);
    throw error;
  }
};

/** Độ phủ LŨY TIẾN theo Ngành hàng × Tháng — DMS.PKG_TEST.rpt_nganhhang_luyke */
export const getNganhHangLuyke = async (p1 = null, p2 = null, p3 = null) => {
  try {
    return await fetchCoverageReport('DMS.PKG_TEST.rpt_nganhhang_luyke', resolveCoverageParams(p1, p2, p3));
  } catch (error) {
    console.error('Error calling getNganhHangLuyke:', error);
    throw error;
  }
};

// Export default apiClient để có thể sử dụng trực tiếp nếu cần
export default apiClient;
