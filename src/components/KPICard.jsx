export const KPICard = ({ data, icon: Icon, color }) => (
  <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
    <div className={`absolute right-0 top-0 p-3 opacity-10 rounded-bl-xl ${color.bg}`}><Icon className={`w-8 h-8 ${color.text}`} /></div>
    <div className="flex items-center gap-2 mb-2">
      <div className={`p-1.5 rounded-lg ${color.bg} ${color.text}`}><Icon className="w-4 h-4" /></div>
      <span className="text-xs font-bold text-slate-500">{data.label}</span>
    </div>
    <div className="text-2xl font-black text-slate-800">{data.value}</div>
    <div className="mt-2 flex justify-between items-center text-xs">
      <span className="text-slate-400">{data.sub}</span>
      <span className={`font-bold ${data.pos ? 'text-emerald-500' : 'text-rose-500'}`}>{data.trend}</span>
    </div>
    <div className="w-full bg-slate-100 h-1 mt-2 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${color.bar}`} style={{width: `${data.pct}%`}}></div>
    </div>
  </div>
);

