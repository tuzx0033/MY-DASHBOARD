// hideTrend: ẩn % tăng trưởng góc phải hàng dưới (Sell-in / Sell-out)
// hideProgressBar: ẩn thanh progress phần trăm sát đáy thẻ (Sell-in / Sell-out)
// Code cũ — luôn hiển thị trend bên phải:
// <div className="mt-2 flex justify-between items-center text-xs">
//   <span className="text-slate-400">{data.sub}</span>
//   <span className={`font-bold ${data.pos ? 'text-emerald-500' : 'text-rose-500'}`}>{data.trend}</span>
// </div>
// Code cũ — luôn hiển thị thanh pct:
// <div className="w-full bg-slate-100 h-1 mt-2 rounded-full overflow-hidden">
//   <div className={`h-full rounded-full ${color.bar}`} style={{width: `${data.pct}%`}}></div>
// </div>
export const KPICard = ({ data, icon: Icon, color, hideTrend, hideProgressBar }) => (
  <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
    <div className={`pointer-events-none absolute right-0 top-0 p-2 sm:p-3 opacity-10 rounded-bl-xl ${color.bg}`}>
      <Icon className={`w-7 h-7 sm:w-8 sm:h-8 ${color.text}`} />
    </div>
    <div className="relative z-10 min-w-0 pr-1">
      <div className="flex items-center gap-2 mb-2 pr-8 sm:pr-10">
        <div className={`p-1.5 rounded-lg shrink-0 ${color.bg} ${color.text}`}><Icon className="w-4 h-4" /></div>
        <span className="text-xs font-bold text-slate-500 truncate">{data.label}</span>
      </div>
      {/* Số dài (vd 22,892,573,422) phải vừa trong card không rớt dòng + không bị cắt.
          - whitespace-nowrap: ép 1 dòng (bỏ break-all cũ vốn break giữa chữ số)
          - Mobile: lg để dễ đọc; md: nhỏ lại để 5 thẻ KPI vừa hàng 1440px
          - pr-1 ở wrapper ngoài (icon overlay góc phải opacity 10% — không cần né nhiều) */}
      <div className="text-lg sm:text-base md:text-lg lg:text-xl font-black text-slate-800 tabular-nums whitespace-nowrap leading-tight overflow-hidden text-ellipsis" title={data.value}>
        {data.value}
      </div>
      <div className={`mt-2 flex flex-wrap items-center text-xs gap-x-2 gap-y-1 ${hideTrend ? '' : 'justify-between'}`}>
        <span className="text-slate-400 min-w-0 break-words">{data.sub}</span>
        {!hideTrend && (
          <span className={`font-bold shrink-0 ${data.pos ? 'text-emerald-500' : 'text-rose-500'}`}>{data.trend}</span>
        )}
      </div>
      {!hideProgressBar && (
        <div className="w-full bg-slate-100 h-1 mt-2 rounded-full overflow-hidden">
          <div className={`h-full rounded-full ${color.bar}`} style={{ width: `${data.pct}%` }}></div>
        </div>
      )}
    </div>
  </div>
);

