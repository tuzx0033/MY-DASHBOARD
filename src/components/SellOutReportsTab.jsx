import { useEffect, useMemo, useState } from 'react';
import { getSellOutDisplayYear } from '../data/sellOutTablesMock.js';
import {
  formatIntegerVi,
  getVisibleSellOutMonthKeys,
  sumRowAcrossMonths,
} from '../utils/sellOutTableAggregation.js';
import {
  getLuytienDs,
  getLuytienDsNganhhang,
  getLuytienTangtruong,
  getLuytienTangtruongNganhhang,
} from '../services/api.js';
import { buildSellOutTableFromApiRows, emptySellOutTable } from '../utils/sellOutLuytienApi.js';
import SellInOutKpiPanel from './SellInOutKpiPanel.jsx';

const NO_DATA_LABEL = 'Không có dữ liệu. Vui lòng thử lại hoặc liên hệ admin.';

/** Cột tháng → hiển thị T{n}/năm hiện tại */
function monthColumnCaption(monthKey) {
  const m = parseInt(monthKey, 10);
  if (!Number.isFinite(m)) return monthKey;
  return `T${m}/${getSellOutDisplayYear()}`;
}

function GrowthCell({ monthKey, rowName, dataByMonth }) {
  const slice = dataByMonth[monthKey];
  if (slice === undefined) return <span className="text-slate-300" />;

  const value = slice[rowName];
  if (value === undefined) return <span className="text-slate-300" />;
  if (value === null) return <span className="text-slate-400">—</span>;

  const negative = value < 0;
  return (
    <span className={negative ? 'text-rose-600 font-semibold' : 'text-slate-800'}>
      {value}%
    </span>
  );
}

function SellOutColGroup({ monthKeys, includeTotal }) {
  return (
    <colgroup>
      <col className="sell-out-col-label" />
      {monthKeys.map((mk) => (
        <col key={mk} className="sell-out-col-month" />
      ))}
      {includeTotal && <col className="sell-out-col-total" />}
    </colgroup>
  );
}

function SellOutTableShell({ title, children, loading }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden sell-out-table-shell">
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {loading && (
          <span className="text-xs text-slate-500 font-medium">Đang tải…</span>
        )}
      </div>
      {/* Cũ: bọc toàn bộ children trong overflow-x-auto — mobile chuyển layout thẻ bên trong RevenueTable/GrowthTable */}
      {children}
    </div>
  );
}

function RevenueTable({
  title,
  rowDefs,
  dataByMonth,
  monthKeys,
  firstColHeader = 'Tên khu vực',
  loading,
}) {
  if (!loading && rowDefs.length === 0) {
    return (
      <SellOutTableShell title={title} loading={loading}>
        <p className="p-6 text-sm text-slate-500 text-center">{NO_DATA_LABEL}</p>
      </SellOutTableShell>
    );
  }

  if (!loading && monthKeys.length === 0) {
    return (
      <SellOutTableShell title={title} loading={loading}>
        <p className="p-6 text-sm text-slate-500 text-center">{NO_DATA_LABEL}</p>
      </SellOutTableShell>
    );
  }

  return (
    <SellOutTableShell title={title} loading={loading}>
      {/* User chọn: mobile cũng hiện đầy đủ table như web (scroll ngang), không tách thẻ. */}
      <div className="scroll-hint-x overflow-x-auto overscroll-x-contain sell-out-table-scroll touch-pan-x">
        <table className="sell-out-data-table w-max min-w-full text-sm">
        <SellOutColGroup monthKeys={monthKeys} includeTotal />
        <thead>
          <tr className="bg-slate-100 text-slate-600 text-left text-xs font-bold uppercase tracking-wide border-b border-slate-200">
            <th className="px-2 sm:px-3 py-2.5 sticky left-0 z-10 bg-slate-100 border-r border-slate-200 whitespace-nowrap sell-out-th-first">
              {firstColHeader}
            </th>
            {monthKeys.map((mk) => (
              <th key={mk} className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap sell-out-th-num">
                {monthColumnCaption(mk)}
              </th>
            ))}
            <th className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap bg-slate-50 sell-out-th-num">Tổng cộng</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rowDefs.map((row) => (
            <tr
              key={row.name}
              className={row.isTotal ? 'bg-slate-50 font-bold' : 'hover:bg-slate-50/80'}
            >
              <td
                className={`px-2 sm:px-3 py-2 sticky left-0 z-10 border-r border-slate-100 whitespace-nowrap text-slate-800 sell-out-td-first ${
                  row.isTotal ? 'bg-slate-50' : 'bg-white'
                }`}
              >
                {row.name}
              </td>
              {monthKeys.map((mk) => {
                const raw = dataByMonth[mk]?.[row.name];
                const text =
                  raw === undefined || raw === null || raw === '' ? '' : formatIntegerVi(raw);
                return (
                  <td key={mk} className="px-2 sm:px-3 py-2 text-right tabular-nums text-slate-800 sell-out-td-num">
                    {text}
                  </td>
                );
              })}
              <td className="px-2 sm:px-3 py-2 text-right tabular-nums bg-slate-50/90 text-slate-900 font-semibold sell-out-td-num">
                {formatIntegerVi(sumRowAcrossMonths(row.name, monthKeys, dataByMonth)) || ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </SellOutTableShell>
  );
}

function GrowthTable({ title, rowDefs, firstColHeader, dataByMonth, monthKeys, loading }) {
  if (!loading && rowDefs.length === 0) {
    return (
      <SellOutTableShell title={title} loading={loading}>
        <p className="p-6 text-sm text-slate-500 text-center">{NO_DATA_LABEL}</p>
      </SellOutTableShell>
    );
  }

  if (!loading && monthKeys.length === 0) {
    return (
      <SellOutTableShell title={title} loading={loading}>
        <p className="p-6 text-sm text-slate-500 text-center">{NO_DATA_LABEL}</p>
      </SellOutTableShell>
    );
  }

  return (
    <SellOutTableShell title={title} loading={loading}>
      <div className="scroll-hint-x overflow-x-auto overscroll-x-contain sell-out-table-scroll touch-pan-x">
        <table className="sell-out-data-table w-max min-w-full text-sm">
        {/* includeTotal để cột Tổng cộng "—" thẳng hàng với bảng Doanh số phía trên */}
        <SellOutColGroup monthKeys={monthKeys} includeTotal />
        <thead>
          <tr className="bg-slate-100 text-slate-600 text-left text-xs font-bold uppercase tracking-wide border-b border-slate-200">
            <th className="px-2 sm:px-3 py-2.5 sticky left-0 z-10 bg-slate-100 border-r border-slate-200 whitespace-nowrap sell-out-th-first">
              {firstColHeader}
            </th>
            {monthKeys.map((mk) => (
              <th key={mk} className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap sell-out-th-num">
                {monthColumnCaption(mk)}
              </th>
            ))}
            <th className="px-2 sm:px-3 py-2.5 text-right whitespace-nowrap bg-slate-50 sell-out-th-num">Tổng cộng</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rowDefs.map((row) => (
            <tr
              key={row.name}
              className={row.isTotal ? 'bg-slate-50 font-bold' : 'hover:bg-slate-50/80'}
            >
              <td
                className={`px-2 sm:px-3 py-2 sticky left-0 z-10 border-r border-slate-100 whitespace-nowrap text-slate-800 sell-out-td-first ${
                  row.isTotal ? 'bg-slate-50' : 'bg-white'
                }`}
              >
                {row.name}
              </td>
              {monthKeys.map((mk) => (
                <td key={mk} className="px-2 sm:px-3 py-2 text-right tabular-nums sell-out-td-num">
                  <GrowthCell monthKey={mk} rowName={row.name} dataByMonth={dataByMonth} />
                </td>
              ))}
              {/* Placeholder để cột thẳng hàng với bảng Doanh số — % growth tổng không có ý nghĩa nên để "—" */}
              <td className="px-2 sm:px-3 py-2 text-right tabular-nums bg-slate-50/90 text-slate-400 sell-out-td-num">—</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </SellOutTableShell>
  );
}

export default function SellOutReportsTab({ sellInOutMonths, onSellInOutMonthsChange }) {
  const [regionRevenue, setRegionRevenue] = useState(() => emptySellOutTable());
  const [regionGrowth, setRegionGrowth] = useState(() => emptySellOutTable());
  const [categoryRevenue, setCategoryRevenue] = useState(() => emptySellOutTable());
  const [categoryGrowth, setCategoryGrowth] = useState(() => emptySellOutTable());
  const [tablesLoading, setTablesLoading] = useState(true);
  const [tablesError, setTablesError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadTables = async () => {
      setTablesLoading(true);
      setTablesError(null);
      try {
        const [dsRows, ttRows, dsNganhRows, ttNganhRows] = await Promise.all([
          getLuytienDs(),
          getLuytienTangtruong(),
          getLuytienDsNganhhang(),
          getLuytienTangtruongNganhhang(),
        ]);

        if (cancelled) return;

        const regionRev = buildSellOutTableFromApiRows(dsRows, 'revenue');
        const regionGr = buildSellOutTableFromApiRows(ttRows, 'growth');
        const catRev = buildSellOutTableFromApiRows(dsNganhRows, 'revenue');
        const catGr = buildSellOutTableFromApiRows(ttNganhRows, 'growth');

        setRegionRevenue(regionRev);
        setRegionGrowth(regionGr);
        setCategoryRevenue(catRev);
        setCategoryGrowth(catGr);
      } catch (e) {
        console.error('Lỗi tải bảng lũy tiến:', e);
        if (!cancelled) {
          setTablesError(e.message || 'Không thể tải dữ liệu lũy tiến');
          setRegionRevenue(emptySellOutTable());
          setRegionGrowth(emptySellOutTable());
          setCategoryRevenue(emptySellOutTable());
          setCategoryGrowth(emptySellOutTable());
        }
      } finally {
        if (!cancelled) setTablesLoading(false);
      }
    };

    loadTables();
    return () => {
      cancelled = true;
    };
  }, []);

  const regionRows = useMemo(() => regionRevenue.rowDefs, [regionRevenue]);
  const categoryRows = useMemo(() => categoryRevenue.rowDefs, [categoryRevenue]);
  const regionGrowthRows = useMemo(() => regionGrowth.rowDefs, [regionGrowth]);
  const categoryGrowthRows = useMemo(() => categoryGrowth.rowDefs, [categoryGrowth]);

  /** Chỉ hiện tháng trong năm hiện tại có ít nhất một ô dữ liệu (gộp 4 bảng) */
  const visibleMonthKeys = useMemo(
    () =>
      getVisibleSellOutMonthKeys(
        regionRevenue.dataByMonth,
        regionGrowth.dataByMonth,
        categoryRevenue.dataByMonth,
        categoryGrowth.dataByMonth
      ),
    [regionRevenue, regionGrowth, categoryRevenue, categoryGrowth]
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300 sell-out-reports-stack">
      <SellInOutKpiPanel
        months={sellInOutMonths}
        onMonthsChange={onSellInOutMonthsChange}
      />

      {tablesError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {tablesError}
        </div>
      )}

      <RevenueTable
        title="Doanh số sell out theo khu vực"
        rowDefs={regionRows}
        dataByMonth={regionRevenue.dataByMonth}
        monthKeys={visibleMonthKeys}
        firstColHeader="Tên khu vực"
        loading={tablesLoading}
      />
      <GrowthTable
        title="Tỷ lệ tăng trưởng theo tháng doanh số Sell out theo khu vực"
        rowDefs={regionGrowthRows}
        dataByMonth={regionGrowth.dataByMonth}
        monthKeys={visibleMonthKeys}
        firstColHeader="Tên khu vực"
        loading={tablesLoading}
      />
      <RevenueTable
        title="Doanh số sell out theo ngành hàng"
        rowDefs={categoryRows}
        dataByMonth={categoryRevenue.dataByMonth}
        monthKeys={visibleMonthKeys}
        firstColHeader="Ngành hàng"
        loading={tablesLoading}
      />
      <GrowthTable
        title="Tỷ lệ tăng trưởng theo tháng doanh số Sell out theo ngành hàng"
        rowDefs={categoryGrowthRows}
        dataByMonth={categoryGrowth.dataByMonth}
        monthKeys={visibleMonthKeys}
        firstColHeader="Ngành hàng"
        loading={tablesLoading}
      />
    </div>
  );
}
