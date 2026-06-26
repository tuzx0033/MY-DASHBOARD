import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Calendar, DollarSign } from 'lucide-react';
import {
  datesToSortedMonthKeys,
  monthKeysToSortedDates,
  sortMonthKeysChronologically,
} from '../utils/sellInOutKpi.js';
import { getTongQuanDs } from '../services/api.js';
import { KPICard } from './KPICard.jsx';

const NO_DATA_LABEL = 'Không có dữ liệu vui lòng chọn tháng khác hoặc liên hệ admin.';

const DatePickerPopperContainer = ({ children }) => createPortal(children, document.body);

const defaultSellInOutMonths = () => {
  const now = new Date();
  return [`${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`];
};

/**
 * KPI Sell-in / Sell-out (chọn nhiều tháng, API getTargetMain).
 * Tab Báo cáo lũy tiến: truyền months/onMonthsChange từ Dashboard để giữ bộ lọc khi đổi tab.
 */
export default function SellInOutKpiPanel({ months: monthsProp, onMonthsChange, shopCode = '', filterSlot = null }) {
  const [internalMonths, setInternalMonths] = useState(defaultSellInOutMonths);
  const sellInOutMonths = monthsProp ?? internalMonths;
  const setSellInOutMonths = onMonthsChange ?? setInternalMonths;

  const [sellInOutMainApi, setSellInOutMainApi] = useState(null);

  const sellInOutMonthsKey = useMemo(
    () => sortMonthKeysChronologically(sellInOutMonths).join('|'),
    [sellInOutMonths]
  );

  const sellInOutSelectedDates = useMemo(
    () => monthKeysToSortedDates(sellInOutMonths),
    [sellInOutMonthsKey]
  );

  useEffect(() => {
    let cancelled = false;
    const loadSellInOutMain = async () => {
      try {
        const keys = sellInOutMonthsKey.split('|').filter(Boolean);
        if (keys.length === 0) {
          if (!cancelled) setSellInOutMainApi(null);
          return;
        }
        const rows = await Promise.all(
          keys.map((key) => {
            const [month, year] = key.split('/');
            const dateForApi = `1/${parseInt(month, 10)}/${parseInt(year, 10)}`;
            return getTongQuanDs(null, null, null, dateForApi, shopCode || '');
          })
        );
        if (cancelled) return;

        const valid = rows.filter(Boolean);
        if (valid.length === 0) {
          setSellInOutMainApi(null);
          return;
        }

        // Cộng dồn nhiều tháng: tổng chỉ tiêu & thực hiện; % = thực hiện / chỉ tiêu; tăng trưởng = trung bình.
        let inT = 0, inA = 0, outT = 0, outA = 0;
        const inG = [], outG = [];
        for (const r of valid) {
          inT += r.sellIn.target; inA += r.sellIn.actual;
          outT += r.sellOut.target; outA += r.sellOut.actual;
          inG.push(r.sellIn.growth); outG.push(r.sellOut.growth);
        }
        const fmt = (n) => Math.round(n).toLocaleString('en-US');
        const pct = (a, t) => (t > 0 ? `${Math.round((a / t) * 1000) / 10}%` : '0%');
        const avg = (arr) =>
          arr.length ? Math.round((arr.reduce((x, y) => x + y, 0) / arr.length) * 100) / 100 : 0;

        setSellInOutMainApi({
          sellIn: { value: fmt(inA), pct: pct(inA, inT), growth: `${avg(inG)}%` },
          sellOut: { value: fmt(outA), pct: pct(outA, outT), growth: `${avg(outG)}%` },
        });
      } catch (e) {
        console.error('Lỗi KPI Sell-in/out (theo tháng đã chọn):', e);
        if (!cancelled) setSellInOutMainApi(null);
      }
    };
    loadSellInOutMain();
    return () => {
      cancelled = true;
    };
  }, [sellInOutMonthsKey, shopCode]);

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:col-span-2 xl:col-span-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-start sm:gap-4">
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-800">Thời gian</div>
            <p className="text-xs text-slate-500 mt-0.5">*chọn 1 hoặc nhiều tháng</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-start">
            <Calendar className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden />

            <DatePicker
              selectsMultiple
              selectedDates={sellInOutSelectedDates}
              onChange={(dates) => {
                if (!dates || dates.length === 0) return;
                const keys = datesToSortedMonthKeys(dates);
                if (keys.length > 0) setSellInOutMonths(keys);
              }}
              formatMultipleDates={(dates, formatDate) =>
                dates.map((d) => formatDate(d)).join(' · ')
              }
              dateFormat="MM/yyyy"
              showMonthYearPicker
              shouldCloseOnSelect={false}
              placeholderText="Chọn tháng…"
              popperContainer={DatePickerPopperContainer}
              popperClassName="react-datepicker-popper-high"
              showPopperArrow={false}
              popperPlacement="bottom-start"
              className="px-2 py-1 text-xs rounded-md border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 outline-none"
              wrapperClassName="date-picker-wrapper-kpi-multi"
              calendarClassName="date-picker-calendar"
            />

            <span className="text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-full px-3 py-1 w-fit">
              {sellInOutMonths.length} tháng
            </span>
          </div>

          {filterSlot && <div className="w-full sm:w-auto sm:ml-auto">{filterSlot}</div>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4">
        {sellInOutMainApi ? (
          <>
            <KPICard
              hideTrend
              hideProgressBar
              data={{
                label: 'SELL-IN',
                value: String(sellInOutMainApi.sellIn.value ?? '').trim(),
                sub: `${sellInOutMainApi.sellIn.pct} Target`,
                trend: sellInOutMainApi.sellIn.growth ?? '',
                pos: !(String(sellInOutMainApi.sellIn.growth ?? '').includes('-')),
                pct: parseFloat(String(sellInOutMainApi.sellIn.pct).replace('%', '')) || 0,
              }}
              icon={DollarSign}
              color={{ bg: 'bg-blue-100', text: 'text-blue-600', bar: 'bg-blue-500' }}
            />

            <KPICard
              hideTrend
              hideProgressBar
              data={{
                label: 'SELL-OUT',
                value: String(sellInOutMainApi.sellOut.value ?? '').trim(),
                sub: `${sellInOutMainApi.sellOut.pct} Target`,
                trend: sellInOutMainApi.sellOut.growth ?? '',
                pos: !(String(sellInOutMainApi.sellOut.growth ?? '').includes('-')),
                pct: parseFloat(String(sellInOutMainApi.sellOut.pct).replace('%', '')) || 0,
              }}
              icon={DollarSign}
              color={{ bg: 'bg-indigo-100', text: 'text-indigo-600', bar: 'bg-indigo-500' }}
            />
          </>
        ) : (
          <div className="md:col-span-2 xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm flex items-center justify-center p-6 text-sm text-slate-500">
            {NO_DATA_LABEL}
          </div>
        )}
      </div>
    </div>
  );
}
