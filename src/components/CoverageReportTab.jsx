/**
 * Tab "Độ phủ khách hàng" — 4 bảng (style giống Báo cáo lũy tiến):
 *   B1: Độ phủ theo Khu vực × Tháng           → DMS.PKG_TEST.rpt_dophu_thang
 *   B2: Độ phủ LŨY TIẾN theo Khu vực × Tháng   → DMS.PKG_TEST.rpt_dophu_luyke
 *   B3: Độ phủ theo Ngành hàng × Tháng         → DMS.PKG_TEST.rpt_nganhhang_thang
 *   B4: Độ phủ LŨY TIẾN theo Ngành hàng × Tháng→ DMS.PKG_TEST.rpt_nganhhang_luyke
 *
 * Chỉ số = COUNT DISTINCT(Mã KH). Lũy tiến đếm distinct trên union các tháng (KHÔNG cộng dồn).
 * Dữ liệu lấy từ API; nếu API lỗi/trống thì fallback DỮ LIỆU MẪU (badge "Dữ liệu mẫu").
 */
import { useEffect, useMemo, useState } from 'react';
import {
  getDoPhuThang,
  getDoPhuLuyke,
  getNganhHangThang,
  getNganhHangLuyke,
} from '../services/api.js';

const DISPLAY_YEAR = 2026;
const ALL_MONTH_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

/** Mảng số → object theo danh sách month keys (bắt đầu từ '1') */
const toRow = (name, arr) => ({
  name,
  values: Object.fromEntries(arr.map((v, i) => [String(i + 1), v])),
});

// ===== MOCK DATA (fallback khi API lỗi/trống — theo đặc tả Dac_ta_bao_cao_do_phu) =====

const MOCK_REGION_MONTHLY = [
  toRow('BMT', [32, 31, 32, 83, 581, 268]),
  toRow('DB', [47, 47, 49, 195, 487, 290]),
  toRow('DH', [39, 39, 37, 128, 453, 179]),
  toRow('HN', [34, 34, 34, 323, 339, 76]),
  toRow('TB1', [36, 36, 36, 262, 577, 268]),
  toRow('TB2', [38, 37, 36, 140, 724, 421]),
];

const MOCK_REGION_CUMULATIVE = [
  toRow('BMT', [32, 35, 42, 125, 678, 838]),
  toRow('DB', [47, 57, 63, 258, 693, 887]),
  toRow('DH', [39, 56, 56, 184, 608, 731]),
  toRow('HN', [34, 38, 38, 361, 634, 679]),
  toRow('TB1', [36, 46, 48, 310, 829, 1007]),
  toRow('TB2', [38, 39, 46, 186, 855, 1154]),
];

const MOCK_CATEGORY_MONTHLY = [
  toRow('BOTDAU', [100, 92, 108, 132, 253, 103]),
  toRow('CHAOTUOI_GOLD', [34, 24, 40, 53, 59, 11]),
  toRow('CHAOTUOI_TOYEN', [72, 72, 83, 94, 142, 31]),
  toRow('CHAOXOT', [95, 89, 95, 128, 303, 101]),
  toRow('CHAOYEN', [102, 97, 104, 133, 336, 111]),
  toRow('GIAVIHC', [62, 49, 48, 68, 44, 6]),
  toRow('NGUCOC_CAOCAP', [123, 115, 114, 196, 522, 227]),
  toRow('SUAHATDD', [136, 135, 131, 303, 1033, 628]),
  toRow('YENLON', [144, 125, 127, 174, 279, 96]),
  toRow('YENNL', [132, 138, 126, 275, 772, 306]),
];

const MOCK_CATEGORY_CUMULATIVE = MOCK_CATEGORY_MONTHLY.map((row) => {
  const arr = Object.values(row.values);
  let acc = arr[0];
  const out = [acc];
  for (let i = 1; i < arr.length; i += 1) {
    acc += Math.round(arr[i] * 0.5);
    out.push(acc);
  }
  return toRow(row.name, out);
});

/** Tháng nào có dữ liệu (≥ 1 dòng có giá trị) trong tập rows → mảng key tăng dần. */
const monthKeysWithData = (rows) => {
  const present = new Set();
  rows.forEach((r) => Object.keys(r.values || {}).forEach((mk) => present.add(mk)));
  return ALL_MONTH_KEYS.filter((mk) => present.has(mk));
};

function CoverageTable({ title, firstColHeader, rows, monthKeys, isMock }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden sell-out-table-shell">
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {isMock && (
          <span className="text-[11px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
            Dữ liệu mẫu
          </span>
        )}
      </div>
      <div className="scroll-hint-x overflow-x-auto overscroll-x-contain sell-out-table-scroll touch-pan-x">
        <table className="sell-out-data-table w-max min-w-full text-sm">
          <colgroup>
            <col className="sell-out-col-label" />
            {monthKeys.map((mk) => (
              <col key={mk} className="sell-out-col-month" />
            ))}
          </colgroup>
          <thead>
            <tr className="bg-slate-100 text-slate-600 text-left text-xs font-bold uppercase tracking-wide border-b border-slate-200">
              <th className="px-2 sm:px-3 py-2.5 sticky left-0 z-10 bg-slate-100 border-r border-slate-200 whitespace-nowrap sell-out-th-first">
                {firstColHeader}
              </th>
              {monthKeys.map((mk) => (
                <th key={mk} className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap sell-out-th-num">
                  {`T${mk}/${DISPLAY_YEAR}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={monthKeys.length + 1}
                  className="px-3 py-6 text-center text-slate-400 text-sm"
                >
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.name} className="hover:bg-slate-50/80">
                  <td className="px-2 sm:px-3 py-2 sticky left-0 z-10 border-r border-slate-100 whitespace-nowrap text-slate-800 bg-white sell-out-td-first">
                    {row.name}
                  </td>
                  {monthKeys.map((mk) => {
                    const v = row.values[mk];
                    return (
                      <td key={mk} className="px-2 sm:px-3 py-2 text-right tabular-nums text-slate-800 sell-out-td-num">
                        {v === undefined || v === null ? '' : Number(v).toLocaleString('vi-VN')}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function CoverageReportTab() {
  const [data, setData] = useState(null); // { regionMonthly, regionCumulative, categoryMonthly, categoryCumulative }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    // loading=true / error=null đã là initial state; effect chỉ chạy 1 lần lúc mount
    // nên không cần set lại (tránh setState đồng bộ trong effect gây cascading render).
    Promise.all([getDoPhuThang(), getDoPhuLuyke(), getNganhHangThang(), getNganhHangLuyke()])
      .then(([regionMonthly, regionCumulative, categoryMonthly, categoryCumulative]) => {
        if (!alive) return;
        setData({ regionMonthly, regionCumulative, categoryMonthly, categoryCumulative });
      })
      .catch((err) => {
        if (!alive) return;
        console.error('CoverageReportTab fetch failed:', err);
        setError(err);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  // Có dữ liệu thật khi ít nhất 1 bảng trả về dòng; nếu không → fallback mock.
  const hasRealData = useMemo(() => {
    if (!data) return false;
    return [data.regionMonthly, data.regionCumulative, data.categoryMonthly, data.categoryCumulative].some(
      (rows) => Array.isArray(rows) && rows.length > 0
    );
  }, [data]);

  const isMock = !hasRealData;

  const tables = useMemo(() => {
    if (isMock) {
      return {
        regionMonthly: MOCK_REGION_MONTHLY,
        regionCumulative: MOCK_REGION_CUMULATIVE,
        categoryMonthly: MOCK_CATEGORY_MONTHLY,
        categoryCumulative: MOCK_CATEGORY_CUMULATIVE,
      };
    }
    return data;
  }, [isMock, data]);

  if (loading) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300 sell-out-reports-stack">
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
          Đang tải báo cáo độ phủ…
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm h-40 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300 sell-out-reports-stack">
      {isMock && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Hiện đang hiển thị <b>dữ liệu mẫu</b>
          {error ? ' (API lỗi hoặc chưa phản hồi).' : ' (API chưa trả dữ liệu).'}
        </div>
      )}

      {/* Sheet 1 — Khu vực */}
      <CoverageTable
        title="Bảng 1 — Độ phủ theo Khu vực × Tháng"
        firstColHeader="Khu vực"
        rows={tables.regionMonthly}
        monthKeys={monthKeysWithData(tables.regionMonthly)}
        isMock={isMock}
      />
      <CoverageTable
        title="Bảng 2 — Độ phủ LŨY TIẾN theo Khu vực × Tháng"
        firstColHeader="Khu vực"
        rows={tables.regionCumulative}
        monthKeys={monthKeysWithData(tables.regionCumulative)}
        isMock={isMock}
      />

      {/* Sheet 2 — Ngành hàng */}
      <CoverageTable
        title="Bảng 3 — Độ phủ theo Ngành hàng × Tháng"
        firstColHeader="Ngành hàng"
        rows={tables.categoryMonthly}
        monthKeys={monthKeysWithData(tables.categoryMonthly)}
        isMock={isMock}
      />
      <CoverageTable
        title="Bảng 4 — Độ phủ LŨY TIẾN theo Ngành hàng × Tháng"
        firstColHeader="Ngành hàng"
        rows={tables.categoryCumulative}
        monthKeys={monthKeysWithData(tables.categoryCumulative)}
        isMock={isMock}
      />
    </div>
  );
}
