// Helper chart + formatter dùng chung cho các tab (tách từ Dashboard.jsx).
// Giữ nguyên logic gốc — chỉ thêm `export` để các tab import.
import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Cell, Scatter, ScatterChart, ReferenceLine, ComposedChart, Line, LabelList, AreaChart, Area, Treemap
} from 'recharts';
import {
  AlertTriangle, Users, Package, MapPin, ShoppingCart, UserCheck,
  Activity, DollarSign, Layers, Briefcase, Crown, Medal,
  ChevronRight, TrendingUp, AlertOctagon, Filter, LayoutGrid, Zap, Target,
  Calendar, Flame, CheckCircle2, Inbox, Database, Lock, Maximize2, Table2, Menu, X, MoreHorizontal,
} from 'lucide-react';
import {
  getAllStaff, getExecutiveState, formatCurrencyAxis, computeNiceAxisDomain,
  normalizeAchievementPercent, normalizePhoneForTel, resolveExecutiveRemainingDays,
} from '../../utils/helpers.js';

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

/**
 * Cột Thực đạt:
 *  - "tr" (THUCHIEN) ở ĐỈNH cột (trong cột nếu cột đủ cao, ngoài cột nếu thấp)
 *  - "%" (PHANTRAM thực đạt) ở ĐÁY cột — luôn nằm trong cột để tránh bị line target đè
 */
export function QuanLyBarWithDataLabel(props) {
  const { x, y, width, height, fill, payload } = props;
  if (x == null || y == null || width == null || height == null) return null;

  const row = payload ?? props;
  const actualNum = Number(row?.actual) || 0;
  // actual = 0 → bar height = 0 (không vẽ rect). Khác 0 mới ép min 4px để cột nhỏ vẫn hiện.
  const h = actualNum === 0 ? 0 : Math.max(Math.abs(height), 4);
  const barTop = height >= 0 ? y : y + height;
  const barBottom = barTop + h;
  // Nếu thực sự bằng 0 → chỉ render label "0 tr" trên trục, không có rect cột
  if (h === 0) {
    return (
      <g>
        <text
          x={x + width / 2}
          y={barTop - 4}
          textAnchor="middle"
          fill="#1e293b"
          fontSize={10}
          fontWeight={700}
          stroke="#ffffff"
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ paintOrder: 'stroke' }}
        >
          0 tr
        </text>
      </g>
    );
  }
  const trText = formatThucHienTrDong(row.actual);
  const pct = Number(row.thucDatPct ?? resolveThucDatPct(row)) || 0;
  const pctText = formatPctThucDat(pct);
  const cx = x + width / 2;

  // Auto-scale font theo bề rộng. "tr" ngoài cột → dùng bề rộng COLUMN (= bar + gap)
  // để label được phép tràn nhẹ vào khoảng cách giữa các cột, tránh bị ẩn khi bar hẹp.
  const MAX_FONT = 10, MIN_FONT = 7;
  const padX = 4;
  const barWidth = Math.max(width - padX, 0);
  // Khoảng cho "tr" outside ≈ bar × 1.5 (ăn vào gap 2 bên). "%" inside bar dùng barWidth.
  const trAvail = Math.max(width * 1.5 - padX, 0);
  const fitFor = (t, avail) => {
    const fit = avail / Math.max(t.length * 0.58, 1);
    return Math.max(MIN_FONT, Math.min(MAX_FONT, fit));
  };
  const trFont = fitFor(trText, trAvail);
  const pctFont = fitFor(pctText, barWidth);

  // "tr" outside → luôn render (font đã shrink tới MIN_FONT nếu cần).
  // "%" inside bar → chỉ ẩn khi quá hẹp.
  const trFits = true;
  const pctFits = pctText.length * MIN_FONT * 0.58 <= barWidth;

  // "tr" — luôn đặt NGOÀI ĐỈNH cột (phía trên bar). Ưu điểm:
  //   1. Line chỉ tiêu (gray) đi xuyên qua bên trong cột → ko đè lên label
  //   2. Chữ đậm (#1e293b) trên nền chart sáng → tương phản tốt
  //   3. Vị trí cố định ở đỉnh cột, dễ scan
  // Bar quá thấp (h < 4) hiếm gặp; vẫn render trên đỉnh (lúc đó nằm trên đáy chart).
  const trInsideBar = false; // (giữ tên biến cũ để code phía dưới tham chiếu)
  const trY = barTop - 4;
  const trFill = '#1e293b';
  const trHalo = '#ffffff';

  // "%" — đáy cột; "tr" ngoài cột nên chỉ cần h đủ cho 1 label % bên trong.
  const showPct = pctFits && h >= pctFont + 6;
  const pctY = barBottom - 4; // baseline cách đáy 4px

  return (
    <g>
      <rect x={x} y={barTop} width={width} height={h} fill={fill} rx={4} ry={4} />
      {trFits && (
        <text
          x={cx}
          y={trY}
          textAnchor="middle"
          fill={trFill}
          fontSize={trFont}
          fontWeight={700}
          stroke={trHalo}
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ paintOrder: 'stroke' }}
        >
          {trText}
        </text>
      )}
      {showPct && (
        <text
          x={cx}
          y={pctY}
          textAnchor="middle"
          fill="#ffffff"
          fontSize={pctFont}
          fontWeight={700}
          stroke={fill || '#0ea5e9'}
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ paintOrder: 'stroke' }}
        >
          {pctText}
        </text>
      )}
    </g>
  );
}

/**
 * Chú thích chart hiệu suất: Recharts chỉ tự tạo entry cho Bar + Line;
 * % thực đạt chỉ render qua LabelList nên không có trong payload — thêm tay mục «% Đạt».
 */
export function PerformancePerfLegendContent(props) {
  const { payload } = props;
  if (!payload?.length) return null;
  const pctIconColor = '#475569';
  return (
    <ul
      style={{
        listStyle: 'none',
        margin: 0,
        padding: '4px 0 0',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '8px 16px',
        fontSize: 11,
        color: '#334155',
      }}
    >
      {payload.map((entry, index) => (
        <li key={`legend-${entry.dataKey ?? index}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {entry.type === 'rect' || entry.dataKey === 'actual' ? (
            <span
              style={{
                width: 12,
                height: 10,
                backgroundColor: entry.color,
                borderRadius: 2,
                flexShrink: 0,
              }}
            />
          ) : (
            <span
              style={{
                width: 14,
                height: 3,
                backgroundColor: entry.color,
                borderRadius: 1,
                flexShrink: 0,
              }}
            />
          )}
          <span>{entry.value}</span>
        </li>
      ))}
      <li style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: pctIconColor,
            minWidth: 14,
            textAlign: 'center',
            lineHeight: 1,
            flexShrink: 0,
          }}
        >
          %
        </span>
        <span>% Đạt</span>
      </li>
    </ul>
  );
}

/**
 * Chart hiệu suất — cột Thực đạt (label tr) + line Chỉ tiêu (label %).
 * Dùng chung Top 8 NPP và tab Quản lý (ASM/GS).
 */
export function PerformanceComposedChart({
  data,
  onBarClick,
  getCellFill,
  tooltipHint = '',
  /** Cấp hiển thị trong tooltip header: 'ASM' | 'GS' | 'RSM' | 'NPP' (mặc định lấy từ tooltipHint) */
  tooltipLevel = '',
  xTickMode = 'wrap',
  /** Ẩn nhãn dọc trục Y (vd «Thực đạt & Chỉ tiêu (VNĐ)») — Top NPP & tab Quản lý ASM/GS */
  hideYAxisLabel = false,
}) {
  const chartData = useMemo(
    () =>
      sortQuanLyHighToLow(data).map((row) => ({
        ...row,
        thucDatPct: resolveThucDatPct(row),
      })),
    [data]
  );
  const maxActual = chartData.reduce((m, row) => Math.max(m, Number(row.actual) || 0), 0);
  const maxTarget = chartData.reduce((m, row) => Math.max(m, Number(row.target) || 0), 0);
  // Trục Y tick tròn đẹp (xem [[chart-yaxis-round-ticks]] memory):
  // Vd raw=1,400.9M → step=400M, ticks=[0, 400, 800, 1200, 1600 (M)].
  const rawYMax = Math.max(maxActual * 1.15, maxTarget * 1.05, 1);
  const { max: unifiedYMax, ticks: yTicks } = computeNiceYAxis(rawYMax, 4);

  if (chartData.length === 0) return null;

  const xTickShort = xTickMode === 'short';

  return (
    <ComposedChart
      data={chartData}
      onClick={onBarClick}
      margin={{ top: 56, right: 16, bottom: 64, left: 0 }}
    >
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis
        dataKey="name"
        interval={0}
        height={xTickShort ? 52 : 60}
        tickMargin={6}
        angle={xTickShort ? -15 : 0}
        textAnchor={xTickShort ? 'end' : 'middle'}
        tick={xTickShort ? { fontSize: 9 } : <TopNppXAxisTick />}
        tickFormatter={xTickShort ? (val) => val.split('_').pop() || val : undefined}
      />
      <YAxis
        yAxisId="main"
        width={hideYAxisLabel ? 80 : 120}
        tickMargin={8}
        tick={{ fontSize: 9, fill: '#334155' }}
        tickFormatter={formatVndShortAxis}
        domain={[0, unifiedYMax]}
        ticks={yTicks}
        label={
          hideYAxisLabel
            ? undefined
            : {
                // Cũ: luôn có label — ASM/GS dùng hideYAxisLabel để bỏ (theo UX mobile/desktop tab Quản lý).
                value: 'Thực đạt & Chỉ tiêu (VNĐ)',
                angle: -90,
                position: 'insideLeft',
                offset: 10,
                style: { fill: '#64748b', fontSize: 10 },
              }
        }
      />
      <Tooltip
        cursor={{ fill: 'transparent' }}
        content={({ active, payload, label }) => {
          if (!active || !payload?.length) return null;
          const row = payload[0]?.payload || {};
          const target = Number(row.target) || 0;
          const actual = Number(row.actual) || 0;
          const pct = target > 0 ? (actual / target) * 100 : (Number(row.thucDatPct) || 0);
          const fmtTrieu = (v) => `${(v / 1_000_000).toLocaleString(CHART_NUMBER_LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} triệu`;
          return (
            <div style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: 6, padding: '8px 10px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', fontSize: 11, lineHeight: 1.45 }}>
              <div style={{ fontWeight: 700, color: '#1e293b', marginBottom: 4, fontSize: 11 }}>
                {tooltipLevel ? `${tooltipLevel} - ${label}` : label}
              </div>
              <div style={{ color: '#475569' }}>Chỉ tiêu : <b style={{ color: '#1e293b' }}>{fmtTrieu(target)}</b></div>
              <div style={{ color: '#475569' }}>Thực đạt : <b style={{ color: '#1e293b' }}>{fmtTrieu(actual)}</b></div>
              <div style={{ color: '#475569' }}>% Đạt : <b style={{ color: '#1e293b' }}>{pct.toFixed(2)}%</b></div>
              {tooltipHint && (
                <div style={{ marginTop: 4, fontSize: 9, color: '#64748b', fontStyle: 'italic' }}>* {tooltipHint}</div>
              )}
            </div>
          );
        }}
      />
      <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} content={PerformancePerfLegendContent} />
      {/* Line đặt TRƯỚC Bar trong JSX → Bar vẽ ĐÈ LÊN Line khi cột vượt chỉ tiêu (line bị
          phủ trong cột). Trước: Bar trước → Line đè ngang cột, khó nhìn. */}
      <Line
        yAxisId="main"
        type="monotone"
        dataKey="target"
        name="Chỉ tiêu"
        stroke="#94a3b8"
        strokeWidth={2}
        dot={<QuanLyLineDot />}
        activeDot={<QuanLyLineActiveDot />}
        isAnimationActive={false}
      />
      <Bar
        yAxisId="main"
        dataKey="actual"
        name="Thực đạt"
        shape={QuanLyBarWithDataLabel}
        // Luôn truyền fill = màu cột mặc định để ô Legend khớp cột (khi dùng <Cell> Recharts vẫn lấy màu legend từ đây).
        // Cũ: fill={getCellFill ? undefined : '#3b82f6'} — legend đôi khi xám / lệch màu cột.
        fill={PERF_THUC_DAT_BAR_DEFAULT}
        radius={[4, 4, 0, 0]}
        cursor="pointer"
        isAnimationActive={false}
        minPointSize={6}
      >
        {getCellFill
          ? chartData.map((entry, idx) => (
              <Cell key={`perf-bar-${entry.code || idx}`} fill={getCellFill(entry)} />
            ))
          : null}
      </Bar>
      {/* % thực đạt giờ render trong cột (đáy) qua QuanLyBarWithDataLabel — bỏ LabelList trên line */}
    </ComposedChart>
  );
}

/** Tab Quản lý — ASM / GS */
export function QuanLyProgressBarChart(props) {
  return (
    <div className="h-full w-full min-h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <PerformanceComposedChart {...props} xTickMode="short" hideYAxisLabel />
      </ResponsiveContainer>
    </div>
  );
}

/** Ô Treemap — cơ cấu ngành hàng (wrap text) */
export function CategoryTreemapContent(props) {
  const { x, y, width, height, name, percent, payload } = props;
  const color = props.color ?? payload?.color ?? '#94a3b8';
  if (width < 4 || height < 4) return null;
  const label = name ?? payload?.name ?? '';
  const pct = percent ?? payload?.percent;
  const actual = props.actual ?? payload?.actual;
  const thucHienLabel =
    actual != null && Number(actual) > 0
      ? `${formatThucHienTrDong(actual)} (${formatPctThucDat(pct)})`
      : pct != null
        ? formatPctThucDat(pct)
        : '';
  const pad = 4;
  const innerW = Math.max(0, width - pad * 2);
  const innerH = Math.max(0, height - pad * 2);
  if (innerW < 20 || innerH < 16) return <rect x={x} y={y} width={width} height={height} fill={color} stroke="#fff" strokeWidth={2} />;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={color} stroke="#fff" strokeWidth={2} />
      <foreignObject x={x + pad} y={y + pad} width={innerW} height={innerH}>
        <div xmlns="http://www.w3.org/1999/xhtml"
          style={{
            margin: 0,
            color: '#fff',
            fontSize: 10,
            fontWeight: 600,
            lineHeight: 1.25,
            wordBreak: 'break-word',
            overflowWrap: 'break-word',
            overflow: 'hidden',
            height: '100%',
          }}
        >
          <div>{label}</div>
          {thucHienLabel && (
            <div style={{ fontSize: 9, fontWeight: 500, marginTop: 2, opacity: 0.95 }}>{thucHienLabel}</div>
          )}
        </div>
      </foreignObject>
    </g>
  );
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

/** Tick X-axis NPP — tên đầy đủ, wrap xuống dòng */
export function TopNppXAxisTick({ x, y, payload }) {
  const name = payload?.value ?? '';
  if (x == null || y == null) return null;
  return (
    <g transform={`translate(${x},${y})`}>
      <foreignObject x={-52} y={2} width={104} height={52}>
        <div xmlns="http://www.w3.org/1999/xhtml"
          style={{
            margin: 0,
            fontSize: 9,
            lineHeight: 1.2,
            textAlign: 'center',
            color: '#334155',
            wordBreak: 'break-word',
            overflowWrap: 'break-word',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {name}
        </div>
      </foreignObject>
    </g>
  );
}

/**
 * Khi cột (actual) gần hoặc vượt chỉ tiêu (target), điểm line Chỉ tiêu
 * + label % nằm bên trong cột → đè lên số "tr" → khó đọc.
 * Ngưỡng: actual ≥ target × 0.92 (chừa 8% slack ở đỉnh cột) → ẩn dot + label.
 */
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

/** Dot custom — ẩn khi cột đè (actual ≥ target × 0.92) */
export function QuanLyLineDot(props) {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null) return null;
  if (isLineCoveredByBar(payload)) return null;
  return <circle cx={cx} cy={cy} r={4} fill="#94a3b8" />;
}

export function QuanLyLineActiveDot(props) {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null) return null;
  if (isLineCoveredByBar(payload)) return null;
  return <circle cx={cx} cy={cy} r={6} fill="#94a3b8" />;
}

/** Label % thực đạt phía trên điểm line Chỉ tiêu */
export function TopNppLinePctLabel(props) {
  const { x, y, value, payload } = props;
  if (x == null || y == null) return <g />;
  const row = payload ?? props;
  const pct = value ?? row?.thucDatPct ?? resolveThucDatPct(row);
  // Ẩn khi cột đè (≥92% → bar gần đỉnh dot). Payload trong LabelList không có
  // actual/target nên check theo % trực tiếp.
  if (isLineCoveredByPct(pct)) return <g />;
  return (
    <text x={x} y={y - 8} textAnchor="middle" fill="#475569" fontSize={10} fontWeight={700}>
      {formatPctThucDat(pct)}
    </text>
  );
}

// Cũ: % trong cột + THUCHIEN phía trên cột — user yêu cầu trả % trên line như trước (đoạn dưới đã xóa logic đó).

/** Ước lượng chiều rộng chữ SVG (font 10px) */
export function estimateSvgTextWidth(text, fontSize = 10) {
  return (String(text || '').length || 0) * fontSize * 0.58;
}

/** Thanh ngang: trong cột = % tỷ trọng; ngoài cột = THUCHIEN (tr) — không chồng nhau */
export function CategoryHorizontalBarShape(props) {
  const { x, y, width, height, fill, payload } = props;
  if (x == null || y == null || width == null || height == null) return null;

  const row = payload ?? props;
  const w = Math.max(width, 2);
  const h = Math.max(height, 4);
  const pct = Number(row.percent) || 0;
  const pctText = formatPctThucDat(pct);
  const trText =
    row.actual != null && Number(row.actual) > 0 ? formatThucHienTrDong(row.actual) : '';

  const pctW = estimateSvgTextWidth(pctText);
  const canFitPctInside = w >= pctW + 14;
  const midY = y + h / 2;

  let pctX;
  let pctAnchor;
  let pctFill;
  let trX = x + w + 10;

  if (canFitPctInside) {
    pctX = x + w - 8;
    pctAnchor = 'end';
    pctFill = '#ffffff';
  } else {
    pctX = x + w + 8;
    pctAnchor = 'start';
    pctFill = '#475569';
    trX = pctX + pctW + 10;
  }

  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill} rx={3} ry={3} />
      <text
        x={pctX}
        y={midY}
        textAnchor={pctAnchor}
        dominantBaseline="middle"
        fill={pctFill}
        fontSize={10}
        fontWeight={700}
      >
        {pctText}
      </text>
      {trText && (
        <text
          x={trX}
          y={midY}
          textAnchor="start"
          dominantBaseline="middle"
          fill="#475569"
          fontSize={10}
          fontWeight={600}
        >
          {trText}
        </text>
      )}
    </g>
  );
}

/** Top 8 NPP — dùng chung PerformanceComposedChart */
export function TopNppComposedChart({ data, onBarClick }) {
  return (
    <PerformanceComposedChart
      data={data}
      onBarClick={onBarClick}
      xTickMode="wrap"
      hideYAxisLabel
    />
  );
}

/** Tab Ngành hàng — horizontal bar chart, sort % cao → thấp */
export function CategoryHorizontalBarChart({ data }) {
  const chartData = useMemo(
    () => [...(Array.isArray(data) ? data : [])].sort((a, b) => (Number(b.percent) || 0) - (Number(a.percent) || 0)),
    [data]
  );
  const maxPct = chartData.reduce((m, row) => Math.max(m, Number(row.percent) || 0), 0);
  const xMax = Math.max(Math.ceil(maxPct * 1.1), 5);
  const chartHeight = Math.max(300, chartData.length * 40 + 56);
  const rightMargin = useMemo(() => {
    let maxOutside = 0;
    chartData.forEach((row) => {
      const pctText = formatPctThucDat(row.percent);
      const trText =
        row.actual != null && Number(row.actual) > 0 ? formatThucHienTrDong(row.actual) : '';
      const pctW = estimateSvgTextWidth(pctText);
      const trW = estimateSvgTextWidth(trText);
      maxOutside = Math.max(maxOutside, pctW + trW + 28);
    });
    return Math.max(128, Math.ceil(maxOutside));
  }, [chartData]);

  if (chartData.length === 0) return null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5" style={{ minHeight: chartHeight }}>
      <h3 className="font-bold text-slate-700 mb-4">Cơ cấu Ngành hàng — Tỷ trọng Sell out</h3>
      <div style={{ height: chartHeight - 48 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={chartData}
            margin={{ top: 4, right: rightMargin, left: 4, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" domain={[0, xMax]} hide />
            <YAxis
              type="category"
              dataKey="name"
              width={168}
              tick={{ fontSize: 10, fill: '#334155' }}
              axisLine={{ stroke: '#334155', strokeWidth: 1 }}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(59,130,246,0.08)' }}
              formatter={(val, _name, item) => {
                const p = item?.payload;
                const thuc =
                  p?.actual > 0
                    ? formatThucHienTrDong(p.actual)
                    : null;
                return [thuc ? `${thuc} (${val}%)` : `${val}%`, 'Tỷ trọng'];
              }}
            />
            <Bar
              dataKey="percent"
              name="Tỷ trọng %"
              shape={CategoryHorizontalBarShape}
              radius={[0, 4, 4, 0]}
              barSize={24}
              isAnimationActive={false}
            >
              {chartData.map((entry, idx) => (
                <Cell key={entry.name || idx} fill={entry.color || '#3b82f6'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export const DatePickerPopperContainer = ({ children }) => createPortal(children, document.body);
